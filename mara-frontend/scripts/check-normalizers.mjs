/**
 * Exercises the payload adapters against the field-name variants commonly
 * produced by LangGraph / CrewAI / AutoGen style backends.
 *
 * Run with: node scripts/check-normalizers.mjs
 */
import assert from 'node:assert/strict'
import {
  detectAgent,
  extractReport,
  extractSources,
  extractTokens,
  normalizeEvent,
  normalizeRun,
  normalizeStatus,
  normalizeTrace,
  sourcesFromMarkdown,
} from '../src/services/normalize.js'

let passed = 0
function check(name, fn) {
  fn()
  passed += 1
  console.log(`  ok  ${name}`)
}

console.log('\nAgent detection')
check('matches exact node names', () => {
  assert.equal(detectAgent('planner'), 'planner')
  assert.equal(detectAgent('writer'), 'writer')
})
check('matches LangGraph-style node ids', () => {
  assert.equal(detectAgent('research_node'), 'researcher')
  assert.equal(detectAgent('supervisor_agent'), 'supervisor')
})
check('matches role synonyms', () => {
  assert.equal(detectAgent('critic'), 'supervisor')
  assert.equal(detectAgent('synthesizer'), 'writer')
  assert.equal(detectAgent('retriever'), 'researcher')
})
check('returns null for unknown', () => {
  assert.equal(detectAgent('unrelated_thing'), null)
})

console.log('\nStatus mapping')
check('collapses vendor status vocabularies', () => {
  assert.equal(normalizeStatus('IN_PROGRESS'), 'running')
  assert.equal(normalizeStatus('succeeded'), 'completed')
  assert.equal(normalizeStatus('done'), 'completed')
  assert.equal(normalizeStatus('error'), 'failed')
  assert.equal(normalizeStatus('canceled'), 'cancelled')
})

console.log('\nToken extraction')
check('reads a flat total', () => {
  assert.equal(extractTokens({ tokens_used: 1234 }), 1234)
})
check('reads OpenAI-style usage', () => {
  assert.equal(extractTokens({ usage: { total_tokens: 900 } }), 900)
})
check('sums prompt and completion when no total', () => {
  assert.equal(extractTokens({ usage: { prompt_tokens: 100, completion_tokens: 55 } }), 155)
})
check('sums Anthropic-style input/output', () => {
  assert.equal(extractTokens({ input_tokens: 40, output_tokens: 60 }), 100)
})

console.log('\nReport extraction')
check('finds a top-level report', () => {
  assert.equal(extractReport({ report: '# Title' }), '# Title')
})
check('finds a nested final answer', () => {
  assert.equal(extractReport({ result: { final_report: 'body' } }), 'body')
})
check('unwraps an object-shaped report', () => {
  assert.equal(extractReport({ report: { content: 'inner' } }), 'inner')
})

console.log('\nSource extraction')
check('normalises structured sources', () => {
  const sources = extractSources({
    sources: [
      { title: 'A paper', url: 'https://example.com/a', snippet: 'finding' },
      { name: 'B post', link: 'https://example.org/b' },
    ],
  })
  assert.equal(sources.length, 2)
  assert.equal(sources[0].title, 'A paper')
  assert.equal(sources[1].url, 'https://example.org/b')
  assert.equal(sources[1].index, 2)
})
check('de-duplicates by url, keeping the richer snippet', () => {
  const sources = extractSources({
    citations: [
      { url: 'https://example.com/a', title: 'A' },
      { url: 'https://example.com/a', title: 'A', snippet: 'longer text here' },
    ],
  })
  assert.equal(sources.length, 1)
  assert.equal(sources[0].snippet, 'longer text here')
})
check('handles plain string sources', () => {
  const sources = extractSources({ references: ['https://example.com/x'] })
  assert.equal(sources[0].url, 'https://example.com/x')
})
check('recovers links from a markdown references block', () => {
  const found = sourcesFromMarkdown(
    '## References\n\n1. [IEA report](https://iea.org/r1)\n2. https://nature.com/r2\n',
  )
  assert.equal(found.length, 2)
  assert.equal(found[0].title, 'IEA report')
  assert.equal(found[1].url, 'https://nature.com/r2')
})

console.log('\nSSE events')
check('parses a JSON string payload', () => {
  const step = normalizeEvent('{"agent":"planner","message":"Building a plan"}')
  assert.equal(step.agent, 'planner')
  assert.equal(step.detail, 'Building a plan')
  assert.equal(step.status, 'running')
})
check('parses a plain-text payload', () => {
  const step = normalizeEvent('searching the web')
  assert.equal(step.detail, 'searching the web')
})
check('ignores keep-alive frames', () => {
  assert.equal(normalizeEvent('ping'), null)
  assert.equal(normalizeEvent('[DONE]'), null)
  assert.equal(normalizeEvent(''), null)
})
check('flags terminal events', () => {
  const done = normalizeEvent({ event: 'done', report: '# Final' })
  assert.equal(done.isDone, true)
  assert.equal(done.report, '# Final')
})
check('flags error events', () => {
  const failed = normalizeEvent({ type: 'error', message: 'rate limited' })
  assert.equal(failed.isError, true)
  assert.equal(failed.status, 'failed')
})
check('uses the SSE event name when the body omits a type', () => {
  const step = normalizeEvent({ message: 'wrote section 2' }, 'agent_end')
  assert.equal(step.type, 'agent_end')
})
check('infers the agent from the node field', () => {
  const step = normalizeEvent({ node: 'writer_node', content: 'drafting' })
  assert.equal(step.agent, 'writer')
})

console.log('\nRun snapshot')
check('normalises a completed run', () => {
  const run = normalizeRun({
    status: 'COMPLETED',
    question: 'What changed in grid storage?',
    final_report: '# Grid storage\n\nSee [1].',
    sources: [{ title: 'NREL', url: 'https://nrel.gov/x' }],
    usage: { total_tokens: 8421 },
  })
  assert.equal(run.status, 'completed')
  assert.equal(run.tokens, 8421)
  assert.equal(run.sources.length, 1)
  assert.equal(run.question, 'What changed in grid storage?')
})
check('falls back to markdown links when no structured sources', () => {
  const run = normalizeRun({
    status: 'done',
    report: 'Body\n\n## Sources\n- [Ref](https://ref.example/1)',
  })
  assert.equal(run.sources.length, 1)
  assert.equal(run.sources[0].url, 'https://ref.example/1')
})
check('infers completion from the presence of a report', () => {
  assert.equal(normalizeRun({ report: 'text' }).status, 'completed')
})

console.log('\nTrace')
check('normalises a bare array', () => {
  const steps = normalizeTrace([
    { agent: 'planner', thought: 'decompose', duration_ms: 820 },
    { node: 'researcher', tool: 'web_search', input: { q: 'x' }, output: ['a'] },
  ])
  assert.equal(steps.length, 2)
  assert.equal(steps[0].agent, 'planner')
  assert.equal(steps[0].duration, 820)
  assert.equal(steps[1].tool, 'web_search')
  assert.equal(steps[1].index, 2)
})
check('normalises a wrapped trace object', () => {
  const steps = normalizeTrace({ trace: [{ agent: 'writer', message: 'drafting' }] })
  assert.equal(steps.length, 1)
  assert.equal(steps[0].agent, 'writer')
})
check('handles string entries', () => {
  const steps = normalizeTrace(['planner started'])
  assert.equal(steps[0].thought, 'planner started')
})
check('returns an empty list for null', () => {
  assert.deepEqual(normalizeTrace(null), [])
})

console.log(`\n${passed} checks passed.\n`)
