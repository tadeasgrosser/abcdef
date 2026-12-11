import { HostEngine } from '../src/engine/host/HostEngine'
import { SNIPPETS } from '../src/config/snippets'
import type { BotDifficulty, PlayerId, SnippetCategory } from '../src/engine/types'

interface Env {
  GAME_ROOM: DurableObjectNamespace
  ASSETS: Fetcher
}

interface Session {
  ws: WebSocket
  playerId: PlayerId | null
}

interface ClientMessage {
  t: string
  name?: string
  tokenId?: string
  key?: string
  predicted?: PlayerId
  call?: {
    action: string
    n?: number
    on?: boolean
    scale?: number
    cats?: SnippetCategory[]
    difficulty?: string
    rounds?: number
    timerMs?: number
  }
}

const TICK_BROADCAST_MS = 100

/**
 * One Durable Object instance per room code. Runs the authoritative
 * HostEngine and streams state snapshots to every connected client.
 */
export class GameRoom {
  private readonly ctx: DurableObjectState
  private readonly engine: HostEngine
  private readonly sessions = new Set<Session>()

  constructor(ctx: DurableObjectState) {
    this.ctx = ctx
    this.engine = new HostEngine(SNIPPETS, {}, Math.random, this.ctx.id.name)
    this.engine.start()
    setInterval(() => this.broadcast(), TICK_BROADCAST_MS)
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('WebSocket expected', { status: 426 })
    }
    const pair = new WebSocketPair()
    const server = pair[1]
    const session: Session = { ws: server, playerId: null }
    this.sessions.add(session)

    server.accept()
    server.addEventListener('message', (event) => {
      try {
        this.handle(session, JSON.parse(event.data as string) as ClientMessage)
      } catch {
        server.close(1003, 'Bad message')
      }
    })
    server.addEventListener('close', () => {
      this.sessions.delete(session)
      if (this.sessions.size === 0) this.engine.stop()
    })
    server.addEventListener('error', () => {
      this.sessions.delete(session)
    })

    return new Response(null, { status: 101, webSocket: pair[0] })
  }

  private broadcast(): void {
    if (this.sessions.size === 0) return
    this.engine.start()
    const payload = JSON.stringify({
      t: 'state',
      state: this.engine.getState(),
    })
    for (const session of this.sessions) {
      try {
        session.ws.send(payload)
      } catch {
        this.sessions.delete(session)
      }
    }
  }

  private handle(session: Session, msg: ClientMessage): void {
    this.engine.start()
    switch (msg.t) {
      case 'join': {
        const result = this.engine.join(msg.name ?? '', this.engine.getState().roomCode)
        session.playerId = result.ok ? result.playerId : null
        session.ws.send(JSON.stringify(result.ok
          ? { t: 'joinResult', ok: true, playerId: result.playerId }
          : { t: 'joinResult', ok: false, error: result.error }))
        break
      }
      case 'clickQualifier':
        if (session.playerId) {
          this.engine.clickQualifier(session.playerId, msg.tokenId ?? '')
        }
        break
      case 'clickDuel':
        if (session.playerId) {
          this.engine.clickDuel(session.playerId, msg.tokenId ?? '')
        }
        break
      case 'predict':
        if (session.playerId && msg.key && msg.predicted) {
          this.engine.predict(session.playerId, msg.key, msg.predicted)
        }
        break
      case 'host':
        this.runHostCall(msg.call)
        break
    }
    this.broadcast()
  }

  private runHostCall(call: ClientMessage['call']): void {
    if (!call) return
    const host = this.engine
    switch (call.action) {
      case 'addBots':
        host.addBots(call.n ?? 0)
        break
      case 'setBotDifficulty': {
        const d = call.difficulty ?? 'medium'
        const difficulty: BotDifficulty =
          d === 'easy' || d === 'hard' ? d : 'medium'
        host.setBotDifficulty(difficulty)
        break
      }
      case 'setBotPlay':
        host.setBotPlay(call.on ?? false)
        break
      case 'startQualifier':
        host.startQualifier()
        break
      case 'setCategories':
        host.setCategories(call.cats ?? [])
        break
      case 'forceNextRound':
        host.forceNextRound()
        break
      case 'startBracket':
        host.startBracket()
        break
      case 'startNextMatch':
        host.startNextMatch()
        break
      case 'setTimeScale':
        host.setTimeScale(call.scale ?? 1)
        break
      case 'setGameSetup':
        host.setGameSetup(call.rounds ?? 5, call.timerMs ?? 15000)
        break
      case 'rematch':
        host.rematch()
        break
      case 'reset':
        host.reset()
        break
    }
  }
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/room/')) {
      const code = (url.pathname.split('/')[3] ?? '').toUpperCase()
      if (!/^[A-HJ-NP-Z2-9]{5}$/.test(code)) {
        return new Response('Invalid room code', { status: 400 })
      }
      const id = env.GAME_ROOM.idFromName(code)
      return env.GAME_ROOM.get(id).fetch(request)
    }
    if (url.pathname.startsWith('/api/')) {
      return new Response('Not found', { status: 404 })
    }
    return env.ASSETS.fetch(request)
  },
} satisfies ExportedHandler<Env>
