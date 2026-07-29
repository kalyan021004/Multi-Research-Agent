import { motion } from 'framer-motion'
import clsx from 'clsx'

/** Empty screens are an invitation to act, so an action is always offered. */
export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={clsx('flex flex-col items-center px-6 py-16 text-center', className)}
    >
      {Icon && (
        <span className="relative mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gradient-soft">
          <span className="absolute inset-0 rounded-2xl border border-brand-500/20" />
          <Icon className="h-6 w-6 text-brand-500" aria-hidden="true" />
        </span>
      )}
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      {description && (
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </motion.div>
  )
}

export default EmptyState
