'use client'

import * as React from 'react'
import {
  dictionaries,
  LANG_COOKIE,
  LANG_STORAGE_KEY,
  LANGUAGES,
  type Lang,
  type TranslationKey,
} from '@/lib/i18n'

type Theme = 'light' | 'dark'

type AppContextValue = {
  lang: Lang
  dir: 'ltr' | 'rtl'
  setLang: (lang: Lang) => void
  t: (key: TranslationKey, params?: Record<string, string>) => string
  theme: Theme
  toggleTheme: () => void
}

const AppContext = React.createContext<AppContextValue | null>(null)

export function Providers({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = React.useState<Lang>('en')
  const [theme, setTheme] = React.useState<Theme>('light')
  const [themeReady, setThemeReady] = React.useState(false)

  // Read saved preferences after mount (avoids SSR hydration mismatch)
  React.useEffect(() => {
    const savedTheme = localStorage.getItem('mena-ai-theme') as Theme | null
    if (savedTheme === 'dark' || savedTheme === 'light') setTheme(savedTheme)
    setThemeReady(true)

    const savedLang = localStorage.getItem(LANG_STORAGE_KEY) as Lang | null
    if (savedLang === 'en' || savedLang === 'ar' || savedLang === 'fr') {
      setLangState(savedLang)
    }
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
    if (!themeReady) return
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('mena-ai-theme', theme)
  }, [theme, themeReady])

  const setLang = React.useCallback((next: Lang) => {
    setLangState(next)
    localStorage.setItem(LANG_STORAGE_KEY, next)
    document.cookie = `${LANG_COOKIE}=${next};path=/;max-age=31536000;SameSite=Lax`
  }, [])
  const toggleTheme = React.useCallback(
    () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark')),
    [],
  )

  const t = React.useCallback(
    (key: TranslationKey, params?: Record<string, string>) => {
      let value: string = dictionaries[lang][key] ?? dictionaries.en[key] ?? key
      if (params) {
        for (const [paramKey, paramValue] of Object.entries(params)) {
          value = value.replace(`{${paramKey}}`, paramValue)
        }
      }
      return value
    },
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
