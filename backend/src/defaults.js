/**
 * Éditorial par défaut des sections. Sert de valeurs initiales au seed et de
 * repli côté front si l'API ne renvoie pas les titres.
 *
 * `subtitle` = le petit libellé type « 01 — SERVICES »
 * `kicker`   = la sur-titre (ex. section contact)
 *
 * Dans `title` : les retours à la ligne (`|`) cassent la ligne ; le texte entre
 * `*astérisques*` reçoit la couleur d'accent de la section.
 */
export const defaultSections = [
  {
    key: 'accueil',
    title: 'Je construis|des systèmes|fiables & *rapides*',
    subtitle: '',
    kicker: '',
    intro:
      "Étudiant à 42 Paris. Je développe des logiciels robustes et sécurisés, du bas niveau en C jusqu'aux interfaces web en React. Code propre, performance mesurée, zéro compromis.",
  },
  {
    key: 'services',
    title: 'Ce que je construis',
    subtitle: '01 — SERVICES',
    kicker: '',
  },
  {
    key: 'parcours',
    title: 'Parcours',
    subtitle: '02 — FORMATION',
    kicker: '',
  },
  {
    key: 'experiences',
    title: 'Expériences',
    subtitle: '03 — PRO',
    kicker: '',
  },
  {
    key: 'projets',
    title: 'Projets sélectionnés',
    subtitle: '04 — PORTFOLIO',
    kicker: '',
  },
  {
    key: 'apropos',
    title: 'À propos',
    subtitle: '05 — PROFIL',
    kicker: '',
  },
  {
    key: 'contact',
    title: 'Parlons de votre *projet*.',
    subtitle: 'Travaillons ensemble',
    kicker: 'Ouvert aux stages et aux collaborations. Réponse sous 24 h.',
  },
]

/**
 * Pied de page par défaut. Les jetons `{year}`, `{name}`, `{city}` et `{email}`
 * sont remplacés côté front par les valeurs du profil.
 */
export const defaultFooter = {
  copyright: '© {year} {name}',
  note: 'Fait à {city} — v2.0',
}
