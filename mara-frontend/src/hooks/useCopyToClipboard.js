import { useCallback, useEffect, useRef, useState } from 'react'

/** Clipboard write with a "copied" flag, and a fallback for insecure origins. */
export function useCopyToClipboard(resetAfter = 2000) {
  const [copied, setCopied] = useState(false)
  const timer = useRef(null)

  useEffect(() => () => timer.current && clearTimeout(timer.current), [])

  const copy = useCallback(
    async (text) => {
      const value = String(text ?? '')
      if (!value) return false

      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(value)
        } else {
          const area = document.createElement('textarea')
          area.value = value
          area.setAttribute('readonly', '')
          area.style.position = 'fixed'
          area.style.opacity = '0'
          document.body.appendChild(area)
          area.select()
          document.execCommand('copy')
          document.body.removeChild(area)
        }

        setCopied(true)
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(() => setCopied(false), resetAfter)
        return true
      } catch {
        setCopied(false)
        return false
      }
    },
    [resetAfter],
  )

  return { copied, copy }
}
