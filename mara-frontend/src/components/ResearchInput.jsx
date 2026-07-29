import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { CornerDownLeft, Lightbulb } from 'lucide-react'
import clsx from 'clsx'
import ResearchButton from './ResearchButton'

const MAX_LENGTH = 2000
const MIN_LENGTH = 8

/** Prompts shown as starting points, not results — the user can edit freely. */
const SUGGESTIONS = [
  'How are small modular reactors changing grid planning in 2026?',
  'Compare retrieval-augmented generation with long-context models for enterprise search.',
  'What does current evidence say about GLP-1 drugs and cardiovascular outcomes?',
  'Which battery chemistries are displacing lithium-ion, and where are they shipping?',
]

export function ResearchInput({
  value,
  onChange,
  onSubmit,
  loading = false,
  disabled = false,
  showSuggestions = true,
  autoFocus = false,
  placeholder = 'Ask a research question. Be specific — the Planner works better with scope.',
}) {
  const textareaRef = useRef(null)
  const [focused, setFocused] = useState(false)
  const [touched, setTouched] = useState(false)

  const trimmed = value.trim()
  const tooShort = trimmed.length > 0 && trimmed.length < MIN_LENGTH
  const canSubmit = trimmed.length >= MIN_LENGTH && !loading && !disabled

  // Grow with content, up to a cap.
  useEffect(() => {
    const node = textareaRef.current
    if (!node) return
    node.style.height = 'auto'
    node.style.height = `${Math.min(node.scrollHeight, 260)}px`
  }, [value])

  useEffect(() => {
    if (autoFocus) textareaRef.current?.focus()
  }, [autoFocus])

  const handleSubmit = () => {
    setTouched(true)
    if (!canSubmit) return
    onSubmit(trimmed)
  }

  const handleKeyDown = (event) => {
    // Enter submits; Shift+Enter adds a newline.
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="w-full">
      <motion.div
        animate={{
          boxShadow: focused
            ? '0 0 0 1px rgba(124,58,237,0.45), 0 22px 60px -18px rgba(79,70,229,0.5)'
            : '0 0 0 1px rgba(124,58,237,0.14), 0 12px 40px -20px rgba(79,70,229,0.35)',
        }}
        transition={{ duration: 0.25 }}
        className="glass glass-sheen rounded-4xl p-2.5 sm:p-3"
      >
        <label htmlFor="research-question" className="sr-only">
          Research question
        </label>

        <textarea
          id="research-question"
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value.slice(0, MAX_LENGTH))}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false)
            setTouched(true)
          }}
          rows={3}
          disabled={disabled}
          placeholder={placeholder}
          aria-describedby="research-hint"
          aria-invalid={touched && tooShort ? 'true' : 'false'}
          className="w-full resize-none border-0 bg-transparent px-4 py-3.5 font-sans text-[15px] leading-relaxed text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-60 dark:text-slate-100 dark:placeholder:text-slate-500 sm:text-base"
        />

        <div className="flex flex-col gap-3 px-2 pb-1 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span
              id="research-hint"
              className={clsx(
                'font-mono text-[11px]',
                touched && tooShort ? 'text-amber-500' : 'text-slate-400',
              )}
            >
              {touched && tooShort
                ? `Add ${MIN_LENGTH - trimmed.length} more characters`
                : `${trimmed.length}/${MAX_LENGTH}`}
            </span>
            <span className="hidden items-center gap-1 font-mono text-[11px] text-slate-400 sm:inline-flex">
              <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
              to send · Shift + Enter for a new line
            </span>
          </div>

          <ResearchButton
            onClick={handleSubmit}
            loading={loading}
            disabled={!canSubmit && !loading}
            size="md"
            className="w-full sm:w-auto"
          />
        </div>
      </motion.div>

      {showSuggestions && (
        <div className="mt-5">
          <p className="eyebrow mb-3 flex items-center gap-1.5">
            <Lightbulb className="h-3 w-3" aria-hidden="true" />
            Try one of these
          </p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((suggestion, index) => (
              <motion.button
                key={suggestion}
                type="button"
                onClick={() => {
                  onChange(suggestion)
                  textareaRef.current?.focus()
                }}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06 * index, duration: 0.35 }}
                className="glass max-w-full rounded-2xl px-3.5 py-2 text-left text-[12.5px] leading-snug text-slate-600 transition-all hover:-translate-y-0.5 hover:text-brand-600 dark:text-slate-300 dark:hover:text-brand-300"
              >
                {suggestion}
              </motion.button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default ResearchInput
