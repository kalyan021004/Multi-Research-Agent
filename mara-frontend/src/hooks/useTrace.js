import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { describeError, getTrace } from '../services/api'
import { normalizeTrace, summarizeTrace } from '../services/normalize'

/**
 * Loads GET /research/{run_id}/trace.
 *
 * @param {string|null} runId
 * @param {{ live?: boolean, interval?: number }} options
 *        `live` re-fetches on an interval while the run is still executing.
 */
export function useTrace(runId, { live = false, interval = 4000 } = {}) {
  const [steps, setSteps] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [fetchedAt, setFetchedAt] = useState(null)

  const abortRef = useRef(null)
  const timerRef = useRef(null)

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!runId) return

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      if (!silent) setLoading(true)

      try {
        const data = await getTrace(runId, controller.signal)
        if (controller.signal.aborted) return
        setSteps(normalizeTrace(data))
        setError(null)
        setFetchedAt(Date.now())
      } catch (requestError) {
        if (controller.signal.aborted) return
        setError(describeError(requestError))
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    },
    [runId],
  )

  useEffect(() => {
    if (!runId) {
      setSteps([])
      setError(null)
      return undefined
    }

    load()
    return () => abortRef.current?.abort()
  }, [runId, load])

  // Keep the trace fresh while the run is still producing steps.
  useEffect(() => {
    if (!live || !runId) {
      if (timerRef.current) clearInterval(timerRef.current)
      timerRef.current = null
      return undefined
    }

    timerRef.current = setInterval(() => load({ silent: true }), interval)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [live, runId, interval, load])

  const summary = useMemo(() => {
    const totals = summarizeTrace(steps)
    return {
      steps: steps.length,
      tokens: totals.tokens,
      duration: totals.duration,
      toolCalls: totals.toolCalls,
      agents: [...totals.agents],
    }
  }, [steps])

  return { steps, summary, loading, error, fetchedAt, reload: load }
}
