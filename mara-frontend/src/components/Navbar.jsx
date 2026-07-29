import { Link, NavLink, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Github, Menu, Radio, Sparkles } from 'lucide-react'
import clsx from 'clsx'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'

const TABS = [
  { to: '/', label: 'Home', end: true },
  { to: '/research', label: 'Research', end: false },
]

function Tab({ to, label, end }) {
  return (
    <NavLink to={to} end={end} className="relative px-3.5 py-2 text-sm font-semibold transition-colors">
      {({ isActive }) => (
        <>
          <span
            className={clsx(
              'relative z-10',
              isActive
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
            )}
          >
            {label}
          </span>
          {isActive && (
            <motion.span
              layoutId="nav-tab"
              transition={{ type: 'spring', stiffness: 480, damping: 38 }}
              className="absolute inset-0 rounded-xl bg-slate-900/[0.06] dark:bg-white/10"
            />
          )}
        </>
      )}
    </NavLink>
  )
}

export function Navbar({ onOpenSidebar, activeRun }) {
  const { runId } = useParams()

  return (
    <header className="sticky top-0 z-40 border-b border-slate-900/5 bg-[rgb(var(--page))]/70 backdrop-blur-xl dark:border-white/5">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open run history"
          className="btn-ghost -ml-1.5 px-2 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Link to="/" className="shrink-0 rounded-xl" aria-label="Go to the home page">
          <Logo size={34} />
        </Link>

        <nav className="ml-4 hidden items-center gap-1 sm:flex" aria-label="Primary">
          {TABS.map((tab) => (
            <Tab key={tab.to} {...tab} />
          ))}
          {runId && (
            <Tab to={`/trace/${runId}`} label="Trace" end={false} />
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {activeRun && (
            <span className="hidden items-center gap-2 rounded-full bg-brand-500/10 px-3 py-1.5 md:inline-flex">
              <Radio className="h-3.5 w-3.5 animate-pulse text-brand-500" aria-hidden="true" />
              <span className="font-mono text-[11px] font-semibold text-brand-600 dark:text-brand-300">
                run in progress
              </span>
            </span>
          )}

          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer noopener"
            aria-label="Open the project repository"
            className="btn-ghost hidden px-2 sm:inline-flex"
          >
            <Github className="h-[18px] w-[18px]" />
          </a>

          <ThemeToggle />

          <Link
            to="/research"
            className="hidden items-center gap-1.5 rounded-2xl bg-brand-gradient px-4 py-2.5 text-sm font-semibold text-white shadow-glow-sm transition-transform hover:scale-[1.02] active:scale-[0.98] sm:inline-flex"
          >
            <Sparkles className="h-4 w-4" />
            New research
          </Link>
        </div>
      </div>
    </header>
  )
}

export default Navbar
