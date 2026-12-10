import type { Snippet } from '../../engine/types'
import { SYNTAX_SNIPPETS } from './syntax'
import { CONDITIONAL_SNIPPETS } from './conditionals'
import { WHILE_LOOP_SNIPPETS } from './whileLoops'
import { VARIABLE_SNIPPETS } from './variables'
import { MATH_SNIPPETS } from './math'

export const SNIPPETS: Snippet[] = [
  ...SYNTAX_SNIPPETS,
  ...CONDITIONAL_SNIPPETS,
  ...WHILE_LOOP_SNIPPETS,
  ...VARIABLE_SNIPPETS,
  ...MATH_SNIPPETS,
]
