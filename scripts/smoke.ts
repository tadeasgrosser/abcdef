/**
 * Engine smoke test: runs full tournaments headlessly for even and odd
 * player counts. Run via `npm run smoke`.
 */
import { HostEngine } from '../src/engine/host/HostEngine'
import { SNIPPETS } from '../src/config/snippets'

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
    if (state.stage === 'leaderboard') engine.startBracket()
    if (state.stage === 'bracket') engine.startNextMatch()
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

runTournament(5, true, 'even 6 (5 bots + human)')
runTournament(4, true, 'odd 5 (VIP break expected)')
runTournament(6, true, 'odd 7 (later-round bye possible)')
runTournament(6, false, 'even 6 bots only')
runTournament(7, false, 'odd 7 bots only')
console.log('All smoke tests passed.')
