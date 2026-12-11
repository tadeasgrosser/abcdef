import type { BotDifficulty, Player } from '../types'

export interface BotSkill {
  reactionMeanMs: number
  reactionJitterMs: number
  misclickChance: number
}

const BOT_NAMES = [
  'NullByte', 'SyntaxSlayer', 'LoopLord', 'BoolBoss', 'IndentZilla',
  'SegFaultSam', 'PixelPy', 'RangeRanger', 'CastKing', 'FloatFiend',
  'StrSniper', 'ElifExpress', 'TupleTornado', 'DictDynamo', 'LambdaLad',
  'ByteBrawler', 'RecursionRay', 'SliceSage', 'WhileWolf', 'Iter8r',
  'PrintPyro', 'TupleTiger', 'SetSlicer', 'HeapHero', 'GraphGuru',
  'BitWitch', 'StackRat', 'QueueQueen', 'DecoratorD', 'AsciiAce',
]

export interface Bot {
  player: Player
  skill: BotSkill
}

const DIFFICULTY_RANGES: Record<BotDifficulty, {
  reaction: [number, number]
  jitter: [number, number]
  misclick: [number, number]
}> = {
  easy: { reaction: [2600, 2400], jitter: [900, 800], misclick: [0.35, 0.25] },
  medium: { reaction: [1400, 1800], jitter: [400, 900], misclick: [0.05, 0.2] },
  hard: { reaction: [650, 750], jitter: [200, 350], misclick: [0.02, 0.06] },
}

export function makeBot(
  index: number,
  id: string,
  joinedAt: number,
  rng: () => number,
  difficulty: BotDifficulty = 'medium',
): Bot {
  const suffix = index >= BOT_NAMES.length ? `_${Math.floor(index / BOT_NAMES.length) + 1}` : ''
  const name = BOT_NAMES[index % BOT_NAMES.length] + suffix
  const range = DIFFICULTY_RANGES[difficulty]
  const skill: BotSkill = {
    reactionMeanMs: range.reaction[0] + rng() * range.reaction[1],
    reactionJitterMs: range.jitter[0] + rng() * range.jitter[1],
    misclickChance: range.misclick[0] + rng() * range.misclick[1],
  }
  return {
    player: { id, name, isBot: true, joinedAt },
    skill,
  }
}

export interface BotAction {
  playerId: string
  at: number
  correct: boolean
}

function sampleReaction(skill: BotSkill, rng: () => number): number {
  const jitter = (rng() * 2 - 1) * skill.reactionJitterMs
  return Math.max(600, skill.reactionMeanMs + jitter)
}

export function scheduleQualifierActions(
  bot: Bot,
  startAt: number,
  rng: () => number,
): BotAction[] {
  const first = startAt + sampleReaction(bot.skill, rng)
  if (rng() >= bot.skill.misclickChance) {
    return [{ playerId: bot.player.id, at: first, correct: true }]
  }
  return [
    { playerId: bot.player.id, at: first, correct: false },
    { playerId: bot.player.id, at: first + 1400 + rng() * 1200, correct: true },
  ]
}

export function scheduleDuelActions(
  bot: Bot,
  startAt: number,
  rng: () => number,
): BotAction[] {
  const skill: BotSkill = {
    ...bot.skill,
    reactionMeanMs: bot.skill.reactionMeanMs + 800,
  }
  const first = startAt + sampleReaction(skill, rng)
  if (rng() >= bot.skill.misclickChance) {
    return [{ playerId: bot.player.id, at: first, correct: true }]
  }
  return [
    { playerId: bot.player.id, at: first, correct: false },
    { playerId: bot.player.id, at: first + 1400 + rng() * 1200, correct: true },
  ]
}
