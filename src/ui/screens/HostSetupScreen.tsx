import { useState } from 'react'
import type { BotDifficulty, SnippetCategory } from '../../engine/types'
import type { GameConnection } from '../../engine/transport/GameConnection'
import { SNIPPETS } from '../../config/snippets'
import { ALL_CATEGORIES, SNIPPET_CATEGORIES } from '../../engine/categories'
import { Button, Panel, SectionTitle } from '../components/ui'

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

  const toggle = (id: SnippetCategory) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    )
  }

  const poolSize = SNIPPETS.filter((s) => selected.includes(s.category)).length

  const continueRun = () => {
    conn.host.setCategories(selected)
    if (solo) conn.host.setBotDifficulty(difficulty)
    onContinue()
  }

  return (
    <div className="flex justify-center py-10">
      <Panel className="w-full max-w-xl p-6 rise">
        <SectionTitle>{solo ? 'Single player run' : 'Host a tournament'}</SectionTitle>
        <p className="mt-2 text-sm text-slate-400">
          {solo
            ? 'Choose which bug categories you will face. You will play 5 qualifier rounds against 5 bots, then the seeded knockout bracket.'
            : 'Choose which bug categories your students will face. You can change this any time before the qualifier starts.'}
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
                  {cat.label}
                </span>
                <span
                  className={`text-xs tabular-nums ${active ? 'text-cyan-400/80' : 'text-slate-600'}`}
                >
                  {count} bugs
                </span>
              </button>
            )
          })}
        </div>

        {solo && (
          <div className="mt-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Bot difficulty
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['easy', 'medium', 'hard'] as BotDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={`rounded-xl border px-3 py-2 text-sm font-bold capitalize transition ${
                    difficulty === d
                      ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-200'
                      : 'border-white/10 bg-white/[0.02] text-slate-500 hover:border-white/25'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="mt-4 text-center text-xs text-slate-500">
          {selected.length}/5 categories · {poolSize} snippets in the pool
          {selected.length === 0 && (
            <span className="text-rose-400"> — pick at least one</span>
          )}
        </p>

        <div className="mt-6 flex gap-2">
          <Button variant="ghost" onClick={onBack}>
            Back
          </Button>
          <Button
            className="flex-1"
            disabled={selected.length === 0}
            onClick={continueRun}
          >
            {solo ? 'Start solo run ▸' : 'Continue → Get room code'}
          </Button>
        </div>
      </Panel>
    </div>
  )
}
