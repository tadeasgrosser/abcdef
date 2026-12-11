import type { GameConnection } from '../../engine/transport/GameConnection'
import type { TournamentState } from '../../engine/types'
import { BracketTree } from '../components/BracketTree'
import { Button, Chip, Panel, SectionTitle } from '../components/ui'
import { myNextMatch, name } from '../lib'

export function BracketScreen({
  state,
  conn,
}: {
  state: TournamentState
  conn: GameConnection
}) {
  if (!state.bracket) return null
  const me = state.humanId
  const next = me ? myNextMatch(state, me) : null

  return (
    <div className="space-y-4 rise">
      {next && (
        <Panel className="border-fuchsia-400/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-fuchsia-200">
              Your next match:{' '}
              <span className="font-bold">
                {name(state, next.playerA)} vs {name(state, next.playerB)}
              </span>
              <Chip tone="magenta" className="ml-2">
                Best of 3
              </Chip>
            </span>
            {state.stage === 'bracket' && (
              <Button variant="magenta" onClick={() => conn.host.startNextMatch()}>
                Start Round
              </Button>
            )}
          </div>
        </Panel>
      )}

      <Panel className="p-4">
        <SectionTitle>Knockout bracket</SectionTitle>
        <div className="mt-3">
          <BracketTree state={state} />
        </div>
      </Panel>
    </div>
  )
}
