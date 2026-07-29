/**
 * ---------------------------------------------------------------------------
 * Payload adapters
 * ---------------------------------------------------------------------------
 * The UI reads one stable shape. This module maps whatever the FastAPI backend
 * sends onto that shape, accepting the common field-name variants used by
 * LangGraph / CrewAI / AutoGen style pipelines.
 *
 * If your backend uses a key that is not listed here, add it to the relevant
 * alias array below — this is the only file that needs to change.
 */

/* -------------------------------------------------------------------------- */
/* Agents                                                                     */
/* -------------------------------------------------------------------------- */

export const AGENTS = [
  {
    key: 'planner',
    label: 'Planner',
    color: '#2563EB',
    role: 'Breaks the question into a research plan',
    aliases: ['plan', 'planner', 'planning', 'decompose', 'decomposition', 'strategist'],
  },
  {
    key: 'researcher',
    label: 'Researcher',
    color: '#6366F1',
    role: 'Searches sources and gathers findings',
    aliases: ['research', 'researcher', 'search', 'searcher', 'retriever', 'retrieval', 'gather', 'browse'],
  },
  {
    key: 'supervisor',
    label: 'Supervisor',
    color: '#8B5CF6',
    role: 'Reviews coverage and routes follow-ups',
    aliases: ['supervisor', 'supervise', 'critic', 'reviewer', 'review', 'evaluator', 'verify', 'reflection', 'router'],
  },
  {
    key: 'writer',
    label: 'Writer',
    color: '#C026D3',
    role: 'Composes the cited final report',
    aliases: ['writer', 'write', 'writing', 'compose', 'composer', 'report', 'synthesis', 'synthesizer', 'summarizer'],
  },
]

export const AGENT_KEYS = AGENTS.map((a) => a.key)

const AGENT_BY_KEY = Object.fromEntries(AGENTS.map((a) => [a.key, a]))

export function getAgent(key) {
  return AGENT_BY_KEY[key] ?? null
}

export function agentColor(key) {
  return AGENT_BY_KEY[key]?.color ?? '#8B5CF6'
}

export function agentLabel(key) {
  return AGENT_BY_KEY[key]?.label ?? null
}

/** Best-effort agent detection from any free-form string. */
export function detectAgent(...candidates) {
  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== 'string') continue
    const haystack = candidate.toLowerCase()

    // Exact key match wins over substring matching.
    const exact = AGENTS.find((a) => a.aliases.includes(haystack))
    if (exact) return exact.key

    const partial = AGENTS.find((a) => a.aliases.some((alias) => haystack.includes(alias)))
    if (partial) return partial.key
  }
  return null
}

/* -------------------------------------------------------------------------- */
/* Generic helpers                                                            */
/* -------------------------------------------------------------------------- */

/** First defined, non-empty value among the given keys (supports "a.b" paths). */
function pick(source, keys) {
  if (!source || typeof source !== 'object') return undefined
  for (const key of keys) {
    const value = key.includes('.') ? getPath(source, key) : source[key]
    if (value !== undefined && value !== null && value !== '') return value
  }
  return undefined
}

function getPath(source, path) {
  return path.split('.').reduce((acc, part) => (acc == null ? acc : acc[part]), source)
}

function firstArray(source, keys) {
  const value = pick(source, keys)
  if (Array.isArray(value)) return value
  if (value && typeof value === 'object') return Object.values(value)
  return []
}

function asNumber(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : undefined
}

let sequence = 0
function nextId(prefix) {
  sequence += 1
  return `${prefix}-${sequence}-${Date.now().toString(36)}`
}

/** Some backends send SSE `data:` as a JSON string, others as plain text. */
export function parseEventData(raw) {
  if (raw == null) return null
  if (typeof raw === 'object') return raw

  const text = String(raw).trim()
  if (!text || text === '[DONE]' || text === 'ping' || text === 'keep-alive') return null

  if (text.startsWith('{') || text.startsWith('[')) {
    try {
      return JSON.parse(text)
    } catch {
      return { message: text }
    }
  }
  return { message: text }
}

/* -------------------------------------------------------------------------- */
/* Status                                                                     */
/* -------------------------------------------------------------------------- */

export const TERMINAL_STATUSES = ['completed', 'failed', 'cancelled']

const STATUS_MAP = {
  queued: 'queued',
  pending: 'queued',
  created: 'queued',
  accepted: 'queued',
  waiting: 'queued',
  started: 'running',
  running: 'running',
  in_progress: 'running',
  inprogress: 'running',
  processing: 'running',
  active: 'running',
  streaming: 'running',
  thinking: 'running',
  complete: 'completed',
  completed: 'completed',
  done: 'completed',
  finished: 'completed',
  success: 'completed',
  succeeded: 'completed',
  ok: 'completed',
  error: 'failed',
  failed: 'failed',
  failure: 'failed',
  fail: 'failed',
  cancelled: 'cancelled',
  canceled: 'cancelled',
  aborted: 'cancelled',
  stopped: 'cancelled',
}

export function normalizeStatus(value, fallback = 'running') {
  if (!value) return fallback
  const key = String(value).toLowerCase().trim().replace(/[\s-]+/g, '_')
  return STATUS_MAP[key] ?? fallback
}

export function isTerminal(status) {
  return TERMINAL_STATUSES.includes(status)
}

/* -------------------------------------------------------------------------- */
/* Token usage                                                                */
/* -------------------------------------------------------------------------- */

export function extractTokens(source) {
  if (!source || typeof source !== 'object') return undefined

  const direct = asNumber(
    pick(source, [
      'tokens',
      'tokens_used',
      'tokensUsed',
      'total_tokens',
      'totalTokens',
      'token_count',
      'tokenCount',
      'usage.total_tokens',
      'usage.totalTokens',
      'usage.tokens',
      'token_usage.total_tokens',
      'tokenUsage.totalTokens',
      'metrics.total_tokens',
      'metrics.tokens',
      'stats.tokens',
    ]),
  )
  if (direct !== undefined) return direct

  // Fall back to prompt + completion.
  const prompt = asNumber(
    pick(source, [
      'prompt_tokens',
      'promptTokens',
      'input_tokens',
      'inputTokens',
      'usage.prompt_tokens',
      'usage.input_tokens',
      'token_usage.prompt_tokens',
    ]),
  )
  const completion = asNumber(
    pick(source, [
      'completion_tokens',
      'completionTokens',
      'output_tokens',
      'outputTokens',
      'usage.completion_tokens',
      'usage.output_tokens',
      'token_usage.completion_tokens',
    ]),
  )
  if (prompt !== undefined || completion !== undefined) {
    return (prompt ?? 0) + (completion ?? 0)
  }
  return undefined
}

/* -------------------------------------------------------------------------- */
/* Sources                                                                    */
/* -------------------------------------------------------------------------- */

const URL_PATTERN = /https?:\/\/[^\s)<>"'\]]+/i

export function normalizeSource(raw, index = 0) {
  if (!raw) return null

  if (typeof raw === 'string') {
    const match = raw.match(URL_PATTERN)
    return {
      id: `${index + 1}`,
      index: index + 1,
      title: match ? raw.replace(match[0], '').replace(/[-—:|]\s*$/, '').trim() || match[0] : raw,
      url: match ? match[0] : null,
      snippet: null,
      agent: null,
    }
  }

  if (typeof raw !== 'object') return null

  const url = pick(raw, ['url', 'link', 'href', 'source_url', 'sourceUrl', 'source', 'uri', 'page_url'])
  const title = pick(raw, ['title', 'name', 'heading', 'page_title', 'document_title', 'label'])
  const snippet = pick(raw, [
    'snippet',
    'summary',
    'content',
    'text',
    'excerpt',
    'description',
    'finding',
    'chunk',
    'body',
  ])

  const resolvedUrl = typeof url === 'string' && URL_PATTERN.test(url) ? url : null
  if (!resolvedUrl && !title && !snippet) return null

  return {
    id: String(pick(raw, ['id', 'source_id', 'citation_id', 'ref']) ?? index + 1),
    index: asNumber(pick(raw, ['index', 'number', 'n', 'citation_number'])) ?? index + 1,
    title: title ? String(title) : resolvedUrl ?? `Source ${index + 1}`,
    url: resolvedUrl,
    snippet: snippet ? String(snippet) : null,
    agent: detectAgent(String(pick(raw, ['agent', 'node', 'author', 'origin']) ?? '')),
    score: asNumber(pick(raw, ['score', 'relevance', 'confidence', 'rank'])),
  }
}

export function extractSources(payload) {
  if (!payload || typeof payload !== 'object') return []

  const raw = firstArray(payload, [
    'sources',
    'citations',
    'references',
    'documents',
    'docs',
    'search_results',
    'searchResults',
    'result.sources',
    'result.citations',
    'report.sources',
    'report.citations',
    'output.sources',
    'data.sources',
  ])

  const normalized = raw.map((item, i) => normalizeSource(item, i)).filter(Boolean)

  // De-duplicate by URL, keeping the richest entry.
  const seen = new Map()
  normalized.forEach((source) => {
    const key = source.url ?? `${source.title}-${source.index}`
    const existing = seen.get(key)
    if (!existing) {
      seen.set(key, source)
    } else if ((source.snippet?.length ?? 0) > (existing.snippet?.length ?? 0)) {
      seen.set(key, { ...existing, snippet: source.snippet })
    }
  })

  return [...seen.values()].map((source, i) => ({ ...source, index: i + 1 }))
}

/** Pulls markdown links out of a report so a References section still yields cards. */
export function sourcesFromMarkdown(markdown) {
  if (!markdown || typeof markdown !== 'string') return []

  const found = new Map()
  const linkPattern = /\[([^\]]{1,160})\]\((https?:\/\/[^\s)]+)\)/g
  let match

  while ((match = linkPattern.exec(markdown)) !== null) {
    const [, label, url] = match
    if (!found.has(url)) {
      found.set(url, { title: label.trim(), url })
    }
  }

  // Bare URLs on their own line (common in "References" blocks).
  const barePattern = /^\s*(?:[-*+]|\d+[.)])?\s*(https?:\/\/\S+)\s*$/gm
  while ((match = barePattern.exec(markdown)) !== null) {
    const url = match[1].replace(/[.,;]$/, '')
    if (!found.has(url)) found.set(url, { title: url, url })
  }

  return [...found.values()].map((item, i) => ({
    id: String(i + 1),
    index: i + 1,
    title: item.title,
    url: item.url,
    snippet: null,
    agent: null,
    score: undefined,
  }))
}

/* -------------------------------------------------------------------------- */
/* Report text                                                                */
/* -------------------------------------------------------------------------- */

export function extractReport(payload) {
  if (!payload) return null
  if (typeof payload === 'string') return payload
  if (typeof payload !== 'object') return null

  const value = pick(payload, [
    // Explicit paths are checked first so a generic container such as
    // `result` never shadows the field actually holding the text.
    'report',
    'final_report',
    'finalReport',
    'answer',
    'final_answer',
    'finalAnswer',
    'report.content',
    'report.markdown',
    'report.text',
    'result.report',
    'result.final_report',
    'result.answer',
    'data.report',
    'output.report',
    'markdown',
    'content',
    'text',
    'summary',
    'response',
    'output',
    'result',
  ])

  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const nested = pick(value, [
      'content',
      'markdown',
      'text',
      'body',
      'report',
      'final_report',
      'finalReport',
      'answer',
      'final_answer',
      'finalAnswer',
      'summary',
      'output',
    ])
    if (typeof nested === 'string') return nested
  }
  return null
}

/* -------------------------------------------------------------------------- */
/* Findings                                                                   */
/* -------------------------------------------------------------------------- */

export function extractFindings(payload) {
  if (!payload || typeof payload !== 'object') return undefined

  const count = asNumber(
    pick(payload, [
      'findings_count',
      'findingsCount',
      'num_findings',
      'numFindings',
      'n_findings',
      'metrics.findings',
      'stats.findings',
    ]),
  )
  if (count !== undefined) return count

  const list = pick(payload, ['findings', 'results', 'evidence', 'observations', 'notes', 'facts'])
  if (Array.isArray(list)) return list.length
  if (typeof list === 'number') return list

  return undefined
}

/* -------------------------------------------------------------------------- */
/* SSE events                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Maps one SSE payload to a timeline step.
 * @param {*} raw           parsed `data:` payload
 * @param {string} [eventName] the SSE `event:` name, when present
 */
export function normalizeEvent(raw, eventName) {
  const data = parseEventData(raw)
  if (!data) return null

  const typeRaw = pick(data, ['event', 'type', 'event_type', 'eventType', 'kind', 'action']) ?? eventName
  const type = typeRaw ? String(typeRaw).toLowerCase() : 'update'

  const agentRaw = pick(data, [
    'agent',
    'agent_name',
    'agentName',
    'node',
    'node_name',
    'nodeName',
    'step',
    'stage',
    'role',
    'name',
    'source',
    'actor',
  ])

  const title =
    pick(data, ['title', 'label', 'step_name', 'stepName', 'headline', 'summary', 'action']) ?? null

  const detail = pick(data, [
    'message',
    'detail',
    'description',
    'content',
    'text',
    'log',
    'output',
    'thought',
    'reasoning',
    'observation',
    'delta',
  ])

  const statusRaw = pick(data, ['status', 'state', 'phase', 'result'])
  const agent = detectAgent(
    typeof agentRaw === 'string' ? agentRaw : '',
    typeof title === 'string' ? title : '',
    typeof typeRaw === 'string' ? typeRaw : '',
    typeof detail === 'string' ? detail.slice(0, 120) : '',
  )

  const isDone = /(^|_)(done|complete|completed|finish|finished|end|final)($|_)/.test(type)
  const isError = /(^|_)(error|failed|failure|exception)($|_)/.test(type)

  return {
    id: String(pick(data, ['id', 'event_id', 'step_id']) ?? nextId('evt')),
    type,
    agent,
    agentRaw: typeof agentRaw === 'string' ? agentRaw : null,
    status: normalizeStatus(statusRaw, isError ? 'failed' : isDone ? 'completed' : 'running'),
    title: title ? String(title) : null,
    detail: typeof detail === 'string' ? detail : detail ? JSON.stringify(detail) : null,
    tokens: extractTokens(data),
    findings: extractFindings(data),
    report: extractReport(data),
    sources: extractSources(data),
    timestamp: pick(data, ['timestamp', 'time', 'ts', 'created_at', 'createdAt']) ?? Date.now(),
    isDone,
    isError,
    raw: data,
  }
}

/* -------------------------------------------------------------------------- */
/* Run snapshot (GET /research/{run_id})                                      */
/* -------------------------------------------------------------------------- */

export function normalizeRun(payload) {
  if (!payload || typeof payload !== 'object') {
    return { status: 'running', report: null, sources: [], question: null, error: null }
  }

  const status = normalizeStatus(
    pick(payload, ['status', 'state', 'run_status', 'phase']),
    extractReport(payload) ? 'completed' : 'running',
  )

  const report = extractReport(payload)
  const structuredSources = extractSources(payload)

  return {
    status,
    report,
    sources: structuredSources.length ? structuredSources : sourcesFromMarkdown(report),
    question: pick(payload, ['question', 'query', 'prompt', 'input', 'topic']) ?? null,
    tokens: extractTokens(payload),
    findings: extractFindings(payload),
    error: pick(payload, ['error', 'error_message', 'errorMessage', 'failure_reason', 'detail']) ?? null,
    currentAgent: detectAgent(
      String(pick(payload, ['current_agent', 'currentAgent', 'active_agent', 'node', 'stage']) ?? ''),
    ),
    startedAt: pick(payload, ['started_at', 'startedAt', 'created_at', 'createdAt', 'start_time']),
    finishedAt: pick(payload, ['finished_at', 'finishedAt', 'completed_at', 'completedAt', 'end_time']),
    steps: firstArray(payload, ['steps', 'events', 'progress', 'timeline', 'history'])
      .map((step) => normalizeEvent(step))
      .filter(Boolean),
    raw: payload,
  }
}

/* -------------------------------------------------------------------------- */
/* Trace (GET /research/{run_id}/trace)                                       */
/* -------------------------------------------------------------------------- */

export function normalizeTrace(payload) {
  if (!payload) return []

  const entries = Array.isArray(payload)
    ? payload
    : firstArray(payload, ['trace', 'steps', 'events', 'entries', 'records', 'spans', 'history', 'logs', 'messages'])

  return entries
    .map((entry, index) => normalizeTraceEntry(entry, index))
    .filter(Boolean)
}

function normalizeTraceEntry(entry, index) {
  if (entry == null) return null

  if (typeof entry === 'string') {
    return {
      id: nextId('trace'),
      index: index + 1,
      agent: detectAgent(entry),
      label: `Step ${index + 1}`,
      type: 'log',
      thought: entry,
      input: null,
      output: null,
      tool: null,
      tokens: undefined,
      duration: undefined,
      timestamp: null,
      status: 'completed',
      raw: entry,
    }
  }

  if (typeof entry !== 'object') return null

  const agentRaw = pick(entry, ['agent', 'agent_name', 'node', 'node_name', 'role', 'name', 'actor', 'source'])
  const label =
    pick(entry, ['label', 'title', 'step', 'step_name', 'action', 'event', 'type', 'name', 'node']) ?? null

  return {
    id: String(pick(entry, ['id', 'span_id', 'step_id', 'trace_id']) ?? nextId('trace')),
    index: index + 1,
    agent: detectAgent(String(agentRaw ?? ''), String(label ?? '')),
    agentRaw: typeof agentRaw === 'string' ? agentRaw : null,
    label: label ? String(label) : `Step ${index + 1}`,
    type: String(pick(entry, ['type', 'event', 'kind', 'category', 'event_type']) ?? 'step').toLowerCase(),
    thought: pick(entry, ['thought', 'reasoning', 'rationale', 'scratchpad', 'message', 'content', 'text', 'log']),
    input: pick(entry, ['input', 'inputs', 'prompt', 'request', 'args', 'arguments', 'query', 'tool_input', 'params']),
    output: pick(entry, ['output', 'outputs', 'result', 'response', 'observation', 'completion', 'tool_output', 'return']),
    tool: pick(entry, ['tool', 'tool_name', 'toolName', 'function', 'function_name', 'skill']) ?? null,
    tokens: extractTokens(entry),
    duration: asNumber(
      pick(entry, ['duration', 'duration_ms', 'durationMs', 'elapsed', 'elapsed_ms', 'latency', 'latency_ms', 'took_ms']),
    ),
    timestamp: pick(entry, ['timestamp', 'time', 'ts', 'created_at', 'startedAt', 'started_at']) ?? null,
    status: normalizeStatus(pick(entry, ['status', 'state', 'result_status']), 'completed'),
    error: pick(entry, ['error', 'error_message', 'exception', 'traceback']) ?? null,
    raw: entry,
  }
}

/** Totals shown in the Trace header. */
export function summarizeTrace(steps) {
  return steps.reduce(
    (acc, step) => {
      acc.tokens += Number(step.tokens) || 0
      acc.duration += Number(step.duration) || 0
      if (step.tool) acc.toolCalls += 1
      if (step.agent) acc.agents.add(step.agent)
      return acc
    },
    { tokens: 0, duration: 0, toolCalls: 0, agents: new Set() },
  )
}
