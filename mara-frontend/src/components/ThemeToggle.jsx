import { motion } from 'framer-motion'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'

/** Two-state switch with the knob carrying the brand gradient. */
export function ThemeToggle({ className = '' }) {
  const { isDark, toggleTheme } = useTheme()

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Light theme' : 'Dark theme'}
      className={`relative inline-flex h-9 w-[62px] shrink-0 items-center rounded-full border border-slate-900/10 bg-white/60 px-1 transition-colors dark:border-white/10 dark:bg-white/5 ${className}`}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 620, damping: 34 }}
        className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-gradient shadow-glow-sm"
        style={{ marginLeft: isDark ? 26 : 0 }}
      >
        {isDark ? (
          <Moon className="h-3.5 w-3.5 text-white" />
        ) : (
          <Sun className="h-3.5 w-3.5 text-white" />
        )}
      </motion.span>

      <Sun
        className="pointer-events-none absolute left-[9px] h-3.5 w-3.5 text-amber-500 transition-opacity"
        style={{ opacity: isDark ? 0.45 : 0 }}
        aria-hidden="true"
      />
      <Moon
        className="pointer-events-none absolute right-[9px] h-3.5 w-3.5 text-slate-400 transition-opacity"
        style={{ opacity: isDark ? 0 : 0.45 }}
        aria-hidden="true"
      />
    </button>
  )
}

export default ThemeToggle
