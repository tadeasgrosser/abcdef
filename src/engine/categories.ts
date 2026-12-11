import type { SnippetCategory } from './types'

export interface CategoryDef {
  id: SnippetCategory
  label: string
  labelCs: string
}

export const SNIPPET_CATEGORIES: CategoryDef[] = [
  { id: 'syntax', label: 'Syntax', labelCs: 'Syntaxe' },
  { id: 'conditionals', label: 'If / Elif / Else', labelCs: 'If / Elif / Else' },
  { id: 'while', label: 'While Loops', labelCs: 'While cykly' },
  { id: 'variables', label: 'Wrong Variables', labelCs: 'Špatné proměnné' },
  { id: 'math', label: 'Math', labelCs: 'Matematika' },
]

export const ALL_CATEGORIES: SnippetCategory[] = SNIPPET_CATEGORIES.map((c) => c.id)

export function categoryLabel(id: SnippetCategory): string {
  return SNIPPET_CATEGORIES.find((c) => c.id === id)?.label ?? id
}
