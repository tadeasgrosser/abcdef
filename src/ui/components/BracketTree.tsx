import type { Match, TournamentState } from '../../engine/types'
import { name, seriesWins } from '../lib'
import { Chip } from './ui'

function seedNumber(state: TournamentState, id: string): number {
  const entry = state.leaderboard?.find((e) => e.playerId === id)
  return entry?.rank ?? 0
}

function MatchCard({ state, match }: { state: TournamentState; match: Match }) {
  const [winsA, winsB] = seriesWins(match)
  const live = match.status === 'live'

  const playerRow = (id: string | null, wins: number) => {
    if (!id) return null
    const isWinner = match.winner === id
    const isLoser = match.status === 'done' && match.winner !== null && !isWinner
    return (
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5">
          <span className="text-[10px] text-slate-500">#{seedNumber(state, id)}</span>
          <span
            className={
              isWinner
                ? 'font-bold text-cyan-300'
                : isLoser
                  ? 'text-slate-500'
                  : 'text-slate-200'
            }
          >
            {name(state, id)}
          </span>
        </span>
        {match.bestOf > 1 && match.games.length > 0 && (
          <span className="text-xs text-slate-400">{wins}</span>
        )}
      </div>
    )
  }

  return (
    <div
      className={`w-52 rounded-lg border p-2.5 text-xs ${
        live
          ? 'border-cyan-400/60 bg-cyan-500/5 shadow-[0_0_16px_rgba(34,211,238,0.15)]'
          : 'border-white/10 bg-white/[0.03]'
      }`}
    >
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-widest text-slate-500">
          {match.isGrandFinal
            ? `Grand Final · Game ${match.games.length + 1}/3`
            : `Match ${match.order + 1} · Bo3`}
        </span>
        {live && (
          <span className="flex items-center gap-1 text-[10px] font-bold text-cyan-300 live-pulse">
            ● LIVE
          </span>
        )}
      </div>
      {match.isBye ? (
        <div>
          {playerRow(match.playerA, 0)}
          <div className="mt-1.5">
            <Chip tone={match.round === 0 ? 'magenta' : 'slate'}>
              {match.round === 0 ? 'VIP Break' : 'Bye'}
            </Chip>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          {playerRow(match.playerA, winsA)}
          <div className="text-center text-[10px] text-slate-600">vs</div>
          {playerRow(match.playerB, winsB)}
        </div>
      )}
    </div>
  )
}

export function BracketTree({ state }: { state: TournamentState }) {
  if (!state.bracket) return null
  const total = state.bracket.rounds.length
  const roundName = (index: number): string => {
    if (total > 1 && index === total - 1) return 'Final'
    if (total > 2 && index === total - 2) return 'Semis'
    return `Round ${index + 1}`
  }
  return (
    <div className="flex gap-6 overflow-x-auto pb-2">
      {state.bracket.rounds.map((round, ri) => (
        <div key={ri} className="shrink-0">
          <div className="mb-2 text-center text-[10px] font-bold uppercase tracking-[0.25em] text-slate-500">
            {roundName(ri)}
          </div>
          <div className="flex flex-col justify-around gap-4">
            {round.map((match) => (
              <MatchCard key={match.id} state={state} match={match} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
