import type { GameConnection } from '../../engine/transport/GameConnection'
import type { TournamentState } from '../../engine/types'
import { BracketTree } from '../components/BracketTree'
import { Button, Chip, Panel, SectionTitle } from '../components/ui'
import { name } from '../lib'

export function ChampionScreen({
  state,
  conn,
}: {
  state: TournamentState
  conn: GameConnection
}) {
  const champion = state.champion
  return (
    <div className="space-y-4 rise">
      <Panel className="p-10 text-center">
        <p className="text-4xl">🏆</p>
        <SectionTitle>Tournament champion</SectionTitle>
        <p className="mt-3 bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-300 bg-clip-text text-4xl font-black text-transparent">
          {name(state, champion)}
        </p>
        <p className="mt-2 text-sm text-slate-400">
          Survived the qualifier and won the knockout bracket.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Chip tone="cyan">Bug Hunter</Chip>
          <Chip tone="magenta">Python Certified</Chip>
        </div>
        <Button className="mt-6" variant="ghost" onClick={() => conn.host.reset()}>
          Play Again
        </Button>
      </Panel>
      {state.bracket && (
        <Panel className="p-4">
          <SectionTitle>Final bracket</SectionTitle>
          <div className="mt-3">
            <BracketTree state={state} />
          </div>
        </Panel>
      )}
    </div>
  )
}
