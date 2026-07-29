import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { POLL_INTERVAL, describeError, getRun, streamUrl } from '../services/api'
import {
  AGENT_KEYS,
  isTerminal,
  normalizeEvent,
  normalizeRun,
  sourcesFromMarkdown,
} from '../services/normalize'

/**
 * Named SSE events we subscribe to explicitly. Backends that emit unnamed
 * events are covered by `onmessage`; anything named outside this list is
 * caught by the generic listener registered per event name below.
 */
const NAMED_EVENTS = [
  'update',
  'progress',
  'step',
  'status',
  'agent',
  'agent_start',
  'agent_end',
  'node',
  'token',
  'tokens',
  'finding',
  'findings',
  'source',
  'sources',
  'log',
  'message',
  'thought',
  'report',
  'result',
  'done',
  'complete',
  'completed',
  'end',
  'finish',
  'error',
  'failed',
]

const MAX_STREAM_ERRORS = 3
const MAX_STEPS = 500

const INITIAL_STATE = {
  status: 'idle',
  steps: [],
  report: null,
  sources: [],
  question: null,
  tokens: 0,
  reportedFindings: null,
  error: null,
  currentAgent: null,
  startedAt: null,
  finishedAt: null,
  hydrated: false,
}

/**
 * Derives the four-agent relay state from the ordered step list.
 * An agent is complete once a later agent has spoken, or the run has finished.
 */
function deriveAgentStates(steps, status) {
  const states = Object.fromEntries(AGENT_KEYS.map((key) => [key, 'pending']))
  let lastSeenIndex = -1
  let failedAgent = null

  steps.forEach((step) => {
    if (!step.agent) return
    const position = AGENT_KEYS.indexOf(step.agent)
    if (position === -1) return

    if (step.isError || step.status === 'failed') failedAgent = step.agent

    if (position >= lastSeenIndex) {
      // Everything before the current agent has necessarily finished.
      for (let i = 0; i < position; i += 1) states[AGENT_KEYS[i]] = 'complete'
      lastSeenIndex = position
      states[step.agent] = 'active'
    }

    const endsAgent =
      /(_end|_done|_complete|_finished)$/.test(step.type) ||
      (step.status === 'completed' && /agent|node/.test(step.type))
    if (endsAgent) states[step.agent] = 'complete'
  })

  if (status === 'completed') {
    AGENT_KEYS.forEach((key) => {
      states[key] = 'complete'
    })
  }

  if (status === 'failed') {
    const target = failedAgent ?? AGENT_KEYS[Math.max(lastSeenIndex, 0)]
    states[target] = 'failed'
    for (let i = 0; i < AGENT_KEYS.indexOf(target); i += 1) states[AGENT_KEYS[i]] = 'complete'
    AGENT_KEYS.slice(AGENT_KEYS.indexOf(target) + 1).forEach((key) => {
      if (states[key] === 'active') states[key] = 'pending'
    })
  }

  if (status === 'cancelled') {
    AGENT_KEYS.forEach((key) => {
      if (states[key] === 'active') states[key] = 'pending'
    })
  }

  return states
}

function mergeSources(existing, incoming) {
  if (!incoming?.length) return existing
  const byKey = new Map(existing.map((source) => [source.url ?? source.title, source]))

  incoming.forEach((source) => {
    const key = source.url ?? source.title
    const current = byKey.get(key)
    if (!current) {
      byKey.set(key, source)
    } else if ((source.snippet?.length ?? 0) > (current.snippet?.length ?? 0)) {
      byKey.set(key, { ...current, snippet: source.snippet })
    }
  })

  return [...byKey.values()].map((source, index) => ({ ...source, index: index + 1 }))
}

/**
 * Drives a single research run: hydrates from the REST snapshot, streams live
 * progress over SSE, and falls back to polling if the stream cannot be held.
 *
 * @param {string|null} runId
 * @param {{ enabled?: boolean }} options
 */
export function useResearchStream(runId, { enabled = true } = {}) {
  const [state, setState] = useState(INITIAL_STATE)
  const [connection, setConnection] = useState('idle') // idle | connecting | open | polling | closed

  const sourceRef = useRef(null)
  const pollRef = useRef(null)
  const abortRef = useRef(null)
  const errorCountRef = useRef(0)
  const closedRef = useRef(false)
  const seenIdsRef = useRef(new Set())

  /* ---------------------------------------------------------------- teardown */

  const closeStream = useCallback(() => {
    if (sourceRef.current) {
      sourceRef.current.close()
      sourceRef.current = null
    }
  }, [])

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
  }, [])

  const teardown = useCallback(() => {
    closedRef.current = true
    closeStream()
    stopPolling()
    abortRef.current?.abort()
  }, [closeStream, stopPolling])

  /* ------------------------------------------------------- snapshot merging */

  const applySnapshot = useCallback((payload) => {
    const run = normalizeRun(payload)

    setState((previous) => {
      const report = run.report ?? previous.report
      const snapshotSources = run.sources?.length
        ? run.sources
        : report
          ? sourcesFromMarkdown(report)
          : []

      // Fold any steps the snapshot carries that the stream has not delivered.
      const newSteps = (run.steps ?? []).filter((step) => !seenIdsRef.current.has(step.id))
      newSteps.forEach((step) => seenIdsRef.current.add(step.id))

      return {
        ...previous,
        status: isTerminal(run.status) || previous.status === 'idle' ? run.status : previous.status,
        report,
        sources: mergeSources(previous.sources, snapshotSources),
        question: run.question ?? previous.question,
        tokens: Math.max(previous.tokens, Number(run.tokens) || 0),
        reportedFindings:
          run.findings !== undefined ? Number(run.findings) : previous.reportedFindings,
        error: run.error ? String(run.error) : previous.error,
        currentAgent: run.currentAgent ?? previous.currentAgent,
        startedAt: previous.startedAt ?? (run.startedAt ? new Date(run.startedAt).getTime() : Date.now()),
        finishedAt:
          previous.finishedAt ??
          (run.finishedAt ? new Date(run.finishedAt).getTime() : isTerminal(run.status) ? Date.now() : null),
        steps: newSteps.length
          ? [...previous.steps, ...newSteps].slice(-MAX_STEPS)
          : previous.steps,
        hydrated: true,
      }
    })

    return run
  }, [])

  /* ------------------------------------------------------------ final fetch */

  const fetchFinal = useCallback(async () => {
    if (!runId) return
    try {
      const data = await getRun(runId)
      applySnapshot(data)
    } catch (error) {
      // The stream already told us the run is over; a failed final read is not
      // fatal, so surface it without discarding what we streamed.
      setState((previous) => ({
        ...previous,
        error: previous.error ?? describeError(error),
      }))
    }
  }, [runId, applySnapshot])

  /* ----------------------------------------------------------- event intake */

  const handleEvent = useCallback(
    (raw, eventName) => {
      const step = normalizeEvent(raw, eventName)
      if (!step) return

      if (seenIdsRef.current.has(step.id)) return
      seenIdsRef.current.add(step.id)

      setState((previous) => {
        // Tokens may arrive as running totals or per-step deltas. A value at or
        // above the current total is treated as cumulative; anything smaller is
        // added as a delta.
        let tokens = previous.tokens
        if (step.tokens !== undefined) {
          tokens = step.tokens >= previous.tokens ? step.tokens : previous.tokens + step.tokens
        }

        const nextStatus = step.isError
          ? 'failed'
          : step.isDone
            ? 'completed'
            : previous.status === 'idle' || previous.status === 'queued'
              ? 'running'
              : step.status === 'completed' && !step.agent
                ? previous.status
                : previous.status === 'completed'
                  ? 'completed'
                  : 'running'

        const report = step.report ?? previous.report
        const streamedSources = step.sources?.length
          ? step.sources
          : step.report
            ? sourcesFromMarkdown(step.report)
            : []

        return {
          ...previous,
          status: nextStatus,
          steps: [...previous.steps, step].slice(-MAX_STEPS),
          tokens,
          report,
          sources: mergeSources(previous.sources, streamedSources),
          reportedFindings:
            step.findings !== undefined
              ? Math.max(previous.reportedFindings ?? 0, step.findings)
              : previous.reportedFindings,
          currentAgent: step.agent ?? previous.currentAgent,
          error: step.isError ? step.detail || step.title || 'The run failed.' : previous.error,
          startedAt: previous.startedAt ?? Date.now(),
          finishedAt: step.isDone || step.isError ? Date.now() : previous.finishedAt,
          hydrated: true,
        }
      })

      if (step.isDone || step.isError) {
        closeStream()
        stopPolling()
        setConnection('closed')
        fetchFinal()
      }
    },
    [closeStream, stopPolling, fetchFinal],
  )

  /* -------------------------------------------------------- polling fallback */

  const startPolling = useCallback(() => {
    if (pollRef.current || closedRef.current || !runId) return
    setConnection('polling')

    const poll = async () => {
      try {
        const data = await getRun(runId)
        const run = applySnapshot(data)
        if (isTerminal(run.status)) {
          stopPolling()
          setConnection('closed')
        }
      } catch (error) {
        setState((previous) => ({ ...previous, error: describeError(error) }))
      }
    }

    poll()
    pollRef.current = setInterval(poll, POLL_INTERVAL)
  }, [runId, applySnapshot, stopPolling])

  /* ------------------------------------------------------------ stream setup */

  const connect = useCallback(() => {
    if (!runId || closedRef.current) return

    if (typeof window.EventSource === 'undefined') {
      startPolling()
      return
    }

    closeStream()
    setConnection('connecting')

    const source = new EventSource(streamUrl(runId))
    sourceRef.current = source

    source.onopen = () => {
      errorCountRef.current = 0
      stopPolling()
      setConnection('open')
    }

    source.onmessage = (event) => handleEvent(event.data)

    NAMED_EVENTS.forEach((name) => {
      source.addEventListener(name, (event) => handleEvent(event.data, name))
    })

    source.onerror = () => {
      errorCountRef.current += 1

      // A closed stream right after a terminal event is a normal shutdown.
      if (closedRef.current) return

      if (
        source.readyState === EventSource.CLOSED ||
        errorCountRef.current >= MAX_STREAM_ERRORS
      ) {
        closeStream()
        startPolling()
      } else {
        setConnection('connecting')
      }
    }
  }, [runId, closeStream, stopPolling, handleEvent, startPolling])

  /* ------------------------------------------------------------- lifecycle */

  useEffect(() => {
    if (!runId || !enabled) {
      setState(INITIAL_STATE)
      setConnection('idle')
      return undefined
    }

    closedRef.current = false
    errorCountRef.current = 0
    seenIdsRef.current = new Set()
    setState({ ...INITIAL_STATE, status: 'queued', startedAt: Date.now() })

    const controller = new AbortController()
    abortRef.current = controller

    // Hydrate from the snapshot first so reloading a finished run works,
    // then attach the live stream only if there is still work to watch.
    ;(async () => {
      try {
        const data = await getRun(runId, controller.signal)
        const run = applySnapshot(data)
        if (isTerminal(run.status)) {
          setConnection('closed')
          return
        }
      } catch (error) {
        if (controller.signal.aborted) return
        // A 404 immediately after POST /research is expected on some backends
        // while the run is being registered — the stream is still worth trying.
        setState((previous) => ({ ...previous, hydrated: true, status: 'queued' }))
        if (error?.response?.status && error.response.status !== 404) {
          setState((previous) => ({ ...previous, error: describeError(error) }))
        }
      }

      if (!controller.signal.aborted) connect()
    })()

    return () => {
      controller.abort()
      closedRef.current = true
      closeStream()
      stopPolling()
    }
  }, [runId, enabled, applySnapshot, connect, closeStream, stopPolling])

  /* --------------------------------------------------------------- derived */

  const agentStates = useMemo(
    () => deriveAgentStates(state.steps, state.status),
    [state.steps, state.status],
  )

  const findings = useMemo(() => {
    if (state.reportedFindings !== null && state.reportedFindings !== undefined) {
      return Math.max(state.reportedFindings, state.sources.length)
    }
    if (state.sources.length) return state.sources.length

    // Fall back to counting steps that read as discovered evidence.
    return state.steps.filter((step) => /finding|result|evidence|source|observation/.test(step.type))
      .length
  }, [state.reportedFindings, state.sources.length, state.steps])

  const isRunning = state.status === 'running' || state.status === 'queued'

  const refresh = useCallback(async () => {
    if (!runId) return
    try {
      await fetchFinal()
    } catch {
      /* fetchFinal already records the error */
    }
  }, [runId, fetchFinal])

  const retryStream = useCallback(() => {
    errorCountRef.current = 0
    closedRef.current = false
    stopPolling()
    connect()
  }, [connect, stopPolling])

  return {
    ...state,
    findings,
    agentStates,
    connection,
    isRunning,
    isComplete: state.status === 'completed',
    isFailed: state.status === 'failed',
    refresh,
    retryStream,
    stop: teardown,
  }
}
