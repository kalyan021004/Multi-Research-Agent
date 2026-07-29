import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { History, ListTree, Plus, Trash2, X } from 'lucide-react'
import clsx from 'clsx'
import { useResearchHistory } from '../hooks/useResearchHistory'
import { formatRelativeTime, truncate } from '../services/format'
import StatusBadge from './StatusBadge'
import EmptyState from './EmptyState'

function RunItem({ run, isActive, onRemove, onNavigate }) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.22 }}
      className="group relative"
    >
      <Link
        to={`/research/${run.runId}`}
        onClick={onNavigate}
        className={clsx(
          'block rounded-2xl border px-3.5 py-3 pr-9 transition-all duration-200',
          isActive
            ? 'border-brand-500/40 bg-brand-500/10'
            : 'border-transparent hover:border-slate-900/10 hover:bg-slate-900/[0.04] dark:hover:border-white/10 dark:hover:bg-white/[0.05]',
        )}
      >
        <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-slate-800 dark:text-slate-200">
          {truncate(run.question || 'Untitled research', 110)}
        </p>
        <div className="mt-2 flex items-center gap-2">
          <StatusBadge status={run.status} size="sm" />
          <span className="font-mono text-[10px] text-slate-400">
            {formatRelativeTime(run.createdAt)}
          </span>
        </div>
      </Link>

      <div className="absolute right-2 top-2.5 flex flex-col gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
        <Link
          to={`/trace/${run.runId}`}
          onClick={onNavigate}
          aria-label="Open the trace for this run"
          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-900/10 hover:text-slate-800 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <ListTree className="h-3.5 w-3.5" />
        </Link>
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault()
            onRemove(run.runId)
          }}
          aria-label="Remove this run from the list"
          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-500"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.li>
  )
}

function SidebarBody({ onNavigate }) {
  const { runs, removeRun, clearRuns } = useResearchHistory()
  const location = useLocation()
  const navigate = useNavigate()

  const handleRemove = (runId) => {
    removeRun(runId)
    if (location.pathname.includes(runId)) navigate('/research')
  }

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-3 pt-5">
        <button
          type="button"
          onClick={() => {
            navigate('/research')
            onNavigate?.()
          }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-900/15 py-3 text-sm font-semibold text-slate-600 transition-all hover:border-brand-500/50 hover:bg-brand-500/5 hover:text-brand-600 dark:border-white/15 dark:text-slate-300 dark:hover:border-brand-400/50 dark:hover:text-brand-300"
        >
          <Plus className="h-4 w-4" />
          New research
        </button>
      </div>

      <div className="flex items-center justify-between px-5 pb-2 pt-2">
        <span className="eyebrow flex items-center gap-1.5">
          <History className="h-3 w-3" />
          Your runs
        </span>
        {runs.length > 0 && (
          <button
            type="button"
            onClick={clearRuns}
            className="text-[11px] font-semibold text-slate-400 transition-colors hover:text-rose-500"
          >
            Clear
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">
        {runs.length === 0 ? (
          <EmptyState
            icon={History}
            title="No runs yet"
            description="Runs you start are listed here so you can return to a report or its trace."
            className="py-10"
          />
        ) : (
          <ul className="space-y-1.5">
            <AnimatePresence initial={false}>
              {runs.map((run) => (
                <RunItem
                  key={run.runId}
                  run={run}
                  isActive={location.pathname.includes(run.runId)}
                  onRemove={handleRemove}
                  onNavigate={onNavigate}
                />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>

      <p className="border-t border-slate-900/5 px-5 py-3 text-[11px] leading-relaxed text-slate-400 dark:border-white/5">
        This list is stored in your browser. Reports and traces are always read
        from the backend.
      </p>
    </div>
  )
}

export function Sidebar({ open, onClose }) {
  return (
    <>
      {/* Persistent rail on large screens */}
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-[290px] shrink-0 border-r border-slate-900/5 lg:block dark:border-white/5">
        <SidebarBody />
      </aside>

      {/* Drawer on small screens */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm lg:hidden"
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              className="glass-strong fixed inset-y-0 left-0 z-50 w-[85vw] max-w-[320px] lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Run history"
            >
              <div className="flex items-center justify-between px-5 pt-5">
                <span className="font-display font-semibold">Runs</span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close run history"
                  className="btn-ghost px-2 py-2"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
              <div className="h-[calc(100%-3.5rem)]">
                <SidebarBody onNavigate={onClose} />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

export default Sidebar
