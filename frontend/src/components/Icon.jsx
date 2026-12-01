export function Icon({ name, ...props }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    ...props,
  }

  switch (name) {
    case 'server':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="6" rx="1.5" />
          <rect x="3" y="14" width="18" height="6" rx="1.5" />
          <path d="M7 7h.01M7 17h.01" />
        </svg>
      )
    case 'globe':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M3.5 12h17M12 3.5c2.4 2.3 3.8 5.3 3.8 8.5S14.4 18.2 12 20.5c-2.4-2.3-3.8-5.3-3.8-8.5S9.6 5.8 12 3.5z" />
        </svg>
      )
    case 'box':
      return (
        <svg {...common}>
          <path d="M20 8.5 12 3 4 8.5v7L12 21l8-5.5z" />
          <path d="m4 8.5 8 5 8-5M12 13.5V21" />
        </svg>
      )
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 2.4 5 5v5.6c0 4.2 2.9 8 7 9.2 4.1-1.2 7-5 7-9.2V5l-7-2.6z" />
          <rect x="9" y="10" width="6" height="5" rx="1" />
          <path d="M10.2 10V8.6a1.8 1.8 0 0 1 3.6 0V10" />
        </svg>
      )
    case 'deploy':
      return (
        <svg {...common}>
          <path d="M12 3v9" />
          <path d="m8 8 4 4 4-4" />
          <path d="M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
        </svg>
      )
    case 'code':
      return (
        <svg {...common}>
          <path d="m8 8-4 4 4 4" />
          <path d="m16 8 4 4-4 4" />
          <path d="m13 6-2 12" />
        </svg>
      )
    case 'arrow':
      return (
        <svg {...common}>
          <path d="M7 17 17 7M8 7h9v9" />
        </svg>
      )
    case 'arrowRight':
      return (
        <svg {...common}>
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      )
    case 'menu':
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      )
    case 'close':
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      )
    default:
      return null
  }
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
