import { motion } from 'framer-motion'
import { ExternalLink, FileText, Link2 } from 'lucide-react'
import clsx from 'clsx'
import { agentColor, agentLabel } from '../services/normalize'
import { faviconFor, hostnameOf, truncate } from '../services/format'

/**
 * One source, addressable by `#src-{index}` so citation markers in the report
 * can scroll straight to it.
 */
export function CitationCard({ source, index }) {
  const host = source.url ? hostnameOf(source.url) : null
  const favicon = source.url ? faviconFor(source.url) : null
  const label = source.agent ? agentLabel(source.agent) : null
  const color = source.agent ? agentColor(source.agent) : '#8B5CF6'

  const Container = source.url ? 'a' : 'div'
  const linkProps = source.url
    ? { href: source.url, target: '_blank', rel: 'noreferrer noopener' }
    : {}

  return (
    <motion.li
      id={`src-${source.index ?? index + 1}`}
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.04, 0.4), duration: 0.34 }}
      className="scroll-mt-24 rounded-2xl"
    >
      <Container
        {...linkProps}
        className={clsx(
          'glass glass-sheen group flex h-full flex-col rounded-2xl p-4 transition-all duration-200',
          source.url && 'hover:-translate-y-0.5 hover:shadow-glow-sm',
        )}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand-gradient font-mono text-[11px] font-bold text-white">
            {source.index ?? index + 1}
          </span>

          {favicon ? (
            <img
              src={favicon}
              alt=""
              width={16}
              height={16}
              loading="lazy"
              className="h-4 w-4 shrink-0 rounded-sm"
              onError={(event) => {
                event.currentTarget.style.display = 'none'
              }}
            />
          ) : (
            <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          )}

          <span className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {host ?? 'document'}
          </span>

          {source.url && (
            <ExternalLink
              className="ml-auto h-3.5 w-3.5 shrink-0 text-slate-400 transition-colors group-hover:text-brand-500"
              aria-hidden="true"
            />
          )}
        </div>

        <p className="mt-2.5 line-clamp-2 font-display text-[13.5px] font-semibold leading-snug text-slate-800 dark:text-slate-100">
          {source.title}
        </p>

        {source.snippet && (
          <p className="mt-1.5 line-clamp-3 text-[12.5px] leading-relaxed text-slate-500 dark:text-slate-400">
            {truncate(source.snippet, 220)}
          </p>
        )}

        {(label || source.score !== undefined) && (
          <div className="mt-3 flex items-center gap-2">
            {label && (
              <span
                className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                style={{ background: `${color}1F`, color }}
              >
                {label}
              </span>
            )}
            {source.score !== undefined && (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                <Link2 className="h-2.5 w-2.5" aria-hidden="true" />
                {Number(source.score).toFixed(2)}
              </span>
            )}
          </div>
        )}
      </Container>
    </motion.li>
  )
}

export default CitationCard
