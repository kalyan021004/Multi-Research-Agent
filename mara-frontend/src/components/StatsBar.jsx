import { motion } from 'framer-motion'
import { Clock, FileSearch, Radio, Zap } from 'lucide-react'
import clsx from 'clsx'
import GlassCard from './GlassCard'
import StatusBadge from './StatusBadge'
import { formatCompact, formatDuration } from '../services/format'

const CONNECTION_COPY = {
  idle: 'Not connected',
  connecting: 'Connecting…',
  open: 'Live stream',
  polling: 'Polling backend',
  closed: 'Stream closed',
}

function StatCard({ icon: Icon, label, value, hint, accent, index, mono = true }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.35 }}
    >
      <GlassCard className="h-full p-4">
        <div className="flex items-center gap-2">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg"
            style={{ background: `${accent}1F`, color: accent }}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="eyebrow">{label}</span>
        </div>

        <p
          className={clsx(
            'mt-3 text-2xl font-semibold tabular-nums text-slate-900 dark:text-white',
            mono ? 'font-mono' : 'font-display',
          )}
        >
          {value}
        </p>

        {hint && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
      </GlassCard>
    </motion.div>
  )
}

/** The four run metrics, always visible while a run is in flight. */
export function StatsBar({ status, connection, tokens, elapsed, findings, stepCount, className }) {
  return (
    <div className={clsx('grid grid-cols-2 gap-3 lg:grid-cols-4', className)}>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <GlassCard className="h-full p-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-500/12 text-brand-500">
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="eyebrow">Status</span>
          </div>
          <div className="mt-3">
            <StatusBadge status={status} />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400">
            {CONNECTION_COPY[connection] ?? CONNECTION_COPY.idle}
          </p>
        </GlassCard>
      </motion.div>

      <StatCard
        index={1}
        icon={Zap}
        label="Tokens used"
        value={tokens > 0 ? formatCompact(tokens) : '—'}
        hint={tokens > 0 ? `${tokens.toLocaleString()} total` : 'Reported by the backend'}
        accent="#6366F1"
      />

      <StatCard
        index={2}
        icon={Clock}
        label="Elapsed"
        value={formatDuration(elapsed)}
        hint={`${stepCount} step${stepCount === 1 ? '' : 's'} received`}
        accent="#8B5CF6"
      />

      <StatCard
        index={3}
        icon={FileSearch}
        label="Findings"
        value={findings > 0 ? String(findings) : '—'}
        hint={findings > 0 ? 'Sources and evidence gathered' : 'None reported yet'}
        accent="#C026D3"
      />
    </div>
  )
}

export default StatsBar
