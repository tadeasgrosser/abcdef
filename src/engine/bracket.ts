import type { PlayerId } from './types'

export interface SeedPairing {
  pairs: [PlayerId, PlayerId][]
  bye: PlayerId | null
}

/**
 * Pairs #1 vs #N, #2 vs #N-1, ... by seed order.
 * Odd count: highest-seeded player without a previous bye gets the bye;
 * if everyone has had one, the highest seed gets it again.
 */
export function pairSeeds(
  seeded: PlayerId[],
  byesAwarded: PlayerId[],
): SeedPairing {
  if (seeded.length <= 1) return { pairs: [], bye: seeded[0] ?? null }

  let rest = [...seeded]
  let bye: PlayerId | null = null

  if (rest.length % 2 === 1) {
    bye = rest.find((id) => !byesAwarded.includes(id)) ?? rest[0]
    rest = rest.filter((id) => id !== bye)
  }

  const pairs: [PlayerId, PlayerId][] = []
  for (let i = 0; i < rest.length / 2; i++) {
    pairs.push([rest[i], rest[rest.length - 1 - i]])
  }
  return { pairs, bye }
}
