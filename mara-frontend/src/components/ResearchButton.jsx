import { motion } from 'framer-motion'
import { ArrowRight, Search } from 'lucide-react'
import clsx from 'clsx'
import { Spinner } from './Skeleton'
import { usePrefersReducedMotion } from '../hooks/useMediaQuery'

/**
 * Primary action. The gradient pans continuously, a light sweep crosses on
 * hover, and the label swaps to a live state while the run starts.
 */
export function ResearchButton({
  onClick,
  loading = false,
  disabled = false,
  label = 'Start research',
  loadingLabel = 'Starting…',
  size = 'lg',
  type = 'button',
  className,
}) {
  const reducedMotion = usePrefersReducedMotion()
  const isDisabled = disabled || loading

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      whileHover={isDisabled || reducedMotion ? undefined : { scale: 1.025 }}
      whileTap={isDisabled || reducedMotion ? undefined : { scale: 0.975 }}
      transition={{ type: 'spring', stiffness: 480, damping: 26 }}
      className={clsx(
        'group relative isolate overflow-hidden rounded-2xl font-display font-semibold text-white',
        'shadow-glow disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none',
        size === 'lg' ? 'px-7 py-4 text-[15px]' : 'px-5 py-2.5 text-sm',
        className,
      )}
      aria-busy={loading}
    >
      {/* Panning gradient base */}
      <span
        className={clsx(
          'absolute inset-0 -z-10 bg-brand-gradient',
          !reducedMotion && 'animate-gradient-pan',
        )}
        style={{ backgroundSize: '200% 200%' }}
        aria-hidden="true"
      />

      {/* Light sweep on hover */}
      <span
        className="absolute inset-0 -z-10 translate-x-[-120%] bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[120%]"
        aria-hidden="true"
      />

      <span className="flex items-center justify-center gap-2.5">
        {loading ? (
          <>
            <Spinner size={17} />
            {loadingLabel}
          </>
        ) : (
          <>
            <Search className={size === 'lg' ? 'h-[18px] w-[18px]' : 'h-4 w-4'} aria-hidden="true" />
            {label}
            <ArrowRight
              className={clsx(
                'transition-transform duration-300 group-hover:translate-x-1',
                size === 'lg' ? 'h-[18px] w-[18px]' : 'h-4 w-4',
              )}
              aria-hidden="true"
            />
          </>
        )}
      </span>
    </motion.button>
  )
}

export default ResearchButton
