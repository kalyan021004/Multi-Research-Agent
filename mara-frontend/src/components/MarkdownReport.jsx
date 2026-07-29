import { useCallback, useMemo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { ExternalLink } from 'lucide-react'
import clsx from 'clsx'
import { useTheme } from '../hooks/useTheme'
import { useCopyToClipboard } from '../hooks/useCopyToClipboard'

/**
 * Turns bare `[3]` citation markers into anchors that jump to the matching
 * source card. Existing markdown links are left untouched.
 */
function linkCitations(markdown) {
  if (!markdown) return ''
  return markdown.replace(/\[(\d{1,3})\](?!\()/g, (match, number) => `[[${number}]](#src-${number})`)
}

function CodeBlock({ language, value, isDark }) {
  const { copied, copy } = useCopyToClipboard()

  return (
    <div className="group relative my-5 overflow-hidden rounded-2xl border border-slate-900/10 dark:border-white/10">
      <div className="flex items-center justify-between border-b border-slate-900/10 bg-slate-900/[0.03] px-4 py-2 dark:border-white/10 dark:bg-white/[0.03]">
        <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={() => copy(value)}
          className="font-mono text-[11px] font-semibold text-slate-500 transition-colors hover:text-brand-500"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <SyntaxHighlighter
        language={language || 'text'}
        style={isDark ? oneDark : oneLight}
        customStyle={{
          margin: 0,
          background: 'transparent',
          fontSize: '13px',
          padding: '1rem 1.15rem',
        }}
        codeTagProps={{ style: { fontFamily: '"JetBrains Mono", ui-monospace, monospace' } }}
      >
        {value}
      </SyntaxHighlighter>
    </div>
  )
}

export function MarkdownReport({ content, className, onCitationClick }) {
  const { isDark } = useTheme()
  const prepared = useMemo(() => linkCitations(content), [content])

  const handleAnchorClick = useCallback(
    (event, href) => {
      if (!href?.startsWith('#src-')) return
      event.preventDefault()

      const id = href.slice(1)
      const target = document.getElementById(id)
      if (!target) return

      target.scrollIntoView({ behavior: 'smooth', block: 'center' })
      target.classList.add('source-flash')
      window.setTimeout(() => target.classList.remove('source-flash'), 1700)
      onCitationClick?.(id.replace('src-', ''))
    },
    [onCitationClick],
  )

  const components = useMemo(
    () => ({
      code({ inline, className: codeClassName, children, ...props }) {
        const match = /language-(\w+)/.exec(codeClassName || '')
        const value = String(children).replace(/\n$/, '')

        if (inline || (!match && !value.includes('\n'))) {
          return (
            <code
              className="rounded-md bg-brand-500/12 px-1.5 py-0.5 font-mono text-[0.85em] text-brand-600 dark:text-brand-300"
              {...props}
            >
              {children}
            </code>
          )
        }

        return <CodeBlock language={match?.[1]} value={value} isDark={isDark} />
      },

      a({ href, children, ...props }) {
        const isCitation = href?.startsWith('#src-')
        const isExternal = /^https?:\/\//.test(href ?? '')

        return (
          <a
            href={href}
            onClick={(event) => handleAnchorClick(event, href)}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noreferrer noopener' : undefined}
            className={clsx(!isCitation && 'inline-flex items-baseline gap-0.5')}
            {...props}
          >
            {children}
            {isExternal && <ExternalLink className="h-3 w-3 shrink-0 self-center" aria-hidden="true" />}
          </a>
        )
      },

      table({ children, ...props }) {
        return (
          <div className="my-5 overflow-x-auto rounded-2xl border border-slate-900/10 dark:border-white/10">
            <table className="w-full border-collapse text-sm" {...props}>
              {children}
            </table>
          </div>
        )
      },

      th({ children, ...props }) {
        return (
          <th
            className="border-b border-slate-900/10 bg-slate-900/[0.03] px-4 py-2.5 text-left font-display text-[13px] font-semibold dark:border-white/10 dark:bg-white/[0.03]"
            {...props}
          >
            {children}
          </th>
        )
      },

      td({ children, ...props }) {
        return (
          <td className="border-b border-slate-900/5 px-4 py-2.5 align-top dark:border-white/5" {...props}>
            {children}
          </td>
        )
      },

      blockquote({ children, ...props }) {
        return (
          <blockquote
            className="my-5 rounded-r-xl border-l-[3px] border-brand-500/60 bg-brand-500/5 py-2 pl-4 pr-3 italic"
            {...props}
          >
            {children}
          </blockquote>
        )
      },

      h1: ({ children, ...props }) => (
        <h1 className="mb-4 mt-8 font-display text-2xl font-bold first:mt-0" {...props}>
          {children}
        </h1>
      ),
      h2: ({ children, ...props }) => (
        <h2 className="mb-3 mt-8 font-display text-xl font-bold first:mt-0" {...props}>
          {children}
        </h2>
      ),
      h3: ({ children, ...props }) => (
        <h3 className="mb-2 mt-6 font-display text-lg font-semibold first:mt-0" {...props}>
          {children}
        </h3>
      ),

      hr: (props) => (
        <hr className="my-8 border-0 border-t border-slate-900/10 dark:border-white/10" {...props} />
      ),
    }),
    [isDark, handleAnchorClick],
  )

  if (!content) return null

  return (
    <article
      className={clsx(
        'report prose prose-slate max-w-none dark:prose-invert',
        'prose-p:leading-[1.75] prose-li:leading-[1.7]',
        className,
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {prepared}
      </ReactMarkdown>
    </article>
  )
}

export default MarkdownReport
