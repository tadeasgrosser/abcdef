import type { LeaderboardEntry, PlayerId, QualifierRound, RoundResult } from './types'

export interface PlayerTotals {
  totalMs: number
  misclicks: number
  rounds: RoundResult[]
}

export function qualifierTotals(
  rounds: QualifierRound[],
  playerIds: PlayerId[],
  limitMs: number,
): Map<PlayerId, PlayerTotals> {
  const map = new Map<PlayerId, PlayerTotals>()
  for (const id of playerIds) {
    let totalMs = 0
    let misclicks = 0
    const rs: RoundResult[] = []
    for (const round of rounds) {
      const res = round.results[id]
      if (!res) continue
      totalMs += res.timeMs ?? limitMs + res.penaltiesMs
      misclicks += res.misclicks
      rs.push(res)
    }
    map.set(id, { totalMs, misclicks, rounds: rs })
  }
  return map
}

/** Consecutive groups (in rank order) of players tied on totalMs AND misclicks. */
export function tieGroups(
  sorted: { playerId: PlayerId; totalMs: number; misclicks: number }[],
): PlayerId[][] {
  const groups: PlayerId[][] = []
  let i = 0
  while (i < sorted.length) {
    let j = i + 1
    while (
      j < sorted.length &&
      sorted[j].totalMs === sorted[i].totalMs &&
      sorted[j].misclicks === sorted[i].misclicks
    ) {
      j++
    }
    if (j - i > 1) groups.push(sorted.slice(i, j).map((s) => s.playerId))
    i = j
  }
  return groups
}

export function buildLeaderboard(
  rankedOrder: PlayerId[],
  totals: Map<PlayerId, PlayerTotals>,
  suddenDeathPlayers: Set<PlayerId>,
): LeaderboardEntry[] {
  return rankedOrder.map((playerId, index) => {
    const t = totals.get(playerId)
    return {
      playerId,
      rank: index + 1,
      totalMs: t?.totalMs ?? 0,
      misclicks: t?.misclicks ?? 0,
      rounds: t?.rounds ?? [],
      usedSuddenDeath: suddenDeathPlayers.has(playerId),
    }
  })
}
