import { t } from '../i18n'
import { SectionTitle } from '../components/ui'

export function SoloChoiceScreen({
  onTournament,
  onChallenge,
}: {
  onTournament: () => void
  onChallenge: () => void
}) {
  return (
    <div className="mx-auto max-w-2xl py-10 rise">
      <SectionTitle>{t('Single player', 'Hra pro jednoho')}</SectionTitle>
      <p className="mt-2 text-sm text-slate-400">
        {t('How do you want to play?', 'Jak se chceš hrát?')}
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={onTournament}
          className="rounded-2xl border border-cyan-400/40 bg-cyan-500/10 p-6 text-left transition hover:border-cyan-300 hover:bg-cyan-500/20"
        >
          <div className="text-2xl font-black uppercase tracking-wider text-cyan-200">
            🏆 {t('Tournament with bots', 'Turnaj s boty')}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {t(
              'The full experience: pick categories, play the qualifier against bots, then the seeded 1v1 knockout bracket.',
              'Celý zážitek: vyber kategorie, odehraj kvalifikaci proti botům a pak nasazený vyřazovací pavouk.',
            )}
          </p>
        </button>
        <button
          type="button"
          onClick={onChallenge}
          className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-6 text-left transition hover:border-amber-300 hover:bg-amber-500/20"
        >
          <div className="text-2xl font-black uppercase tracking-wider text-amber-200">
            🎯 {t('Single challenge', 'Výzva pro jednoho')}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {t(
              'A solo time trial: 5, 10 or 15 rounds, no opponents. Log your result to the leaderboard or keep it only local.',
              'Časová zkouška sama pro sebe: 5, 10 nebo 15 kol, bez soupeřů. Výsledek zapiš do žebříčku nebo nech jen pro sebe.',
            )}
          </p>
        </button>
      </div>
    </div>
  )
}
