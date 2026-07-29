import { motion } from 'framer-motion'
import { Check, ClipboardList, FileText, Search, ShieldCheck, X } from 'lucide-react'
import clsx from 'clsx'
import { AGENTS } from '../services/normalize'
import { Spinner } from './Skeleton'

const ICONS = {
  planner: ClipboardList,
  researcher: Search,
  supervisor: ShieldCheck,
  writer: FileText,
}

function AgentNode({ agent, state, index }) {
  const Icon = ICONS[agent.key]
  const isActive = state === 'active'
  const isComplete = state === 'complete'
  const isFailed = state === 'failed'

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4 }}
      className="relative z-10 flex flex-1 items-center gap-3 md:flex-col md:items-center md:gap-2.5 md:text-center"
    >
      <span className="relative flex h-11 w-11 shrink-0 items-center justify-center">
        {/* Expanding ring while the agent holds the baton */}
        {isActive && (
          <span
            className="absolute inset-0 rounded-2xl animate-pulse-ring"
            style={{ background: agent.color, opacity: 0.35 }}
            aria-hidden="true"
          />
        )}

        <motion.span
          animate={{ scale: isActive ? 1.06 : 1 }}
          transition={{ type: 'spring', stiffness: 340, damping: 22 }}
          className={clsx(
            'relative flex h-11 w-11 items-center justify-center rounded-2xl border transition-colors duration-500',
            isFailed && 'border-rose-500/50 bg-rose-500/15',
            !isFailed && (isActive || isComplete)
              ? 'border-transparent text-white'
              : 'border-slate-900/10 bg-white/50 text-slate-400 dark:border-white/10 dark:bg-white/5 dark:text-slate-500',
          )}
          style={
            !isFailed && (isActive || isComplete)
              ? {
                  background: agent.color,
                  boxShadow: `0 8px 26px -8px ${agent.color}`,
                }
              : undefined
          }
        >
          {isFailed ? (
            <X className="h-[18px] w-[18px] text-rose-500" aria-hidden="true" />
          ) : isComplete ? (
            <Check className="h-[18px] w-[18px]" aria-hidden="true" />
          ) : isActive ? (
            <Spinner size={18} className="text-white" />
          ) : (
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          )}
        </motion.span>
      </span>

      <div className="min-w-0">
        <p
          className={clsx(
            'font-display text-sm font-semibold transition-colors',
            isActive || isComplete
              ? 'text-slate-900 dark:text-white'
              : 'text-slate-500 dark:text-slate-400',
          )}
        >
          {agent.label}
        </p>
        <p className="mt-0.5 hidden text-[11px] leading-tight text-slate-400 md:block">
          {isActive ? 'Working…' : isComplete ? 'Done' : isFailed ? 'Failed' : agent.role}
        </p>
        <p className="text-[11px] leading-tight text-slate-400 md:hidden">
          {isActive ? 'Working…' : isComplete ? 'Done' : isFailed ? 'Failed' : 'Waiting'}
        </p>
      </div>
    </motion.div>
  )
}

/**
 * Signature element: the four agents are the four stops of the brand gradient,
 * joined by one thread that fills as the baton is passed along.
 */
export function AgentPipeline({ agentStates, className }) {
  const completedCount = AGENTS.filter((agent) => agentStates[agent.key] === 'complete').length
  const activeIndex = AGENTS.findIndex((agent) => agentStates[agent.key] === 'active')

  // Fill reaches the active node, or the last completed one.
  const reached = activeIndex >= 0 ? activeIndex : Math.max(completedCount - 1, 0)
  const progress = AGENTS.length > 1 ? (reached / (AGENTS.length - 1)) * 100 : 0

  return (
    <div className={clsx('relative', className)}>
      {/* Horizontal thread (desktop) */}
      <div className="pointer-events-none absolute inset-x-[12%] top-[22px] hidden h-0.5 md:block">
        <div className="h-full w-full rounded-full bg-slate-300/50 dark:bg-white/10" />
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-relay-thread"
          style={{ backgroundImage: 'linear-gradient(90deg,#2563EB,#6366F1,#8B5CF6,#C026D3)' }}
          initial={{ width: '0%' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.7, ease: 'easeInOut' }}
        />
      </div>

      {/* Vertical thread (mobile) */}
      <div className="pointer-events-none absolute bottom-8 left-[21px] top-8 w-0.5 md:hidden">
        <div className="h-full w-full rounded-full bg-slate-300/50 dark:bg-white/10" />
        <motion.div
          className="absolute inset-x-0 top-0 rounded-full"
          style={{ backgroundImage: 'linear-gradient(180deg,#2563EB,#6366F1,#8B5CF6,#C026D3)' }}
          initial={{ height: '0%' }}
          animate={{ height: `${progress}%` }}
          transition={{ duration: 0.7, ease: 'easeInOut' }}
        />
      </div>

      <ol
        className="relative flex flex-col gap-6 md:flex-row md:gap-3"
        aria-label="Agent pipeline progress"
      >
        {AGENTS.map((agent, index) => (
          <li key={agent.key} className="flex md:flex-1">
            <AgentNode agent={agent} state={agentStates[agent.key] ?? 'pending'} index={index} />
          </li>
        ))}
      </ol>
    </div>
  )
}

export default AgentPipeline
