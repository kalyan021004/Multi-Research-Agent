import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Braces, ChevronRight, Cpu, ListTree, Terminal, Wrench, Zap } from 'lucide-react'
import clsx from 'clsx'
import { AGENTS, agentColor, agentLabel } from '../services/normalize'
import { formatClock, formatShortDuration, humanize, stringify } from '../services/format'
import GlassCard from './GlassCard'
import CopyButton from './CopyButton'
import EmptyState from './EmptyState'

function Payload({ label, value, icon: Icon, tone = 'default' }) {
  if (value === undefined || value === null || value === '') return null
  const text = stringify(value)

  return (
    <div className="mt-3">
      <div className="mb-1.5 flex items-center gap-1.5">
        <Icon className="h-3 w-3 text-slate-400" aria-hidden="true" />
        <span className="eyebrow">{label}</span>
        <CopyButton value={text} iconOnly className="ml-auto px-1.5 py-1" />
      </div>
      <pre
        className={clsx(
          'max-h-72 overflow-auto rounded-xl border p-3 font-mono text-[11.5px] leading-relaxed',
          tone === 'error'
            ? 'border-rose-500/25 bg-rose-500/[0.06] text-rose-600 dark:text-rose-300'
            : 'border-slate-900/10 bg-slate-900/[0.03] text-slate-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300',
        )}
      >
        <code className="whitespace-pre-wrap break-words">{text}</code>
      </pre>
    </div>
  )
}

function TraceStep({ step, index, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen)
  const color = step.agent ? agentColor(step.agent) : '#8B5CF6'
  const label = step.agent ? agentLabel(step.agent) : step.agentRaw
  const duration = formatShortDuration(step.duration)

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.025, 0.35), duration: 0.3 }}
    >
      <GlassCard className="overflow-hidden">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          className="flex w-full items-center gap-3 p-4 text-left"
        >
          <span className="font-mono text-[11px] tabular-nums text-slate-400">
            {String(step.index).padStart(2, '0')}
          </span>

          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
            style={{ background: `${color}1F`, color }}
          >
            {step.tool ? (
              <Wrench className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Cpu className="h-4 w-4" aria-hidden="true" />
            )}
          </span>

          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {label && (
                <span
                  className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                  style={{ background: `${color}1F`, color }}
                >
                  {label}
                </span>
              )}
              <span className="font-display text-[13.5px] font-semibold text-slate-800 dark:text-slate-100">
                {humanize(step.label)}
              </span>
              {step.tool && (
                <span className="font-mono text-[11px] text-slate-400">{step.tool}</span>
              )}
            </span>

            {!open && step.thought && (
              <span className="mt-1 line-clamp-1 block text-[12.5px] text-slate-500 dark:text-slate-400">
                {stringify(step.thought).slice(0, 180)}
              </span>
            )}
          </span>

          <span className="hidden shrink-0 items-center gap-3 sm:flex">
            {step.tokens !== undefined && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                <Zap className="h-3 w-3" aria-hidden="true" />
                {step.tokens}
              </span>
            )}
            {duration && <span className="font-mono text-[11px] text-slate-400">{duration}</span>}
            {step.timestamp && (
              <span className="font-mono text-[11px] text-slate-400">
                {formatClock(step.timestamp)}
              </span>
            )}
          </span>

          <ChevronRight
            className={clsx(
              'h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200',
              open && 'rotate-90',
            )}
            aria-hidden="true"
          />
        </button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <div className="border-t border-slate-900/5 px-4 pb-4 pt-1 dark:border-white/5">
                <Payload label="Reasoning" value={step.thought} icon={Terminal} />
                <Payload label="Input" value={step.input} icon={ChevronRight} />
                <Payload label="Output" value={step.output} icon={ListTree} />
                <Payload label="Error" value={step.error} icon={Terminal} tone="error" />
                <Payload label="Raw entry" value={step.raw} icon={Braces} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>
    </motion.li>
  )
}

/** Full internal execution trace, filterable by agent. */
export function TraceViewer({ steps, expandFirst = true }) {
  const [filter, setFilter] = useState('all')

  const available = useMemo(() => {
    const present = new Set(steps.map((step) => step.agent).filter(Boolean))
    return AGENTS.filter((agent) => present.has(agent.key))
  }, [steps])

  const visible = useMemo(
    () => (filter === 'all' ? steps : steps.filter((step) => step.agent === filter)),
    [steps, filter],
  )

  if (steps.length === 0) {
    return (
      <EmptyState
        icon={ListTree}
        title="No trace entries"
        description="The backend returned an empty trace for this run."
      />
    )
  }

  return (
    <div>
      {available.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={clsx(
              'rounded-xl px-3 py-1.5 text-xs font-semibold transition-all',
              filter === 'all'
                ? 'bg-brand-gradient text-white shadow-glow-sm'
                : 'glass text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
            )}
          >
            All steps
            <span className="ml-1.5 font-mono text-[10px] opacity-70">{steps.length}</span>
          </button>

          {available.map((agent) => {
            const count = steps.filter((step) => step.agent === agent.key).length
            const isActive = filter === agent.key
            return (
              <button
                key={agent.key}
                type="button"
                onClick={() => setFilter(agent.key)}
                className={clsx(
                  'rounded-xl px-3 py-1.5 text-xs font-semibold transition-all',
                  isActive ? 'text-white shadow-glow-sm' : 'glass hover:opacity-100',
                )}
                style={
                  isActive
                    ? { background: agent.color }
                    : { color: agent.color }
                }
              >
                {agent.label}
                <span className="ml-1.5 font-mono text-[10px] opacity-70">{count}</span>
              </button>
            )
          })}
        </div>
      )}

      <ul className="space-y-2.5">
        <AnimatePresence initial={false}>
          {visible.map((step, index) => (
            <TraceStep
              key={step.id}
              step={step}
              index={index}
              defaultOpen={expandFirst && index === 0}
            />
          ))}
        </AnimatePresence>
      </ul>
    </div>
  )
}

export default TraceViewer
