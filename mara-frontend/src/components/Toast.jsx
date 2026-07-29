import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import clsx from 'clsx'
import { useToast } from '../hooks/useToast'

const VARIANTS = {
  success: {
    Icon: CheckCircle2,
    accent: 'text-emerald-500',
    bar: 'from-emerald-400 to-teal-500',
  },
  error: {
    Icon: XCircle,
    accent: 'text-rose-500',
    bar: 'from-rose-500 to-red-500',
  },
  warning: {
    Icon: AlertTriangle,
    accent: 'text-amber-500',
    bar: 'from-amber-400 to-orange-500',
  },
  info: {
    Icon: Info,
    accent: 'text-brand-500',
    bar: 'from-brand-500 to-fuchsia-500',
  },
}

function ToastItem({ toast, onDismiss }) {
  const { Icon, accent, bar } = VARIANTS[toast.variant] ?? VARIANTS.info

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 24, scale: 0.95, transition: { duration: 0.18 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className="glass glass-sheen pointer-events-auto relative w-full overflow-hidden rounded-2xl p-3.5 pr-10 sm:w-[360px]"
    >
      <span className={clsx('absolute inset-y-0 left-0 w-1 bg-gradient-to-b', bar)} />

      <div className="flex gap-3 pl-1.5">
        <Icon className={clsx('mt-0.5 h-[18px] w-[18px] shrink-0', accent)} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            {toast.title}
          </p>
          {toast.description && (
            <p className="mt-1 break-words text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
              {toast.description}
            </p>
          )}
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action.onClick?.()
                onDismiss(toast.id)
              }}
              className="mt-2 text-[13px] font-semibold text-brand-600 transition-colors hover:text-brand-500 dark:text-brand-300"
            >
              {toast.action.label}
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="absolute right-2.5 top-2.5 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-900/5 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </motion.li>
  )
}

export function ToastViewport() {
  const { toasts, dismiss } = useToast()

  return (
    <ul
      role="region"
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-3 bottom-3 z-[100] flex flex-col items-center gap-2.5 safe-bottom sm:inset-x-auto sm:bottom-6 sm:right-6 sm:items-end"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </AnimatePresence>
    </ul>
  )
}

export default ToastViewport
