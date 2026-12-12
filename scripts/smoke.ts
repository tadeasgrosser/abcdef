/**
 * Engine smoke test: runs full tournaments headlessly for even and odd
 * player counts. Run via `npm run smoke`.
 */
import { HostEngine } from '../src/engine/host/HostEngine'
import { SNIPPETS } from '../src/config/snippets'
import {
  tokenizePython,
  findBugTokenId,
  nonWhitespaceGapIds,
} from '../src/engine/pythonTokens'
import { SNIPPET_CATEGORIES } from '../src/engine/categories'

function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function runTournament(botCount: number, withHuman: boolean, label: string): void {
  const engine = new HostEngine(SNIPPETS, {}, mulberry32(1337 + botCount))
  let state = engine.getState()
  if (withHuman) engine.join('Nova', state.roomCode)
  engine.addBots(botCount)
  engine.setBotPlay(true)
  engine.startQualifier()
  state = engine.getState()

  let steps = 0
  while (state.stage !== 'champion' && steps < 3000) {
    engine.advanceTime(250)
    state = engine.getState()
    steps++
    if (state.stage === 'qualifier-feedback') engine.forceNextRound()
    if (state.stage === 'leaderboard') engine.startBracket()
    if (state.stage === 'bracket') engine.startNextMatch()
    if (state.stage === 'match-feedback') engine.forceNextRound()
  }

  if (state.stage !== 'champion' || !state.champion) {
    throw new Error(`${label}: tournament did not finish (stage=${state.stage})`)
  }
  const champion = state.players[state.champion].name
  const rounds = state.rounds.length
  const bracketRounds = state.bracket?.rounds.length ?? 0
  const byes = state.bracket?.rounds.flat().filter((m) => m.isBye).length ?? 0
  const duels = state.bracket?.rounds.flat().filter((m) => !m.isBye).length ?? 0
  console.log(
    `${label}: OK · players=${state.joinOrder.length} champion=${champion} ` +
      `qualifierRounds=${rounds} bracketRounds=${bracketRounds} duels=${duels} byes=${byes} steps=${steps}`,
  )
}

function runChallenge(rounds: number): void {
  const engine = new HostEngine(SNIPPETS, {}, mulberry32(97 + rounds))
  let state = engine.getState()
  engine.join('Nova', state.roomCode)
  engine.startChallenge(rounds)
  state = engine.getState()
  if (!state.challenge) throw new Error(`challenge ${rounds}: state.challenge not set`)

  let steps = 0
  while (state.stage !== 'leaderboard' && steps < 2000) {
    engine.advanceTime(250)
    state = engine.getState()
    steps++
    if (state.stage === 'qualifier' && state.round) {
      const snippet = SNIPPETS.find((s) => s.id === state.round!.snippetId)
      const me = state.humanId
      if (snippet && me && state.round.results[me]?.outcome === 'playing') {
        const bug = findBugTokenId(snippet, tokenizePython(snippet.code))
        if (bug) engine.clickQualifier(me, bug)
      }
    }
    if (state.stage === 'qualifier-feedback') engine.forceNextRound()
  }

  if (state.stage !== 'leaderboard') {
    throw new Error(`challenge ${rounds}: did not finish (stage=${state.stage})`)
  }
  const board = state.leaderboard
  if (!board || board.length !== 1) {
    throw new Error(`challenge ${rounds}: leaderboard should have exactly 1 entry`)
  }
  if (state.rounds.length !== rounds) {
    throw new Error(`challenge ${rounds}: played ${state.rounds.length} rounds`)
  }
  console.log(
    `challenge ${rounds}: OK · total=${(board[0].totalMs / 1000).toFixed(1)}s ` +
      `misclicks=${board[0].misclicks} steps=${steps}`,
  )
}

function validateSnippets(): void {
  if (SNIPPETS.length !== 100) {
    throw new Error(`expected 100 snippets, found ${SNIPPETS.length}`)
  }
  for (const cat of SNIPPET_CATEGORIES) {
    const count = SNIPPETS.filter((s) => s.category === cat.id).length
    if (count !== 20) throw new Error(`category ${cat.id} has ${count} snippets, expected 20`)
  }
  const ids = new Set<string>()
  for (const snippet of SNIPPETS) {
    if (ids.has(snippet.id)) throw new Error(`duplicate snippet id ${snippet.id}`)
    ids.add(snippet.id)
    const lines = snippet.code.split('\n')
    if (snippet.bugLine >= lines.length) {
      throw new Error(`${snippet.id}: bugLine ${snippet.bugLine} out of range`)
    }
    const tokens = tokenizePython(snippet.code)
    if (snippet.bugGap !== undefined) {
      const gapCount = nonWhitespaceGapIds(tokens, snippet.bugLine).length
      if (snippet.bugGap > gapCount) {
        throw new Error(
          `${snippet.id}: bugGap ${snippet.bugGap} out of range (line ${snippet.bugLine} has ${gapCount} gaps)`,
        )
      }
    } else {
      const tokenId = findBugTokenId(snippet, tokens)
      if (tokenId === null) {
        throw new Error(
          `${snippet.id}: bugMatch '${snippet.bugMatch}' not found on line ${snippet.bugLine}`,
        )
      }
    }
  }
  console.log(
    `Snippets: OK · ${SNIPPETS.length} total · ` +
      SNIPPET_CATEGORIES.map((c) => `${c.id}=20`).join(' ') +
      ' · all bug tokens resolve',
  )
}

runTournament(5, true, 'even 6 (5 bots + human)')
runTournament(4, true, 'odd 5 (VIP break expected)')
runTournament(6, true, 'odd 7 (later-round bye possible)')
runTournament(6, false, 'even 6 bots only')
runTournament(7, false, 'odd 7 bots only')
runChallenge(5)
runChallenge(10)
runChallenge(15)
validateSnippets()
console.log('All smoke tests passed.')
