import { useEffect, useRef, useState } from 'react'

/**
 * Ticks while `running` is true, measuring from `startedAt`.
 * Freezes at the final value once the run stops.
 *
 * @param {boolean} running
 * @param {number|null} startedAt epoch ms
 * @param {number|null} stoppedAt epoch ms
 * @param {number} interval tick rate in ms
 * @returns {number} elapsed milliseconds
 */
export function useElapsedTime(running, startedAt, stoppedAt = null, interval = 100) {
  const [elapsed, setElapsed] = useState(0)
  const frame = useRef(null)

  useEffect(() => {
    if (!startedAt) {
      setElapsed(0)
      return undefined
    }

    if (!running) {
      setElapsed(Math.max(0, (stoppedAt ?? Date.now()) - startedAt))
      return undefined
    }

    const tick = () => setElapsed(Math.max(0, Date.now() - startedAt))
    tick()

    frame.current = setInterval(tick, interval)
    return () => {
      if (frame.current) clearInterval(frame.current)
    }
  }, [running, startedAt, stoppedAt, interval])

  return elapsed
}
