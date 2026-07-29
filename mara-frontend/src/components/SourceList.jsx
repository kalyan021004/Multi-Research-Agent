import { AnimatePresence } from 'framer-motion'
import { Library } from 'lucide-react'
import CitationCard from './CitationCard'
import { SourceSkeleton } from './Skeleton'
import EmptyState from './EmptyState'

/** Grid of citation cards backing the report. */
export function SourceList({ sources, loading = false, title = 'Sources', description }) {
  if (loading && sources.length === 0) return <SourceSkeleton />

  if (sources.length === 0) {
    return (
      <EmptyState
        icon={Library}
        title="No sources returned"
        description="This run did not report structured sources, and none were found in the report text."
        className="py-10"
      />
    )
  }

  return (
    <section aria-label={title}>
      <div className="mb-3.5 flex items-baseline gap-2.5">
        <h3 className="font-display text-base font-semibold">{title}</h3>
        <span className="font-mono text-[11px] text-slate-400">{sources.length}</span>
        {description && (
          <p className="ml-auto text-[12px] text-slate-400">{description}</p>
        )}
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence initial={false}>
          {sources.map((source, index) => (
            <CitationCard key={source.url ?? `${source.title}-${index}`} source={source} index={index} />
          ))}
        </AnimatePresence>
      </ul>
    </section>
  )
}

export default SourceList
