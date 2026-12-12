import { useMemo, useState } from 'react'
import { SNIPPETS } from '../../config/snippets'
import { SNIPPET_CATEGORIES } from '../../engine/categories'
import { findBugTokenId, tokenizePython } from '../../engine/pythonTokens'
import type { Snippet, SnippetCategory } from '../../engine/types'
import { Button, Panel, SectionTitle } from '../components/ui'
import { SnippetCode } from '../components/SnippetCode'
import { t } from '../i18n'
import { categoryName } from '../lib'
import { sfx } from '../sound'

function shuffled(n: number): number[] {
  const order = Array.from({ length: n }, (_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

export function PracticeScreen() {
  const [category, setCategory] = useState<SnippetCategory | 'all' | null>(null)
  const [order, setOrder] = useState<number[]>([])
  const [pos, setPos] = useState(0)
  const [solved, setSolved] = useState(false)
  const [wrongFlash, setWrongFlash] = useState(false)
  const [stats, setStats] = useState({ solved: 0, missed: 0 })

  const pool = useMemo<Snippet[]>(() => {
    const usable = SNIPPETS.filter((s) => findBugTokenId(s, tokenizePython(s.code)) !== null)
    return category === null || category === 'all'
      ? usable
      : usable.filter((s) => s.category === category)
  }, [category])

  const snippet = pool[order[pos] ?? 0] ?? pool[0] ?? null
  const bugId = useMemo(
    () => (snippet ? findBugTokenId(snippet, tokenizePython(snippet.code)) : null),
    [snippet],
  )

  if (category === null || !snippet || bugId === null) {
    return (
      <div className="mx-auto max-w-2xl py-8 rise">
        <SectionTitle>{t('Practice mode', 'Trénink')}</SectionTitle>
        <p className="mt-2 text-sm text-slate-400">
          {t(
            'No timer, no leaderboard — click the bug and read why it breaks. Pick what to drill:',
            'Žádný čas, žádný žebříček — klikni na bug a přečti si, proč je špatně. Vyber, co chceš trénovat:',
          )}
        </p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {SNIPPET_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCategory(c.id)
                setOrder(shuffled(SNIPPETS.filter((s) => s.category === c.id).length))
                setPos(0)
                setSolved(false)
                setStats({ solved: 0, missed: 0 })
              }}
              className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-left transition hover:border-cyan-400/50"
            >
              <span className="font-bold text-cyan-200">{categoryName(c.id)}</span>
              <span className="ml-2 text-xs text-slate-500">
                {SNIPPETS.filter((s) => s.category === c.id).length}
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setCategory('all')
              setOrder(shuffled(SNIPPETS.length))
              setPos(0)
              setSolved(false)
              setStats({ solved: 0, missed: 0 })
            }}
            className="rounded-xl border border-fuchsia-400/40 bg-fuchsia-500/10 px-4 py-3 text-left transition hover:border-fuchsia-300"
          >
            <span className="font-bold text-fuchsia-200">{t('Everything', 'Všechno')}</span>
            <span className="ml-2 text-xs text-slate-500">{SNIPPETS.length}</span>
          </button>
        </div>
      </div>
    )
  }

  const next = () => {
    setSolved(false)
    setWrongFlash(false)
    if (pos + 1 >= order.length) {
      setOrder(shuffled(pool.length))
      setPos(0)
    } else {
      setPos(pos + 1)
    }
  }

  const click = (tokenId: string) => {
    if (solved) return
    if (tokenId === bugId) {
      setSolved(true)
      setStats((s) => ({ ...s, solved: s.solved + 1 }))
      sfx.zap()
    } else {
      setWrongFlash(true)
      setStats((s) => ({ ...s, missed: s.missed + 1 }))
      sfx.buzz()
      window.setTimeout(() => setWrongFlash(false), 700)
    }
  }

  return (
    <div className="mx-auto max-w-2xl py-8 rise">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionTitle>{t('Practice mode', 'Trénink')}</SectionTitle>
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-full border border-lime-400/40 bg-lime-400/10 px-2.5 py-1 font-bold text-lime-300">
            ✓ {stats.solved}
          </span>
          <span className="rounded-full border border-rose-400/40 bg-rose-400/10 px-2.5 py-1 font-bold text-rose-300">
            ✗ {stats.missed}
          </span>
          <button
            type="button"
            onClick={() => setCategory(null)}
            className="text-slate-500 underline transition hover:text-slate-300"
          >
            {t('change set', 'změnit výběr')}
          </button>
        </div>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {categoryName(snippet.category)} · {t('bug', 'bug')} {pos + 1}/{order.length}
      </p>

      <div className="mt-4">
        <SnippetCode code={snippet.code} clickable={!solved} onTokenClick={click} />
      </div>
      {wrongFlash && (
        <p className="mt-2 text-sm font-bold text-rose-400">
          {t('Not that one — look again!', 'To není ono — podívej se znovu!')}
        </p>
      )}

      {solved && (
        <Panel className="mt-4 p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-lime-300">
            {t('Found it', 'Našel jsi to')}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            {t(snippet.explanation, snippet.explanationCs ?? snippet.explanation)}
          </p>
          <div className="mt-3">
            <Button onClick={next}>{t('Next bug ▸', 'Další bug ▸')}</Button>
          </div>
        </Panel>
      )}
    </div>
  )
}
