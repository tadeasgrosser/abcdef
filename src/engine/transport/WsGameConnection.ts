import type { PlayerId, SnippetCategory, TournamentState } from '../types'
import type {
  GameConnection,
  HostActions,
  JoinResult,
} from './GameConnection'

type ServerMessage =
  | { t: 'state'; state: TournamentState }
  | { t: 'joinResult'; ok: boolean; playerId?: PlayerId; error?: string }

type HostCall =
  | { action: 'addBots'; n: number }
  | { action: 'setBotDifficulty'; difficulty: string }
  | { action: 'setBotPlay'; on: boolean }
  | { action: 'startQualifier' }
  | { action: 'setCategories'; cats: SnippetCategory[] }
  | { action: 'forceNextRound' }
  | { action: 'startBracket' }
  | { action: 'startNextMatch' }
  | { action: 'setTimeScale'; scale: number }
  | { action: 'setGameSetup'; rounds: number; timerMs: number }
  | { action: 'startChallenge'; rounds: number }
  | { action: 'rematch' }
  | { action: 'reset' }

type ClientMessage =
  | { t: 'join'; name: string }
  | { t: 'clickQualifier'; tokenId: string }
  | { t: 'clickDuel'; tokenId: string }
  | { t: 'predict'; key: string; predicted: PlayerId }
  | { t: 'host'; call: HostCall }

const CONNECT_TIMEOUT_MS = 10000

/**
 * GameConnection backed by a Cloudflare Worker + Durable Object WebSocket.
 * The server runs the authoritative HostEngine; this wrapper mirrors its
 * state snapshots to React and forwards UI actions.
 */
export function createWebSocketConnection(roomCode: string): GameConnection {
  const code = roomCode.trim().toUpperCase()
  const wsUrl = `${
    location.protocol === 'https:' ? 'wss' : 'ws'
  }://${location.host}/api/room/${code}/ws`

  let ws: WebSocket | null = null
  let latest: TournamentState | null = null
  let myPlayerId: PlayerId | null = null
  const listeners = new Set<(s: TournamentState) => void>()
  let joinWaiter: {
    resolve: (r: JoinResult) => void
  } | null = null
  let closed = false
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  const outbox: string[] = []

  const emit = () => {
    if (latest) for (const l of listeners) l(latest)
  }

  const connect = () => {
    if (closed) return
    ws = new WebSocket(wsUrl)
    ws.onopen = () => {
      const pending = outbox.splice(0)
      for (const data of pending) ws?.send(data)
    }
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data as string) as ServerMessage
      if (msg.t === 'state') {
        if (myPlayerId && !msg.state.players[myPlayerId]) {
          myPlayerId = null
        }
        latest = { ...msg.state, humanId: myPlayerId }
        emit()
      } else if (msg.t === 'joinResult') {
        const waiter = joinWaiter
        joinWaiter = null
        if (msg.ok) myPlayerId = msg.playerId ?? null
        if (latest) {
          latest = { ...latest, humanId: myPlayerId }
          emit()
        }
        if (waiter) {
          waiter.resolve(
            msg.ok
              ? { ok: true, playerId: msg.playerId! }
              : { ok: false, error: msg.error ?? 'Join failed.' },
          )
        }
      }
    }
    ws.onclose = () => {
      ws = null
      if (!closed) {
        reconnectTimer = setTimeout(connect, 1000)
      }
    }
    ws.onerror = () => ws?.close()
  }

  connect()

  const send = (msg: ClientMessage) => {
    const data = JSON.stringify(msg)
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(data)
    } else {
      outbox.push(data)
    }
  }

  const host: HostActions = {
    addBots: (n) => send({ t: 'host', call: { action: 'addBots', n } }),
    setBotDifficulty: (d) =>
      send({ t: 'host', call: { action: 'setBotDifficulty', difficulty: d } }),
    setBotPlay: (on) => send({ t: 'host', call: { action: 'setBotPlay', on } }),
    startQualifier: () => send({ t: 'host', call: { action: 'startQualifier' } }),
    setCategories: (cats) =>
      send({ t: 'host', call: { action: 'setCategories', cats } }),
    forceNextRound: () => send({ t: 'host', call: { action: 'forceNextRound' } }),
    startBracket: () => send({ t: 'host', call: { action: 'startBracket' } }),
    startNextMatch: () => send({ t: 'host', call: { action: 'startNextMatch' } }),
    setTimeScale: (scale) =>
      send({ t: 'host', call: { action: 'setTimeScale', scale } }),
    setGameSetup: (rounds, timerMs) =>
      send({ t: 'host', call: { action: 'setGameSetup', rounds, timerMs } }),
    startChallenge: (rounds) =>
      send({ t: 'host', call: { action: 'startChallenge', rounds } }),
    rematch: () => send({ t: 'host', call: { action: 'rematch' } }),
    reset: () => send({ t: 'host', call: { action: 'reset' } }),
  }

  return {
    start: () => {},
    stop: () => {
      closed = true
      if (reconnectTimer) clearTimeout(reconnectTimer)
      ws?.close()
      ws = null
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getState: () => {
      if (!latest) {
        throw new Error('Not connected yet')
      }
      return latest
    },
    isConnected: () => latest !== null,
    join: (nickname, joinCode) =>
      new Promise<JoinResult>((resolve) => {
        if (joinCode.trim().toUpperCase() !== code) {
          resolve({ ok: false, error: 'Wrong room code for this room.' })
          return
        }
        const timeout = setTimeout(() => {
          if (joinWaiter) {
            joinWaiter = null
            resolve({ ok: false, error: 'Could not reach the room.' })
          }
        }, CONNECT_TIMEOUT_MS)
        joinWaiter = {
          resolve: (r) => {
            clearTimeout(timeout)
            resolve(r)
          },
        }
        send({ t: 'join', name: nickname })
      }),
    clickQualifier: (tokenId) => send({ t: 'clickQualifier', tokenId }),
    clickDuel: (tokenId) => send({ t: 'clickDuel', tokenId }),
    predict: (key, predicted) => send({ t: 'predict', key, predicted }),
    host,
  }
}
