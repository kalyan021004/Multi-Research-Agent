import axios from 'axios'

/**
 * Base origin of the FastAPI backend.
 *
 * Empty string  -> same-origin requests, handled by the Vite dev proxy.
 * Absolute URL  -> production deployment (backend must allow this origin in CORS).
 */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')

export const POLL_INTERVAL = Number(import.meta.env.VITE_POLL_INTERVAL) || 2500

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
})

/** Human-readable message for any axios/network failure. */
export function describeError(error) {
  if (axios.isCancel?.(error) || error?.code === 'ERR_CANCELED') {
    return 'Request cancelled.'
  }
  if (error?.code === 'ECONNABORTED') {
    return 'The backend took too long to respond. Check that it is running and reachable.'
  }
  if (!error?.response) {
    return 'Cannot reach the backend. Check VITE_API_BASE_URL and that the API is running.'
  }

  const { status, data } = error.response

  // FastAPI validation errors arrive as { detail: [{ loc, msg, type }] }.
  if (Array.isArray(data?.detail)) {
    const first = data.detail[0]
    if (first?.msg) return `${first.msg}${first.loc ? ` (${first.loc.join(' → ')})` : ''}`
  }
  if (typeof data?.detail === 'string') return data.detail
  if (typeof data?.message === 'string') return data.message
  if (typeof data?.error === 'string') return data.error

  if (status === 404) return 'That run was not found on the backend.'
  if (status === 429) return 'Rate limited by the backend. Wait a moment and try again.'
  if (status >= 500) return `Backend error (${status}). Check the server logs.`
  return `Request failed with status ${status}.`
}

/**
 * POST /research — start a run.
 * @returns {Promise<{ run_id: string, raw: object }>}
 */
export async function startResearch(question, signal) {
  const { data } = await http.post('/research', { question }, { signal })
  const runId = data?.run_id ?? data?.runId ?? data?.id ?? data?.run?.id
  if (!runId) {
    throw new Error('The backend did not return a run_id for this request.')
  }
  return { run_id: String(runId), raw: data }
}

/** GET /research/{run_id} — current status and (once finished) the final report. */
export async function getRun(runId, signal) {
  const { data } = await http.get(`/research/${encodeURIComponent(runId)}`, { signal })
  return data
}

/** GET /research/{run_id}/trace — full execution trace. */
export async function getTrace(runId, signal) {
  const { data } = await http.get(`/research/${encodeURIComponent(runId)}/trace`, { signal })
  return data
}

/** Absolute URL for the SSE endpoint (EventSource cannot use axios). */
export function streamUrl(runId) {
  return `${API_BASE_URL}/research/${encodeURIComponent(runId)}/stream`
}
