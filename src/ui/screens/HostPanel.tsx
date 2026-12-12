import { useState } from 'react'
import type { SnippetCategory } from '../../engine/types'
import type { GameConnection } from '../../engine/transport/GameConnection'
import type { TournamentState } from '../../engine/types'
import { QRCodeSVG } from 'qrcode.react'
import { SNIPPETS } from '../../config/snippets'
import { SNIPPET_CATEGORIES } from '../../engine/categories'
import { BracketTree } from '../components/BracketTree'
import { Button, Chip, Panel, SectionTitle } from '../components/ui'
import type { BotDifficulty } from '../../engine/types'
import { fmtSec, isSoloRun, name, stageLabel } from '../lib'
import { t } from '../i18n'
import { LiveMatchCard, MatchFeedbackScreen } from './MatchScreens'
import { TeacherReport } from './TeacherReport'
import { readArchive, type ArchiveEntry } from '../archive'

function TournamentHistory() {
  const [open, setOpen] = useState(false)
  const [entries] = useState<ArchiveEntry[]>(() => readArchive())

  return (
    <Panel className="p-4">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between text-left"
      >
        <SectionTitle>{t('Tournament history', 'Historie turnajů')}</SectionTitle>
        <span className="text-xs text-slate-500">{open ? '▲' : '▼'}</span>
      </button>
      {open &&
        (entries.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">
            {t(
              'Finished tournaments on this device are saved here.',
              'Dokončené turnaje z tohoto zařízení se ukládají sem.',
            )}
          </p>
        ) : (
          <div className="mt-3 space-y-1.5">
            {entries.map((entry, i) => (
              <div
                key={`${entry.at}-${i}`}
                className="flex flex-wrap items-center justify-between gap-x-3 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-xs"
              >
                <span className="text-slate-400">
                  {new Date(entry.at).toLocaleString()} · {entry.roomCode}
                </span>
                <span className="text-slate-300">
                  🏆 <span className="font-bold text-amber-300">{entry.champion}</span>
                  {' · '}
                  {entry.playerCount} {t('players', 'hráčů')}
                  {entry.top3.length > 1 && ` · ${entry.top3.join(' › ')}`}
                </span>
              </div>
            ))}
          </div>
        ))}
    </Panel>
  )
}

function forceLabel(state: TournamentState): string {
  switch (state.stage) {
    case 'qualifier':
      return t('Force End Round', 'Vynutit konec kola')
    case 'qualifier-feedback':
      return state.round && state.round.index + 1 < state.config.qualifierRounds
        ? t('Next Round', 'Další kolo')
        : t('Finish Qualifier', 'Ukončit kvalifikaci')
    case 'leaderboard':
      return t('Start Knockout Bracket', 'Spustit pavouk')
    case 'bracket':
      return t('Start Round', 'Spustit kolo')
    case 'match':
      return t('End Round', 'Ukončit kolo')
    case 'match-feedback':
      return t('Continue', 'Pokračovat')
    default:
      return t('Force Next', 'Vynutit další')
  }
}

export function HostPanel({
  state,
  conn,
}: {
  state: TournamentState
  conn: GameConnection
}) {
  const stage = state.stage
  const [zoomed, setZoomed] = useState(false)
  const [linkCopied, setLinkCopied] = useState(false)

  const copyJoinLink = () => {
    const link = `${location.origin}/?code=${state.roomCode}`
    navigator.clipboard
      ?.writeText(link)
      .then(() => {
        setLinkCopied(true)
        window.setTimeout(() => setLinkCopied(false), 1600)
      })
      .catch(() => {})
  }

  return (
    <div className="space-y-4 rise">
      {zoomed && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-black/85 p-6 backdrop-blur-sm"
          onClick={() => setZoomed(false)}
        >
          <QRCodeSVG
            value={`${location.origin}/?code=${state.roomCode}`}
            size={340}
            level="M"
            fgColor="#04060c"
            bgColor="#ffffff"
            className="rounded-2xl bg-white p-4"
          />
          <p className="text-7xl font-black tracking-[0.3em] text-cyan-300 sm:text-8xl">
            {state.roomCode}
          </p>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            {t('Click anywhere to close', 'Klikni kamkoli pro zavření')}
          </p>
        </div>
      )}
      <Panel className="p-5 text-center">
        <SectionTitle>{t('Room code', 'Kód místnosti')}</SectionTitle>
        <button
          type="button"
          onClick={() => setZoomed(true)}
          title={t('Click to enlarge', 'Klikni pro zvětšení')}
          className="mx-auto mt-2 block cursor-zoom-in rounded-lg text-5xl font-black tracking-[0.3em] text-cyan-300 transition hover:text-cyan-200"
        >
          {state.roomCode}
        </button>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Chip tone="cyan">{t(`${state.joinOrder.length} players`, `${state.joinOrder.length} hráčů`)}</Chip>
          <Chip tone="magenta">{stageLabel(state)}</Chip>
          {state.timeScale !== 1 && <Chip tone="amber">{state.timeScale}x speed</Chip>}
        </div>
        {state.stage === 'lobby' && (
          <div className="mt-5 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => setZoomed(true)}
              title={t('Click to enlarge', 'Klikni pro zvětšení')}
              className="cursor-zoom-in rounded-xl border border-white/10 bg-white p-3 transition hover:ring-2 hover:ring-cyan-400/60"
            >
              <QRCodeSVG
                value={`${location.origin}/?code=${state.roomCode}`}
                size={148}
                level="M"
                fgColor="#04060c"
              />
            </button>
            <p className="text-center text-xs text-slate-500">
              {t('Students scan this (or enter the code manually) — the code is pre-filled for them. Click the code or QR to enlarge.', 'Studenti to naskenují (nebo zadají kód ručně) — kód je předvyplněný. Klikni na kód nebo QR pro zvětšení.')}
            </p>
            <button
              type="button"
              onClick={copyJoinLink}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-300 transition hover:bg-white/10"
            >
              {linkCopied ? t('✓ Link copied!', '✓ Odkaz zkopírován!') : t('🔗 Copy join link', '🔗 Zkopírovat odkaz na hru')}
            </button>
          </div>
        )}
      </Panel>

      <Panel className="p-4">
        <SectionTitle>{t('Host controls', 'Ovládání hostitele')}</SectionTitle>
        <div className="mt-3 flex flex-wrap gap-2">
          {stage === 'lobby' && (
            <>
              {isSoloRun(state) && (
                <>
                  <Button onClick={() => conn.host.addBots(5)}>+5 {t('Bots', 'botů')}</Button>
                  <Button onClick={() => conn.host.addBots(6)}>+6 {t('Bots', 'botů')}</Button>
                </>
              )}
              <Button
                variant="magenta"
                disabled={state.joinOrder.length < 2}
                onClick={() => conn.host.startQualifier()}
              >
                {t(`Start ${state.config.qualifierRounds}-Round Qualifier`, `Spustit kvalifikaci (${state.config.qualifierRounds} kola)`)}
              </Button>
            </>
          )}
          {(stage === 'qualifier' ||
            stage === 'qualifier-feedback' ||
            stage === 'leaderboard' ||
            stage === 'bracket' ||
            stage === 'match' ||
            stage === 'match-feedback') && (
            <Button variant="magenta" onClick={() => conn.host.forceNextRound()}>
              {forceLabel(state)}
            </Button>
          )}
          {stage !== 'lobby' && (
            <Button variant="lime" onClick={() => conn.host.rematch()}>
              {t('Rematch', 'Odveta')}
            </Button>
          )}
          <Button variant="rose" onClick={() => conn.host.reset()}>
            {t('Reset Tournament', 'Nový turnaj')}
          </Button>
        </div>
        {stage === 'lobby' && isSoloRun(state) && (
          <div className="mt-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t('Bot difficulty (applies to bots added from now on)', 'Obtížnost botů (platí pro boty přidané od teď)')}
            </div>
            <div className="mt-2 flex gap-2">
              {(['easy', 'medium', 'hard'] as BotDifficulty[]).map((d) => (
                <Button
                  key={d}
                  variant={state.botDifficulty === d ? 'cyan' : 'ghost'}
                  onClick={() => conn.host.setBotDifficulty(d)}
                >
                  {d === 'easy' ? t('Easy', 'Lehká') : d === 'medium' ? t('Medium', 'Střední') : t('Hard', 'Těžká')}
                </Button>
              ))}
            </div>
          </div>
        )}
        {stage === 'lobby' && (
          <div className="mt-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t(`Bug categories (${state.enabledCategories.length}/5)`, `Kategorie chyb (${state.enabledCategories.length}/5)`)}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {SNIPPET_CATEGORIES.map((cat) => {
                const active = state.enabledCategories.includes(cat.id)
                const count = SNIPPETS.filter((s) => s.category === cat.id).length
                const toggle = (id: SnippetCategory) => {
                  const next = active
                    ? state.enabledCategories.filter((c) => c !== id)
                    : [...state.enabledCategories, id]
                  conn.host.setCategories(next)
                }
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggle(cat.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-200'
                        : 'border-white/10 bg-white/[0.02] text-slate-500 hover:border-white/25'
                    }`}
                  >
                    {t(cat.label, cat.labelCs)} · {count}
                  </button>
                )
              })}
            </div>
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {isSoloRun(state) && (
            <Button
              variant={state.botPlay ? 'lime' : 'ghost'}
              onClick={() => conn.host.setBotPlay(!state.botPlay)}
            >
              {state.botPlay ? 'ON' : 'OFF'}: {t('Simulate Bot Clicks', 'Simulovat kliky botů')}
            </Button>
          )}
          <Button
            variant={state.timeScale !== 1 ? 'amber' : 'ghost'}
            onClick={() => conn.host.setTimeScale(state.timeScale === 1 ? 4 : 1)}
          >
            {t('Turbo 4x', 'Turbo 4x')}: {state.timeScale !== 1 ? 'ON' : 'OFF'}
          </Button>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          {t('Rules', 'Pravidla')}: {state.config.qualifierRounds} {t('rounds', 'kol')} · {state.config.qualifierLimitMs / 1000}s
          {t(' timer', ' čas')} · +{state.config.penaltyMs / 1000}s {t('per wrong click', 'za špatný klik')} ·{' '}
          {state.config.lockoutMs / 1000}s {t('lockout', 'blokování')} · {t('cap', 'limit')} {state.config.misclickCap} {t('misclicks', 'špatných kliků')} ·
          {t('duels', 'duely')} {state.config.duelLimitMs / 1000}s
        </p>
      </Panel>

      <Panel className="p-4">
        <SectionTitle>{t('Players', 'Hráči')}</SectionTitle>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {state.joinOrder.map((id) => (
            <div
              key={id}
              className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-1.5 text-xs"
            >
              <span className={id === state.humanId ? 'font-bold text-cyan-300' : 'text-slate-300'}>
                {name(state, id)}
              </span>
              {state.players[id].isBot && <Chip tone="magenta">{t('Bot', 'Bot')}</Chip>}
            </div>
          ))}
        </div>
      </Panel>

      {state.stage === 'champion' && <TeacherReport state={state} />}

      {state.stage === 'match' && <LiveMatchCard state={state} />}
      {state.stage === 'match-feedback' && <MatchFeedbackScreen state={state} conn={conn} />}

      {state.bracket && (
        <Panel className="p-4">
          <SectionTitle>{t('Knockout bracket', 'Vyřazovací pavouk')}</SectionTitle>
          <div className="mt-3">
            <BracketTree state={state} />
          </div>
        </Panel>
      )}

      <Panel className="p-4">
        <SectionTitle>{t('Arena feed', 'Aréna — průběh')}</SectionTitle>
        <div className="mt-3 max-h-60 space-y-1 overflow-y-auto text-xs">
          {state.log.map((entry) => (
            <div key={entry.id} className="flex gap-2 text-slate-400">
              <span className="shrink-0 text-slate-600">{fmtSec(entry.at, 1)}</span>
              <span>{entry.text}</span>
            </div>
          ))}
        </div>
      </Panel>

      <TournamentHistory />
    </div>
  )
}
