import type { TournamentState } from '../../engine/types'
import { SNIPPETS } from '../../config/snippets'
import { categoryLabel } from '../../engine/categories'
import { tokenizePython } from '../../engine/pythonTokens'
import type { Snippet } from '../../engine/types'
import { Panel, SectionTitle } from '../components/ui'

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

export function TeacherReport({ state }: { state: TournamentState }) {
  const heat = heatEntries(state)
  const { stats, total, duelsMisclicks } = categoryStats(state)
  if (total === 0) return null

  const top = stats[0]

  return (
    <div className="space-y-4">
      <Panel className="border-amber-400/30 p-4">
        <SectionTitle>Teacher report — what to review</SectionTitle>
        {top && (
          <p className="mt-3 text-sm text-amber-200">
            Start your review with <span className="font-bold">{top.label}</span> — it caused{' '}
            {Math.round(top.share * 100)}% of all {total} misclicks.
            {duelsMisclicks > 0 && ` (plus ${duelsMisclicks} in duels)`}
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

      {heat.length > 0 && (
        <Panel className="p-4">
          <SectionTitle>Misclick heat map — tokens players fell for</SectionTitle>
          <p className="mt-2 text-xs text-slate-500">
            Wrong tokens clicked most often across all qualifier rounds.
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
