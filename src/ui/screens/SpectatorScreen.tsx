import type { GameConnection } from '../../engine/transport/GameConnection'
import type { TournamentState } from '../../engine/types'
import { BracketTree } from '../components/BracketTree'
import { PredictButtons } from '../components/PredictButtons'
import { Chip, Panel, SectionTitle } from '../components/ui'
import { LiveMatchCard, MatchFeedbackScreen } from './MatchScreens'
import { fmtSec, name, openPredictionTargets, predictionStreaks } from '../lib'

export function SpectatorScreen({
  state,
  conn,
  canPredict = true,
}: {
  state: TournamentState
  conn: GameConnection
  canPredict?: boolean
}) {
  const targets = openPredictionTargets(state)
  const streaks = predictionStreaks(state)

  return (
    <div className="space-y-4 rise">
      {state.stage === 'match' && <LiveMatchCard state={state} spectating />}
      {state.stage === 'match-feedback' && <MatchFeedbackScreen state={state} />}

      {state.bracket && (
        <Panel className="p-4">
          <SectionTitle>Live bracket</SectionTitle>
          <div className="mt-3">
            <BracketTree state={state} />
          </div>
        </Panel>
      )}

      {canPredict && targets.length > 0 && (
        <Panel className="p-4">
          <SectionTitle>Match predictions</SectionTitle>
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

      {streaks.length > 0 && (
        <Panel className="p-4">
          <SectionTitle>Prediction streaks</SectionTitle>
          <div className="mt-3 space-y-1.5">
            {streaks.map((entry) => (
              <div
                key={entry.player.id}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-3 py-1.5 text-sm"
              >
                <span
                  className={
                    entry.player.id === state.humanId ? 'font-bold text-cyan-300' : 'text-slate-200'
                  }
                >
                  {entry.player.name}
                </span>
                <span className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500">
                    {entry.hits}/{entry.total} right
                  </span>
                  <Chip tone={entry.streak >= 2 ? 'magenta' : 'slate'}>
                    🔥 {entry.streak} streak
                  </Chip>
                </span>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Panel className="p-4">
        <SectionTitle>Arena feed</SectionTitle>
        <div className="mt-3 max-h-60 space-y-1 overflow-y-auto text-xs">
          {state.log.map((entry) => (
            <div key={entry.id} className="flex gap-2 text-slate-400">
              <span className="shrink-0 text-slate-600">{fmtSec(entry.at, 1)}</span>
              <span>{entry.text}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}
