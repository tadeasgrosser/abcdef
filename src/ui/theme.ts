export type Theme = 'dark' | 'light'

const STORAGE_KEY = 'pybug:theme'

let current: Theme = load()

const listeners = new Set<() => void>()

function load(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

function apply(theme: Theme): void {
  document.documentElement.classList.toggle('light', theme === 'light')
}

export function getTheme(): Theme {
  return current
}

export function setTheme(theme: Theme): void {
  current = theme
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    /* storage unavailable */
  }
  apply(theme)
  for (const fn of listeners) fn()
}

export function subscribeTheme(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

apply(current)
