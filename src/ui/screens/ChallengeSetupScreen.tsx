import { useState } from 'react'
import { validateNickname } from '../../engine/nickname'
import { t } from '../i18n'
import { Button, Panel, SectionTitle } from '../components/ui'

const CHALLENGE_ROUNDS = [5, 10, 15]

export function ChallengeSetupScreen({
  onStart,
}: {
  onStart: (nickname: string, rounds: number) => void
}) {
  const [rounds, setRounds] = useState(5)
  const [nickname, setNickname] = useState(() => {
    try {
      return localStorage.getItem('pybug:name') ?? ''
    } catch {
      return ''
    }
  })
  const [error, setError] = useState<string | null>(null)

  const start = () => {
    const check = validateNickname(nickname)
    if (!check.ok) {
      setError(check.error)
      return
    }
    setError(null)
    onStart(check.name, rounds)
  }

  const optionButton = (active: boolean) =>
    `rounded-xl border px-4 py-3 text-sm font-bold transition ${
      active
        ? 'border-amber-400/60 bg-amber-400/10 text-amber-200'
        : 'border-white/10 bg-white/[0.02] text-slate-500 hover:border-white/25'
    }`

  return (
    <div className="flex justify-center py-10">
      <Panel className="w-full max-w-md p-6 rise">
        <SectionTitle>{t('Single challenge', 'Výzva pro jednoho')}</SectionTitle>
        <p className="mt-2 text-sm text-slate-400">
          {t(
            'A solo time trial — find the bug before the timer runs out. No bots, no bracket, just your total time.',
            'Časová zkouška sama pro sebe — najdi bug, než vyprší čas. Žádní boti, žádný pavouk, jen tvůj celkový čas.',
          )}
        </p>

        <div className="mt-6 text-xs font-bold uppercase tracking-widest text-slate-400">
          {t('Rounds', 'Kola')}
        </div>
        <div className="mt-2 flex gap-2">
          {CHALLENGE_ROUNDS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRounds(n)}
              className={optionButton(rounds === n)}
            >
              {n} {t('rounds', 'kol')}
            </button>
          ))}
        </div>

        <label className="mt-5 block text-xs font-bold uppercase tracking-widest text-slate-400">
          {t('Nickname', 'Přezdívka')}
        </label>
        <input
          value={nickname}
          onChange={(e) => setNickname(e.target.value.slice(0, 20))}
          onKeyDown={(e) => e.key === 'Enter' && start()}
          placeholder="2-12 chars: A-Z 0-9 _ -"
          className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-4 py-3 text-lg text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-400/60"
        />
        {error && (
          <p className="mt-3 rounded-lg border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}
        <Button className="mt-5 w-full" onClick={start}>
          {t('Start challenge ▸', 'Spustit výzvu ▸')}
        </Button>
        <p className="mt-4 text-center text-xs text-slate-500">
          {t(
            'After the last round you choose: log the result to the leaderboard, or keep it only local.',
            'Po posledním kole si vybereš: zapsat výsledek do žebříčku, nebo ho nechat jen pro sebe.',
          )}
        </p>
      </Panel>
    </div>
  )
}
