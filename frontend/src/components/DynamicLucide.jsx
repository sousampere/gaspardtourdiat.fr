// Résolution dynamique des icônes Lucide. Volontairement isolé dans son propre
// bundle : ce module embarque le registre de toutes les icônes (2490 entrées),
// qu'on ne veut PAS charger sur le site public tant qu'une carte n'en a pas
// besoin. `Icon` l'importe paresseusement via React.lazy.
import { DynamicIcon, iconNames } from 'lucide-react/dynamic'

/** Liste des noms d'icônes Lucide disponibles (kebab-case). */
export const ICON_NAMES = iconNames

export default function DynamicLucide({ name, width, height, strokeWidth, fallback, ...props }) {
  return (
    <DynamicIcon
      name={name}
      width={width}
      height={height}
      strokeWidth={strokeWidth}
      fallback={fallback}
      {...props}
    />
  )
}
