import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { getInitialLang, translate } from '../lib/i18n'
import type { Lang } from '../lib/i18n'
import { LANG_KEY } from '../lib/i18n'

type Theme = 'light' | 'dark'
const THEME_KEY = 'ebv_theme'

interface UiContextValue {
  theme: Theme
  toggleTheme: () => void
  lang: Lang
  setLang: (lang: Lang) => void
  t: (key: string) => string
}

const UiContext = createContext<UiContextValue | null>(null)

function getInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  } catch {
    return 'light'
  }
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const [lang, setLangState] = useState<Lang>(getInitialLang)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // Bỏ qua.
    }
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem(LANG_KEY, lang)
    } catch {
      // Bỏ qua.
    }
  }, [lang])

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  }, [])

  const setLang = useCallback((l: Lang) => setLangState(l), [])

  const t = useCallback((key: string) => translate(lang, key), [lang])

  const value = useMemo<UiContextValue>(
    () => ({ theme, toggleTheme, lang, setLang, t }),
    [theme, toggleTheme, lang, setLang, t],
  )

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>
}

export function useUi(): UiContextValue {
  const ctx = useContext(UiContext)
  if (!ctx) throw new Error('useUi phải dùng trong <UiProvider>.')
  return ctx
}
