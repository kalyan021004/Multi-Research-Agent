import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, ArrowDownToLine, CheckCircle2, Circle, Zap } from 'lucide-react'
import clsx from 'clsx'
import { agentColor, agentLabel } from '../services/normalize'
import { formatClock, humanize, truncate } from '../services/format'
import { TimelineSkeleton } from './Skeleton'
import EmptyState from './EmptyState'

function StepIcon({ step }) {
  if (step.isError || step.status === 'failed') {
    return <AlertCircle className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
  }
  if (step.status === 'completed' || step.isDone) {
    return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
  }
  return <Circle className="h-3.5 w-3.5 text-brand-500" aria-hidden="true" />
}

function TimelineStep({ step, isLast }) {
  const color = step.agent ? agentColor(step.agent) : '#8B5CF6'
  const label = step.agent ? agentLabel(step.agent) : null
  const heading = step.title || humanize(step.type) || 'Update'

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.32, ease: 'easeOut' }}
      className="relative flex gap-3.5 pb-5 last:pb-0"
    >
      {/* Spine */}
      {!isLast && (
        <span
          className="absolute left-[13px] top-7 h-[calc(100%-1.25rem)] w-px"
          style={{ background: `linear-gradient(180deg, ${color}55, transparent)` }}
          aria-hidden="true"
        />
      )}

      <span
        className="relative z-10 mt-0.5 flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-full border"
        style={{
          borderColor: `${color}55`,
          background: `${color}18`,
        }}
      >
        <StepIcon step={step} />
      </span>

      <div className="min-w-0 flex-1 pt-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {label && (
            <span
              className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
              style={{ background: `${color}1F`, color }}
            >
              {label}
            </span>
          )}
          <span className="font-display text-[13.5px] font-semibold text-slate-800 dark:text-slate-100">
            {heading}
          </span>
          {step.tokens !== undefined && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
              <Zap className="h-2.5 w-2.5" aria-hidden="true" />
              {step.tokens}
            </span>
          )}
          <span className="ml-auto shrink-0 font-mono text-[10px] text-slate-400">
            {formatClock(step.timestamp)}
          </span>
        </div>

        {step.detail && (
          <p className="mt-1.5 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
            {truncate(step.detail, 600)}
          </p>
        )}
      </div>
    </motion.li>
  )
}

/**
 * Renders every step received over SSE, newest at the bottom, auto-scrolling
 * while the user stays pinned to the end.
 */
export function ProgressTimeline({ steps, loading = false, isRunning = false, className }) {
  const scrollRef = useRef(null)
  const pinnedRef = useRef(true)

  // Only auto-scroll when the user has not scrolled away.
  const handleScroll = () => {
    const node = scrollRef.current
    if (!node) return
    const distanceFromBottom = node.scrollHeight - node.scrollTop - node.clientHeight
    pinnedRef.current = distanceFromBottom < 80
  }

  useEffect(() => {
    const node = scrollRef.current
    if (!node || !pinnedRef.current) return
    node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' })
  }, [steps.length])

  if (loading && steps.length === 0) {
    return <TimelineSkeleton />
  }

  if (steps.length === 0) {
    return (
      <EmptyState
        icon={ArrowDownToLine}
        title={isRunning ? 'Waiting for the first step' : 'No steps recorded'}
        description={
          isRunning
            ? 'The stream is open. Steps appear here the moment the Planner reports in.'
            : 'This run produced no progress events.'
        }
        className="py-12"
      />
    )
  }

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      className={clsx('max-h-[540px] overflow-y-auto pr-2', className)}
    >
      <ol className="relative">
        <AnimatePresence initial={false}>
          {steps.map((step, index) => (
            <TimelineStep key={step.id} step={step} isLast={index === steps.length - 1} />
          ))}
        </AnimatePresence>
      </ol>

      {isRunning && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center gap-2.5 pl-[13px] pt-1"
        >
          <span className="flex gap-1" aria-hidden="true">
            {[0, 1, 2].map((dot) => (
              <motion.span
                key={dot}
                className="h-1.5 w-1.5 rounded-full bg-brand-500"
                animate={{ opacity: [0.25, 1, 0.25] }}
                transition={{ duration: 1.2, repeat: Infinity, delay: dot * 0.18 }}
              />
            ))}
          </span>
          <span className="font-mono text-[11px] text-slate-400">listening for the next step</span>
        </motion.div>
      )}
    </div>
  )
}

export default ProgressTimeline
