export interface EngineConfig {
  /** number of qualifier rounds (Phase B) */
  qualifierRounds: number
  /** countdown per qualifier round */
  qualifierLimitMs: number
  /** time added per wrong click */
  penaltyMs: number
  /** red-screen lockout after a wrong click */
  lockoutMs: number
  /** wrong clicks before a player is force-scored */
  misclickCap: number
  /** countdown per 1v1 duel game */
  duelLimitMs: number
  /** how long post-round feedback stays up when bots autoplay */
  qualifierFeedbackMs: number
  /** how long match feedback stays up when bots autoplay */
  matchFeedbackMs: number
}

export const DEFAULT_CONFIG: EngineConfig = {
  qualifierRounds: 5,
  qualifierLimitMs: 15000,
  penaltyMs: 3000,
  lockoutMs: 1500,
  misclickCap: 5,
  duelLimitMs: 30000,
  qualifierFeedbackMs: 8000,
  matchFeedbackMs: 5000,
}
