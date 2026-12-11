import type { Snippet } from './types'

/**
 * Picks snippets for a tournament, avoiding reuse until the pool is exhausted.
 * Each category holds 18 quick bugs and 2 tough ones; the qualifier plays four
 * quick rounds and finishes on a tough bug.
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

  /**
   * Rounds 1..N-1 draw quick bugs (difficulty 1); the final round draws one of
   * the tough ones (difficulty 3) that takes a medium-level student ~10-15s.
   */
  pickQualifier(roundIndex: number, totalRounds: number): Snippet | null {
    const hard = roundIndex === totalRounds - 1
    const target = hard ? 3 : 1
    const exact = this.items.filter((s) => s.difficulty === target)
    return this.take(exact.length > 0 ? exact : this.items)
  }

  pickMatch(): Snippet | null {
    return this.take(this.items)
  }

  reset(): void {
    this.used.clear()
  }
}
