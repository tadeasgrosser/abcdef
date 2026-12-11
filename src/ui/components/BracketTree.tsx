import type { Match, TournamentState } from '../../engine/types'
import { name, seriesWins } from '../lib'
import { t } from '../i18n'

function seedNumber(state: TournamentState, id: string): number {
  const entry = state.leaderboard?.find((e) => e.playerId === id)
  return entry?.rank ?? 0
}

function WinPips({ won, lost }: { won: number; lost: number }) {
  const total = Math.max(won + lost, 2)
  return (
    <span className="flex shrink-0 gap-0.5">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`h-1.5 w-1.5 rounded-full ${
            i < won ? 'bg-lime-400' : i < won + lost ? 'bg-slate-600' : 'bg-white/10'
          }`}
        />
      ))}
    </span>
  )
}

function MatchCard({ state, match }: { state: TournamentState; match: Match }) {
  const [winsA, winsB] = seriesWins(match)
  const live = match.status === 'live'
  const done = match.status === 'done'
  const mine = match.playerA === state.humanId || match.playerB === state.humanId

  let lossesA = 0
  let lossesB = 0
  for (const game of match.games) {
    if (game.winner && game.winner !== match.playerA) lossesA++
    if (game.winner && game.winner !== match.playerB) lossesB++
  }

  const playerRow = (id: string | null, wins: number, losses: number) => {
    if (!id) return null
    const isWinner = match.winner === id
    const isLoser = done && match.winner !== null && !isWinner
    return (
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="shrink-0 rounded bg-white/5 px-1 text-[10px] tabular-nums text-slate-500">
            #{seedNumber(state, id)}
          </span>
          <span
            className={`truncate ${
              isWinner
                ? 'font-bold text-lime-300'
                : isLoser
                  ? 'text-slate-500 line-through decoration-slate-600'
                  : mine
                    ? 'font-semibold text-cyan-200'
                    : 'text-slate-200'
            }`}
          >
            {name(state, id)}
          </span>
        </span>
        {match.bestOf > 1 && match.games.length > 0 ? (
          <WinPips won={wins} lost={losses} />
        ) : match.winner === id ? (
          <span className="shrink-0 text-xs text-lime-300">✔</span>
        ) : null}
      </div>
    )
  }

  return (
    <div
      className={`w-56 rounded-xl border p-3 text-xs transition ${
        live
          ? 'border-cyan-400/70 bg-cyan-500/10 shadow-[0_0_20px_rgba(34,211,238,0.25)]'
          : mine
            ? 'border-cyan-400/40 bg-cyan-500/[0.04]'
            : done
              ? 'border-white/15 bg-white/[0.04]'
              : 'border-white/10 bg-white/[0.02]'
      }`}
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          {match.isGrandFinal
            ? t('Grand Final · Bo3', 'Finále · Bo3')
            : match.isBye
              ? match.round === 0
                ? t('VIP Break', 'VIP volný los')
                : t('Bye', 'Volný los')
              : `Bo3`}
        </span>
        {live && (
          <span className="flex items-center gap-1 text-[10px] font-bold text-cyan-300 live-pulse">
            ● {t('LIVE', 'ŽIVĚ')}
          </span>
        )}
        {done && match.winner && (
          <span className="text-[10px] font-bold text-slate-500">{t('Done', 'Hotovo')}</span>
        )}
      </div>
      {match.isBye ? (
        <div>
          {playerRow(match.playerA, 0, 0)}
          <div className="mt-1.5 text-[10px] text-slate-500">
            {t('Advances without playing', 'Postupuje bez hraní')}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {playerRow(match.playerA, winsA, lossesA)}
          <div className="flex items-center gap-2">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-[9px] uppercase tracking-widest text-slate-600">vs</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>
          {playerRow(match.playerB, winsB, lossesB)}
        </div>
      )}
    </div>
  )
}

function ChampionCard({ state }: { state: TournamentState }) {
  const champion = state.champion
  return (
    <div
      className={`w-56 rounded-xl border p-3 text-xs ${
        champion
          ? 'border-amber-300/60 bg-amber-400/10 shadow-[0_0_20px_rgba(252,211,77,0.2)]'
          : 'border-white/10 border-dashed bg-white/[0.02]'
      }`}
    >
      <div className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
        {t('Champion', 'Šampion')}
      </div>
      {champion ? (
        <div className="flex items-center gap-2">
          <span className="text-xl">🏆</span>
          <span className="bg-gradient-to-r from-amber-200 to-amber-400 bg-clip-text font-black text-transparent">
            {name(state, champion)}
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-slate-600">
          <span className="text-xl opacity-40">🏆</span>
          <span>{t('TBD', 'Se rozhodne')}</span>
        </div>
      )}
    </div>
  )
}

export function BracketTree({ state }: { state: TournamentState }) {
  if (!state.bracket) return null
  const total = state.bracket.rounds.length
  const roundName = (index: number): string => {
    if (total > 1 && index === total - 1) return t('Final', 'Finále')
    if (total > 2 && index === total - 2) return t('Semis', 'Semifinále')
    return t(`Round ${index + 1}`, `Kolo ${index + 1}`)
  }
  return (
    <div className="flex items-start gap-6 overflow-x-auto pb-2">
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
      <div className="shrink-0 self-center">
        <div className="mb-2 text-center text-[10px] font-bold uppercase tracking-[0.25em] text-slate-500">
          {t('Winner', 'Vítěz')}
        </div>
        <ChampionCard state={state} />
      </div>
    </div>
  )
}
