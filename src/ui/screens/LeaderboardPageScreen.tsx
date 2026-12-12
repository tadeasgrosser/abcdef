import { useCallback, useEffect, useState } from 'react'
import { Panel, SectionTitle } from '../components/ui'
import { fmtSec } from '../lib'
import { t } from '../i18n'

interface BoardEntry {
  name: string
  totalMs: number
  misclicks: number
  at: number
}

const ROUNDS = [5, 10, 15]

export function LeaderboardPageScreen() {
  const [rounds, setRounds] = useState(5)
  const [loadedFor, setLoadedFor] = useState<number | null>(null)
  const [board, setBoard] = useState<BoardEntry[] | null>(null)
  const [error, setError] = useState(false)
  const loading = loadedFor !== rounds

  const resetBoard = () => {
    const what = window.prompt(
      t(
        `Reset the ${rounds}-round board? Type YES to confirm.`,
        `Vymazat žebříček pro ${rounds} kol? Napiš YES pro potvrzení.`,
      ),
    )
    if (what !== 'YES') return
    const key = window.prompt(t('Admin key:', 'Admin klíč:'))
    if (!key) return
    fetch(`/api/challenge/reset?rounds=${rounds}`, {
      method: 'POST',
      headers: { 'x-admin-key': key },
    })
      .then((res) => {
        if (!res.ok) {
          window.alert(res.status === 403 ? t('Wrong key.', 'Špatný klíč.') : t('Reset failed.', 'Vymazání se nepodařilo.'))
          return
        }
        setLoadedFor(null)
        load(rounds)
      })
      .catch(() => window.alert(t('Reset failed.', 'Vymazání se nepodařilo.')))
  }

  const load = useCallback((n: number) => {
    fetch(`/api/challenge/board?rounds=${n}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`status ${res.status}`)
        const data = (await res.json()) as { entries: BoardEntry[] }
        setBoard(data.entries)
        setError(false)
      })
      .catch(() => setError(true))
      .finally(() => setLoadedFor(n))
  }, [])

  useEffect(() => {
    load(rounds)
  }, [rounds, load])

  const tab = (active: boolean) =>
    `rounded-xl border px-4 py-2 text-sm font-bold transition ${
      active
        ? 'border-amber-400/60 bg-amber-400/10 text-amber-200'
        : 'border-white/10 bg-white/[0.02] text-slate-500 hover:border-white/25'
    }`

  return (
    <div className="mx-auto max-w-2xl py-8 rise">
      <SectionTitle>{t('Challenge leaderboard', 'Žebříček výzvy')}</SectionTitle>
      <p className="mt-2 text-sm text-slate-400">
        {t(
          'Best solo challenge times from every player who logged a result.',
          'Nejlepší časy z výzvy od všech hráčů, kteří si výsledek zapsali.',
        )}
      </p>
      <div className="mt-4 flex gap-2">
        {ROUNDS.map((n) => (
          <button key={n} type="button" onClick={() => setRounds(n)} className={tab(rounds === n)}>
            {n} {t('rounds', 'kol')}
          </button>
        ))}
      </div>
      <Panel className="mt-4 p-4">
        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">
            {t('Loading…', 'Načítám…')}
          </p>
        ) : error ? (
          <div className="py-6 text-center">
            <p className="text-sm text-rose-300">
              {t('Could not reach the leaderboard.', 'Žebříček není dostupný.')}
            </p>
            <button
              type="button"
              onClick={() => load(rounds)}
              className="mt-3 text-xs text-slate-400 underline transition hover:text-slate-200"
            >
              {t('Try again', 'Zkusit znovu')}
            </button>
          </div>
        ) : !board || board.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            {t(
              'No results yet — play a single challenge and log your time!',
              'Zatím žádné výsledky — zahraj si výzvu pro jednoho a zapiš svůj čas!',
            )}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-widest text-slate-500">
                  <th className="pb-2 pr-2">#</th>
                  <th className="pb-2 pr-2">{t('Player', 'Hráč')}</th>
                  <th className="pb-2 pr-2">{t('Total', 'Celkem')}</th>
                  <th className="pb-2 pr-2">{t('Miss', 'Špatné kliky')}</th>
                </tr>
              </thead>
              <tbody>
                {board.map((entry, i) => (
                  <tr key={`${entry.name}-${entry.at}`} className="border-t border-white/5">
                    <td className="py-2 pr-2 font-bold text-amber-300">{i + 1}</td>
                    <td className="py-2 pr-2 text-slate-200">{entry.name}</td>
                    <td className="py-2 pr-2 font-bold text-lime-300">{fmtSec(entry.totalMs)}</td>
                    <td className="py-2 pr-2 text-slate-400">{entry.misclicks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <button
        type="button"
        onClick={resetBoard}
        className="mt-4 text-[10px] uppercase tracking-widest text-slate-600 transition hover:text-rose-300"
      >
        {t('Reset this board', 'Vymazat tento žebříček')}
      </button>
    </div>
  )
}
