'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react'

/**
 * ThemeProvider — manages light / dark / system theme.
 *
 * - Writes `data-theme="light|dark"` on <html>, which our CSS tokens key off.
 * - "system" follows the OS preference live (prefers-color-scheme).
 * - Persists the user's choice in localStorage.
 *
 * The actual color values live in tokens.css under :root and
 * [data-theme="dark"]. This provider only flips the attribute.
 */

export type ThemeChoice = 'light' | 'dark' | 'system'

type ThemeContextValue = {
  choice: ThemeChoice
  resolved: 'light' | 'dark'
  setChoice: (c: ThemeChoice) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

const STORAGE_KEY = 'ilmmate-theme'

function systemPrefersDark(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function applyTheme(resolved: 'light' | 'dark') {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute('data-theme', resolved)
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [choice, setChoiceState] = useState<ThemeChoice>('system')
  const [resolved, setResolved] = useState<'light' | 'dark'>('light')

  // Load saved choice on mount
  useEffect(() => {
    let initial: ThemeChoice = 'system'
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as ThemeChoice | null
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        initial = saved
      }
    } catch {
      // ignore
    }
    setChoiceState(initial)
  }, [])

  // Resolve + apply whenever choice changes; also subscribe to system changes
  useEffect(() => {
    function resolve() {
      const r = choice === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : choice
      setResolved(r)
      applyTheme(r)
    }
    resolve()

    if (choice === 'system' && typeof window !== 'undefined') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      const handler = () => resolve()
      mq.addEventListener('change', handler)
      return () => mq.removeEventListener('change', handler)
    }
  }, [choice])

  const setChoice = useCallback((c: ThemeChoice) => {
    setChoiceState(c)
    try {
      localStorage.setItem(STORAGE_KEY, c)
    } catch {
      // ignore
    }
  }, [])

  return (
    <ThemeContext.Provider value={{ choice, resolved, setChoice }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    // Safe fallback if used outside provider
    return {
      choice: 'system',
      resolved: 'light',
      setChoice: () => {},
    }
  }
  return ctx
}
