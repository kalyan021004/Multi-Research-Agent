/* eslint-disable react-refresh/only-export-components -- context object and provider intentionally live together */
import { createContext, useCallback, useEffect, useMemo, useState } from 'react'

export const ThemeContext = createContext(null)

const STORAGE_KEY = 'mara-theme'

function readStoredTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    /* localStorage unavailable (private mode / blocked cookies) */
  }
  return null
}

function systemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => readStoredTheme() ?? systemTheme())
  const [followsSystem, setFollowsSystem] = useState(() => readStoredTheme() === null)

  // Reflect the theme on <html> so Tailwind's `dark:` variants apply.
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.style.colorScheme = theme
  }, [theme])

  // Track the OS preference until the user makes an explicit choice.
  useEffect(() => {
    if (!followsSystem || !window.matchMedia) return undefined

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (event) => setThemeState(event.matches ? 'dark' : 'light')

    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [followsSystem])

  const setTheme = useCallback((next) => {
    setThemeState(next)
    setFollowsSystem(false)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* persistence is best-effort */
    }
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }, [setTheme, theme])

  const useSystemTheme = useCallback(() => {
    setFollowsSystem(true)
    setThemeState(systemTheme())
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* persistence is best-effort */
    }
  }, [])

  const value = useMemo(
    () => ({ theme, isDark: theme === 'dark', followsSystem, setTheme, toggleTheme, useSystemTheme }),
    [theme, followsSystem, setTheme, toggleTheme, useSystemTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
