import type { GameConnection } from '../../engine/transport/GameConnection'
import type { TournamentState } from '../../engine/types'
import { SNIPPETS } from '../../config/snippets'
import { SnippetCode } from '../components/SnippetCode'
import { Chip, Panel, SectionTitle, TimerBar } from '../components/ui'
import { matchOf, name, seriesWins } from '../lib'

export function LiveMatchCard({
  state,
  spectating,
}: {
  state: TournamentState
  spectating: boolean
}) {
  const live = state.liveMatch
  if (!live) return null
  const match = matchOf(state, live.matchId)
  if (!match) return null
  const snippet = SNIPPETS.find((s) => s.id === live.snippetId)
  if (!snippet) return null
  const remaining = Math.max(0, live.deadlineAt - state.now)
  const [winsA, winsB] = seriesWins(match)
  const isFinal = match.isGrandFinal

  const playerStatus = (id: string) => {
    const locked = state.now < (live.lockouts[id] ?? 0)
    return locked ? (
      <span className="text-rose-400">locked</span>
    ) : (
      <span className="text-cyan-400 live-pulse">hunting</span>
    )
  }

  return (
    <Panel className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Chip tone={isFinal ? 'magenta' : 'cyan'}>
            {isFinal ? `Grand Final · Game ${live.gameIndex + 1}` : '1v1 Bug Duel'}
          </Chip>
          {isFinal && (
            <Chip tone="slate">
              {name(state, match.playerA)} {winsA}–{winsB} {name(state, match.playerB)}
            </Chip>
          )}
        </div>
        <span
          className={`text-2xl font-bold tabular-nums ${
            remaining < 5000 ? 'text-rose-400' : 'text-cyan-300'
          }`}
        >
          {(remaining / 1000).toFixed(1)}s
        </span>
      </div>
      <div className="mt-3">
        <TimerBar remainingMs={remaining} totalMs={state.config.duelLimitMs} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        {[match.playerA, match.playerB].map((id) =>
          id ? (
            <div
              key={id}
              className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-1.5"
            >
              <span className={id === state.humanId ? 'font-bold text-cyan-300' : 'text-slate-300'}>
                {name(state, id)}
              </span>
              <span className="flex items-center gap-2">
                <span className="text-amber-400">{live.misclicks[id] ?? 0} miss</span>
                {playerStatus(id)}
              </span>
            </div>
          ) : null,
        )}
      </div>
      <div className="mt-3">
        <SnippetCode code={snippet.code} clickable={!spectating} dimmed={spectating} />
      </div>
      {spectating && (
        <p className="mt-2 text-center text-xs text-slate-500">
          Spectator view — the hunters see the same code, live.
        </p>
      )}
    </Panel>
  )
}

export function MatchScreen({
  state,
  conn,
}: {
  state: TournamentState
  conn: GameConnection
}) {
  const live = state.liveMatch
  if (!live) return null
  const match = matchOf(state, live.matchId)
  if (!match) return null
  const meId = state.humanId
  const iAmPlaying = meId === match.playerA || meId === match.playerB

  if (!iAmPlaying || meId === null) {
    return (
      <div className="space-y-4 rise">
        <LiveMatchCard state={state} spectating />
      </div>
    )
  }

  const snippet = SNIPPETS.find((s) => s.id === live.snippetId)
  if (!snippet) return null
  const remaining = Math.max(0, live.deadlineAt - state.now)
  const lockedMs = Math.max(0, (live.lockouts[meId] ?? 0) - state.now)
  const [winsA, winsB] = seriesWins(match)
  const opponent = meId === match.playerA ? match.playerB : match.playerA
  const opponentLocked = opponent !== null && state.now < (live.lockouts[opponent] ?? 0)

  return (
    <div className="space-y-4 rise">
      <Panel className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Chip tone={match.isGrandFinal ? 'magenta' : 'cyan'}>
              {match.isGrandFinal ? `Grand Final · Game ${live.gameIndex + 1}` : '1v1 Bug Duel'}
            </Chip>
            {match.isGrandFinal && (
              <Chip tone="slate">
                {winsA}–{winsB}
              </Chip>
            )}
          </div>
          <span
            className={`text-2xl font-bold tabular-nums ${
              remaining < 5000 ? 'text-rose-400' : 'text-cyan-300'
            }`}
          >
            {(remaining / 1000).toFixed(1)}s
          </span>
        </div>
        <div className="mt-3">
          <TimerBar remainingMs={remaining} totalMs={state.config.duelLimitMs} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <Chip tone={live.misclicks[meId] ? 'rose' : 'slate'}>
            Your misclicks {live.misclicks[meId] ?? 0}
          </Chip>
          {opponentLocked && (
            <Chip tone="lime" className="live-pulse">
              Opponent locked — strike now!
            </Chip>
          )}
        </div>
      </Panel>

      <SnippetCode
        code={snippet.code}
        clickable
        onTokenClick={(tokenId) => conn.clickDuel(tokenId)}
        lockedMs={lockedMs}
      />
      <p className="text-center text-xs text-slate-500">
        First correct click wins the game. Wrong click = 1.5s lockout.
      </p>
    </div>
  )
}

export function MatchFeedbackScreen({ state }: { state: TournamentState }) {
  const feedback = state.matchFeedback
  if (!feedback) return null
  const snippet = feedback.snippetId
    ? SNIPPETS.find((s) => s.id === feedback.snippetId)
    : null

  return (
    <div className="space-y-4 rise">
      <Panel className="p-6 text-center">
        <p className={`text-xl font-bold ${feedback.matchDone ? 'text-lime-300' : 'text-cyan-300'}`}>
          {feedback.message}
        </p>
        <p className="mt-2 text-sm text-slate-400">
          Series {feedback.seriesScore[0]}–{feedback.seriesScore[1]} ·{' '}
          {feedback.nextAt === Number.POSITIVE_INFINITY
            ? 'host continues in the Host tab'
            : `next in ${Math.max(0, Math.ceil((feedback.nextAt - state.now) / 1000))}s`}
        </p>
      </Panel>

      {snippet && feedback.bugTokenId && (
        <>
          <SnippetCode code={snippet.code} bugTokenId={feedback.bugTokenId} />
          <Panel className="border-rose-400/30 p-4">
            <SectionTitle>Why it breaks</SectionTitle>
            <p className="mt-2 text-sm leading-6 text-rose-100">{snippet.explanation}</p>
          </Panel>
        </>
      )}
    </div>
  )
}
