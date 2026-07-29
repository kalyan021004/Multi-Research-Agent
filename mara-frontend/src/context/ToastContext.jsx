/* eslint-disable react-refresh/only-export-components -- context object and provider intentionally live together */
import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react'

export const ToastContext = createContext(null)

const DEFAULT_DURATION = 4500
const MAX_VISIBLE = 4

let counter = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const push = useCallback(
    ({ title, description, variant = 'info', duration = DEFAULT_DURATION, action }) => {
      counter += 1
      const id = `toast-${counter}`
      const toast = { id, title, description, variant, action }

      setToasts((current) => {
        // Collapse an identical toast that is already on screen.
        const duplicate = current.find(
          (item) => item.title === title && item.description === description,
        )
        const next = duplicate ? current.filter((item) => item.id !== duplicate.id) : current
        return [...next, toast].slice(-MAX_VISIBLE)
      })

      if (duration > 0) {
        timers.current.set(
          id,
          setTimeout(() => dismiss(id), duration),
        )
      }
      return id
    },
    [dismiss],
  )

  // Clear pending timers on unmount.
  useEffect(() => {
    const pending = timers.current
    return () => {
      pending.forEach((timer) => clearTimeout(timer))
      pending.clear()
    }
  }, [])

  const value = useMemo(
    () => ({
      toasts,
      dismiss,
      toast: push,
      success: (title, description, options) => push({ ...options, title, description, variant: 'success' }),
      error: (title, description, options) =>
        push({ ...options, title, description, variant: 'error', duration: options?.duration ?? 7000 }),
      info: (title, description, options) => push({ ...options, title, description, variant: 'info' }),
      warning: (title, description, options) => push({ ...options, title, description, variant: 'warning' }),
    }),
    [toasts, dismiss, push],
  )

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
}
