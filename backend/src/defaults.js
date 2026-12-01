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
    subtitle: '02 — EXPÉRIENCE',
    kicker: '',
  },
  {
    key: 'projets',
    title: 'Projets sélectionnés',
    subtitle: '03 — PORTFOLIO',
    kicker: '',
  },
  {
    key: 'apropos',
    title: 'À propos',
    subtitle: '04 — PROFIL',
    kicker: '',
  },
  {
    key: 'contact',
    title: 'Parlons de votre *projet*.',
    subtitle: 'Travaillons ensemble',
    kicker: 'Ouvert aux stages et aux collaborations. Réponse sous 24 h.',
  },
]
