import { useEffect, useRef, useState } from 'react'
import { usePrefersReducedMotion } from './useMediaQuery'

/**
 * Types through a list of phrases, deleting between each.
 * Falls back to static text when the user prefers reduced motion.
 */
export function useTypewriter(phrases, options = {}) {
  const {
    typeSpeed = 42,
    deleteSpeed = 22,
    holdTime = 1900,
    startDelay = 350,
    loop = true,
  } = options

  const reducedMotion = usePrefersReducedMotion()
  const [text, setText] = useState('')
  const [phraseIndex, setPhraseIndex] = useState(0)
  const timer = useRef(null)

  const list = Array.isArray(phrases) ? phrases.filter(Boolean) : []
  const listKey = list.join('|')

  useEffect(() => {
    if (!list.length) return undefined

    if (reducedMotion) {
      setText(list[0])
      return undefined
    }

    let cancelled = false
    let index = 0
    let charCount = 0
    let deleting = false

    const schedule = (fn, delay) => {
      timer.current = setTimeout(() => {
        if (!cancelled) fn()
      }, delay)
    }

    const step = () => {
      const current = list[index]

      if (!deleting) {
        charCount += 1
        setText(current.slice(0, charCount))

        if (charCount === current.length) {
          const isLast = index === list.length - 1
          if (isLast && !loop) return
          deleting = true
          schedule(step, holdTime)
        } else {
          schedule(step, typeSpeed)
        }
        return
      }

      charCount -= 1
      setText(current.slice(0, charCount))

      if (charCount === 0) {
        deleting = false
        index = (index + 1) % list.length
        setPhraseIndex(index)
        schedule(step, typeSpeed * 3)
      } else {
        schedule(step, deleteSpeed)
      }
    }

    schedule(step, startDelay)

    return () => {
      cancelled = true
      if (timer.current) clearTimeout(timer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listKey, reducedMotion, typeSpeed, deleteSpeed, holdTime, startDelay, loop])

  return { text, phraseIndex, isStatic: reducedMotion }
}
