import type { Player } from '../types'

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

export function makeBot(index: number, id: string, joinedAt: number, rng: () => number): Bot {
  const suffix = index >= BOT_NAMES.length ? `_${Math.floor(index / BOT_NAMES.length) + 1}` : ''
  const name = BOT_NAMES[index % BOT_NAMES.length] + suffix
  const skill: BotSkill = {
    reactionMeanMs: 1400 + rng() * 1800,
    reactionJitterMs: 400 + rng() * 900,
    misclickChance: 0.05 + rng() * 0.2,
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
