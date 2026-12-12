import { useState } from 'react'
import type { GameConnection } from '../../engine/transport/GameConnection'
import type { TournamentState } from '../../engine/types'
import { Button, Chip, Panel, SectionTitle } from '../components/ui'
import { fmtSec, name } from '../lib'
import { t } from '../i18n'

interface BoardEntry {
  name: string
  totalMs: number
  misclicks: number
  at: number
}

function localBestKey(rounds: number): string {
  return `pybug:challenge:best:${rounds}`
}

function readLocalBest(rounds: number): BoardEntry | null {
  try {
    const raw = localStorage.getItem(localBestKey(rounds))
    return raw ? (JSON.parse(raw) as BoardEntry) : null
  } catch {
    return null
  }
}

function saveLocalBest(rounds: number, entry: BoardEntry): void {
  try {
    const best = readLocalBest(rounds)
    if (!best || entry.totalMs < best.totalMs) {
      localStorage.setItem(localBestKey(rounds), JSON.stringify(entry))
    }
  } catch {
    /* storage unavailable */
  }
}

export function ChallengeResultScreen({
  state,
  conn,
}: {
  state: TournamentState
  conn: GameConnection
}) {
  const rounds = state.config.qualifierRounds
  const myEntry = state.leaderboard?.find((e) => e.playerId === state.humanId) ?? null
  const [phase, setPhase] = useState<'choose' | 'logged' | 'local'>('choose')
  const [board, setBoard] = useState<BoardEntry[] | null>(null)
  const [best, setBest] = useState<BoardEntry | null>(() => readLocalBest(rounds))
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!myEntry) return null

  const logScore = async () => {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/challenge/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rounds,
          name: name(state, state.humanId),
          totalMs: myEntry.totalMs,
          misclicks: myEntry.misclicks,
        }),
      })
      if (!res.ok) throw new Error(`status ${res.status}`)
      const data = (await res.json()) as { entries: BoardEntry[] }
      setBoard(data.entries)
      setPhase('logged')
    } catch {
      setError(
        t(
          'Could not reach the leaderboard — check your connection and try again.',
          'Žebříček není dostupný — zkontroluj připojení a zkus to znovu.',
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  const keepLocal = () => {
    const entry: BoardEntry = {
      name: name(state, state.humanId),
      totalMs: myEntry.totalMs,
      misclicks: myEntry.misclicks,
      at: Date.now(),
    }
    saveLocalBest(rounds, entry)
    setBest(readLocalBest(rounds))
    setPhase('local')
  }

  const playAgain = () => {
    conn.host.rematch()
    conn.host.startChallenge(rounds)
  }

  const bestBeaten = best !== null && myEntry.totalMs < best.totalMs

  return (
    <div className="space-y-4 rise">
      <Panel className="border-amber-400/40 p-6 text-center">
        <SectionTitle>{t('Challenge complete', 'Výzva dokončena')}</SectionTitle>
        <p className="mt-2 text-sm text-slate-400">
          {rounds} {t('rounds', 'kol')} · {name(state, state.humanId)}
        </p>
        <p className="mt-3 bg-gradient-to-r from-amber-200 via-amber-300 to-cyan-300 bg-clip-text text-5xl font-black text-transparent">
          {fmtSec(myEntry.totalMs)}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Chip tone={myEntry.misclicks > 0 ? 'rose' : 'lime'}>
            {t('Misclicks', 'Špatné kliky')} {myEntry.misclicks}
          </Chip>
          {bestBeaten && (
            <Chip tone="amber">{'★ ' + t('New personal best!', 'Nový osobní rekord!')}</Chip>
          )}
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {myEntry.rounds.map((r, i) => (
            <span
              key={i}
              className="rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-1.5 text-xs"
            >
              <span className="text-slate-500">R{i + 1}</span>{' '}
              <span className={r.timeMs !== null ? 'font-bold text-lime-300' : 'text-rose-400'}>
                {r.timeMs !== null ? fmtSec(r.timeMs, 1) : '—'}
              </span>
            </span>
          ))}
        </div>
      </Panel>

      {phase === 'choose' && (
        <Panel className="p-4">
          <SectionTitle>{t('Save your result', 'Uložit výsledek')}</SectionTitle>
          <p className="mt-2 text-sm text-slate-400">
            {t(
              'Log it to the shared leaderboard next to other players, or keep it only on this device.',
              'Zapiš ho do společného žebříčku vedle ostatních hráčů, nebo ho nech jen v tomhle zařízení.',
            )}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button variant="amber" disabled={busy} onClick={() => void logScore()}>
              {busy
                ? t('Logging…', 'Ukládám…')
                : t('Log into leaderboard ▸', 'Zapsat do žebříčku ▸')}
            </Button>
            <Button variant="ghost" onClick={keepLocal}>
              {t('Keep it only local', 'Nechat jen lokálně')}
            </Button>
          </div>
          {error && (
            <p className="mt-3 rounded-lg border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-center text-sm text-rose-300">
              {error}
            </p>
          )}
        </Panel>
      )}

      {phase === 'logged' && board && (
        <Panel className="p-4">
          <SectionTitle>
            {t('Challenge leaderboard', 'Žebříček výzvy')} · {rounds} {t('rounds', 'kol')}
          </SectionTitle>
          <div className="mt-3 overflow-x-auto">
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
                {board.map((entry, i) => {
                  const mine =
                    entry.name === name(state, state.humanId) &&
                    entry.totalMs === myEntry.totalMs &&
                    entry.misclicks === myEntry.misclicks
                  return (
                    <tr
                      key={`${entry.name}-${entry.at}`}
                      className={`border-t border-white/5 ${mine ? 'bg-amber-500/5' : ''}`}
                    >
                      <td className="py-2 pr-2 font-bold text-amber-300">{i + 1}</td>
                      <td
                        className={`py-2 pr-2 ${mine ? 'font-bold text-amber-200' : 'text-slate-200'}`}
                      >
                        {entry.name}
                      </td>
                      <td className="py-2 pr-2 font-bold text-lime-300">{fmtSec(entry.totalMs)}</td>
                      <td className="py-2 pr-2 text-slate-400">{entry.misclicks}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {phase === 'local' && (
        <Panel className="p-4">
          <SectionTitle>{t('Kept local', 'Uloženo lokálně')}</SectionTitle>
          <p className="mt-2 text-sm text-slate-400">
            {t('Your result was not shared.', 'Tvůj výsledek nebyl nikam odeslán.')}
          </p>
          {best && (
            <p className="mt-2 text-sm text-slate-300">
              {t('Personal best', 'Osobní rekord')}:{' '}
              <span className="font-bold text-lime-300">{fmtSec(best.totalMs)}</span>{' '}
              <span className="text-slate-500">({best.name})</span>
            </p>
          )}
        </Panel>
      )}

      <div className="flex justify-center">
        <Button variant="magenta" onClick={playAgain}>
          {t('Play again ▸', 'Hrát znovu ▸')}
        </Button>
      </div>
    </div>
  )
}
