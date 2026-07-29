import { forwardRef } from 'react'
import { motion } from 'framer-motion'
import clsx from 'clsx'

/**
 * Frosted surface used for every raised element in the app.
 * `hoverable` adds a subtle lift; `sheen` adds the lit top edge.
 */
export const GlassCard = forwardRef(function GlassCard(
  { as: Component = 'div', className, children, hoverable = false, sheen = true, strong = false, ...props },
  ref,
) {
  const Motion = motion(Component)

  return (
    <Motion
      ref={ref}
      className={clsx(
        strong ? 'glass-strong' : 'glass',
        sheen && 'glass-sheen',
        'rounded-3xl',
        hoverable && 'transition-shadow duration-300 hover:shadow-glow-sm',
        className,
      )}
      {...props}
    >
      {children}
    </Motion>
  )
})

export default GlassCard
