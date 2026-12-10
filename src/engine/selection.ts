import type { Snippet } from './types'

/**
 * Picks snippets for a tournament, avoiding reuse until the pool is exhausted.
 * Qualifier rounds ramp difficulty 1 -> 3 across the rounds.
 */
export class SnippetPool {
  private used = new Set<string>()
  private items: Snippet[]
  private rng: () => number

  constructor(items: Snippet[], rng: () => number = Math.random) {
    this.items = items
    this.rng = rng
  }

  private take(candidates: Snippet[]): Snippet | null {
    if (candidates.length === 0) return null
    const fresh = candidates.filter((s) => !this.used.has(s.id))
    const pool = fresh.length > 0 ? fresh : candidates
    const pick = pool[Math.floor(this.rng() * pool.length)]
    this.used.add(pick.id)
    return pick
  }

  pickQualifier(roundIndex: number, totalRounds: number): Snippet | null {
    const ratio = totalRounds <= 1 ? 1 : roundIndex / (totalRounds - 1)
    const target = Math.min(3, Math.max(1, 1 + Math.floor(ratio * 3))) as 1 | 2 | 3
    const exact = this.items.filter((s) => s.difficulty === target)
    const near = this.items.filter((s) => Math.abs(s.difficulty - target) === 1)
    return this.take(exact.length > 0 ? exact : near.length > 0 ? near : this.items)
  }

  pickMatch(): Snippet | null {
    return this.take(this.items)
  }

  reset(): void {
    this.used.clear()
  }
}
