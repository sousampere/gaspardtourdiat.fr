import { Fragment } from 'react'

/**
 * Renders a section title written in the admin.
 * - `*text*` → accent-coloured span
 * - `|`      → line break
 */
export function TitleText({ text = '', accentClass = 'is-accent' }) {
  return text.split('|').map((line, lineIndex, lines) => (
    <Fragment key={lineIndex}>
      {renderAccents(line, accentClass)}
      {lineIndex < lines.length - 1 ? <br /> : null}
    </Fragment>
  ))
}

function renderAccents(line, accentClass) {
  const parts = line.split(/(\*[^*]+\*)/g).filter(Boolean)
  return parts.map((part, i) => {
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <span className={accentClass} key={i}>
          {part.slice(1, -1)}
        </span>
      )
    }
    return <Fragment key={i}>{part}</Fragment>
  })
}

/** Returns the section object for `key`, always with strings (never undefined). */
export function useSection(sections, key) {
  const s = sections?.[key]
  return {
    title: s?.title || '',
    subtitle: s?.subtitle || '',
    kicker: s?.kicker || '',
    intro: s?.intro || '',
    ctaLabel: s?.ctaLabel || '',
  }
}
