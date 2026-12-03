import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

// HTTPS local : certificat de confiance (mkcert) dans frontend/certs/, ignoré
// par git. Présent → le serveur parle HTTPS sur le réseau local, sans alerte
// navigateur. Absent → repli sur HTTP, pour qu'un `npm run dev` nu marche
// toujours. Voir `npm run certs` et la section « Démarrage » du README.
const certDir = path.resolve(process.cwd(), 'certs')
const certFile = path.join(certDir, 'localhost.pem')
const keyFile = path.join(certDir, 'localhost-key.pem')
const hasCerts = fs.existsSync(certFile) && fs.existsSync(keyFile)

// Icônes importées individuellement par Icon.jsx (voir EAGER là-bas). Elles
// doivent rester hors du chunk « lucide-icons » (cf. manualChunks ci-dessous).
const EAGER_ICONS = new Set([
  'arrow-up-right', 'arrow-right', 'arrow-down', 'check', 'menu', 'x',
  'shield', 'rocket', 'code', 'server', 'globe', 'box',
])

export default defineConfig({
  plugins: [react()],
  build: {
    // Cible navigateurs modernes : on évite les polyfills inutiles.
    target: 'es2020',
    rollupOptions: {
      output: {
        // Le registre dynamique (`lucide-react/dynamic`, chargé par l'admin)
        // importe ~2 500 fichiers d'icônes un par un. Les regrouper évite de
        // déployer autant de fichiers. En revanche, les icônes utilisées par
        // le site public (imports profonds dans Icon.jsx) doivent rester dans
        // le bundle d'entrée : les exclure du regroupement, sinon l'entrée en
        // importe statiquement le chunk complet et le charge au premier écran.
        manualChunks(id) {
          // React dans son propre chunk : sans ça, Rollup le fond dans le
          // chunk des icônes (seul gros chunk partagé) et l'entrée l'importe
          // statiquement → la page publique télécharge tout le registre.
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react'
          // `createLucideIcon` (le helper qui fabrique chaque icône) est partagé
          // par les icônes du site public. Laissé avec le registre, il forcerait
          // l'entrée à importer statiquement le chunk de 2 500 icônes.
          if (id.includes('lucide-react') && id.includes('createLucideIcon')) return 'lucide-core'
          if (!id.includes('lucide-react') || !id.includes('/icons/')) return undefined
          const name = id.split('/icons/')[1].replace(/\.m?js$/, '')
          return EAGER_ICONS.has(name) ? undefined : 'lucide-icons'
        },
      },
    },
  },
  server: {
    host: true, // écoute sur 0.0.0.0 → joignable depuis le réseau local
    port: Number(process.env.WEB_PORT || 5173),
    strictPort: true,
    https: hasCerts
      ? { cert: fs.readFileSync(certFile), key: fs.readFileSync(keyFile) }
      : undefined,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
})
