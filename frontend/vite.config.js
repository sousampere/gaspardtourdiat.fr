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

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Le registre dynamique Lucide produit ~2500 mini-fichiers d'icônes.
        // On les regroupe dans un seul dossier/chunk pour éviter des milliers de
        // requêtes et de fichiers à déployer.
        manualChunks(id) {
          if (id.includes('lucide-react') && id.includes('icons')) return 'lucide-icons'
          return undefined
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
