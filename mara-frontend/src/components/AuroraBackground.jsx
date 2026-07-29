import { useMemo } from 'react'
import { usePrefersReducedMotion } from '../hooks/useMediaQuery'

/**
 * Ambient gradient field behind the whole app. Colours are the three brand
 * stops, so the background belongs to the same system as the agent relay.
 */
export function AuroraBackground() {
  const reducedMotion = usePrefersReducedMotion()

  const blobs = useMemo(
    () => [
      { color: '#2563EB', size: 520, top: '-12%', left: '-8%', delay: '0s', opacity: 0.5 },
      { color: '#7C3AED', size: 620, top: '18%', left: '58%', delay: '-3s', opacity: 0.42 },
      { color: '#C026D3', size: 420, top: '68%', left: '12%', delay: '-6s', opacity: 0.34 },
    ],
    [],
  )

  return (
    <div className="aurora" aria-hidden="true">
      {blobs.map((blob, index) => (
        <div
          key={index}
          className={reducedMotion ? 'aurora__blob' : 'aurora__blob animate-float'}
          style={{
            width: blob.size,
            height: blob.size,
            top: blob.top,
            left: blob.left,
            background: blob.color,
            opacity: blob.opacity,
            animationDelay: blob.delay,
          }}
        />
      ))}
      {/* Fine grid keeps the blur from reading as a smear. */}
      <div
        className="absolute inset-0 opacity-[0.035] dark:opacity-[0.05]"
        style={{
          backgroundImage:
            'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />
    </div>
  )
}

export default AuroraBackground
