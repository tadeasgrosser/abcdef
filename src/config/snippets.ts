import type { Snippet } from '../engine/types'
import { EXAMPLE_SNIPPETS } from './snippets.examples'

// ============================================================================
// PYTHON BUG SNIPPETS — single source of truth
// ============================================================================
// Paste the real faulty Python snippets here. Each entry:
//
//   id:            unique string
//   title:         short display name
//   topic:         'int' | 'float' | 'str' | 'bool' | 'operators' | 'if' | 'for' | 'while'
//   difficulty:    1 | 2 | 3 (qualifier ramps 1 -> 3 across its 5 rounds)
//   code:          the faulty Python source as a template string
//   bugLine:       0-based index of the buggy line
//   bugMatch:      the exact token text on that line that is the bug
//   bugOccurrence: optional 0-based nth occurrence of bugMatch on the line
//   explanation:   post-round teaching text shown to every player
//
// The pool is shared by the qualifier, 1v1 duels and the grand final.
// Snippets are not repeated within a tournament until the pool runs dry.
//
// EXAMPLE_SNIPPETS (from snippets.examples.ts) are disposable placeholders
// used for local testing — remove the spread below once real ones are in.
// ============================================================================

export const SNIPPETS: Snippet[] = [
  ...EXAMPLE_SNIPPETS,
]

export { EXAMPLE_SNIPPETS }
