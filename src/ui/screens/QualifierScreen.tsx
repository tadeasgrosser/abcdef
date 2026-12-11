import type { GameConnection } from '../../engine/transport/GameConnection'
import type { TournamentState } from '../../engine/types'
import { SNIPPETS } from '../../config/snippets'
import { categoryLabel } from '../../engine/categories'
import { SnippetCode } from '../components/SnippetCode'
import { Chip, Panel, SectionTitle, TimerBar } from '../components/ui'
import { fmtSec, myRoundResult, name } from '../lib'
import { t } from '../i18n'

export function QualifierScreen({
  state,
  conn,
}: {
  state: TournamentState
  conn: GameConnection
}) {
  const round = state.round
  if (!round) return null
  const snippet = SNIPPETS.find((s) => s.id === round.snippetId)
  if (!snippet) return null
  const me = myRoundResult(state)
  const remaining = Math.max(0, round.deadlineAt - state.now)
  const lockedMs = me ? Math.max(0, me.lockedUntil - state.now) : 0
  const participants = round.participants ?? state.joinOrder

  return (
    <div className="space-y-4 rise">
      <Panel className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {round.isSuddenDeath ? (
              <Chip tone="rose">{t('Sudden Death', 'Vděčné kolo')}</Chip>
            ) : (
              <Chip tone="cyan">
                {t('Round', 'Kolo')} {round.index + 1}/{state.config.qualifierRounds}
              </Chip>
            )}
            <Chip tone="magenta">{categoryLabel(snippet.category)}</Chip>
            <Chip tone="slate">{'★'.repeat(snippet.difficulty)}</Chip>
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
          <TimerBar remainingMs={remaining} totalMs={state.config.qualifierLimitMs} />
        </div>
        {me && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <Chip tone={me.penaltiesMs > 0 ? 'amber' : 'slate'}>
              Penalties +{(me.penaltiesMs / 1000).toFixed(1)}s
            </Chip>
            <Chip tone={me.misclicks > 0 ? 'rose' : 'slate'}>
              {t('Misclicks', 'Špatné kliky')} {me.misclicks}/{state.config.misclickCap}
            </Chip>
            {me.outcome !== 'playing' && (
              <Chip tone="lime">
                {t('Locked in', 'Zamčeno na')} {me.timeMs !== null ? fmtSec(me.timeMs) : '—'}
              </Chip>
            )}
          </div>
        )}
      </Panel>

      <SnippetCode
        code={snippet.code}
        clickable={me?.outcome === 'playing'}
        onTokenClick={(tokenId) => conn.clickQualifier(tokenId)}
        lockedMs={lockedMs}
        dimmed={me?.outcome !== 'playing'}
      />

      <Panel className="p-4">
        <SectionTitle>{t('Field', 'Hráči')}</SectionTitle>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {participants.map((id) => {
            const result = round.results[id]
            if (!result) return null
            const locked = state.now < result.lockedUntil
            return (
              <div
                key={id}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-1.5 text-xs"
              >
                <span
                  className={id === state.humanId ? 'font-bold text-cyan-300' : 'text-slate-300'}
                >
                  {name(state, id)}
                </span>
                {result.outcome === 'playing' ? (
                  locked ? (
                    <span className="text-rose-400">{t('locked', 'zamčený')}</span>
                  ) : (
                    <span className="text-cyan-400 live-pulse">{t('hunting', 'loví')}</span>
                  )
                ) : result.outcome === 'clicked' ? (
                  <span className="text-lime-300">
                    {result.timeMs !== null ? fmtSec(result.timeMs) : ''}
                  </span>
                ) : (
                  <span className="text-rose-400">{t('missed', 'minul')}</span>
                )}
              </div>
            )
          })}
        </div>
      </Panel>
    </div>
  )
}
