import type { Match, Player, PlayerId, RoundResult, TournamentState } from '../engine/types'

export function fmtSec(ms: number, digits = 2): string {
  return `${(ms / 1000).toFixed(digits)}s`
}

export function pkey(matchId: string, gameIndex: number): string {
  return `${matchId}:g${gameIndex}`
}

export function name(state: TournamentState, id: PlayerId | null | undefined): string {
  if (!id) return '—'
  return state.players[id]?.name ?? id
}

export function myRoundResult(state: TournamentState): RoundResult | null {
  if (!state.humanId || !state.round) return null
  return state.round.results[state.humanId] ?? null
}

export function matchOf(state: TournamentState, matchId: string): Match | null {
  if (!state.bracket) return null
  for (const round of state.bracket.rounds) {
    const match = round.find((m) => m.id === matchId)
    if (match) return match
  }
  return null
}

export function inLiveMatch(state: TournamentState, playerId: PlayerId): boolean {
  if (!state.liveMatch) return false
  const match = matchOf(state, state.liveMatch.matchId)
  if (!match) return false
  return playerId === match.playerA || playerId === match.playerB
}

export function eliminatedIds(state: TournamentState): Set<PlayerId> {
  const out = new Set<PlayerId>()
  if (!state.bracket) return out
  for (const round of state.bracket.rounds) {
    for (const match of round) {
      if (match.isBye || match.status !== 'done' || !match.winner) continue
      for (const id of [match.playerA, match.playerB]) {
        if (id && id !== match.winner) out.add(id)
      }
    }
  }
  return out
}

export function myNextMatch(state: TournamentState, playerId: PlayerId): Match | null {
  if (!state.bracket) return null
  const round = state.bracket.rounds[state.bracket.currentRound] ?? []
  return (
    round.find(
      (m) =>
        !m.isBye &&
        m.status !== 'done' &&
        (m.playerA === playerId || m.playerB === playerId),
    ) ?? null
  )
}

export function seriesWins(match: Match): [number, number] {
  let a = 0
  let b = 0
  for (const game of match.games) {
    if (game.winner === match.playerA) a++
    else if (game.winner === match.playerB) b++
  }
  return [a, b]
}

export interface PredictionTarget {
  key: string
  match: Match
  nextGame: number
}

export function openPredictionTargets(state: TournamentState): PredictionTarget[] {
  if (!state.bracket || !state.humanId) return []
  const targets: PredictionTarget[] = []
  const round = state.bracket.rounds[state.bracket.currentRound] ?? []
  for (const match of round) {
    if (match.isBye) continue
    if (match.playerA === state.humanId || match.playerB === state.humanId) continue
    if (match.status === 'upcoming') {
      targets.push({ key: pkey(match.id, match.games.length), match, nextGame: match.games.length })
    } else if (
      match.status === 'live' &&
      state.stage === 'match-feedback' &&
      state.matchFeedback &&
      !state.matchFeedback.matchDone
    ) {
      targets.push({ key: pkey(match.id, match.games.length), match, nextGame: match.games.length })
    }
  }
  return targets
}

export function myPrediction(state: TournamentState, key: string): PlayerId | null {
  if (!state.humanId) return null
  return state.predictions[key]?.[state.humanId] ?? null
}

export interface PredictionStreak {
  player: Player
  streak: number
  best: number
  hits: number
  total: number
}

export function predictionStreaks(state: TournamentState): PredictionStreak[] {
  const order: string[] = []
  if (state.bracket) {
    for (const round of state.bracket.rounds) {
      for (const match of round) {
        for (let g = 0; g < match.games.length; g++) order.push(pkey(match.id, g))
      }
    }
  }
  const out: PredictionStreak[] = []
  for (const playerId of Object.keys(state.predictionLog)) {
    const records = state.predictionLog[playerId]
    const resolved: boolean[] = []
    let best = 0
    let run = 0
    for (const key of order) {
      const record = records[key]
      if (!record || record.correct === null) continue
      resolved.push(record.correct)
      if (record.correct) {
        run++
        best = Math.max(best, run)
      } else {
        run = 0
      }
    }
    let streak = 0
    for (let i = resolved.length - 1; i >= 0; i--) {
      if (resolved[i]) streak++
      else break
    }
    const player = state.players[playerId]
    if (player) {
      out.push({
        player,
        streak,
        best,
        hits: resolved.filter(Boolean).length,
        total: resolved.length,
      })
    }
  }
  return out.sort((a, b) => b.streak - a.streak || b.best - a.best)
}

export function stageLabel(state: TournamentState): string {
  switch (state.stage) {
    case 'lobby':
      return 'LOBBY'
    case 'qualifier':
      return state.round?.isSuddenDeath ? 'SUDDEN DEATH' : 'QUALIFIER'
    case 'qualifier-feedback':
      return 'ROUND REVIEW'
    case 'leaderboard':
      return 'QUALIFIER RESULTS'
    case 'bracket':
      return 'KNOCKOUT BRACKET'
    case 'match':
      return '1V1 BUG DUEL'
    case 'match-feedback':
      return 'MATCH REVIEW'
    case 'champion':
      return 'CHAMPION'
    default:
      return 'ARENA'
  }
}

export interface CeremonyStat {
  label: string
  emoji: string
  value: string
  playerName: string | null
}

/** Headline stats for the champion ceremony. */
export function ceremonyStats(state: TournamentState): CeremonyStat[] {
  const stats: CeremonyStat[] = []

  let fastest: { player: PlayerId; ms: number } | null = null
  for (const round of state.rounds) {
    for (const [playerId, result] of Object.entries(round.results)) {
      if (result.outcome === 'clicked' && result.timeMs !== null) {
        if (!fastest || result.timeMs < fastest.ms) fastest = { player: playerId, ms: result.timeMs }
      }
    }
  }
  if (state.bracket) {
    for (const round of state.bracket.rounds) {
      for (const match of round) {
        for (const game of match.games) {
          if (game.winner && game.winnerTimeMs !== null) {
            if (!fastest || game.winnerTimeMs < fastest.ms) {
              fastest = { player: game.winner, ms: game.winnerTimeMs }
            }
          }
        }
      }
    }
  }
  if (fastest) {
    stats.push({
      label: 'Fastest find',
      emoji: '⚡',
      value: fmtSec(fastest.ms),
      playerName: name(state, fastest.player),
    })
  }

  const streaks = predictionStreaks(state)
  const bestStreak = streaks.reduce<PredictionStreak | null>(
    (best, entry) => (!best || entry.best > best.best ? entry : best),
    null,
  )
  if (bestStreak && bestStreak.best >= 2) {
    stats.push({
      label: 'Best prediction streak',
      emoji: '🔮',
      value: `${bestStreak.best} in a row`,
      playerName: bestStreak.player.name,
    })
  }

  const misclickTotals = new Map<PlayerId, number>()
  const bump = (playerId: string, count: number) => {
    misclickTotals.set(playerId, (misclickTotals.get(playerId) ?? 0) + count)
  }
  for (const round of state.rounds) {
    for (const [playerId, result] of Object.entries(round.results)) bump(playerId, result.misclicks)
  }
  if (state.bracket) {
    for (const round of state.bracket.rounds) {
      for (const match of round) {
        for (const game of match.games) {
          for (const [playerId, count] of Object.entries(game.misclicks)) bump(playerId, count)
        }
      }
    }
  }
  const potato = [...misclickTotals.entries()].sort((a, b) => b[1] - a[1])[0]
  if (potato && potato[1] > 0) {
    stats.push({
      label: 'Potato award (most misclicks)',
      emoji: '🥔',
      value: `${potato[1]} misclicks`,
      playerName: name(state, potato[0]),
    })
  }

  return stats
}
