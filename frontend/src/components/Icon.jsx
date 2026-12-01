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
    case 'arrowDown':
      return (
        <svg {...common}>
          <path d="M12 5v14M6 13l6 6 6-6" />
        </svg>
      )
    // Brand marks: filled glyphs, no stroke (the `common` outline style is off).
    case 'github':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" {...props}>
          <path d="M12 .5C5.73.5.5 5.73.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.54-3.88-1.54-.53-1.34-1.3-1.7-1.3-1.7-1.06-.72.08-.7.08-.7 1.17.08 1.79 1.2 1.79 1.2 1.04 1.79 2.73 1.27 3.4.97.1-.76.4-1.27.73-1.56-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.4-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z" />
        </svg>
      )
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" {...props}>
          <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm6.5 0H13v1.71h.05c.49-.9 1.7-1.85 3.5-1.85 3.74 0 4.43 2.4 4.43 5.52V21h-4v-5.75c0-1.37-.02-3.13-1.94-3.13-1.94 0-2.24 1.48-2.24 3.02V21h-4V9Z" />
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
