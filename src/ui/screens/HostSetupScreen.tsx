import { useState } from 'react'
import type { BotDifficulty, SnippetCategory } from '../../engine/types'
import type { GameConnection } from '../../engine/transport/GameConnection'
import { SNIPPETS } from '../../config/snippets'
import { ALL_CATEGORIES, SNIPPET_CATEGORIES } from '../../engine/categories'
import { t } from '../i18n'
import { Button, Panel, SectionTitle } from '../components/ui'

const ROUND_OPTIONS = [3, 5, 10]
const TIMER_OPTIONS = [10000, 15000, 20000]

export function HostSetupScreen({
  conn,
  solo = false,
  onContinue,
  onBack,
}: {
  conn: GameConnection
  solo?: boolean
  onContinue: () => void
  onBack: () => void
}) {
  const [selected, setSelected] = useState<SnippetCategory[]>([...ALL_CATEGORIES])
  const [difficulty, setDifficulty] = useState<BotDifficulty>('medium')
  const [rounds, setRounds] = useState(5)
  const [timerMs, setTimerMs] = useState(15000)

  const toggle = (id: SnippetCategory) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    )
  }

  const poolSize = SNIPPETS.filter((s) => selected.includes(s.category)).length

  const continueRun = () => {
    conn.host.setCategories(selected)
    conn.host.setGameSetup(rounds, timerMs)
    if (solo) conn.host.setBotDifficulty(difficulty)
    onContinue()
  }

  const optionButton = (active: boolean) =>
    `rounded-xl border px-3 py-2 text-sm font-bold transition ${
      active
        ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-200'
        : 'border-white/10 bg-white/[0.02] text-slate-500 hover:border-white/25'
    }`

  return (
    <div className="flex justify-center py-10">
      <Panel className="w-full max-w-xl p-6 rise">
        <SectionTitle>
          {solo ? t('Single player run', 'Hra pro jednoho hráče') : t('Host a tournament', 'Hostit turnaj')}
        </SectionTitle>
        <p className="mt-2 text-sm text-slate-400">
          {solo
            ? t(
                'Choose which bug categories you will face. You will play qualifier rounds against bots, then the seeded knockout bracket.',
                'Vyber bugové kategorie, které budeš řešit. Odehraješ kvalifikační kola proti botům a pak nasazený vyřazovací pavouk.',
              )
            : t(
                'Choose which bug categories your students will face. You can change this any time before the qualifier starts.',
                'Vyber bugové kategorie pro své studenty. Změnit to jde kdykoliv před startem kvalifikace.',
              )}
        </p>

        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          {SNIPPET_CATEGORIES.map((cat) => {
            const active = selected.includes(cat.id)
            const count = SNIPPETS.filter((s) => s.category === cat.id).length
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => toggle(cat.id)}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                  active
                    ? 'border-cyan-400/60 bg-cyan-400/10'
                    : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                }`}
              >
                <span
                  className={`text-sm font-bold ${active ? 'text-cyan-200' : 'text-slate-500'}`}
                >
                  {t(cat.label, cat.labelCs)}
                </span>
                <span
                  className={`text-xs tabular-nums ${active ? 'text-cyan-400/80' : 'text-slate-600'}`}
                >
                  {count} {t('bugs', 'bugů')}
                </span>
              </button>
            )
          })}
        </div>

        <p className="mt-4 text-center text-xs text-slate-500">
          {selected.length}/5 {t('categories', 'kategorií')} · {poolSize}{' '}
          {t('snippets in the pool', 'snippetů ve výběru')}
          {selected.length === 0 && (
            <span className="text-rose-400"> — {t('pick at least one', 'vyber aspoň jednu')}</span>
          )}
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t('Qualifier rounds', 'Kvalifikační kola')}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {ROUND_OPTIONS.map((r) => (
                <button key={r} type="button" onClick={() => setRounds(r)} className={optionButton(rounds === r)}>
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t('Time per round', 'Čas na kolo')}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {TIMER_OPTIONS.map((ms) => (
                <button
                  key={ms}
                  type="button"
                  onClick={() => setTimerMs(ms)}
                  className={optionButton(timerMs === ms)}
                >
                  {ms / 1000}s
                </button>
              ))}
            </div>
          </div>
        </div>

        {solo && (
          <div className="mt-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t('Bot difficulty', 'Obtížnost botů')}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['easy', 'medium', 'hard'] as BotDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={optionButton(difficulty === d)}
                >
                  {t(d[0].toUpperCase() + d.slice(1), { easy: 'Lehká', medium: 'Střední', hard: 'Těžká' }[d])}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 flex gap-2">
          <Button variant="ghost" onClick={onBack}>
            {t('Back', 'Zpět')}
          </Button>
          <Button className="flex-1" disabled={selected.length === 0} onClick={continueRun}>
            {solo
              ? t('Start solo run ▸', 'Spustit ▸')
              : t('Continue → Get room code', 'Pokračovat → Kód místnosti')}
          </Button>
        </div>
      </Panel>
    </div>
  )
}
