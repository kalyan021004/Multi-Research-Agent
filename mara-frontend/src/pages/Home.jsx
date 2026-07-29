import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Braces, GitBranch, Quote, Radio, ShieldCheck } from 'lucide-react'
import { startResearch, describeError } from '../services/api'
import { AGENTS } from '../services/normalize'
import { useToast } from '../hooks/useToast'
import { useResearchHistory } from '../hooks/useResearchHistory'
import { useTypewriter } from '../hooks/useTypewriter'
import { LogoMark } from '../components/Logo'
import ResearchInput from '../components/ResearchInput'
import GlassCard from '../components/GlassCard'

const ROTATING = [
  'a question you would give an analyst.',
  'a market you need mapped by Friday.',
  'a claim you want checked against sources.',
  'a literature scan with citations attached.',
]

const CAPABILITIES = [
  {
    icon: Radio,
    title: 'Watch it think',
    body: 'Every step the pipeline emits arrives over SSE and lands on the timeline as it happens — no spinner-and-pray.',
  },
  {
    icon: Quote,
    title: 'Cited by default',
    body: 'Inline markers link straight to the source card they came from, so any sentence can be checked in one click.',
  },
  {
    icon: Braces,
    title: 'Full trace, kept',
    body: 'Reasoning, tool calls, inputs and outputs for each step stay available after the run finishes.',
  },
  {
    icon: ShieldCheck,
    title: 'Survives a refresh',
    body: 'Runs rehydrate from the backend, and drop the stream and it falls back to polling without losing progress.',
  },
]

function AgentStrip() {
  return (
    <div className="relative mx-auto max-w-3xl">
      <div className="pointer-events-none absolute inset-x-[12%] top-6 hidden h-0.5 rounded-full sm:block"
        style={{ backgroundImage: 'linear-gradient(90deg,#2563EB,#6366F1,#8B5CF6,#C026D3)', opacity: 0.5 }}
        aria-hidden="true"
      />
      <ol className="grid grid-cols-2 gap-5 sm:grid-cols-4">
        {AGENTS.map((agent, index) => (
          <motion.li
            key={agent.key}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ delay: index * 0.09, duration: 0.45 }}
            className="relative flex flex-col items-center text-center"
          >
            <span
              className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-[13px] font-bold text-white"
              style={{ background: agent.color, boxShadow: `0 10px 30px -10px ${agent.color}` }}
            >
              {index + 1}
            </span>
            <p className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-white">
              {agent.label}
            </p>
            <p className="mt-1 text-[12px] leading-snug text-slate-500 dark:text-slate-400">
              {agent.role}
            </p>
          </motion.li>
        ))}
      </ol>
    </div>
  )
}

export function Home() {
  const [question, setQuestion] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()
  const { error: toastError } = useToast()
  const { addRun } = useResearchHistory()
  const { text } = useTypewriter(ROTATING)

  const handleSubmit = async (value) => {
    setSubmitting(true)
    try {
      const { run_id: runId } = await startResearch(value)
      addRun({ runId, question: value, status: 'running' })
      navigate(`/research/${runId}`)
    } catch (requestError) {
      toastError('Could not start the run', describeError(requestError))
      setSubmitting(false)
    }
  }

  return (
    <div className="px-5 pb-16 pt-10 sm:px-8 sm:pt-16">
      {/* ------------------------------------------------------------ hero */}
      <section className="mx-auto max-w-4xl text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-3xl"
          style={{ background: 'linear-gradient(135deg,rgba(37,99,235,0.12),rgba(192,38,211,0.12))' }}
        >
          <LogoMark size={54} animated />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="eyebrow mb-5"
        >
          Planner · Researcher · Supervisor · Writer
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16, duration: 0.55 }}
          className="text-balance font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl md:text-6xl"
        >
          Four agents, one
          <br className="hidden sm:block" /> <span className="text-gradient-animated">cited answer</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.24, duration: 0.55 }}
          className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-slate-500 sm:text-base dark:text-slate-400"
        >
          Hand the relay{' '}
          <span className="font-medium text-slate-700 dark:text-slate-200">
            {text}
            <span className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.15em] bg-brand-500 animate-caret" />
          </span>
        </motion.p>
      </section>

      {/* --------------------------------------------------- start research */}
      <motion.section
        id="start"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.32, duration: 0.6 }}
        className="mx-auto mt-11 max-w-3xl scroll-mt-24"
      >
        <ResearchInput
          value={question}
          onChange={setQuestion}
          onSubmit={handleSubmit}
          loading={submitting}
          autoFocus
        />
      </motion.section>

      {/* ------------------------------------------------------- the relay */}
      <section className="mx-auto mt-24 max-w-5xl">
        <div className="mb-10 text-center">
          <p className="eyebrow mb-3 flex items-center justify-center gap-1.5">
            <GitBranch className="h-3 w-3" aria-hidden="true" />
            How a run moves
          </p>
          <h2 className="font-display text-2xl font-bold sm:text-3xl">
            The question is passed down the line
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-slate-500 dark:text-slate-400">
            Each agent finishes its part before handing over. You see the baton
            move in real time.
          </p>
        </div>

        <AgentStrip />
      </section>

      {/* ------------------------------------------------------ capabilities */}
      <section className="mx-auto mt-24 max-w-5xl">
        <div className="grid gap-4 sm:grid-cols-2">
          {CAPABILITIES.map((item, index) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: index * 0.07, duration: 0.45 }}
            >
              <GlassCard hoverable className="h-full p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gradient-soft text-brand-500">
                  <item.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-[15px] font-semibold">{item.title}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {item.body}
                </p>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* -------------------------------------------------------------- cta */}
      <section className="mx-auto mt-20 max-w-3xl">
        <GlassCard strong className="relative overflow-hidden p-9 text-center">
          <span
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{ backgroundImage: 'linear-gradient(135deg,#2563EB,#7C3AED,#C026D3)' }}
            aria-hidden="true"
          />
          <div className="relative">
            <h2 className="font-display text-2xl font-bold">Ready when you are</h2>
            <p className="mx-auto mt-2.5 max-w-md text-[14.5px] leading-relaxed text-slate-500 dark:text-slate-400">
              Type a question above, or open a blank workspace and start from
              there.
            </p>
            <button
              type="button"
              onClick={() => navigate('/research')}
              className="btn-outline mx-auto mt-6 group"
            >
              Open the workspace
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </GlassCard>
      </section>
    </div>
  )
}

export default Home
