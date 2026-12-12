import type { Match, Player, PlayerId, RoundResult, SnippetCategory, TournamentState } from '../engine/types'
import { SNIPPET_CATEGORIES } from '../engine/categories'
import { t } from './i18n'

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

export function categoryName(id: SnippetCategory): string {
  const cat = SNIPPET_CATEGORIES.find((c) => c.id === id)
  return cat ? t(cat.label, cat.labelCs) : id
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

/** The live 1v1 the player is actually competing in, if any. */
export function myLiveMatch(state: TournamentState, playerId: PlayerId): Match | null {
  if (!state.liveRound || !state.bracket) return null
  const round = state.bracket.rounds[state.liveRound.roundIndex] ?? []
  return (
    round.find(
      (m) =>
        m.status === 'live' &&
        !m.isBye &&
        (m.playerA === playerId || m.playerB === playerId),
    ) ?? null
  )
}

/** True when exactly one human is in the room (solo playthrough mode). */
export function isSoloRun(state: TournamentState): boolean {
  if (state.humanId === null) return false
  return state.joinOrder.filter((id) => !state.players[id].isBot).length === 1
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
      return t('LOBBY', 'ČEKÁRNA')
    case 'qualifier':
      return state.round?.isSuddenDeath ? t('SUDDEN DEATH', 'VDĚLNÉ KOLO') : t('QUALIFIER', 'KVALIFIKACE')
    case 'qualifier-feedback':
      return t('ROUND REVIEW', 'ROZBOR KOLA')
    case 'leaderboard':
      return state.challenge
        ? t('CHALLENGE RESULT', 'VÝSLEDEK VÝZVY')
        : t('QUALIFIER RESULTS', 'VÝSLEDKY KVALIFIKACE')
    case 'bracket':
      return t('KNOCKOUT BRACKET', 'VYŘAZOVACÍ PAVOUK')
    case 'match':
      return t('1V1 BUG DUEL', 'SOUBOJ O BUG')
    case 'match-feedback':
      return t('MATCH REVIEW', 'ROZBOR ZÁPASU')
    case 'champion':
      return t('CHAMPION', 'ŠAMPION')
    default:
      return t('ARENA', 'ARÉNA')
  }
}

export interface CeremonyStat {
  label: string
  labelCs: string
  emoji: string
  value: string
  valueCs: string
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
      labelCs: 'Nejrychlejší nález',
      emoji: '⚡',
      value: fmtSec(fastest.ms),
      valueCs: fmtSec(fastest.ms),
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
      labelCs: 'Nejlepší série tipů',
      emoji: '🔮',
      value: `${bestStreak.best} in a row`,
      valueCs: `${bestStreak.best}× v řadě`,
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
      labelCs: 'Bramborová cena (nejvíc špatných kliků)',
      emoji: '🥔',
      value: `${potato[1]} misclicks`,
      valueCs: `${potato[1]} špatných kliků`,
      playerName: name(state, potato[0]),
    })
  }

  return stats
}
