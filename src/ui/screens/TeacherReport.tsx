import type { TournamentState } from '../../engine/types'
import { SNIPPETS } from '../../config/snippets'
import { SNIPPET_CATEGORIES, categoryLabel } from '../../engine/categories'
import { tokenizePython } from '../../engine/pythonTokens'
import type { Snippet } from '../../engine/types'
import { Panel, SectionTitle } from '../components/ui'
import { name } from '../lib'
import { t } from '../i18n'

function tokenText(snippet: Snippet, tokenId: string): string {
  const match = /^L(\d+):T(\d+)$/.exec(tokenId)
  if (!match) return tokenId
  const line = tokenizePython(snippet.code)[Number(match[1])] ?? []
  let index = 0
  for (const token of line) {
    if (token.type === 'whitespace') continue
    if (index === Number(match[2])) return token.text
    index++
  }
  return tokenId
}

interface HeatEntry {
  snippet: Snippet
  tokenId: string
  text: string
  count: number
}

/** Aggregates every wrongly clicked token from qualifier rounds. */
function heatEntries(state: TournamentState): HeatEntry[] {
  const counts = new Map<string, number>()
  const bump = (snippetId: string, tokenId: string) => {
    const key = `${snippetId}|${tokenId}`
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  for (const round of state.rounds) {
    for (const list of Object.values(round.wrongClicks ?? {})) {
      for (const tokenId of list) bump(round.snippetId, tokenId)
    }
  }
  const entries: HeatEntry[] = []
  for (const [key, count] of counts) {
    const [snippetId, tokenId] = key.split('|')
    const snippet = SNIPPETS.find((s) => s.id === snippetId)
    if (!snippet) continue
    entries.push({ snippet, tokenId, text: tokenText(snippet, tokenId), count })
  }
  return entries.sort((a, b) => b.count - a.count).slice(0, 10)
}

interface CategoryStat {
  label: string
  misclicks: number
  share: number
}

/** Misclicks grouped by snippet category, across qualifier and duels. */
function categoryStats(state: TournamentState): {
  stats: CategoryStat[]
  total: number
  duelsMisclicks: number
} {
  const byCategory = new Map<string, number>()
  let duelsMisclicks = 0
  const bump = (snippetId: string, count: number) => {
    const snippet = SNIPPETS.find((s) => s.id === snippetId)
    if (!snippet) return
    byCategory.set(snippet.category, (byCategory.get(snippet.category) ?? 0) + count)
  }
  for (const round of state.rounds) {
    for (const result of Object.values(round.results)) bump(round.snippetId, result.misclicks)
  }
  if (state.bracket) {
    for (const round of state.bracket.rounds) {
      for (const match of round) {
        for (const game of match.games) {
          for (const count of Object.values(game.misclicks)) {
            duelsMisclicks += count
            bump(game.snippetId, count)
          }
        }
      }
    }
  }
  let total = 0
  for (const value of byCategory.values()) total += value
  const stats: CategoryStat[] = []
  for (const [category, misclicks] of byCategory) {
    stats.push({
      label: categoryLabel(category as Snippet['category']),
      misclicks,
      share: total > 0 ? misclicks / total : 0,
    })
  }
  stats.sort((a, b) => b.misclicks - a.misclicks)
  return { stats, total, duelsMisclicks }
}

/** Misclicks per player per category (qualifier + duels), for the per-student table. */
function studentCategoryStats(state: TournamentState): Map<string, Map<string, number>> {
  const table = new Map<string, Map<string, number>>()
  for (const id of state.joinOrder) table.set(id, new Map())
  const bump = (playerId: string, snippetId: string, count: number) => {
    const snippet = SNIPPETS.find((s) => s.id === snippetId)
    if (!snippet) return
    const row = table.get(playerId)
    if (!row) return
    row.set(snippet.category, (row.get(snippet.category) ?? 0) + count)
  }
  for (const round of state.rounds) {
    for (const [playerId, result] of Object.entries(round.results)) {
      bump(playerId, round.snippetId, result.misclicks)
    }
  }
  if (state.bracket) {
    for (const round of state.bracket.rounds) {
      for (const match of round) {
        for (const game of match.games) {
          for (const [playerId, count] of Object.entries(game.misclicks)) {
            bump(playerId, game.snippetId, count)
          }
        }
      }
    }
  }
  return table
}

function cellTone(count: number): string {
  if (count >= 6) return 'text-rose-300 font-bold'
  if (count >= 3) return 'text-amber-300 font-semibold'
  if (count > 0) return 'text-slate-300'
  return 'text-slate-700'
}

export function TeacherReport({ state }: { state: TournamentState }) {
  const heat = heatEntries(state)
  const { stats, total, duelsMisclicks } = categoryStats(state)
  if (total === 0) return null

  const top = stats[0]
  const students = studentCategoryStats(state)
  const columns = SNIPPET_CATEGORIES.filter((c) => state.enabledCategories.includes(c.id))

  return (
    <div className="space-y-4">
      <Panel className="border-amber-400/30 p-4">
        <SectionTitle>{t('Teacher report — what to review', 'Report pro učitele — co zopakovat')}</SectionTitle>
        {top && (
          <p className="mt-3 text-sm text-amber-200">
            {t('Start your review with', 'Začni opakování s kategorií')}{' '}
            <span className="font-bold">{top.label}</span> —{' '}
            {t(`it caused ${Math.round(top.share * 100)}% of all ${total} misclicks.`, `způsobila ${Math.round(top.share * 100)} % všech ${total} špatných kliků.`)}
            {duelsMisclicks > 0 && ` (${t(`plus ${duelsMisclicks} in duels`, `plus ${duelsMisclicks} v duelech`)})`}
          </p>
        )}
        <div className="mt-3 space-y-2">
          {stats.map((stat) => (
            <div key={stat.label} className="flex items-center gap-3">
              <span className="w-36 shrink-0 truncate text-xs text-slate-300">{stat.label}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-400"
                  style={{ width: `${Math.round(stat.share * 100)}%` }}
                />
              </div>
              <span className="w-20 shrink-0 text-right text-xs tabular-nums text-slate-400">
                {stat.misclicks} · {Math.round(stat.share * 100)}%
              </span>
            </div>
          ))}
        </div>
      </Panel>

      {columns.length > 0 && (
        <Panel className="p-4">
          <SectionTitle>{t('Per student — misclicks by category', 'Podle studentů — špatné kliky podle kategorie')}</SectionTitle>
          <p className="mt-2 text-xs text-slate-500">
            {t('Who struggles where: misclick counts per category, qualifier + duels combined.', 'Kdo bojuje s čím: počty špatných kliků podle kategorie, kvalifikace + duely dohromady.')}
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-xs">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="px-2 py-1.5 font-semibold uppercase tracking-wider">
                    {t('Student', 'Student')}
                  </th>
                  {columns.map((col) => (
                    <th key={col.id} className="px-2 py-1.5 text-center font-semibold uppercase tracking-wider">
                      {t(col.label, col.labelCs)}
                    </th>
                  ))}
                  <th className="px-2 py-1.5 text-center font-semibold uppercase tracking-wider">
                    {t('Total', 'Celkem')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {state.joinOrder.map((id) => {
                  const row = students.get(id)
                  const values = columns.map((col) => row?.get(col.id) ?? 0)
                  const sum = values.reduce((a, b) => a + b, 0)
                  return (
                    <tr
                      key={id}
                      className={`border-t border-white/5 ${id === state.humanId ? 'bg-cyan-500/5' : ''}`}
                    >
                      <td className="px-2 py-1.5">
                        <span className={id === state.humanId ? 'font-bold text-cyan-300' : 'text-slate-300'}>
                          {name(state, id)}
                        </span>
                        {state.players[id]?.isBot && (
                          <span className="ml-1.5 text-[10px] uppercase text-fuchsia-400/80">
                            {t('bot', 'bot')}
                          </span>
                        )}
                      </td>
                      {values.map((count, i) => (
                        <td key={columns[i].id} className={`px-2 py-1.5 text-center tabular-nums ${cellTone(count)}`}>
                          {count > 0 ? count : '·'}
                        </td>
                      ))}
                      <td className="px-2 py-1.5 text-center font-bold tabular-nums text-slate-200">
                        {sum > 0 ? sum : '·'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {heat.length > 0 && (
        <Panel className="p-4">
          <SectionTitle>{t('Misclick heat map — tokens players fell for', 'Teplotní mapa špatných kliků — tokeny, na které hráči klikli')}</SectionTitle>
          <p className="mt-2 text-xs text-slate-500">
            {t('Wrong tokens clicked most often across all qualifier rounds.', 'Nejčastěji kliknuté špatné tokeny napříč všemi koly kvalifikace.')}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {heat.map((entry) => (
              <span
                key={`${entry.snippet.id}|${entry.tokenId}`}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs"
              >
                <code
                  className={`font-bold ${
                    entry.count >= 5
                      ? 'text-rose-300'
                      : entry.count >= 3
                        ? 'text-amber-300'
                        : 'text-slate-300'
                  }`}
                >
                  {entry.text}
                </code>
                <span className="ml-2 text-slate-500">×{entry.count}</span>
                <span className="ml-2 text-slate-600">{entry.snippet.title}</span>
              </span>
            ))}
          </div>
        </Panel>
      )}
    </div>
  )
}
