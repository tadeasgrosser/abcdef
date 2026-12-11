import { useMemo } from 'react'
import type { GameConnection } from '../../engine/transport/GameConnection'
import type { TournamentState } from '../../engine/types'
import { BracketTree } from '../components/BracketTree'
import { Button, Chip, Panel, SectionTitle } from '../components/ui'
import { ceremonyStats, isSoloRun, name } from '../lib'
import { t } from '../i18n'

const CONFETTI_COLORS = ['#22d3ee', '#e879f9', '#fbbf24', '#a3e635', '#f87171', '#818cf8']

function seeded(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 64 }, (_, i) => ({
        id: i,
        left: seeded(i * 3 + 1) * 100,
        delay: seeded(i * 3 + 2) * 2.5,
        duration: 2.6 + seeded(i * 3 + 3) * 2.4,
        size: 6 + seeded(i * 7 + 4) * 6,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        drift: (seeded(i * 11 + 5) - 0.5) * 160,
      })),
    [],
  )
  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-hidden>
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 0.45,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            ['--drift' as string]: `${p.drift}px`,
          }}
        />
      ))}
    </div>
  )
}

export function ChampionScreen({
  state,
  conn,
}: {
  state: TournamentState
  conn: GameConnection
}) {
  const champion = state.champion
  const stats = ceremonyStats(state)
  return (
    <div className="space-y-4 rise">
      <Confetti />
      <Panel className="p-10 text-center">
        <p className="text-4xl">🏆</p>
        <SectionTitle>{t('Tournament champion', 'Šampion turnaje')}</SectionTitle>
        <p className="mt-3 bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-300 bg-clip-text text-4xl font-black text-transparent">
          {name(state, champion)}
        </p>
        <p className="mt-2 text-sm text-slate-400">
          {t('Survived the qualifier and won the knockout bracket.', 'Přežil kvalifikaci a vyhrál vyřazovací pavouk.')}
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Chip tone="cyan">{t('Bug Hunter', 'Lovec chyb')}</Chip>
          <Chip tone="magenta">{t('Python Certified', 'Python certifikován')}</Chip>
        </div>
        <div className="mt-6 flex justify-center gap-2">
          {isSoloRun(state) && (
            <Button variant="magenta" onClick={() => conn.host.rematch()}>
              {t('Rematch ▸', 'Odvetu ▸')}
            </Button>
          )}
          <Button variant="ghost" onClick={() => conn.host.reset()}>
            {t('Play Again', 'Hrát znovu')}
          </Button>
        </div>
      </Panel>

      {stats.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          {stats.map((stat) => (
            <Panel key={stat.label} className="p-4 text-center">
              <p className="text-2xl">{stat.emoji}</p>
              <p className="mt-1 text-xs font-bold uppercase tracking-widest text-slate-400">
                {t(stat.label, stat.labelCs)}
              </p>
              <p className="mt-1 text-lg font-black text-cyan-200">{t(stat.value, stat.valueCs)}</p>
              {stat.playerName && (
                <p className="mt-0.5 text-sm text-slate-300">{stat.playerName}</p>
              )}
            </Panel>
          ))}
        </div>
      )}

      {state.bracket && (
        <Panel className="p-4">
          <SectionTitle>{t('Final bracket', 'Finální pavouk')}</SectionTitle>
          <div className="mt-3">
            <BracketTree state={state} />
          </div>
        </Panel>
      )}
    </div>
  )
}
