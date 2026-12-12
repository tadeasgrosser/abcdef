import type {
  BotDifficulty,
  PlayerId,
  Snippet,
  SnippetCategory,
  TournamentState,
} from '../types'
import { HostEngine } from '../host/HostEngine'
import { SNIPPETS } from '../../config/snippets'

export type JoinResult =
  | { ok: true; playerId: PlayerId }
  | { ok: false; error: string }

export type JoinCall = (nickname: string, code: string) => Promise<JoinResult>

export interface HostActions {
  addBots(n: number): void
  setBotDifficulty(difficulty: BotDifficulty): void
  setBotPlay(on: boolean): void
  startQualifier(): void
  setCategories(cats: SnippetCategory[]): void
  forceNextRound(): void
  startBracket(): void
  startNextMatch(): void
  setTimeScale(scale: number): void
  setGameSetup(qualifierRounds: number, qualifierLimitMs: number): void
  startChallenge(rounds: number): void
  rematch(): void
  reset(): void
}

/**
 * The UI talks to the game exclusively through this interface.
 * Local sim wraps an in-tab HostEngine; a future WebSocketGameConnection can
 * back the same interface with Cloudflare Workers + Durable Objects.
 */
export interface GameConnection {
  start(): void
  stop(): void
  subscribe(listener: (s: TournamentState) => void): () => void
  getState(): TournamentState
  /** false while a WebSocket connection is still waiting for its first state */
  isConnected(): boolean
  join: JoinCall
  clickQualifier(tokenId: string): void
  clickDuel(tokenId: string): void
  predict(key: string, predicted: PlayerId): void
  host: HostActions
}

export function createLocalConnection(snippets: Snippet[] = SNIPPETS): GameConnection {
  const engine = new HostEngine(snippets)
  const me = (): PlayerId | null => engine.getState().humanId

  return {
    start: () => engine.start(),
    stop: () => engine.stop(),
    subscribe: (listener) => engine.subscribe(listener),
    getState: () => engine.getState(),
    isConnected: () => true,
    join: (nickname, code) => Promise.resolve(engine.join(nickname, code)),
    clickQualifier: (tokenId) => {
      const id = me()
      if (id) engine.clickQualifier(id, tokenId)
    },
    clickDuel: (tokenId) => {
      const id = me()
      if (id) engine.clickDuel(id, tokenId)
    },
    predict: (key, predicted) => {
      const id = me()
      if (id) engine.predict(id, key, predicted)
    },
    host: {
      addBots: (n) => engine.addBots(n),
      setBotDifficulty: (d) => engine.setBotDifficulty(d),
      setBotPlay: (on) => engine.setBotPlay(on),
      startQualifier: () => engine.startQualifier(),
      setCategories: (cats) => engine.setCategories(cats),
      forceNextRound: () => engine.forceNextRound(),
      startBracket: () => engine.startBracket(),
      startNextMatch: () => engine.startNextMatch(),
      setTimeScale: (scale) => engine.setTimeScale(scale),
      setGameSetup: (rounds, timerMs) => engine.setGameSetup(rounds, timerMs),
      startChallenge: (rounds) => engine.startChallenge(rounds),
      rematch: () => engine.rematch(),
      reset: () => engine.reset(),
    },
  }
}
