import { useEffect, useRef, useState } from 'react'
import { useGame } from './ui/useGame'
import { useSoundFx } from './ui/useSoundFx'
import { isMuted, toggleMuted } from './ui/sound'
import type { GameConnection } from './engine/transport/GameConnection'
import { createWebSocketConnection } from './engine/transport/WsGameConnection'
import { generateRoomCode } from './engine/roomCode'
import type { TournamentState } from './engine/types'
import { Chip } from './ui/components/ui'
import { getLang, setLang, subscribeLang, type Lang } from './ui/i18n'
import { getTheme, setTheme, subscribeTheme, type Theme } from './ui/theme'
import { stageLabel } from './ui/lib'
import { appendArchive, hasRecentArchive } from './ui/archive'
import { JoinScreen } from './ui/screens/JoinScreen'
import { LandingScreen } from './ui/screens/LandingScreen'
import { SoloChoiceScreen } from './ui/screens/SoloChoiceScreen'
import { LeaderboardPageScreen } from './ui/screens/LeaderboardPageScreen'
import { PracticeScreen } from './ui/screens/PracticeScreen'
import { ChallengeSetupScreen } from './ui/screens/ChallengeSetupScreen'
import { ChallengeResultScreen } from './ui/screens/ChallengeResultScreen'
import { HostSetupScreen } from './ui/screens/HostSetupScreen'
import { LobbyScreen } from './ui/screens/LobbyScreen'
import { QualifierScreen } from './ui/screens/QualifierScreen'
import { RoundFeedbackScreen } from './ui/screens/RoundFeedbackScreen'
import { LeaderboardScreen } from './ui/screens/LeaderboardScreen'
import { BracketScreen } from './ui/screens/BracketScreen'
import { MatchScreen, MatchFeedbackScreen } from './ui/screens/MatchScreens'
import { ChampionScreen } from './ui/screens/ChampionScreen'
import { HostPanel } from './ui/screens/HostPanel'

type View = 'player' | 'host'
type Purpose = 'host' | 'solo' | 'challenge' | null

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
      return <RoundFeedbackScreen state={state} conn={conn} />
    case 'leaderboard':
      return state.challenge ? (
        <ChallengeResultScreen state={state} conn={conn} />
      ) : (
        <LeaderboardScreen state={state} conn={conn} />
      )
    case 'bracket':
      return <BracketScreen state={state} conn={conn} />
    case 'match':
      return <MatchScreen state={state} conn={conn} />
    case 'match-feedback':
      return <MatchFeedbackScreen state={state} conn={conn} />
    case 'champion':
      return <ChampionScreen state={state} conn={conn} />
  }
}

function newRoomConnection(): { conn: GameConnection; code: string } {
  const code = generateRoomCode()
  return { conn: createWebSocketConnection(code), code }
}

export default function App() {
  const [conn, setConn] = useState<GameConnection | null>(null)
  const [soloCode, setSoloCode] = useState<string | null>(null)
  const [view, setView] = useState<View>('player')
  const [entry, setEntry] = useState<
    | 'landing'
    | 'solo-choice'
    | 'host-setup'
    | 'challenge-setup'
    | 'leaderboard-page'
    | 'practice'
    | 'app'
  >('landing')
  const [purpose, setPurpose] = useState<Purpose>(null)
  const [muted, setMuted] = useState(isMuted)
  const [lang, setLangState] = useState<Lang>(getLang)
  useEffect(() => subscribeLang(() => setLangState(getLang())), [])
  const [theme, setThemeState] = useState<Theme>(getTheme)
  useEffect(() => subscribeTheme(() => setThemeState(getTheme())), [])
  const state = useGame(conn)
  useSoundFx(state)
  const archivedRef = useRef<string | null>(null)

  useEffect(() => {
    if (!state || purpose !== 'host' || state.stage !== 'champion' || !state.champion) return
    const championName = state.players[state.champion]?.name
    if (!championName || hasRecentArchive(state.roomCode, championName)) return
    const key = `${state.roomCode}:${state.champion}`
    if (archivedRef.current === key) return
    archivedRef.current = key
    appendArchive({
      at: Date.now(),
      roomCode: state.roomCode,
      champion: championName,
      playerCount: state.joinOrder.filter((id) => !state.players[id].isBot).length,
      top3: (state.leaderboard ?? [])
        .slice(0, 3)
        .map((entry) => state.players[entry.playerId]?.name ?? '?'),
    })
  }, [state, purpose])

  const startHost = () => {
    const { conn: next } = newRoomConnection()
    setPurpose('host')
    setConn(next)
    setView('host')
    setEntry('host-setup')
  }

  const startSolo = () => {
    setPurpose(null)
    setConn(null)
    setEntry('solo-choice')
  }

  const startPractice = () => {
    setPurpose(null)
    setConn(null)
    setEntry('practice')
  }

  const startLeaderboard = () => {
    setPurpose(null)
    setConn(null)
    setEntry('leaderboard-page')
  }

  const chooseTournament = () => {
    const { conn: next, code } = newRoomConnection()
    setPurpose('solo')
    setSoloCode(code)
    setConn(next)
    setView('player')
    setEntry('host-setup')
  }

  const chooseChallenge = () => {
    const { conn: next, code } = newRoomConnection()
    setPurpose('challenge')
    setSoloCode(code)
    setConn(next)
    setView('player')
    setEntry('challenge-setup')
  }

  const continueChallenge = (nickname: string, rounds: number) => {
    if (!conn || !soloCode) return
    void conn.join(nickname, soloCode)
    conn.host.startChallenge(rounds)
    setView('player')
    setEntry('app')
  }

  const startPlay = () => {
    setPurpose(null)
    setConn(null)
    setView('player')
    setEntry('app')
  }

  const backToMenu = () => {
    setConn(null)
    setPurpose(null)
    setSoloCode(null)
    setView('player')
    setEntry('landing')
  }

  const continueSetup = (setupConn: GameConnection) => {
    if (purpose === 'solo' && soloCode) {
      void setupConn.join('Tester', soloCode)
      setupConn.host.addBots(5)
      setupConn.host.setBotPlay(true)
      setupConn.host.startQualifier()
      setView('player')
    } else {
      setView('host')
    }
    setEntry('app')
  }

  const me = state?.humanId ? state.players[state.humanId] : null

  return (
    <div className="min-h-screen">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.07),transparent_55%),radial-gradient(ellipse_at_bottom,rgba(217,70,239,0.06),transparent_55%)]" />
      <div className="relative mx-auto max-w-5xl px-4 py-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {entry !== 'landing' && (
              <button
                type="button"
                onClick={backToMenu}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-slate-300 transition hover:bg-white/10"
                title="Back to menu"
              >
                ← Back
              </button>
            )}
            <h1 className="bg-gradient-to-r from-cyan-300 to-fuchsia-400 bg-clip-text text-xl font-black uppercase tracking-[0.2em] text-transparent">
              PyBug Arena
            </h1>
            {entry === 'app' && state && (
              <>
                {purpose === 'solo' && <Chip tone="amber">Single player</Chip>}
                <Chip tone="slate">{stageLabel(state)}</Chip>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-sm transition hover:bg-white/10"
              title="Theme / Motiv"
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'cz' : 'en')}
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-300 transition hover:bg-white/10"
              title="Language / Jazyk"
            >
              {lang === 'en' ? 'CZ' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setMuted(toggleMuted())}
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-sm transition hover:bg-white/10"
              title={muted ? 'Unmute sounds' : 'Mute sounds'}
            >
              {muted ? '🔇' : '🔊'}
            </button>
          </div>
        </header>

        <main className="mt-6">
          {entry === 'landing' ? (
            <LandingScreen
              onHost={startHost}
              onPlay={startPlay}
              onSolo={startSolo}
              onLeaderboard={startLeaderboard}
              onPractice={startPractice}
            />
          ) : entry === 'solo-choice' ? (
            <SoloChoiceScreen onTournament={chooseTournament} onChallenge={chooseChallenge} />
          ) : entry === 'leaderboard-page' ? (
            <LeaderboardPageScreen />
          ) : entry === 'practice' ? (
            <PracticeScreen />
          ) : entry === 'challenge-setup' ? (
            conn ? (
              <ChallengeSetupScreen onStart={continueChallenge} />
            ) : (
              <Connecting onBack={backToMenu} />
            )
          ) : entry === 'host-setup' ? (
            conn ? (
              <HostSetupScreen
                conn={conn}
                solo={purpose === 'solo'}
                onContinue={() => continueSetup(conn)}
                onBack={backToMenu}
              />
            ) : (
              <Connecting onBack={backToMenu} />
            )
          ) : view === 'host' ? (
            state ? (
              <HostPanel state={state} conn={conn!} />
            ) : (
              <Connecting onBack={backToMenu} />
            )
          ) : !conn || !state || (!me && purpose === null) ? (
            <JoinScreen conn={conn} onConnect={setConn} />
          ) : state ? (
            <PlayerScreen state={state} conn={conn} />
          ) : (
            <Connecting onBack={backToMenu} />
          )}
        </main>
      </div>
    </div>
  )
}
