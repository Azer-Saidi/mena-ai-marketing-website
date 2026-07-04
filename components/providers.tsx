'use client'

import * as React from 'react'
import { dictionaries, LANGUAGES, type Lang, type TranslationKey } from '@/lib/i18n'

type Theme = 'light' | 'dark'

type AppContextValue = {
  lang: Lang
  dir: 'ltr' | 'rtl'
  setLang: (lang: Lang) => void
  t: (key: TranslationKey) => string
  theme: Theme
  toggleTheme: () => void
}

const AppContext = React.createContext<AppContextValue | null>(null)

export function Providers({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = React.useState<Lang>('en')
  const [theme, setTheme] = React.useState<Theme>('light')

  // Read saved theme from localStorage after mount (avoids SSR hydration mismatch)
  React.useEffect(() => {
    const saved = localStorage.getItem('mena-ai-theme') as Theme | null
    if (saved === 'dark' || saved === 'light') setTheme(saved)
  }, [])

  const dir = React.useMemo(
    () => LANGUAGES.find((l) => l.code === lang)?.dir ?? 'ltr',
    [lang],
  )

  React.useEffect(() => {
    const root = document.documentElement
    root.setAttribute('lang', lang)
    root.setAttribute('dir', dir)
  }, [lang, dir])

  React.useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('mena-ai-theme', theme)
  }, [theme])

  const setLang = React.useCallback((next: Lang) => setLangState(next), [])
  const toggleTheme = React.useCallback(
    () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark')),
    [],
  )

  const t = React.useCallback(
    (key: TranslationKey) => dictionaries[lang][key] ?? dictionaries.en[key] ?? key,
    [lang],
  )

  const value = React.useMemo<AppContextValue>(
    () => ({ lang, dir, setLang, t, theme, toggleTheme }),
    [lang, dir, setLang, t, theme, toggleTheme],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = React.useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within Providers')
  return ctx
}
