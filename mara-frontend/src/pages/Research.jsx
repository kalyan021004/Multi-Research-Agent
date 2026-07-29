import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Activity,
  Download,
  FileText,
  Library,
  ListTree,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import clsx from 'clsx'
import { describeError, startResearch } from '../services/api'
import { useResearchStream } from '../hooks/useResearchStream'
import { useElapsedTime } from '../hooks/useElapsedTime'
import { useResearchHistory } from '../hooks/useResearchHistory'
import { useToast } from '../hooks/useToast'
import GlassCard from '../components/GlassCard'
import ResearchInput from '../components/ResearchInput'
import AgentPipeline from '../components/AgentPipeline'
import ProgressTimeline from '../components/ProgressTimeline'
import StatsBar from '../components/StatsBar'
import MarkdownReport from '../components/MarkdownReport'
import SourceList from '../components/SourceList'
import CopyButton from '../components/CopyButton'
import EmptyState from '../components/EmptyState'
import { ReportSkeleton } from '../components/Skeleton'

const TABS = [
  { key: 'report', label: 'Report', Icon: FileText },
  { key: 'progress', label: 'Progress', Icon: Activity },
  { key: 'sources', label: 'Sources', Icon: Library },
]

/* -------------------------------------------------------------------------- */
/* Launcher (no run selected)                                                 */
/* -------------------------------------------------------------------------- */

function Launcher() {
  const [question, setQuestion] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()
  const { addRun } = useResearchHistory()
  const { error: toastError } = useToast()

  const handleSubmit = async (value) => {
    setSubmitting(true)
    try {
      const { run_id: runId } = await startResearch(value)
      addRun({ runId, question: value, status: 'running' })
      navigate(`/research/${runId}`)
    } catch (requestError) {
      toastError('Could not start the run', describeError(requestError))
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <p className="eyebrow mb-3 flex items-center gap-1.5">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          New run
        </p>
        <h1 className="font-display text-3xl font-bold sm:text-4xl">What should the relay look into?</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-slate-500 dark:text-slate-400">
          The Planner reads your question first, so scope and constraints help.
          Name the timeframe, the region, or the comparison you care about.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12, duration: 0.5 }}
        className="mt-8"
      >
        <ResearchInput
          value={question}
          onChange={setQuestion}
          onSubmit={handleSubmit}
          loading={submitting}
          autoFocus
        />
      </motion.div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Live run                                                                   */
/* -------------------------------------------------------------------------- */

function RunView({ runId }) {
  const [tab, setTab] = useState('report')
  const { getRunMeta, updateRun } = useResearchHistory()
  const { success, error: toastError, info } = useToast()

  const run = useResearchStream(runId)
  const {
    status,
    steps,
    report,
    sources,
    tokens,
    findings,
    error,
    agentStates,
    connection,
    isRunning,
    isComplete,
    isFailed,
    hydrated,
    startedAt,
    finishedAt,
    refresh,
    retryStream,
  } = run

  const meta = getRunMeta(runId)
  const question = run.question ?? meta?.question ?? null
  const elapsed = useElapsedTime(isRunning, startedAt, finishedAt)

  // Move to the report as soon as one exists.
  useEffect(() => {
    if (report && tab === 'progress') setTab('report')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(report)])

  // Show progress first while nothing is written yet.
  useEffect(() => {
    if (!report && isRunning) setTab('progress')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the sidebar entry in step with the live status.
  useEffect(() => {
    if (!hydrated) return
    updateRun(runId, { status, question: question ?? meta?.question })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, hydrated, runId, question])

  // Announce terminal states once.
  useEffect(() => {
    if (isComplete) success('Research complete', 'The final report is ready.')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isComplete])

  useEffect(() => {
    if (isFailed) toastError('Run failed', error || 'The backend reported a failure.')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFailed])

  useEffect(() => {
    if (connection === 'polling') {
      info('Stream unavailable', 'Falling back to polling the run status.')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connection])

  const handleDownload = useCallback(() => {
    if (!report) return
    const blob = new Blob([report], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `research-${runId}.md`
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    URL.revokeObjectURL(url)
    success('Report downloaded', `Saved as research-${runId}.md`)
  }, [report, runId, success])

  const tabCounts = useMemo(
    () => ({ report: null, progress: steps.length, sources: sources.length }),
    [steps.length, sources.length],
  )

  return (
    <div className="px-5 pb-16 pt-8 sm:px-8">
      {/* ------------------------------------------------------------ header */}
      <header className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
          <div className="min-w-0 flex-1">
            <p className="eyebrow mb-2">
              Run <span className="text-brand-500">{runId}</span>
            </p>
            <h1 className="text-balance font-display text-2xl font-bold leading-snug sm:text-[28px]">
              {question ?? 'Research run'}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={refresh}
              className="btn-outline px-3 py-2 text-xs"
              aria-label="Refresh this run from the backend"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <Link to={`/trace/${runId}`} className="btn-outline px-3 py-2 text-xs">
              <ListTree className="h-3.5 w-3.5" />
              Trace
            </Link>
          </div>
        </div>
      </header>

      {/* ------------------------------------------------------------- stats */}
      <section className="mx-auto mt-7 max-w-6xl">
        <StatsBar
          status={status}
          connection={connection}
          tokens={tokens}
          elapsed={elapsed}
          findings={findings}
          stepCount={steps.length}
        />
      </section>

      {/* ------------------------------------------------------------- relay */}
      <section className="mx-auto mt-4 max-w-6xl">
        <GlassCard className="p-6 sm:p-7">
          <AgentPipeline agentStates={agentStates} />
        </GlassCard>
      </section>

      {/* ------------------------------------------------------------- error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mx-auto mt-4 max-w-6xl overflow-hidden"
          >
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-rose-500/25 bg-rose-500/[0.07] px-4 py-3">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" aria-hidden="true" />
              <p className="min-w-0 flex-1 text-[13px] text-rose-600 dark:text-rose-300">{error}</p>
              <button type="button" onClick={retryStream} className="btn-outline px-3 py-1.5 text-xs">
                Reconnect
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* -------------------------------------------------------------- tabs */}
      <section className="mx-auto mt-8 max-w-6xl">
        <div
          role="tablist"
          aria-label="Run views"
          className="glass mb-5 inline-flex flex-wrap gap-1 rounded-2xl p-1.5"
        >
          {TABS.map(({ key, label, Icon }) => (
            <button
              key={key}
              role="tab"
              type="button"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={clsx(
                'relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-colors',
                tab === key
                  ? 'text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
              )}
            >
              {tab === key && (
                <motion.span
                  layoutId="run-tab"
                  transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                  className="absolute inset-0 rounded-xl bg-brand-gradient shadow-glow-sm"
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
                {tabCounts[key] > 0 && (
                  <span className="font-mono text-[10px] opacity-70">{tabCounts[key]}</span>
                )}
              </span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            {/* ---------------------------------------------------- report */}
            {tab === 'report' && (
              <GlassCard className="p-6 sm:p-9">
                {report ? (
                  <>
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/5 pb-5 dark:border-white/5">
                      <h2 className="font-display text-lg font-semibold">Final report</h2>
                      <div className="flex items-center gap-1">
                        <CopyButton value={report} label="Copy markdown" notify />
                        <button
                          type="button"
                          onClick={handleDownload}
                          className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-900/5 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          Download
                        </button>
                      </div>
                    </div>

                    <MarkdownReport content={report} onCitationClick={() => setTab('report')} />

                    {sources.length > 0 && (
                      <div className="mt-10 border-t border-slate-900/5 pt-8 dark:border-white/5">
                        <SourceList
                          sources={sources}
                          title="References"
                          description="Cited above by number"
                        />
                      </div>
                    )}
                  </>
                ) : isRunning ? (
                  <div>
                    <p className="eyebrow mb-5">The Writer has not filed yet</p>
                    <ReportSkeleton />
                  </div>
                ) : (
                  <EmptyState
                    icon={FileText}
                    title="No report returned"
                    description="This run finished without a report body. The trace may show where it stopped."
                    action={
                      <Link to={`/trace/${runId}`} className="btn-outline">
                        <ListTree className="h-4 w-4" />
                        Open the trace
                      </Link>
                    }
                  />
                )}
              </GlassCard>
            )}

            {/* -------------------------------------------------- progress */}
            {tab === 'progress' && (
              <GlassCard className="p-6 sm:p-7">
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold">Live progress</h2>
                  <span className="font-mono text-[11px] text-slate-400">
                    {steps.length} step{steps.length === 1 ? '' : 's'}
                  </span>
                </div>
                <ProgressTimeline steps={steps} loading={!hydrated} isRunning={isRunning} />
              </GlassCard>
            )}

            {/* --------------------------------------------------- sources */}
            {tab === 'sources' && (
              <GlassCard className="p-6 sm:p-7">
                <SourceList sources={sources} loading={isRunning && sources.length === 0} />
              </GlassCard>
            )}
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
  )
}

/* -------------------------------------------------------------------------- */

export function Research() {
  const { runId } = useParams()
  return runId ? <RunView key={runId} runId={runId} /> : <Launcher />
}

export default Research
