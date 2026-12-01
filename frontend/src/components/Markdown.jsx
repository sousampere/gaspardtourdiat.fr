import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeRaw from 'rehype-raw'

/**
 * Renders a README written in Markdown.
 *
 * `rehype-raw` lets GitHub-style HTML (e.g. `<p align="center">`) render
 * instead of showing as literal text. It does not execute scripts, but it
 * does allow raw HTML — acceptable here because READMEs are authored by the
 * site owner (own repos or manual entries). Links open in a new tab.
 */
const ALLOWED_PROTOCOLS = ['http:', 'https:', 'mailto:']

export default function Markdown({ children }) {
  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        urlTransform={(url) =>
          // Keep anchors and relative image paths; drop javascript: & friends.
          url.startsWith('#') || url.startsWith('/') || url.startsWith('./')
            ? url
            : ALLOWED_PROTOCOLS.some((p) => url.startsWith(p))
              ? url
              : ''
        }
        components={{
          a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
        }}
      >
        {children || ''}
      </ReactMarkdown>
    </div>
  )
}
