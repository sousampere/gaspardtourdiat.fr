/**
 * Contenu de secours (fallback) affiché si l'API est injoignable.
 * La source de vérité est désormais MariaDB — ce fichier ne sert qu'à
 * éviter une page vide quand le backend est hors ligne.
 */
export const siteFallback = {
  profile: {
    firstName: 'Gaspard',
    lastName: 'T.',
    monogram: 'GT',
    role: 'Software Developer',
    school: '42 Paris',
    location: 'Paris, FR',
    availability: 'Disponible · Stage 2026',
    email: 'hello@gaspardtourdiat.fr',
    githubUser: '',
    photoUrl: null,
    socials: [
      { label: 'GitHub', href: 'https://github.com/' },
      { label: 'LinkedIn', href: 'https://linkedin.com/in/' },
    ],
  },
  about: {
    heading: "Un développeur rigoureux, du noyau à l'écran.",
    paragraph:
      "J'aime comprendre chaque couche : la mémoire, le réseau, la base de données, l'interface. Je crois qu'un logiciel réussi est un logiciel qu'on peut lire — et qui tient en production.",
    skills: ['C', 'C++', 'Docker', 'Bash', 'React', 'MariaDB', 'Git', 'Linux'],
    facts: [
      { label: 'Formation', value: '42 Paris' },
      { label: 'Spécialité', value: 'Systèmes & web' },
      { label: 'Disponibilité', value: 'Stage · 2026' },
      { label: 'Localisation', value: 'Paris, FR' },
    ],
  },
  stats: [
    { value: '8+', label: 'Projets' },
    { value: '3', label: 'Langages principaux' },
    { value: '42', label: 'École' },
    { value: '2026', label: 'Stage recherché' },
  ],
  services: [
    { icon: 'server', title: 'Systèmes & bas niveau', description: 'Shell, serveurs, gestion mémoire et processus. Du C propre, sans fuite, testé.' },
    { icon: 'globe', title: 'Interfaces web', description: "Applications React réactives, accessibles et rapides, du composant à l'API." },
    { icon: 'box', title: 'Infra & conteneurs', description: 'Docker, MariaDB, Nginx : des environnements reproductibles et isolés.' },
  ],
  experience: [
    { year: '2023 — ∞', title: '42 Paris', description: 'Cursus systèmes, réseau & programmation', url: '' },
    { year: '2024', title: 'Projets open source', description: 'Contributions et outils personnels', url: '' },
    { year: '2025', title: 'Inception & Webserv', description: 'Infra Docker et serveur HTTP maison', url: '' },
    { year: '2026', title: 'Recherche de stage', description: 'Systèmes, web ou DevOps', url: '' },
  ],
  workExperience: [
    { year: '2025', title: 'Stage — développeur web', description: 'Application React & API Node, revue de code et tests', url: '' },
    { year: '2024', title: 'Freelance', description: 'Sites vitrines et automatisations, du design au déploiement', url: '' },
  ],
  footer: {
    copyright: '© {year} {name}',
    note: 'Fait à {city} — v2.0',
    links: [
      { label: 'GitHub', href: 'https://github.com/' },
      { label: 'LinkedIn', href: 'https://linkedin.com/in/' },
    ],
  },
  projects: [
    { code: 'PROJ_01', title: 'Minishell', description: 'Interpréteur POSIX en C : parsing, pipes, redirections, builtins et signaux gérés au millimètre.', tags: ['C', 'Shell', '42'], href: '#' },
    { code: 'PROJ_02', title: 'Cub3D', description: 'Moteur raycaster 3D temps réel : textures, collisions et minimap, sans bibliothèque 3D.', tags: ['C', 'Graphics'], href: '#' },
    { code: 'PROJ_03', title: 'Inception', description: 'Infrastructure conteneurisée : Nginx, MariaDB, WordPress, TLS auto-signé et volumes persistants.', tags: ['Docker', 'MariaDB', 'DevOps'], href: '#' },
    { code: 'PROJ_04', title: 'Webserv', description: 'Serveur HTTP/1.1 non-bloquant en C++98 : multi-clients, CGI et config inspirée de nginx.', tags: ['C++98', 'Réseau'], href: '#' },
  ],
  // Titres éditables des sections (voir /admin/sections) — `|` = saut de ligne,
  // `*…*` = couleur d'accent.
  sections: {
    accueil: {
      title: 'Je construis|des systèmes|fiables & *rapides*',
      subtitle: '',
      kicker: '',
      intro:
        "Étudiant à 42 Paris. Je développe des logiciels robustes et sécurisés, du bas niveau en C jusqu'aux interfaces web en React. Code propre, performance mesurée, zéro compromis.",
    },
    services: { title: 'Ce que je construis', subtitle: '01 — SERVICES', kicker: '' },
    parcours: { title: 'Parcours', subtitle: '02 — FORMATION', kicker: '' },
    experiences: { title: 'Expériences', subtitle: '03 — PRO', kicker: '' },
    projets: { title: 'Projets sélectionnés', subtitle: '04 — PORTFOLIO', kicker: '' },
    apropos: { title: 'À propos', subtitle: '05 — PROFIL', kicker: '' },
    contact: {
      title: 'Parlons de votre *projet*.',
      subtitle: 'Travaillons ensemble',
      kicker: 'Ouvert aux stages et aux collaborations. Réponse sous 24 h.',
      ctaLabel: '',
    },
  },
}
