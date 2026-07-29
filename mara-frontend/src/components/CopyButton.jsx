import clsx from 'clsx'
import { Check, Copy } from 'lucide-react'
import { useCopyToClipboard } from '../hooks/useCopyToClipboard'
import { useToast } from '../hooks/useToast'

/** Copies `value`, confirming inline and (optionally) via toast. */
export function CopyButton({ value, label = 'Copy', copiedLabel = 'Copied', className, iconOnly = false, notify = false }) {
  const { copied, copy } = useCopyToClipboard()
  const { success, error } = useToast()

  const handleClick = async () => {
    const ok = await copy(value)
    if (!notify) return
    if (ok) success('Copied', 'The content is on your clipboard.')
    else error('Copy failed', 'Your browser blocked clipboard access.')
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={copied ? copiedLabel : label}
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all',
        'text-slate-500 hover:bg-slate-900/5 hover:text-slate-900',
        'dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white',
        className,
      )}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {!iconOnly && <span>{copied ? copiedLabel : label}</span>}
    </button>
  )
}

export default CopyButton
