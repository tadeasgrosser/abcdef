import type { EngineConfig } from './config'

export type PlayerId = string

export type BotDifficulty = 'easy' | 'medium' | 'hard'

export type SnippetCategory =
  | 'syntax'
  | 'conditionals'
  | 'while'
  | 'variables'
  | 'math'

export interface Snippet {
  id: string
  title: string
  category: SnippetCategory
  difficulty: 1 | 2 | 3
  code: string
  /** 0-based line index of the buggy line */
  bugLine: number
  /** exact token text on that line that is the bug */
  bugMatch: string
  /** nth occurrence of bugMatch on the line (0-based, default 0) */
  bugOccurrence?: number
  /** missing-token bugs: gap index on bugLine where the token should be
   *  (gap i = before the i-th non-whitespace token; count = end of line) */
  bugGap?: number
  explanation: string
  /** Czech version of the explanation, shown when the UI language is CZ */
  explanationCs?: string
}

export type Stage =
  | 'lobby'
  | 'qualifier'
  | 'qualifier-feedback'
  | 'leaderboard'
  | 'bracket'
  | 'match'
  | 'match-feedback'
  | 'champion'

export interface Player {
  id: PlayerId
  name: string
  isBot: boolean
  joinedAt: number
}

export type RoundOutcome = 'playing' | 'clicked' | 'timeout' | 'misclick-cap'

export interface RoundResult {
  timeMs: number | null
  misclicks: number
  penaltiesMs: number
  outcome: RoundOutcome
  /** virtual timestamp until which the player cannot click */
  lockedUntil: number
}

export interface QualifierRound {
  index: number
  snippetId: string
  isSuddenDeath: boolean
  /** null = everyone plays */
  participants: PlayerId[] | null
  startedAt: number
  deadlineAt: number
  results: Record<PlayerId, RoundResult>
  /** token ids players clicked wrongly, per player (drives the heat map) */
  wrongClicks: Record<PlayerId, string[]>
}

export interface QualifierFeedback {
  round: QualifierRound
  snippetId: string
  bugTokenId: string
  bugLine: number
  explanation: string
  /** virtual time when feedback auto-advances; Infinity = wait for host */
  nextAt: number
}

export interface LeaderboardEntry {
  playerId: PlayerId
  rank: number
  totalMs: number
  misclicks: number
  rounds: RoundResult[]
  usedSuddenDeath: boolean
}

export interface DuelGame {
  snippetId: string
  bugTokenId: string
  winner: PlayerId | null
  winnerTimeMs: number | null
  misclicks: Record<PlayerId, number>
  replayed: boolean
}

export interface Match {
  id: string
  round: number
  order: number
  playerA: PlayerId
  playerB: PlayerId | null
  isBye: boolean
  isGrandFinal: boolean
  bestOf: number
  status: 'upcoming' | 'live' | 'done'
  winner: PlayerId | null
  games: DuelGame[]
}

export interface DuelOutcome {
  winner: PlayerId | null
  winnerTimeMs: number | null
  misclicks: Record<PlayerId, number>
}

/**
 * One concurrent knockout step: every live 1v1 of the current bracket round
 * runs at the same time on the same snippet, judged only within each pair.
 */
export interface LiveRound {
  roundIndex: number
  step: number
  snippetId: string
  bugTokenId: string
  startedAt: number
  deadlineAt: number
  lockouts: Record<PlayerId, number>
  misclicks: Record<PlayerId, number>
  /** matchId -> result of this step (set on bug click or timeout) */
  outcomes: Record<string, DuelOutcome>
  /** eliminated players who found the bug for fun */
  funSolved: PlayerId[]
}

export interface StepResult {
  matchId: string
  playerA: PlayerId
  playerB: PlayerId | null
  winner: PlayerId | null
  winnerTimeMs: number | null
  seriesScore: [number, number]
  matchDone: boolean
  message: string
}

export interface MatchFeedback {
  roundIndex: number
  step: number
  snippetId: string
  bugTokenId: string
  explanation: string | null
  results: StepResult[]
  nextAt: number
}

export interface PredictionRecord {
  predicted: PlayerId
  correct: boolean | null
}

export interface LogEntry {
  id: number
  at: number
  text: string
}

export interface TournamentState {
  now: number
  timeScale: number
  roomCode: string
  stage: Stage
  players: Record<PlayerId, Player>
  joinOrder: PlayerId[]
  humanId: PlayerId | null
  enabledCategories: SnippetCategory[]
  rounds: QualifierRound[]
  round: QualifierRound | null
  feedback: QualifierFeedback | null
  leaderboard: LeaderboardEntry[] | null
  bracket: {
    rounds: Match[][]
    currentRound: number
    byesAwarded: PlayerId[]
  } | null
  liveRound: LiveRound | null
  matchFeedback: MatchFeedback | null
  champion: PlayerId | null
  /** key = `${matchId}:g${gameIndex}` */
  predictions: Record<string, Record<PlayerId, PlayerId>>
  /** spectatorId -> prediction key -> record */
  predictionLog: Record<PlayerId, Record<string, PredictionRecord>>
  botPlay: boolean
  botDifficulty: BotDifficulty
  /** Solo challenge run: one player, no bots, qualifier only. */
  challenge: boolean
  log: LogEntry[]
  config: EngineConfig
}
