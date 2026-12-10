import type { GameConnection } from '../../engine/transport/GameConnection'
import type { TournamentState } from '../../engine/types'
import { BracketTree } from '../components/BracketTree'
import { PredictButtons } from '../components/PredictButtons'
import { Button, Chip, Panel, SectionTitle } from '../components/ui'
import { myNextMatch, name, openPredictionTargets } from '../lib'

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
  const targets = openPredictionTargets(state)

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
              {next.isGrandFinal && (
                <Chip tone="magenta" className="ml-2">
                  Grand Final · Bo3
                </Chip>
              )}
            </span>
            {state.stage === 'bracket' && (
              <Button variant="magenta" onClick={() => conn.host.startNextMatch()}>
                Start Match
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

      {targets.length > 0 && (
        <Panel className="p-4">
          <SectionTitle>Predictions</SectionTitle>
          <div className="mt-3 space-y-3">
            {targets.map((target) => (
              <div key={target.key}>
                <p className="mb-1.5 text-xs text-slate-400">
                  {name(state, target.match.playerA)} vs {name(state, target.match.playerB)}
                  {target.match.isGrandFinal && ` · game ${target.nextGame + 1}`}
                </p>
                <PredictButtons
                  state={state}
                  predictionKey={target.key}
                  playerA={target.match.playerA}
                  playerB={target.match.playerB!}
                  onPredict={(key, predicted) => conn.predict(key, predicted)}
                />
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  )
}
