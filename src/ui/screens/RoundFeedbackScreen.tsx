import type { GameConnection } from '../../engine/transport/GameConnection'
import type { TournamentState } from '../../engine/types'
import { SNIPPETS } from '../../config/snippets'
import { SnippetCode } from '../components/SnippetCode'
import { Button, Chip, Panel, SectionTitle } from '../components/ui'
import { categoryName, fmtSec, isSoloRun, name } from '../lib'
import { t } from '../i18n'

export function RoundFeedbackScreen({
  state,
  conn,
}: {
  state: TournamentState
  conn: GameConnection
}) {
  const feedback = state.feedback
  if (!feedback) return null
  const snippet = SNIPPETS.find((s) => s.id === feedback.snippetId)
  if (!snippet) return null
  const round = feedback.round
  const participants = round.participants ?? state.joinOrder
  const sorted = [...participants].sort(
    (a, b) => (round.results[a].timeMs ?? 0) - (round.results[b].timeMs ?? 0),
  )

  return (
    <div className="space-y-4 rise">
      <Panel className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Chip tone="rose">{t('Bug revealed', 'Bug odhalen')}</Chip>
            <Chip tone="magenta">{categoryName(snippet.category)}</Chip>
          </div>
          <span className="text-xs text-slate-400">
            {isSoloRun(state)
              ? t('Press Next to continue', 'Pokračuj tlačítkem Další')
              : t('Host presses Next to continue', 'Hostitel pokračuje tlačítkem Další')}
          </span>
        </div>
      </Panel>

      <SnippetCode code={snippet.code} bugTokenId={feedback.bugTokenId} />

      <Panel className="border-rose-400/30 p-4">
        <SectionTitle>{t('Why it breaks', 'Proč to nefunguje')}</SectionTitle>
        <p className="mt-2 text-sm leading-6 text-rose-100">
          {t(snippet.explanation, snippet.explanationCs ?? snippet.explanation)}
        </p>
      </Panel>

      <Panel className="p-4">
        <SectionTitle>{t('Round times', 'Časy kola')}</SectionTitle>
        <div className="mt-3 space-y-1.5">
          {sorted.map((id, index) => {
            const result = round.results[id]
            return (
              <div
                key={id}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-3 py-1.5 text-sm"
              >
                <span className="flex items-center gap-2">
                  <span className="w-5 text-xs text-slate-500">{index + 1}</span>
                  <span
                    className={id === state.humanId ? 'font-bold text-cyan-300' : 'text-slate-200'}
                  >
                    {name(state, id)}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  {result.misclicks > 0 && (
                    <span className="text-xs text-amber-400">+{result.misclicks} miss</span>
                  )}
                  <span
                    className={
                      result.outcome === 'clicked' ? 'font-bold text-lime-300' : 'text-rose-400'
                    }
                  >
                    {result.timeMs !== null ? fmtSec(result.timeMs) : '—'}
                  </span>
                </span>
              </div>
            )
          })}
        </div>
      </Panel>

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
