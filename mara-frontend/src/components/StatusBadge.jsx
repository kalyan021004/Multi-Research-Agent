import clsx from 'clsx'
import { CheckCircle2, CircleDashed, Loader2, OctagonX, XCircle } from 'lucide-react'

const STYLES = {
  idle: {
    label: 'Idle',
    Icon: CircleDashed,
    className: 'bg-slate-500/10 text-slate-500 dark:text-slate-400',
  },
  queued: {
    label: 'Queued',
    Icon: CircleDashed,
    className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  running: {
    label: 'Running',
    Icon: Loader2,
    className: 'bg-brand-500/12 text-brand-600 dark:text-brand-300',
    spin: true,
  },
  completed: {
    label: 'Completed',
    Icon: CheckCircle2,
    className: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
  },
  failed: {
    label: 'Failed',
    Icon: XCircle,
    className: 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
  },
  cancelled: {
    label: 'Cancelled',
    Icon: OctagonX,
    className: 'bg-slate-500/12 text-slate-600 dark:text-slate-400',
  },
}

export function StatusBadge({ status = 'idle', size = 'md', className }) {
  const config = STYLES[status] ?? STYLES.idle
  const { Icon } = config

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full font-semibold',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        config.className,
        className,
      )}
    >
      <Icon
        className={clsx(size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5', config.spin && 'animate-spin')}
        aria-hidden="true"
      />
      {config.label}
    </span>
  )
}

export default StatusBadge
