import { lazy, Suspense } from 'react'
// Imports PROFONDS (`lucide-react/icons/<nom>`) et non le barrel `lucide-react` :
// en dev, Vite pré-bundle toute la bibliothèque (~2 500 icônes → 2 174 requêtes
// de chunks pour une seule page) dès qu'un module importe le barrel. Chaque
// fichier d'icône est autonome, on ne charge donc que ces 11 icônes.
import ArrowUpRight from 'lucide-react/icons/arrow-up-right'
import ArrowRight from 'lucide-react/icons/arrow-right'
import ArrowDown from 'lucide-react/icons/arrow-down'
import Check from 'lucide-react/icons/check'
import Menu from 'lucide-react/icons/menu'
import X from 'lucide-react/icons/x'
import Shield from 'lucide-react/icons/shield'
import Rocket from 'lucide-react/icons/rocket'
import Code from 'lucide-react/icons/code'
import Server from 'lucide-react/icons/server'
import Globe from 'lucide-react/icons/globe'
import Box from 'lucide-react/icons/box'

// Icônes : bibliothèque Lucide (https://lucide.dev/icons). Les noms s'écrivent
// en kebab-case (`server`, `shield`, `arrow-up-right`…). Les icônes de l'app sont
// importées directement ; un nom saisi dans l'admin est résolu via le registre
// Lucide, chargé à la demande (DynamicLucide) pour ne pas alourdir le site.
const DynamicLucide = lazy(() => import('./DynamicLucide.jsx'))

// Icônes : bibliothèque Lucide (https://lucide.dev/icons), en kebab-case
// (`server`, `shield`, `arrow-up-right`…). Tout nom Lucide est accepté.
//
// Anciens noms utilisés dans le code / en base → noms Lucide équivalents.
const ALIASES = {
  arrow: 'arrow-up-right',
  arrowRight: 'arrow-right',
  arrowDown: 'arrow-down',
  close: 'x',
  deploy: 'rocket',
}

// Rendu synchrone pour les icônes qui font partie de l'interface elle-même.
const EAGER = {
  'arrow-up-right': ArrowUpRight,
  'arrow-right': ArrowRight,
  'arrow-down': ArrowDown,
  'check': Check,
  'menu': Menu,
  'x': X,
  // Icônes du hero (statiques) et réglages par défaut : évite de charger le
  // registre pour rien. Tout autre nom Lucide passe par le registre dynamique.
  'shield': Shield,
  'rocket': Rocket,
  'code': Code,
  'server': Server,
  'globe': Globe,
  'box': Box,
}

// Suggestions proposées dans l'admin (n'importe quelle icône Lucide reste valide).
export const SERVICE_ICONS = ['server', 'globe', 'box', 'shield', 'rocket', 'code']

function toKebab(name) {
  return String(name || '')
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase()
}

/** Nom de fichier Lucide correspondant à un nom saisi (alias inclus). */
export function resolveIconName(name) {
  return ALIASES[name] || toKebab(name)
}

// Vrai si le nom correspond à une icône existante (Lucide ou marque intégrée).
// `known` est fourni par le registre chargé dans l'admin (DynamicLucide).
export function isKnownIcon(name, known) {
  return name === 'github' || name === 'linkedin' || Boolean(known && known.includes(resolveIconName(name)))
}

// Marques absentes de Lucide (v1 a retiré les logos de marque).
function GithubMark({ width = 24, height = 24, ...props }) {
  return (
    <svg viewBox="0 0 24 24" width={width} height={height} fill="currentColor" stroke="none" {...props}>
      <path d="M12 .5C5.73.5.5 5.73.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.54-3.88-1.54-.53-1.34-1.3-1.7-1.3-1.7-1.06-.72.08-.7.08-.7 1.17.08 1.79 1.2 1.79 1.2 1.04 1.79 2.73 1.27 3.4.97.1-.76.4-1.27.73-1.56-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.4-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z" />
    </svg>
  )
}

function LinkedinMark({ width = 24, height = 24, ...props }) {
  return (
    <svg viewBox="0 0 24 24" width={width} height={height} fill="currentColor" stroke="none" {...props}>
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm6.5 0H13v1.71h.05c.49-.9 1.7-1.85 3.5-1.85 3.74 0 4.43 2.4 4.43 5.52V21h-4v-5.75c0-1.37-.02-3.13-1.94-3.13-1.94 0-2.24 1.48-2.24 3.02V21h-4V9Z" />
    </svg>
  )
}

// Affiché pendant le chargement dynamique et pour un nom inconnu.
function IconFallback({ width = 24, height = 24 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={width}
      height={height}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={0.45}
    >
      <rect x="3" y="3" width="18" height="18" rx="3" strokeDasharray="3 3" />
    </svg>
  )
}

export function Icon({ name, width, height, strokeWidth = 1.6, ...props }) {
  if (name === 'github') return <GithubMark width={width} height={height} {...props} />
  if (name === 'linkedin') return <LinkedinMark width={width} height={height} {...props} />

  const resolved = resolveIconName(name)
  const Eager = EAGER[resolved]
  if (Eager) return <Eager width={width} height={height} strokeWidth={strokeWidth} {...props} />

  // Tout autre nom est résolu par le registre Lucide, chargé à la demande. Le
  // placeholder occupe la même place pendant le chargement (pas de saut visuel).
  return (
    <Suspense fallback={<IconFallback width={width} height={height} />}>
      <DynamicLucide
        name={resolved}
        width={width}
        height={height}
        strokeWidth={strokeWidth}
        fallback={() => <IconFallback width={width} height={height} />}
        {...props}
      />
    </Suspense>
  )
}

export function LogoMark() {
  return (
    <svg className="logo-mark" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18.5" fill="none" stroke="currentColor" strokeWidth="1.4" opacity=".9" />
      <circle
        cx="20"
        cy="20"
        r="13"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="3 5"
        className="logo-ring"
      />
      <text
        x="20"
        y="24.2"
        textAnchor="middle"
        fontSize="10.5"
        fontWeight="700"
        fill="currentColor"
        fontFamily="Sora, sans-serif"
      >
        GT
      </text>
    </svg>
  )
}
