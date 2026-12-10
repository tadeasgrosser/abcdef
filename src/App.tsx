import { useState } from 'react'
import { useGame } from './ui/useGame'
import { useSoundFx } from './ui/useSoundFx'
import { isMuted, toggleMuted } from './ui/sound'
import {
  createLocalConnection,
  type GameConnection,
} from './engine/transport/GameConnection'
import { createWebSocketConnection } from './engine/transport/WsGameConnection'
import { generateRoomCode } from './engine/roomCode'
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
import { TeacherReport } from './ui/screens/TeacherReport'

type Mode = 'local' | 'online'
type View = 'player' | 'spectator' | 'host'

const VIEWS: { id: View; label: string }[] = [
  { id: 'player', label: 'Player' },
  { id: 'spectator', label: 'Spectator' },
  { id: 'host', label: 'Host' },
]

let localConnection: GameConnection | null = null

function getLocalConnection(): GameConnection {
  if (!localConnection) localConnection = createLocalConnection()
  return localConnection
}

function Connecting({ onBack }: { onBack: () => void }) {
  return (
    <div className="flex justify-center py-24">
      <div className="text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-300" />
        <p className="mt-4 text-sm font-bold uppercase tracking-widest text-slate-400">
          Connecting to the room…
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 text-xs text-slate-500 underline transition hover:text-slate-300"
        >
          Back to menu
        </button>
      </div>
    </div>
  )
}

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

function storedHostCode(): string | null {
  try {
    return localStorage.getItem('pybug:host')
  } catch {
    return null
  }
}

export default function App() {
  const [conn, setConn] = useState<GameConnection>(getLocalConnection)
  const [mode, setMode] = useState<Mode>(() =>
    /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'local' : 'online',
  )
  const [view, setView] = useState<View>('player')
  const [entry, setEntry] = useState<'landing' | 'host-setup' | 'app'>('landing')
  const [muted, setMuted] = useState(isMuted)
  const [hostCode] = useState(storedHostCode)
  const state = useGame(conn)
  useSoundFx(state)

  const startTestMode = () => {
    setMode('local')
    const local = getLocalConnection()
    setConn(local)
    if (!local.getState().humanId) {
      void local.join('Tester', local.getState().roomCode)
    }
    if (local.getState().stage === 'lobby') {
      local.host.addBots(5)
      local.host.setBotPlay(true)
      local.host.startQualifier()
    }
    setView('player')
    setEntry('app')
  }

  const startHost = () => {
    if (mode === 'online') {
      const code = generateRoomCode()
      try {
        localStorage.setItem('pybug:host', code)
      } catch {
        /* storage unavailable */
      }
      setConn(createWebSocketConnection(code))
    } else {
      setConn(getLocalConnection())
    }
    setEntry('host-setup')
  }

  const returnToHost = () => {
    if (!hostCode) return
    setMode('online')
    setConn(createWebSocketConnection(hostCode))
    setView('host')
    setEntry('app')
  }

  const me = state?.humanId ? state.players[state.humanId] : null
  const eliminated =
    state !== null &&
    state.humanId !== null &&
    eliminatedIds(state).has(state.humanId)

  return (
    <div className="min-h-screen">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.07),transparent_55%),radial-gradient(ellipse_at_bottom,rgba(217,70,239,0.06),transparent_55%)]" />
      <div className="relative mx-auto max-w-5xl px-4 py-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="bg-gradient-to-r from-cyan-300 to-fuchsia-400 bg-clip-text text-xl font-black uppercase tracking-[0.2em] text-transparent">
              PyBug Arena
            </h1>
            {entry === 'app' && state && (
              <>
                {mode === 'online' && <Chip tone="lime">Online</Chip>}
                <Chip tone="slate">{stageLabel(state)}</Chip>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMuted(toggleMuted())}
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-sm transition hover:bg-white/10"
              title={muted ? 'Unmute sounds' : 'Mute sounds'}
            >
              {muted ? '🔇' : '🔊'}
            </button>
            {entry === 'app' && state && view !== 'host' && (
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
          </div>
        </header>

        <main className="mt-6">
          {entry === 'landing' ? (
            <LandingScreen
              mode={mode}
              onMode={setMode}
              onHost={startHost}
              onPlay={() => {
                setView('player')
                setEntry('app')
              }}
              onTest={startTestMode}
              hostCode={hostCode}
              onReturnToHost={returnToHost}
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
            state ? (
              <>
                <HostPanel state={state} conn={conn} />
                {state.stage === 'champion' && (
                  <div className="mt-6">
                    <TeacherReport state={state} />
                  </div>
                )}
                {state.bracket && (
                  <div className="mt-6">
                    <SpectatorScreen state={state} conn={conn} canPredict={false} />
                  </div>
                )}
              </>
            ) : (
              <Connecting onBack={() => setEntry('landing')} />
            )
          ) : view === 'spectator' ? (
            state ? (
              <SpectatorScreen state={state} conn={conn} />
            ) : (
              <Connecting onBack={() => setEntry('landing')} />
            )
          ) : !me ? (
            <JoinScreen conn={conn} mode={mode} onConnect={setConn} />
          ) : state ? (
            <PlayerScreen state={state} conn={conn} />
          ) : (
            <Connecting onBack={() => setEntry('landing')} />
          )}
        </main>
      </div>
    </div>
  )
}
