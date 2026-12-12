import type {
  DuelGame,
  Match,
  PlayerId,
  QualifierRound,
  RoundResult,
  Snippet,
  SnippetCategory,
  StepResult,
  TournamentState,
} from '../types'
import type { BotDifficulty } from '../types'
import type { PyToken } from '../pythonTokens'
import { DEFAULT_CONFIG, type EngineConfig } from '../config'
import { generateRoomCode } from '../roomCode'
import {
  findBugTokenId,
  nonWhitespaceGapIds,
  nonWhitespaceTokenIds,
  tokenizePython,
} from '../pythonTokens'
import { SnippetPool } from '../selection'
import { pairSeeds } from '../bracket'
import { ALL_CATEGORIES, categoryLabel } from '../categories'
import {
  buildLeaderboard,
  qualifierTotals,
  tieGroups,
  type PlayerTotals,
} from '../leaderboard'
import type { Bot, BotAction, BotSkill } from './bots'
import { makeBot, scheduleDuelActions, scheduleQualifierActions } from './bots'

const BOT_PLAY_DEFAULT = true
const MAX_SD_ATTEMPTS = 3

function emptyResult(): RoundResult {
  return { timeMs: null, misclicks: 0, penaltiesMs: 0, outcome: 'playing', lockedUntil: 0 }
}

export class HostEngine {
  private state: TournamentState
  private snapshot: TournamentState
  private listeners = new Set<(s: TournamentState) => void>()
  private virtualNow = 0
  private lastReal = 0
  private timeScale = 1
  private timer: ReturnType<typeof setInterval> | null = null
  private pool: SnippetPool
  private tokensBySnippet = new Map<string, PyToken[][]>()
  private botSkills = new Map<PlayerId, BotSkill>()
  private botActions: BotAction[] = []
  private botSeq = 0
  private logSeq = 0
  private rankedOrder: PlayerId[] = []
  private suddenDeathPlayers = new Set<PlayerId>()
  private sdResolved = new Set<PlayerId>()
  private sdAttempts = 0
  private rng: () => number
  private botDifficulty: BotDifficulty = 'medium'
  private snippets: Snippet[]
  private enabledCategories: SnippetCategory[]
  private roomCodeOverride: string | undefined
  config: EngineConfig

  constructor(
    snippets: Snippet[],
    config: Partial<EngineConfig> = {},
    rng: () => number = Math.random,
    roomCode?: string,
  ) {
    this.config = { ...DEFAULT_CONFIG, ...config }
    this.rng = rng
    this.snippets = snippets
    this.roomCodeOverride = roomCode
    this.enabledCategories = [...ALL_CATEGORIES]
    this.pool = new SnippetPool(this.filteredSnippets(), rng)
    this.state = this.freshState()
    this.snapshot = { ...this.state }
  }

  start(): void {
    if (this.timer) return
    this.lastReal = performance.now()
    this.timer = setInterval(() => this.tick(), 100)
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }

  subscribe = (listener: (s: TournamentState) => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getState = (): TournamentState => this.snapshot

  private filteredSnippets(): Snippet[] {
    return this.snippets.filter((s) => this.enabledCategories.includes(s.category))
  }

  /** Teacher category picker — only allowed before the qualifier starts. */
  setCategories(cats: SnippetCategory[]): void {
    if (this.state.stage !== 'lobby') return
    const unique = [...new Set(cats)]
    if (unique.length === 0) {
      this.log('Pick at least one category')
      this.emit()
      return
    }
    this.enabledCategories = unique
    this.pool = new SnippetPool(this.filteredSnippets(), this.rng)
    this.state.enabledCategories = [...unique]
    this.log(`Categories: ${unique.map((id) => categoryLabel(id)).join(', ')}`)
    this.emit()
  }

  private now(): number {
    const real = performance.now()
    if (this.lastReal > 0) {
      this.virtualNow += (real - this.lastReal) * this.timeScale
    }
    this.lastReal = real
    return this.virtualNow
  }

  private tick(): void {
    this.virtualNow += (performance.now() - this.lastReal) * this.timeScale
    this.lastReal = performance.now()
    this.state.now = this.virtualNow
    this.processTick()
    this.emit()
  }

  /**
   * Test/simulation hook: jumps the virtual clock forward and processes any
   * due deadlines and bot actions, without waiting for real time.
   */
  advanceTime(ms: number): void {
    this.virtualNow += ms
    this.lastReal = performance.now()
    this.state.now = this.virtualNow
    this.processTick()
    this.emit()
  }

  private processTick(): void {
    const stage = this.state.stage
    if (stage === 'qualifier' && this.state.round) {
      this.fireDueBotActions()
      if (this.roundComplete(this.state.round) || this.virtualNow >= this.state.round.deadlineAt) {
        this.endQualifierRound()
      }
    } else if (stage === 'qualifier-feedback' && this.state.feedback) {
      if (this.virtualNow >= this.state.feedback.nextAt) {
        this.afterQualifierFeedback()
      }
    } else if (stage === 'match' && this.state.liveRound) {
      this.fireDueBotActions()
      const live = this.state.liveRound
      if (this.state.stage === 'match' && this.virtualNow >= live.deadlineAt) {
        for (const match of this.liveMatches()) {
          if (!live.outcomes[match.id]) {
            live.outcomes[match.id] = {
              winner: null,
              winnerTimeMs: null,
              misclicks: { ...live.misclicks },
            }
          }
        }
        this.completeStep()
      }
    } else if (stage === 'match-feedback' && this.state.matchFeedback) {
      if (this.virtualNow >= this.state.matchFeedback.nextAt) {
        this.afterMatchFeedback()
      }
    }
  }

  private emit(): void {
    this.snapshot = { ...this.state }
    for (const listener of this.listeners) listener(this.snapshot)
  }

  private log(text: string): void {
    this.logSeq++
    this.state.log = [{ id: this.logSeq, at: this.virtualNow, text }, ...this.state.log].slice(0, 40)
  }

  private freshState(): TournamentState {
    this.rankedOrder = []
    this.suddenDeathPlayers = new Set()
    this.sdResolved = new Set()
    this.sdAttempts = 0
    this.botActions = []
    this.botSeq = 0
    this.botSkills.clear()
    this.pool = new SnippetPool(this.filteredSnippets(), this.rng)
    return {
      now: 0,
      timeScale: 1,
      roomCode: this.roomCodeOverride ?? generateRoomCode(this.rng),
      stage: 'lobby',
      players: {},
      joinOrder: [],
      humanId: null,
      enabledCategories: [...this.enabledCategories],
      rounds: [],
      round: null,
      feedback: null,
      leaderboard: null,
      bracket: null,
      liveRound: null,
      matchFeedback: null,
      champion: null,
      predictions: {},
      predictionLog: {},
      botPlay: BOT_PLAY_DEFAULT,
      botDifficulty: this.botDifficulty,
      challenge: false,
      log: [],
      config: this.config,
    }
  }

  private snippetById(id: string): Snippet | null {
    return this.snippets.find((s) => s.id === id) ?? null
  }

  private tokensFor(id: string): PyToken[][] {
    let tokens = this.tokensBySnippet.get(id)
    if (!tokens) {
      const snippet = this.snippetById(id)
      tokens = snippet ? tokenizePython(snippet.code) : []
      this.tokensBySnippet.set(id, tokens)
    }
    return tokens
  }

  private bugTokenId(id: string): string {
    const snippet = this.snippetById(id)
    if (!snippet) return ''
    return findBugTokenId(snippet, this.tokensFor(id)) ?? ''
  }

  private randomWrongTokenId(id: string): string | null {
    const bug = this.bugTokenId(id)
    const tokens = this.tokensFor(id)
    const all: string[] = []
    for (let line = 0; line < tokens.length; line++) {
      all.push(...nonWhitespaceTokenIds(tokens, line))
      all.push(...nonWhitespaceGapIds(tokens, line))
    }
    const wrong = all.filter((t) => t !== bug)
    if (wrong.length === 0) return null
    return wrong[Math.floor(this.rng() * wrong.length)]
  }

  // ---------------------------------------------------------------- joining

  join(nickname: string, code: string):
    | { ok: true; playerId: PlayerId }
    | { ok: false; error: string } {
    if (code.trim().toUpperCase() !== this.state.roomCode) {
      return { ok: false, error: 'Wrong room code.' }
    }
    const lower = nickname.trim().toLowerCase()
    const existing = this.state.joinOrder.find((id) => {
      const player = this.state.players[id]
      return !player.isBot && player.name.toLowerCase() === lower
    })
    if (existing) {
      return { ok: true, playerId: existing }
    }
    if (this.state.stage !== 'lobby') {
      return { ok: false, error: 'A match is already in progress.' }
    }
    const id = `p${this.state.joinOrder.length + 1}`
    this.state.players[id] = {
      id,
      name: nickname.trim(),
      isBot: false,
      joinedAt: this.now(),
    }
    this.state.joinOrder.push(id)
    if (!this.state.humanId) this.state.humanId = id
    this.log(`${nickname.trim()} joined the lobby`)
    this.emit()
    return { ok: true, playerId: id }
  }

  addBots(n: number): void {
    if (this.state.stage !== 'lobby') return
    for (let i = 0; i < n; i++) {
      const id = `b${++this.botSeq}`
      const bot = makeBot(this.botSeq - 1, id, this.now(), this.rng, this.botDifficulty)
      this.state.players[id] = bot.player
      this.botSkills.set(id, bot.skill)
      this.state.joinOrder.push(id)
    }
    this.log(`${n} ${this.botDifficulty} bot${n === 1 ? '' : 's'} joined the lobby`)
    this.emit()
  }

  /** Applies to bots added afterwards; lobby only. */
  setBotDifficulty(difficulty: BotDifficulty): void {
    if (this.state.stage !== 'lobby') return
    this.botDifficulty = difficulty
    this.state.botDifficulty = difficulty
    this.emit()
  }

  // -------------------------------------------------------------- host flow

  setTimeScale(scale: number): void {
    this.timeScale = scale
    this.state.timeScale = scale
    this.emit()
  }

  setBotPlay(on: boolean): void {
    this.state.botPlay = on
    this.botActions = []
    if (on) {
      if (this.state.stage === 'qualifier' && this.state.round) {
        this.scheduleBotQualifierActions()
      } else if (this.state.stage === 'match' && this.state.liveRound) {
        this.scheduleBotDuelActions()
      }
    }
    this.emit()
  }

  startQualifier(): void {
    if (this.state.stage !== 'lobby') return
    if (this.state.joinOrder.length < 2) {
      this.log('Need at least 2 players to start the qualifier')
      this.emit()
      return
    }
    this.state.rounds = []
    this.state.leaderboard = null
    this.startQualifierRound(0)
  }

  forceNextRound(): void {
    switch (this.state.stage) {
      case 'qualifier':
        this.endQualifierRound()
        break
      case 'qualifier-feedback':
        this.afterQualifierFeedback()
        break
      case 'leaderboard':
        this.startBracket()
        break
      case 'bracket':
        this.startNextMatch()
        break
      case 'match': {
        const live = this.state.liveRound
        if (live) {
          for (const match of this.liveMatches()) {
            if (!live.outcomes[match.id]) {
              live.outcomes[match.id] = {
                winner: null,
                winnerTimeMs: null,
                misclicks: { ...live.misclicks },
              }
            }
          }
          this.completeStep()
        }
        break
      }
      case 'match-feedback':
        this.afterMatchFeedback()
        break
    }
  }

  reset(): void {
    this.stop()
    this.state = this.freshState()
    this.state.now = this.virtualNow
    this.emit()
    this.start()
  }

  /** New tournament, same players: nobody has to rejoin or re-enter the code. */
  rematch(): void {
    const players = this.state.players
    const joinOrder = [...this.state.joinOrder]
    const humanId = this.state.humanId
    const skills = new Map(this.botSkills)
    const difficulty = this.botDifficulty
    this.state = this.freshState()
    this.state.players = players
    this.state.joinOrder = joinOrder
    this.state.humanId = humanId
    this.state.botDifficulty = difficulty
    this.botSkills = skills
    this.state.now = this.virtualNow
    this.botActions = []
    this.log('Rematch — same players, fresh tournament')
    this.emit()
  }

  /** Lobby-only: qualifier length and per-round countdown. */
  setGameSetup(qualifierRounds: number, qualifierLimitMs: number): void {
    if (this.state.stage !== 'lobby') return
    const rounds = Math.min(10, Math.max(1, Math.round(qualifierRounds)))
    const limit = Math.min(60000, Math.max(5000, Math.round(qualifierLimitMs / 1000) * 1000))
    this.config = { ...this.config, qualifierRounds: rounds, qualifierLimitMs: limit }
    this.state.config = this.config
    this.emit()
  }

  /** Solo challenge: exactly one player, no bots, qualifier rounds only. */
  startChallenge(qualifierRounds: number): void {
    if (this.state.stage !== 'lobby') return
    const rounds = Math.min(15, Math.max(1, Math.round(qualifierRounds)))
    this.config = { ...this.config, qualifierRounds: rounds }
    this.state.config = this.config
    this.state.challenge = true
    this.state.rounds = []
    this.state.leaderboard = null
    this.log(`Challenge started \u2014 ${rounds} rounds, no bots`)
    this.startQualifierRound(0)
  }

  // -------------------------------------------------------------- qualifier

  private startQualifierRound(
    index: number,
    participants: PlayerId[] | null = null,
    isSuddenDeath = false,
  ): void {
    const snippet = isSuddenDeath
      ? this.pool.pickMatch()
      : this.pool.pickQualifier(index, this.config.qualifierRounds)
    if (!snippet) return

    const ids = participants ?? this.state.joinOrder
    const start = this.now()
    const results: Record<PlayerId, RoundResult> = {}
    const wrongClicks: Record<PlayerId, string[]> = {}
    for (const id of ids) {
      results[id] = emptyResult()
      wrongClicks[id] = []
    }

    const round: QualifierRound = {
      index,
      snippetId: snippet.id,
      isSuddenDeath,
      participants: participants ? [...participants] : null,
      startedAt: start,
      deadlineAt: start + this.config.qualifierLimitMs,
      results,
      wrongClicks,
    }
    this.state.round = round
    if (!isSuddenDeath) this.state.rounds.push(round)
    this.state.feedback = null
    this.state.stage = 'qualifier'
    if (this.state.botPlay) this.scheduleBotQualifierActions()
    this.emit()
  }

  clickQualifier(playerId: PlayerId, tokenId: string): void {
    const round = this.state.round
    if (!round || this.state.stage !== 'qualifier') return
    if (round.participants && !round.participants.includes(playerId)) return
    const result = round.results[playerId]
    if (!result || result.outcome !== 'playing') return
    if (this.virtualNow < result.lockedUntil) return

    if (tokenId === this.bugTokenId(round.snippetId)) {
      result.outcome = 'clicked'
      result.timeMs = this.virtualNow - round.startedAt + result.penaltiesMs
      this.log(`${this.name(playerId)} found the bug in ${((result.timeMs ?? 0) / 1000).toFixed(2)}s`)
    } else {
      result.misclicks++
      result.penaltiesMs += this.config.penaltyMs
      round.wrongClicks[playerId].push(tokenId)
      if (result.misclicks >= this.config.misclickCap) {
        result.outcome = 'misclick-cap'
        result.timeMs = this.config.qualifierLimitMs + result.penaltiesMs
        this.log(`${this.name(playerId)} hit the misclick cap (+${(result.penaltiesMs / 1000).toFixed(1)}s penalty)`)
      } else {
        result.lockedUntil = this.virtualNow + this.config.lockoutMs
      }
    }
    this.emit()
  }

  private roundComplete(round: QualifierRound): boolean {
    const ids = round.participants ?? this.state.joinOrder
    return ids.every((id) => round.results[id]?.outcome !== 'playing')
  }

  private endQualifierRound(): void {
    const round = this.state.round
    if (!round) return
    const ids = round.participants ?? this.state.joinOrder
    for (const id of ids) {
      const result = round.results[id]
      if (result.outcome === 'playing') {
        result.outcome = 'timeout'
        result.timeMs = this.config.qualifierLimitMs + result.penaltiesMs
      }
    }
    this.botActions = []
    const snippet = this.snippetById(round.snippetId)
    this.state.feedback = {
      round,
      snippetId: round.snippetId,
      bugTokenId: this.bugTokenId(round.snippetId),
      bugLine: snippet?.bugLine ?? 0,
      explanation: snippet?.explanation ?? '',
      nextAt: Number.POSITIVE_INFINITY,
    }
    this.state.stage = 'qualifier-feedback'
    this.emit()
  }

  private afterQualifierFeedback(): void {
    const round = this.state.round
    if (!round) return
    if (round.isSuddenDeath) {
      this.resolveSuddenDeath()
      return
    }
    if (round.index + 1 < this.config.qualifierRounds) {
      this.startQualifierRound(round.index + 1)
      return
    }
    this.finishQualifier()
  }

  private finishQualifier(): void {
    const totals = qualifierTotals(
      this.state.rounds,
      this.state.joinOrder,
      this.config.qualifierLimitMs,
    )
    const sorted = [...this.state.joinOrder].sort((a, b) => {
      const ta = totals.get(a)!
      const tb = totals.get(b)!
      return ta.totalMs - tb.totalMs || ta.misclicks - tb.misclicks
    })
    this.rankedOrder = sorted
    this.suddenDeathPlayers = new Set()
    this.beginSuddenDeathIfNeeded(totals)
  }

  private beginSuddenDeathIfNeeded(totals: Map<PlayerId, PlayerTotals>): void {
    const sorted = this.rankedOrder
      .filter((playerId) => !this.sdResolved.has(playerId))
      .map((playerId) => ({
        playerId,
        totalMs: totals.get(playerId)!.totalMs,
        misclicks: totals.get(playerId)!.misclicks,
      }))
    const groups = tieGroups(sorted)
    if (groups.length === 0) {
      this.emitLeaderboard(totals)
      return
    }
    const group = groups[0]
    for (const id of group) this.suddenDeathPlayers.add(id)
    this.log(`Sudden death: ${group.map((id) => this.name(id)).join(' vs ')}`)
    const attempt = this.sdAttempts
    this.sdAttempts++
    this.startQualifierRound(this.config.qualifierRounds + attempt, group, true)
  }

  private resolveSuddenDeath(): void {
    const round = this.state.round
    if (!round || !round.participants) return
    const totals = qualifierTotals(
      this.state.rounds,
      this.state.joinOrder,
      this.config.qualifierLimitMs,
    )

    const sdOrder = [...round.participants].sort((a, b) => {
      const ra = round.results[a]
      const rb = round.results[b]
      return (ra.timeMs ?? 0) - (rb.timeMs ?? 0) || ra.misclicks - rb.misclicks
    })

    const stillTied: PlayerId[] = []
    for (let i = 0; i < sdOrder.length; i++) {
      for (let j = i + 1; j < sdOrder.length; j++) {
        const ra = round.results[sdOrder[i]]
        const rb = round.results[sdOrder[j]]
        if ((ra.timeMs ?? 0) === (rb.timeMs ?? 0) && ra.misclicks === rb.misclicks) {
          if (!stillTied.includes(sdOrder[i])) stillTied.push(sdOrder[i])
          if (!stillTied.includes(sdOrder[j])) stillTied.push(sdOrder[j])
        }
      }
    }

    if (stillTied.length > 1) {
      const attempt = this.sdAttempts
      if (attempt < MAX_SD_ATTEMPTS) {
        this.sdAttempts++
        this.rankedOrder = this.replaceOrder(this.rankedOrder, round.participants, sdOrder)
        this.log('Sudden death tied again — rematch!')
        this.startQualifierRound(this.config.qualifierRounds + attempt, stillTied, true)
        return
      }
      sdOrder.sort((a, b) => this.state.joinOrder.indexOf(a) - this.state.joinOrder.indexOf(b))
    }

    this.rankedOrder = this.replaceOrder(this.rankedOrder, round.participants, sdOrder)
    for (const id of round.participants) this.sdResolved.add(id)
    this.state.round = null
    this.state.feedback = null
    this.beginSuddenDeathIfNeeded(totals)
  }

  private replaceOrder(order: PlayerId[], group: PlayerId[], groupOrder: PlayerId[]): PlayerId[] {
    const out: PlayerId[] = []
    let gi = 0
    for (const id of order) {
      if (group.includes(id)) {
        out.push(groupOrder[gi++])
      } else {
        out.push(id)
      }
    }
    return out
  }

  private emitLeaderboard(totals: Map<PlayerId, PlayerTotals>): void {
    this.state.leaderboard = buildLeaderboard(this.rankedOrder, totals, this.suddenDeathPlayers)
    this.state.round = null
    this.state.feedback = null
    this.state.stage = 'leaderboard'
    const top = this.state.leaderboard[0]
    if (top) this.log(`${this.name(top.playerId)} tops the qualifier at ${(top.totalMs / 1000).toFixed(2)}s`)
    this.emit()
  }

  // ---------------------------------------------------------------- bracket

  startBracket(): void {
    const board = this.state.leaderboard
    if (!board || board.length < 2) return
    this.state.bracket = { rounds: [], currentRound: 0, byesAwarded: [] }
    this.buildBracketRound(0, board.map((e) => e.playerId))
    this.state.stage = 'bracket'
    this.log('Knockout bracket is set')
    this.emit()
  }

  private seedOf(id: PlayerId): number {
    const index = this.rankedOrder.indexOf(id)
    return index === -1 ? 999 : index + 1
  }

  private buildBracketRound(roundIndex: number, seeded: PlayerId[]): void {
    const bracket = this.state.bracket!
    const { pairs, bye } = pairSeeds(seeded, bracket.byesAwarded)
    const matches: Match[] = []
    const isGrandFinal = seeded.length === 2
    let order = 0

    if (bye) {
      matches.push({
        id: `r${roundIndex}m${order}`,
        round: roundIndex,
        order,
        playerA: bye,
        playerB: null,
        isBye: true,
        isGrandFinal: false,
        bestOf: 1,
        status: 'done',
        winner: bye,
        games: [],
      })
      bracket.byesAwarded.push(bye)
      this.log(
        `${this.name(bye)} gets a ${roundIndex === 0 ? 'VIP Break' : 'bye'} and advances`,
      )
      order++
    }

    for (const [a, b] of pairs) {
      matches.push({
        id: `r${roundIndex}m${order}`,
        round: roundIndex,
        order,
        playerA: a,
        playerB: b,
        isBye: false,
        isGrandFinal: isGrandFinal,
        bestOf: 3,
        status: 'upcoming',
        winner: null,
        games: [],
      })
      order++
    }

    bracket.rounds.push(matches)
    bracket.currentRound = roundIndex
  }

  /** Starts every upcoming 1v1 of the current bracket round at once. */
  startNextMatch(): void {
    const bracket = this.state.bracket
    if (!bracket || this.state.stage !== 'bracket') return
    const upcoming = this.currentRoundMatches().filter((m) => m.status === 'upcoming' && !m.isBye)
    if (upcoming.length === 0) return
    for (const match of upcoming) match.status = 'live'
    this.startRoundStep()
  }

  private currentRoundMatches(): Match[] {
    const bracket = this.state.bracket
    if (!bracket) return []
    return bracket.rounds[bracket.currentRound] ?? []
  }

  private liveMatches(): Match[] {
    return this.currentRoundMatches().filter((m) => m.status === 'live' && !m.isBye)
  }

  private startRoundStep(): void {
    const snippet = this.pool.pickMatch()
    if (!snippet) return
    const bracket = this.state.bracket!
    const prev = this.state.matchFeedback
    const step =
      prev && prev.roundIndex === bracket.currentRound ? prev.step + 1 : 0
    const start = this.now()
    const lockouts: Record<PlayerId, number> = {}
    const misclicks: Record<PlayerId, number> = {}
    for (const match of this.liveMatches()) {
      for (const id of [match.playerA, match.playerB]) {
        if (id) {
          lockouts[id] = 0
          misclicks[id] = 0
        }
      }
    }
    this.state.liveRound = {
      roundIndex: bracket.currentRound,
      step,
      snippetId: snippet.id,
      bugTokenId: this.bugTokenId(snippet.id),
      startedAt: start,
      deadlineAt: start + this.config.duelLimitMs,
      lockouts,
      misclicks,
      outcomes: {},
      funSolved: [],
    }
    this.state.matchFeedback = null
    this.state.stage = 'match'
    if (this.state.botPlay) this.scheduleBotDuelActions()
    this.emit()
  }

  clickDuel(playerId: PlayerId, tokenId: string): void {
    const live = this.state.liveRound
    if (!live || this.state.stage !== 'match') return
    if (this.virtualNow < (live.lockouts[playerId] ?? 0)) return
    const match = this.liveMatches().find(
      (m) => m.playerA === playerId || m.playerB === playerId,
    )
    if (match) {
      if (live.outcomes[match.id]) return
      if (tokenId === live.bugTokenId) {
        live.outcomes[match.id] = {
          winner: playerId,
          winnerTimeMs: this.virtualNow - live.startedAt,
          misclicks: { ...live.misclicks },
        }
        this.log(
          `${this.name(playerId)} finds the bug in ${((this.virtualNow - live.startedAt) / 1000).toFixed(2)}s`,
        )
        this.maybeCompleteStep()
      } else {
        live.misclicks[playerId] = (live.misclicks[playerId] ?? 0) + 1
        live.lockouts[playerId] = this.virtualNow + this.config.lockoutMs
      }
    } else if (tokenId === live.bugTokenId && !live.funSolved.includes(playerId)) {
      live.funSolved.push(playerId)
      this.log(`${this.name(playerId)} solved it too — for glory, not points`)
      this.maybeCompleteStep()
    }
    this.emit()
  }

  private maybeCompleteStep(): void {
    const live = this.state.liveRound
    if (!live || this.state.stage !== 'match') return
    if (!this.liveMatches().every((m) => live.outcomes[m.id])) return
    if (!this.funHuntersDone()) return
    this.completeStep()
  }

  /**
   * Solving for fun must not depend on the competitors: the step stays open
   * until every human who is not paired up has solved (or the deadline ends
   * the step). Bots never block - they either compete or are ignored.
   */
  private funHuntersDone(): boolean {
    const live = this.state.liveRound
    if (!live) return true
    const competitors = new Set(
      this.liveMatches().flatMap((m) => [m.playerA, m.playerB]),
    )
    for (const id of this.state.joinOrder) {
      if (this.state.players[id]?.isBot) continue
      if (competitors.has(id)) continue
      if (!live.funSolved.includes(id)) return false
    }
    return true
  }

  private completeStep(): void {
    const live = this.state.liveRound
    if (!live) return
    const snippet = this.snippetById(live.snippetId)
    const results: StepResult[] = []
    for (const match of this.liveMatches()) {
      const outcome = live.outcomes[match.id]
      if (!outcome) continue
      const gameIndex = match.games.length
      if (outcome.winner) {
        const game: DuelGame = {
          snippetId: live.snippetId,
          bugTokenId: live.bugTokenId,
          winner: outcome.winner,
          winnerTimeMs: outcome.winnerTimeMs,
          misclicks: outcome.misclicks,
          replayed: false,
        }
        match.games.push(game)
        this.resolvePredictions(`${match.id}:g${gameIndex}`, outcome.winner)
      }
      const [winsA, winsB] = this.seriesWins(match)
      const needed = Math.ceil(match.bestOf / 2)
      const matchDone = winsA >= needed || winsB >= needed
      if (matchDone) {
        match.status = 'done'
        match.winner = winsA > winsB ? match.playerA : match.playerB
        this.log(
          `${this.name(match.winner)} wins the match ${Math.max(winsA, winsB)}–${Math.min(winsA, winsB)}`,
        )
      }
      results.push({
        matchId: match.id,
        playerA: match.playerA,
        playerB: match.playerB,
        winner: outcome.winner,
        winnerTimeMs: outcome.winnerTimeMs,
        seriesScore: [winsA, winsB],
        matchDone,
        message: outcome.winner
          ? matchDone
            ? `${this.name(match.winner)} wins the match ${Math.max(winsA, winsB)}–${Math.min(winsA, winsB)}`
            : `${this.name(outcome.winner)} takes game ${gameIndex + 1} in ${((outcome.winnerTimeMs ?? 0) / 1000).toFixed(2)}s`
          : 'Nobody found the bug — fresh snippet rematch',
      })
    }
    this.state.matchFeedback = {
      roundIndex: live.roundIndex,
      step: live.step,
      snippetId: live.snippetId,
      bugTokenId: live.bugTokenId,
      explanation: snippet?.explanation ?? null,
      results,
      nextAt: Number.POSITIVE_INFINITY,
    }
    this.state.liveRound = null
    this.state.stage = 'match-feedback'
    this.emit()
  }

  private findMatch(matchId: string): Match | null {
    const bracket = this.state.bracket
    if (!bracket) return null
    for (const round of bracket.rounds) {
      const match = round.find((m) => m.id === matchId)
      if (match) return match
    }
    return null
  }

  private seriesWins(match: Match): [number, number] {
    let a = 0
    let b = 0
    for (const game of match.games) {
      if (game.winner === match.playerA) a++
      else if (game.winner === match.playerB) b++
    }
    return [a, b]
  }

  private afterMatchFeedback(): void {
    if (!this.state.matchFeedback) return
    if (this.currentRoundMatches().every((m) => m.status === 'done')) {
      this.advanceBracket()
    } else {
      this.startRoundStep()
    }
  }

  private advanceBracket(): void {
    const bracket = this.state.bracket
    if (!bracket) return
    const round = bracket.rounds[bracket.currentRound]
    if (round.every((m) => m.status === 'done')) {
      const winners = round
        .map((m) => m.winner)
        .filter((w): w is PlayerId => w !== null)
        .sort((a, b) => this.seedOf(a) - this.seedOf(b))
      if (winners.length <= 1) {
        this.state.champion = winners[0] ?? null
        this.state.stage = 'champion'
        if (winners[0]) this.log(`${this.name(winners[0])} is the Tournament Champion!`)
      } else {
        this.buildBracketRound(bracket.currentRound + 1, winners)
        this.state.stage = 'bracket'
      }
    } else {
      this.state.stage = 'bracket'
    }
    this.state.matchFeedback = null
    this.emit()
  }

  // ------------------------------------------------------------ predictions

  predict(spectatorId: PlayerId, key: string, predicted: PlayerId): void {
    const matchId = key.slice(0, key.lastIndexOf(':g'))
    const match = this.findMatch(matchId)
    if (!match) return
    if (spectatorId === match.playerA || spectatorId === match.playerB) return
    const stepResult = this.state.matchFeedback?.results.find(
      (r) => r.matchId === match.id,
    )
    const open =
      match.status === 'upcoming' ||
      (match.status === 'live' &&
        this.state.stage === 'match-feedback' &&
        stepResult !== undefined &&
        !stepResult.matchDone)
    if (!open) return
    if (!this.state.predictions[key]) this.state.predictions[key] = {}
    this.state.predictions[key][spectatorId] = predicted
    if (!this.state.predictionLog[spectatorId]) this.state.predictionLog[spectatorId] = {}
    this.state.predictionLog[spectatorId][key] = { predicted, correct: null }
    this.emit()
  }

  private resolvePredictions(key: string, winner: PlayerId | null): void {
    if (winner === null) return
    for (const spectatorId of Object.keys(this.state.predictionLog)) {
      const record = this.state.predictionLog[spectatorId][key]
      if (record && record.correct === null) {
        record.correct = record.predicted === winner
      }
    }
  }

  // ------------------------------------------------------------------- bots

  private scheduleBotQualifierActions(): void {
    const round = this.state.round
    if (!round) return
    const ids = round.participants ?? this.state.joinOrder
    for (const id of ids) {
      const skill = this.botSkills.get(id)
      if (!skill || round.results[id]?.outcome !== 'playing') continue
      const bot: Bot = { player: this.state.players[id], skill }
      this.botActions.push(...scheduleQualifierActions(bot, this.virtualNow, this.rng))
    }
    this.botActions.sort((a, b) => a.at - b.at)
  }

  private scheduleBotDuelActions(): void {
    for (const match of this.liveMatches()) {
      for (const id of [match.playerA, match.playerB]) {
        const skill = id ? this.botSkills.get(id) : undefined
        if (!skill || !id) continue
        const bot: Bot = { player: this.state.players[id], skill }
        this.botActions.push(...scheduleDuelActions(bot, this.virtualNow, this.rng))
      }
    }
    this.botActions.sort((a, b) => a.at - b.at)
  }

  private fireDueBotActions(): void {
    while (this.botActions.length > 0 && this.botActions[0].at <= this.virtualNow) {
      const action = this.botActions.shift()!
      this.applyBotAction(action)
    }
  }

  private applyBotAction(action: BotAction): void {
    const lockedUntil =
      this.state.stage === 'qualifier' && this.state.round
        ? this.state.round.results[action.playerId]?.lockedUntil ?? 0
        : this.state.liveRound?.lockouts[action.playerId] ?? 0
    if (this.virtualNow < lockedUntil) {
      this.botActions.push({ ...action, at: lockedUntil + 120 })
      this.botActions.sort((a, b) => a.at - b.at)
      return
    }

    if (this.state.stage === 'qualifier' && this.state.round) {
      const round = this.state.round
      if (round.results[action.playerId]?.outcome !== 'playing') return
      const tokenId = action.correct
        ? this.bugTokenId(round.snippetId)
        : this.randomWrongTokenId(round.snippetId)
      if (tokenId) this.clickQualifier(action.playerId, tokenId)
    } else if (this.state.stage === 'match' && this.state.liveRound) {
      const live = this.state.liveRound
      const tokenId = action.correct
        ? live.bugTokenId
        : this.randomWrongTokenId(live.snippetId)
      if (tokenId) this.clickDuel(action.playerId, tokenId)
    }
  }

  name(id: PlayerId | null | undefined): string {
    if (!id) return '—'
    return this.state.players[id]?.name ?? id
  }
}
