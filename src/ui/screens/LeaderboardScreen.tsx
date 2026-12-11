import type { GameConnection } from '../../engine/transport/GameConnection'
import type { TournamentState } from '../../engine/types'
import { Button, Chip, Panel, SectionTitle } from '../components/ui'
import { fmtSec, isSoloRun, name } from '../lib'
import { t } from '../i18n'

export function LeaderboardScreen({
  state,
  conn,
}: {
  state: TournamentState
  conn: GameConnection
}) {
  const board = state.leaderboard
  if (!board) return null

  return (
    <div className="space-y-4 rise">
      <Panel className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionTitle>
            {t('Qualifier results', 'Výsledky kvalifikace')} · {state.config.qualifierRounds}{' '}
            {t('rounds', 'kol')}
          </SectionTitle>
          <span className="text-xs text-slate-500">
            {t('ranked by total time, ties by fewest misclicks', 'řazeno podle celkového času, shody rozhoduje méně špatných kliků')}
          </span>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-widest text-slate-500">
                <th className="pb-2 pr-2">#</th>
                <th className="pb-2 pr-2">{t('Player', 'Hráč')}</th>
                <th className="pb-2 pr-2">{t('Total', 'Celkem')}</th>
                <th className="pb-2 pr-2">{t('Miss', 'Špatné kliky')}</th>
                {board[0]?.rounds.map((_, i) => (
                  <th key={i} className="pb-2 pr-2">
                    R{i + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {board.map((entry) => (
                <tr
                  key={entry.playerId}
                  className={`border-t border-white/5 ${
                    entry.playerId === state.humanId ? 'bg-cyan-500/5' : ''
                  }`}
                >
                  <td className="py-2 pr-2 font-bold text-cyan-300">{entry.rank}</td>
                  <td className="py-2 pr-2">
                    <span
                      className={
                        entry.playerId === state.humanId
                          ? 'font-bold text-cyan-200'
                          : 'text-slate-200'
                      }
                    >
                      {name(state, entry.playerId)}
                    </span>
                    {entry.usedSuddenDeath && (
                      <Chip tone="rose" className="ml-2">
                        SD
                      </Chip>
                    )}
                  </td>
                  <td className="py-2 pr-2 font-bold text-lime-300">{fmtSec(entry.totalMs)}</td>
                  <td className="py-2 pr-2 text-slate-400">{entry.misclicks}</td>
                  {entry.rounds.map((r, i) => (
                    <td key={i} className="py-2 pr-2 text-xs text-slate-400">
                      {r.timeMs !== null ? fmtSec(r.timeMs, 1) : '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <div className="flex justify-center">
        {isSoloRun(state) ? (
          <Button variant="magenta" onClick={() => conn.host.startBracket()}>
            {t('Next ▸ Start Knockout Bracket', 'Další ▸ Spustit pavouka')}
          </Button>
        ) : (
          <p className="text-xs text-slate-500">
            {t('Waiting for the host to start the knockout bracket…', 'Čeká se, až hostitel spustí vyřazovací pavouk…')}
          </p>
        )}
      </div>
    </div>
  )
}
