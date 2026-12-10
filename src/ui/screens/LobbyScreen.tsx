import type { TournamentState } from '../../engine/types'
import { Chip, Panel, SectionTitle } from '../components/ui'

export function LobbyScreen({ state }: { state: TournamentState }) {
  const humans = state.joinOrder.filter((id) => !state.players[id].isBot)
  const bots = state.joinOrder.filter((id) => state.players[id].isBot)

  return (
    <div className="flex justify-center py-8">
      <Panel className="w-full max-w-md p-6 rise">
        <SectionTitle>Lobby</SectionTitle>
        <p className="mt-2 text-sm text-slate-400">
          Waiting for the host to start the 5-round qualifier.
        </p>
        <div className="mt-5 space-y-1.5">
          {state.joinOrder.map((id, index) => (
            <div
              key={id}
              className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm"
            >
              <span className={id === state.humanId ? 'font-bold text-cyan-300' : 'text-slate-200'}>
                {state.players[id].name}
                {id === state.humanId && ' (you)'}
              </span>
              {state.players[id].isBot ? (
                <Chip tone="magenta">Bot</Chip>
              ) : (
                <Chip tone="lime">Player {index + 1}</Chip>
              )}
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-slate-500">
          {humans.length} human{humans.length === 1 ? '' : 's'} · {bots.length} bot
          {bots.length === 1 ? '' : 's'} in the room
        </p>
      </Panel>
    </div>
  )
}
