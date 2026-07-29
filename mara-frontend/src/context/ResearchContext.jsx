/* eslint-disable react-refresh/only-export-components -- context object and provider intentionally live together */
import { createContext, useCallback, useEffect, useMemo, useState } from 'react'

export const ResearchContext = createContext(null)

const STORAGE_KEY = 'mara-runs'
const MAX_RUNS = 40

function readRuns() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((run) => run && run.runId) : []
  } catch {
    return []
  }
}

/**
 * Keeps a local index of runs the user has started, so the sidebar can link
 * back to them. Run *content* always comes from the backend — only the
 * run_id, the question and a cached status live here.
 */
export function ResearchProvider({ children }) {
  const [runs, setRuns] = useState(readRuns)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(runs))
    } catch {
      /* quota or private mode — history is a convenience, not a requirement */
    }
  }, [runs])

  // Keep multiple tabs in sync.
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === STORAGE_KEY) setRuns(readRuns())
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const addRun = useCallback((run) => {
    if (!run?.runId) return
    setRuns((current) => {
      const withoutDuplicate = current.filter((item) => item.runId !== run.runId)
      return [
        { createdAt: new Date().toISOString(), status: 'running', ...run },
        ...withoutDuplicate,
      ].slice(0, MAX_RUNS)
    })
  }, [])

  const updateRun = useCallback((runId, patch) => {
    if (!runId) return
    setRuns((current) =>
      current.map((run) => (run.runId === runId ? { ...run, ...patch } : run)),
    )
  }, [])

  const removeRun = useCallback((runId) => {
    setRuns((current) => current.filter((run) => run.runId !== runId))
  }, [])

  const clearRuns = useCallback(() => setRuns([]), [])

  const getRunMeta = useCallback(
    (runId) => runs.find((run) => run.runId === runId) ?? null,
    [runs],
  )

  const value = useMemo(
    () => ({ runs, addRun, updateRun, removeRun, clearRuns, getRunMeta }),
    [runs, addRun, updateRun, removeRun, clearRuns, getRunMeta],
  )

  return <ResearchContext.Provider value={value}>{children}</ResearchContext.Provider>
}
