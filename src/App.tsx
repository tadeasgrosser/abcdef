import { useState } from 'react'
import { useGame } from './ui/useGame'
import type { GameConnection } from './engine/transport/GameConnection'
import type { TournamentState } from './engine/types'
import { Chip } from './ui/components/ui'
import { eliminatedIds, stageLabel } from './ui/lib'
import { JoinScreen } from './ui/screens/JoinScreen'
import { LandingScreen } from './ui/screens/LandingScreen'
import { HostSetupScreen } from './ui/screens/HostSetupScreen'
import { LobbyScreen } from './ui/screens/LobbyScreen'
import { QualifierScreen } from './ui/screens/QualifierScreen'
import { RoundFeedbackScreen } from './ui/screens/RoundFeedbackScreen'
import { LeaderboardScreen } from './ui/screens/LeaderboardScreen'
import { BracketScreen } from './ui/screens/BracketScreen'
import { MatchScreen, MatchFeedbackScreen } from './ui/screens/MatchScreens'
import { ChampionScreen } from './ui/screens/ChampionScreen'
import { SpectatorScreen } from './ui/screens/SpectatorScreen'
import { HostPanel } from './ui/screens/HostPanel'

type View = 'player' | 'spectator' | 'host'

const VIEWS: { id: View; label: string }[] = [
  { id: 'player', label: 'Player' },
  { id: 'spectator', label: 'Spectator' },
  { id: 'host', label: 'Host' },
]

function PlayerScreen({
  state,
  conn,
}: {
  state: TournamentState
  conn: GameConnection
}) {
  switch (state.stage) {
    case 'lobby':
      return <LobbyScreen state={state} />
    case 'qualifier':
      return <QualifierScreen state={state} conn={conn} />
    case 'qualifier-feedback':
      return <RoundFeedbackScreen state={state} />
    case 'leaderboard':
      return <LeaderboardScreen state={state} conn={conn} />
    case 'bracket':
      return <BracketScreen state={state} conn={conn} />
    case 'match':
      return <MatchScreen state={state} conn={conn} />
    case 'match-feedback':
      return <MatchFeedbackScreen state={state} />
    case 'champion':
      return <ChampionScreen state={state} conn={conn} />
  }
}

export default function App() {
  const { state, conn } = useGame()
  const [view, setView] = useState<View>('player')
  const [entry, setEntry] = useState<'landing' | 'host-setup' | 'app'>('landing')
  const me = state.humanId ? state.players[state.humanId] : null
  const eliminated = state.humanId !== null && eliminatedIds(state).has(state.humanId)

  const startTestMode = () => {
    if (!conn.getState().humanId) conn.join('Tester', conn.getState().roomCode)
    if (conn.getState().stage === 'lobby') {
      conn.host.addBots(5)
      conn.host.setBotPlay(true)
      conn.host.startQualifier()
    }
    setView('player')
    setEntry('app')
  }

  return (
    <div className="min-h-screen">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.07),transparent_55%),radial-gradient(ellipse_at_bottom,rgba(217,70,239,0.06),transparent_55%)]" />
      <div className="relative mx-auto max-w-5xl px-4 py-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="bg-gradient-to-r from-cyan-300 to-fuchsia-400 bg-clip-text text-xl font-black uppercase tracking-[0.2em] text-transparent">
              PyBug Arena
            </h1>
            {entry === 'app' && <Chip tone="cyan">{state.roomCode}</Chip>}
            {entry === 'app' && <Chip tone="slate">{stageLabel(state)}</Chip>}
          </div>
          {entry === 'app' && (
            <nav className="flex gap-1 rounded-lg border border-white/10 bg-white/5 p-1">
              {VIEWS.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setView(v.id)}
                  className={`rounded-md px-3 py-1 text-xs font-bold uppercase tracking-wider transition-colors ${
                    view === v.id
                      ? 'bg-cyan-500/25 text-cyan-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {v.label}
                  {v.id === 'spectator' && eliminated && view !== 'spectator' ? ' !' : ''}
                </button>
              ))}
            </nav>
          )}
        </header>

        <main className="mt-6">
          {entry === 'landing' ? (
            <LandingScreen
              onHost={() => setEntry('host-setup')}
              onPlay={() => {
                setView('player')
                setEntry('app')
              }}
              onTest={startTestMode}
            />
          ) : entry === 'host-setup' ? (
            <HostSetupScreen
              conn={conn}
              onContinue={() => {
                setView('host')
                setEntry('app')
              }}
              onBack={() => setEntry('landing')}
            />
          ) : view === 'host' ? (
            <HostPanel state={state} conn={conn} />
          ) : view === 'spectator' ? (
            <SpectatorScreen state={state} conn={conn} />
          ) : !me ? (
            <JoinScreen conn={conn} />
          ) : (
            <PlayerScreen state={state} conn={conn} />
          )}
        </main>
      </div>
    </div>
  )
}
