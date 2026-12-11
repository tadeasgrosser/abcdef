import { useEffect, useRef } from 'react'
import type { TournamentState } from '../engine/types'
import { sfx } from './sound'

interface SoundMemo {
  roundKey: string
  outcome: string
  misclicks: number
  duelKey: string
  duelMisclicks: number
  duelWon: boolean
  tick: number
  feedbackKey: string
  champion: string | null
}

function emptyMemo(): SoundMemo {
  return {
    roundKey: '',
    outcome: 'playing',
    misclicks: 0,
    duelKey: '',
    duelMisclicks: 0,
    duelWon: false,
    tick: -1,
    feedbackKey: '',
    champion: null,
  }
}

/**
 * Watches the tournament state and plays per-player feedback sounds:
 * countdown ticks in the last 5s, zap on a correct find, buzz on a
 * misclick, fanfare when a champion is crowned.
 */
export function useSoundFx(state: TournamentState | null): void {
  const memo = useRef<SoundMemo>(emptyMemo())

  useEffect(() => {
    if (!state) return
    const prev = memo.current
    const next = emptyMemo()
    next.champion = state.champion

    if (state.champion && prev.champion !== state.champion) {
      sfx.fanfare()
    }

    const me = state.humanId

    if (me && state.stage === 'qualifier' && state.round) {
      const round = state.round
      const result = round.results[me]
      if (result) {
        next.roundKey = `${round.index}:${round.startedAt}`
        const fresh = prev.roundKey !== next.roundKey
        next.outcome = result.outcome
        next.misclicks = result.misclicks
        if (!fresh && result.outcome === 'clicked' && prev.outcome !== 'clicked') sfx.zap()
        if (!fresh && result.misclicks > prev.misclicks) sfx.buzz()
        if (result.outcome === 'playing') {
          const remaining = Math.max(0, round.deadlineAt - state.now)
          const sec = Math.ceil(remaining / 1000)
          if (remaining <= 5000 && sec <= 5 && (fresh || sec !== prev.tick)) {
            sfx.tick()
            next.tick = sec
          } else {
            next.tick = fresh ? -1 : prev.tick
          }
        }
      }
    } else if (me && state.stage === 'match' && state.liveRound) {
      const live = state.liveRound
      const myMatch = state.bracket?.rounds[live.roundIndex]?.find(
        (m) => m.status === 'live' && (m.playerA === me || m.playerB === me),
      )
      if (myMatch) {
        next.duelKey = `${live.roundIndex}:${live.step}:${live.startedAt}`
        const fresh = prev.duelKey !== next.duelKey
        next.duelMisclicks = live.misclicks[me] ?? 0
        next.duelWon = live.outcomes[myMatch.id]?.winner === me
        if (!fresh && next.duelMisclicks > prev.duelMisclicks) sfx.buzz()
        if (!fresh && next.duelWon && !prev.duelWon) sfx.zap()
        const remaining = Math.max(0, live.deadlineAt - state.now)
        const sec = Math.ceil(remaining / 1000)
        if (remaining <= 5000 && sec <= 5 && (fresh || sec !== prev.tick)) {
          sfx.tick()
          next.tick = sec
        } else {
          next.tick = fresh ? -1 : prev.tick
        }
      }
    } else if (state.stage === 'match-feedback' && state.matchFeedback) {
      const fb = state.matchFeedback
      next.feedbackKey = `${fb.roundIndex}:${fb.step}:${fb.snippetId}`
      if (prev.feedbackKey !== next.feedbackKey && me) {
        const myResult = fb.results.find((r) => r.playerA === me || r.playerB === me)
        if (myResult?.winner === me) sfx.zap()
      }
    }

    memo.current = next
  }, [state])
}
