import type { SnippetCategory } from './types'

export interface CategoryDef {
  id: SnippetCategory
  label: string
}

export const SNIPPET_CATEGORIES: CategoryDef[] = [
  { id: 'syntax', label: 'Syntax' },
  { id: 'conditionals', label: 'If / Elif / Else' },
  { id: 'while', label: 'While Loops' },
  { id: 'variables', label: 'Wrong Variables' },
  { id: 'math', label: 'Math' },
]

export const ALL_CATEGORIES: SnippetCategory[] = SNIPPET_CATEGORIES.map((c) => c.id)

export function categoryLabel(id: SnippetCategory): string {
  return SNIPPET_CATEGORIES.find((c) => c.id === id)?.label ?? id
}
