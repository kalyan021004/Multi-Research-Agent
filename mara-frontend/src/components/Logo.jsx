import { motion } from 'framer-motion'

/**
 * The mark is the relay itself: four nodes (Planner → Researcher →
 * Supervisor → Writer) threaded by a single gradient path.
 */
export function LogoMark({ size = 36, animated = false, className = '' }) {
  const gradientId = 'mara-logo-gradient'
  const glowId = 'mara-logo-glow'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      role="img"
      aria-label="Multi-Agent Research Assistant"
    >
      <defs>
        <linearGradient id={gradientId} x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2563EB" />
          <stop offset="0.5" stopColor="#7C3AED" />
          <stop offset="1" stopColor="#C026D3" />
        </linearGradient>
        <filter id={glowId} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <rect
        x="1.5"
        y="1.5"
        width="45"
        height="45"
        rx="13"
        stroke={`url(#${gradientId})`}
        strokeWidth="2.2"
        opacity="0.32"
      />

      {/* Relay path connecting the four agents */}
      <motion.path
        d="M12 34 C 12 22, 20 26, 24 18 C 28 10, 34 16, 36 14"
        stroke={`url(#${gradientId})`}
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
        filter={`url(#${glowId})`}
        initial={animated ? { pathLength: 0, opacity: 0 } : false}
        animate={animated ? { pathLength: 1, opacity: 1 } : false}
        transition={{ duration: 1.1, ease: 'easeInOut' }}
      />

      {/* Agent nodes */}
      <circle cx="12" cy="34" r="4.2" fill="#2563EB" />
      <circle cx="24" cy="18" r="3.6" fill="#6366F1" />
      <circle cx="36" cy="14" r="3.2" fill="#8B5CF6" />
      <circle cx="34" cy="34" r="4.8" fill="#C026D3" opacity="0.9" />
    </svg>
  )
}

export function Logo({ size = 36, showText = true, animated = false, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} animated={animated} />
      {showText && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-[15px] font-bold tracking-tight text-slate-900 dark:text-white">
            Research<span className="text-gradient">Relay</span>
          </span>
          <span className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
            Multi-Agent
          </span>
        </span>
      )}
    </span>
  )
}

export default Logo
