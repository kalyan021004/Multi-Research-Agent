import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AlertTriangle, ArrowLeft, Clock, Layers, RefreshCw, Wrench, Zap } from 'lucide-react'
import { useTrace } from '../hooks/useTrace'
import { useResearchHistory } from '../hooks/useResearchHistory'
import { formatCompact, formatDuration, formatRelativeTime } from '../services/format'
import GlassCard from '../components/GlassCard'
import TraceViewer from '../components/TraceViewer'
import CopyButton from '../components/CopyButton'
import EmptyState from '../components/EmptyState'
import { TraceSkeleton } from '../components/Skeleton'

function SummaryTile({ icon: Icon, label, value, accent }) {
  return (
    <GlassCard className="p-4">
      <div className="flex items-center gap-2">
        <span
          className="flex h-7 w-7 items-center justify-center rounded-lg"
          style={{ background: `${accent}1F`, color: accent }}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span className="eyebrow">{label}</span>
      </div>
      <p className="mt-3 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
        {value}
      </p>
    </GlassCard>
  )
}

export function Trace() {
  const { runId } = useParams()
  const { getRunMeta } = useResearchHistory()
  const meta = getRunMeta(runId)

  // Keep refreshing while the run is still executing.
  const isLive = meta?.status === 'running' || meta?.status === 'queued'
  const { steps, summary, loading, error, fetchedAt, reload } = useTrace(runId, { live: isLive })

  return (
    <div className="px-5 pb-16 pt-8 sm:px-8">
      <header className="mx-auto max-w-6xl">
        <Link
          to={`/research/${runId}`}
          className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-500 transition-colors hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to the run
        </Link>

        <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
          <div className="min-w-0 flex-1">
            <p className="eyebrow mb-2">
              Trace · <span className="text-brand-500">{runId}</span>
            </p>
            <h1 className="text-balance font-display text-2xl font-bold leading-snug sm:text-[28px]">
              {meta?.question ?? 'Execution trace'}
            </h1>
            <p className="mt-2 text-[13.5px] text-slate-500 dark:text-slate-400">
              Every internal step the pipeline recorded, in order.
              {fetchedAt && (
                <span className="ml-1.5 font-mono text-[11px] text-slate-400">
                  read {formatRelativeTime(fetchedAt)}
                </span>
              )}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {steps.length > 0 && (
              <CopyButton
                value={JSON.stringify(steps.map((step) => step.raw), null, 2)}
                label="Copy JSON"
                notify
                className="border border-slate-900/10 dark:border-white/10"
              />
            )}
            <button type="button" onClick={() => reload()} className="btn-outline px-3 py-2 text-xs">
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>
        </div>
      </header>

      {steps.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mx-auto mt-7 grid max-w-6xl grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <SummaryTile icon={Layers} label="Steps" value={summary.steps} accent="#2563EB" />
          <SummaryTile
            icon={Zap}
            label="Tokens"
            value={summary.tokens > 0 ? formatCompact(summary.tokens) : '—'}
            accent="#6366F1"
          />
          <SummaryTile
            icon={Clock}
            label="Total time"
            value={summary.duration > 0 ? formatDuration(summary.duration) : '—'}
            accent="#8B5CF6"
          />
          <SummaryTile icon={Wrench} label="Tool calls" value={summary.toolCalls} accent="#C026D3" />
        </motion.section>
      )}

      <section className="mx-auto mt-8 max-w-6xl">
        {error ? (
          <GlassCard className="p-6">
            <div className="flex flex-wrap items-center gap-3">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" aria-hidden="true" />
              <p className="min-w-0 flex-1 text-[13.5px] text-rose-600 dark:text-rose-300">{error}</p>
              <button type="button" onClick={() => reload()} className="btn-outline px-3 py-1.5 text-xs">
                Try again
              </button>
            </div>
          </GlassCard>
        ) : loading && steps.length === 0 ? (
          <TraceSkeleton />
        ) : steps.length === 0 ? (
          <GlassCard className="p-6">
            <EmptyState
              icon={Layers}
              title="Nothing traced yet"
              description="The backend has not recorded any steps for this run. If it is still executing, this view refreshes on its own."
              action={
                <Link to={`/research/${runId}`} className="btn-outline">
                  Watch the run instead
                </Link>
              }
            />
          </GlassCard>
        ) : (
          <TraceViewer steps={steps} />
        )}
      </section>
    </div>
  )
}

export default Trace
