import type { GameConnection } from '../../engine/transport/GameConnection'
import type { Match, TournamentState } from '../../engine/types'
import { SNIPPETS } from '../../config/snippets'
import { SnippetCode } from '../components/SnippetCode'
import { Button, Chip, Panel, SectionTitle, TimerBar } from '../components/ui'
import { isSoloRun, myLiveMatch, name, seriesWins } from '../lib'
import { t } from '../i18n'

function liveMatchesOf(state: TournamentState): Match[] {
  if (!state.liveRound || !state.bracket) return []
  const round = state.bracket.rounds[state.liveRound.roundIndex] ?? []
  return round.filter((m) => m.status === 'live' && !m.isBye)
}

/** Host-facing overview of the current concurrent knockout step. */
export function LiveMatchCard({ state }: { state: TournamentState }) {
  const live = state.liveRound
  if (!live) return null
  const matches = liveMatchesOf(state)
  const snippet = SNIPPETS.find((s) => s.id === live.snippetId)
  const remaining = Math.max(0, live.deadlineAt - state.now)

  return (
    <Panel className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Chip tone="magenta">{t('Bo3 · Game', 'Bo3 · Hra')} {live.step + 1}</Chip>
          <Chip tone="cyan">{t(`${matches.length} duels live`, `${matches.length} duelů běží`)}</Chip>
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
      <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
        {matches.map((match) => {
          const outcome = live.outcomes[match.id]
          const status = (id: string | null) => {
    if (!id) return <span className="text-slate-500">—</span>
            if (outcome) {
              return outcome.winner === id ? (
                <span className="text-lime-300">✔ {t('solved', 'vyřešeno')}</span>
              ) : (
                <span className="text-slate-500">{t('too slow', 'pozdě')}</span>
              )
            }
            return state.now < (live.lockouts[id] ?? 0) ? (
              <span className="text-rose-400">{t('locked', 'zablokován')}</span>
            ) : (
              <span className="text-cyan-400 live-pulse">{t('hunting', 'loví')}</span>
            )
          }
          return (
            <div
              key={match.id}
              className="rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-1.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-300">
                  {name(state, match.playerA)} <span className="text-slate-600">vs</span>{' '}
                  {name(state, match.playerB)}
                </span>
                <span className="text-slate-500 tabular-nums">
                  {seriesWins(match)[0]}–{seriesWins(match)[1]}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                <span>{status(match.playerA)}</span>
                <span>{status(match.playerB)}</span>
              </div>
            </div>
          )
        })}
      </div>
      {snippet && (
        <div className="mt-3">
          <SnippetCode code={snippet.code} dimmed />
        </div>
      )}
    </Panel>
  )
}

/**
 * Player view during a live knockout step. Everyone plays the same snippet:
 * paired players race their opponent, eliminated players solve for fun.
 */
export function MatchScreen({
  state,
  conn,
}: {
  state: TournamentState
  conn: GameConnection
}) {
  const live = state.liveRound
  if (!live) return null
  const meId = state.humanId
  if (meId === null) return null
  const snippet = SNIPPETS.find((s) => s.id === live.snippetId)
  if (!snippet) return null

  const myMatch = myLiveMatch(state, meId)
  const remaining = Math.max(0, live.deadlineAt - state.now)
  const lockedMs = Math.max(0, (live.lockouts[meId] ?? 0) - state.now)
  const solvedForFun = live.funSolved.includes(meId)

  return (
    <div className="space-y-4 rise">
      <Panel className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {myMatch ? (
              <>
                <Chip tone="cyan">{t('Bo3 · Game', 'Bo3 · Hra')} {live.step + 1}</Chip>
                <Chip tone="slate">
                  {t('You', 'Ty')} {seriesWins(myMatch)[meId === myMatch.playerA ? 0 : 1]} –{' '}
                  {seriesWins(myMatch)[meId === myMatch.playerA ? 1 : 0]}{' '}
                  {name(state, meId === myMatch.playerA ? myMatch.playerB : myMatch.playerA)}
                </Chip>
              </>
            ) : (
              <Chip tone="slate">{t('For fun · out of the bracket', 'Pro zábavu · mimo pavouk')}</Chip>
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
            {t('Your misclicks', 'Tvé špatné kliky')} {live.misclicks[meId] ?? 0}
          </Chip>
          {myMatch && live.outcomes[myMatch.id]?.winner === meId && (
            <Chip tone="lime">{t('Found it — fastest of the pair!', 'Našel jsi to — nejrychlejší z dvojice!')}</Chip>
          )}
          {myMatch &&
            !live.outcomes[myMatch.id] &&
            state.now <
              (live.lockouts[(meId === myMatch.playerA ? myMatch.playerB : myMatch.playerA) ?? ''] ?? 0) && (
              <Chip tone="lime" className="live-pulse">
                {t('Opponent locked — strike now!', 'Soupeř zablokován — teď na to!')}
              </Chip>
            )}
          {solvedForFun && <Chip tone="lime">{t('Solved for fun ✔', 'Vyřešeno pro zábavu ✔')}</Chip>}
        </div>
      </Panel>

      <SnippetCode
        code={snippet.code}
        clickable
        onTokenClick={(tokenId) => conn.clickDuel(tokenId)}
        lockedMs={lockedMs}
      />
      <p className="text-center text-xs text-slate-500">
        {myMatch
          ? t('First correct click wins the game. Wrong click = 1.5s lockout.', 'První správný klik vyhrává hru. Špatný klik = 1,5s zablokování.')
          : t('You are out of the bracket — find the bug for fun; your time does not count and the round stays open until you find it (or time runs out).', 'Jsi mimo pavouk — najdi chybu pro zábavu; tvůj čas se nepočítá a kolo zůstane otevřené, dokud ji nenajdeš (nebo nevyprší čas).')}
      </p>
    </div>
  )
}

export function MatchFeedbackScreen({
  state,
  conn,
}: {
  state: TournamentState
  conn: GameConnection
}) {
  const feedback = state.matchFeedback
  if (!feedback) return null
  const snippet = SNIPPETS.find((s) => s.id === feedback.snippetId)
  const meId = state.humanId
  const myResult = meId ? feedback.results.find((r) => r.playerA === meId || r.playerB === meId) : null

  return (
    <div className="space-y-4 rise">
      {myResult && (
        <Panel
          className={`p-5 text-center ${
            myResult.matchDone ? 'border-lime-400/40' : 'border-cyan-400/30'
          }`}
        >
          <p className={`text-lg font-bold ${myResult.matchDone ? 'text-lime-300' : 'text-cyan-300'}`}>
            {myResult.matchDone
              ? myResult.winner === meId
                ? t('You win the match! 🏆', 'Vyhrál jsi zápas! 🏆')
                : t('Match lost — you can keep solving for fun', 'Zápas prohraný — můžeš dál luštit pro zábavu')
              : myResult.winner === meId
                ? t(`Game won · ${myResult.message}`, `Hra vyhrána · ${myResult.message}`)
                : myResult.winner
                  ? myResult.message
                  : t('Nobody found the bug — fresh snippet rematch', 'Nikdo nenašel chybu — nový snippet, hra se opakuje')}
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {t('Series', 'Série')} {myResult.seriesScore[0]}–{myResult.seriesScore[1]} · {t('first to', 'první na')}{' '}
            {Math.ceil(
              (state.bracket?.rounds.flat().find((m) => m.id === myResult.matchId)?.bestOf ?? 3) / 2,
            )}{' '}
            {t('wins the match', 'výher vyhrává zápas')}
          </p>
        </Panel>
      )}

      {feedback.results.length > 1 && (
        <Panel className="p-4">
          <SectionTitle>{t(`All duels · game ${feedback.step + 1}`, `Všechny duely · hra ${feedback.step + 1}`)}</SectionTitle>
          <div className="mt-3 space-y-1.5">
            {feedback.results.map((result) => (
              <div
                key={result.matchId}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-sm ${
                  result.playerA === meId || result.playerB === meId
                    ? 'border-cyan-400/40 bg-cyan-500/5'
                    : 'border-white/10 bg-white/[0.02]'
                }`}
              >
                <span className="text-slate-200">
                  {name(state, result.playerA)} vs {name(state, result.playerB)}
                </span>
                <span className="flex items-center gap-2 text-xs">
                  {result.winnerTimeMs !== null && (
                    <span className="text-lime-300 tabular-nums">
                      {(result.winnerTimeMs / 1000).toFixed(2)}s
                    </span>
                  )}
                  <span className="text-slate-400">
                    {result.seriesScore[0]}–{result.seriesScore[1]}
                  </span>
                  {result.matchDone && (
                    <Chip tone="magenta">{t(`${name(state, result.winner)} advances`, `${name(state, result.winner)} postupuje`)}</Chip>
                  )}
                </span>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {snippet && feedback.bugTokenId && (
        <>
          <SnippetCode code={snippet.code} bugTokenId={feedback.bugTokenId} />
          <Panel className="border-rose-400/30 p-4">
            <SectionTitle>{t('Why it breaks', 'Proč to nefunguje')}</SectionTitle>
            <p className="mt-2 text-sm leading-6 text-rose-100">
              {t(snippet.explanation, snippet.explanationCs ?? snippet.explanation)}
            </p>
          </Panel>
        </>
      )}

      {isSoloRun(state) && (
        <div className="flex justify-center">
          <Button variant="magenta" onClick={() => conn.host.forceNextRound()}>
            {t('Next ▸', 'Další ▸')}
          </Button>
        </div>
      )}
    </div>
  )
}
