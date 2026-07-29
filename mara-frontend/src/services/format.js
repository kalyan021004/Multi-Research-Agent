/** Formatting helpers shared across the UI. */

const numberFormatter = new Intl.NumberFormat('en-US')

export function formatNumber(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '—'
  return numberFormatter.format(Math.round(n))
}

export function formatCompact(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '—'
  if (Math.abs(n) < 1000) return String(Math.round(n))
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
}

/** 0 -> "0.0s", 65200 -> "1m 05s", 3725000 -> "1h 02m" */
export function formatDuration(ms) {
  const total = Number(ms)
  if (!Number.isFinite(total) || total < 0) return '—'

  const seconds = total / 1000
  if (seconds < 60) return `${seconds.toFixed(1)}s`

  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  if (mins < 60) return `${mins}m ${String(secs).padStart(2, '0')}s`

  const hours = Math.floor(mins / 60)
  return `${hours}h ${String(mins % 60).padStart(2, '0')}m`
}

/** Short duration used in the trace list: "820ms" / "4.2s" */
export function formatShortDuration(ms) {
  const n = Number(ms)
  if (!Number.isFinite(n) || n < 0) return null
  if (n < 1000) return `${Math.round(n)}ms`
  return `${(n / 1000).toFixed(1)}s`
}

export function formatClock(timestamp) {
  const date = toDate(timestamp)
  if (!date) return ''
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export function formatRelativeTime(timestamp) {
  const date = toDate(timestamp)
  if (!date) return ''

  const diff = Date.now() - date.getTime()
  if (diff < 45000) return 'just now'
  if (diff < 3600000) return `${Math.round(diff / 60000)}m ago`
  if (diff < 86400000) return `${Math.round(diff / 3600000)}h ago`
  if (diff < 604800000) return `${Math.round(diff / 86400000)}d ago`
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

/** Accepts ISO strings, epoch seconds and epoch milliseconds. */
export function toDate(value) {
  if (!value && value !== 0) return null
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value

  if (typeof value === 'number') {
    // Values below ~1e12 are almost certainly seconds, not milliseconds.
    const ms = value < 1e12 ? value * 1000 : value
    const date = new Date(ms)
    return Number.isNaN(date.getTime()) ? null : date
  }

  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

/** "final_report" -> "Final report" */
export function humanize(value) {
  if (!value) return ''
  return String(value)
    .replace(/[_\-.]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .trim()
    .replace(/^./, (c) => c.toUpperCase())
}

export function truncate(text, max = 160) {
  const str = String(text ?? '')
  if (str.length <= max) return str
  return `${str.slice(0, max - 1).trimEnd()}…`
}

/** Domain of a URL, without the leading www. */
export function hostnameOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

export function faviconFor(url) {
  const host = hostnameOf(url)
  if (!host) return null
  return `https://www.google.com/s2/favicons?domain=${host}&sz=64`
}

/** Pretty-prints objects; leaves strings alone. */
export function stringify(value, spaces = 2) {
  if (value == null) return ''
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value, null, spaces)
  } catch {
    return String(value)
  }
}
