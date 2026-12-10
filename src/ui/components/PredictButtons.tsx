import type { PlayerId, TournamentState } from '../../engine/types'
import { myPrediction, name } from '../lib'
import { Button } from './ui'

interface PredictButtonsProps {
  state: TournamentState
  predictionKey: string
  playerA: PlayerId
  playerB: PlayerId
  onPredict: (key: string, predicted: PlayerId) => void
}

export function PredictButtons({
  state,
  predictionKey,
  playerA,
  playerB,
  onPredict,
}: PredictButtonsProps) {
  const chosen = myPrediction(state, predictionKey)
  const record = state.humanId
    ? state.predictionLog[state.humanId]?.[predictionKey]
    : undefined

  const side = (id: PlayerId) => {
    const isChosen = chosen === id
    let mark = ''
    let tone = isChosen
      ? 'border-cyan-300 bg-cyan-500/25 text-cyan-100'
      : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
    if (isChosen && record?.correct === true) {
      mark = ' ✓'
      tone = 'border-lime-400/60 bg-lime-500/20 text-lime-200'
    } else if (isChosen && record?.correct === false) {
      mark = ' ✗'
      tone = 'border-rose-400/60 bg-rose-500/20 text-rose-200'
    }
    return { mark, tone, label: name(state, id) }
  }

  const a = side(playerA)
  const b = side(playerB)

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="ghost"
        className={`flex-1 !normal-case ${a.tone}`}
        onClick={() => onPredict(predictionKey, playerA)}
      >
        {a.label}
        {a.mark}
      </Button>
      <span className="text-[10px] uppercase tracking-widest text-slate-500">or</span>
      <Button
        variant="ghost"
        className={`flex-1 !normal-case ${b.tone}`}
        onClick={() => onPredict(predictionKey, playerB)}
      >
        {b.label}
        {b.mark}
      </Button>
    </div>
  )
}
