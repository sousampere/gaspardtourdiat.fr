import { TitleText } from './SectionTitle.jsx'

/**
 * Shared section header: accent square + title, plus an optional label on the
 * right ("01 — SERVICES"). The numeric prefix, when present, is dimmed and the
 * rest is highlighted.
 */
export default function SectionHead({ section, fallbackTitle }) {
  const title = section?.title || fallbackTitle || ''
  const subtitle = section?.subtitle || ''

  return (
    <div className="sec-head">
      <div className="tt">
        <span className="sq" />
        <h2>
          <TitleText text={title} accentClass="accent" />
        </h2>
      </div>
      {subtitle && <div className="no">{renderSubtitle(subtitle)}</div>}
    </div>
  )
}

function renderSubtitle(text) {
  const match = text.match(/^(\d+)\s*—\s*(.+)$/)
  if (match) {
    return (
      <>
        {match[1]} — <b>{match[2]}</b>
      </>
    )
  }
  return <b>{text}</b>
}
