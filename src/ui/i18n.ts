export type Lang = 'en' | 'cz'

let lang: Lang = (() => {
  try {
    return localStorage.getItem('pybug:lang') === 'cz' ? 'cz' : 'en'
  } catch {
    return 'en'
  }
})()

const listeners = new Set<() => void>()

export function getLang(): Lang {
  return lang
}

export function setLang(next: Lang): void {
  lang = next
  try {
    localStorage.setItem('pybug:lang', next)
  } catch {
    /* storage unavailable */
  }
  for (const listener of listeners) listener()
}

export function subscribeLang(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Inline two-language translation: t('English', 'Česky'). */
export function t(en: string, cz: string): string {
  return lang === 'cz' ? cz : en
}
