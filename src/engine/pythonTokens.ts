export type TokenType =
  | 'keyword'
  | 'builtin'
  | 'string'
  | 'number'
  | 'comment'
  | 'operator'
  | 'identifier'
  | 'whitespace'

export interface PyToken {
  text: string
  type: TokenType
}

const KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break',
  'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally',
  'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal',
  'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield',
])

const BUILTINS = new Set([
  'int', 'float', 'str', 'bool', 'print', 'len', 'range', 'input', 'list',
  'dict', 'set', 'tuple', 'abs', 'round', 'sum', 'min', 'max', 'type',
  'isinstance', 'enumerate', 'zip', 'sorted', 'reversed', 'map', 'filter',
  'any', 'all', 'super', 'self',
])

const TWO_CHAR_OPS = [
  '**', '//', '<<', '>>', '<=', '>=', '==', '!=', '->', ':=',
  '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '//',
]

const WORD_RE = /^[A-Za-z0-9_]+/

function scanLine(
  line: string,
  startTriple: string | null,
): { tokens: PyToken[]; triple: string | null } {
  const tokens: PyToken[] = []
  let triple = startTriple
  let i = 0

  while (i < line.length) {
    if (triple) {
      const end = line.indexOf(triple, i)
      if (end === -1) {
        tokens.push({ text: line.slice(i), type: 'string' })
        i = line.length
      } else {
        tokens.push({ text: line.slice(i, end + 3), type: 'string' })
        i = end + 3
        triple = null
      }
      continue
    }

    const ch = line[i]

    if (ch === '#') {
      tokens.push({ text: line.slice(i), type: 'comment' })
      break
    }

    if (ch === '"' || ch === "'") {
      const tq = line.slice(i, i + 3)
      if (tq === '"""' || tq === "'''") {
        const close = line.indexOf(tq, i + 3)
        if (close === -1) {
          tokens.push({ text: line.slice(i), type: 'string' })
          triple = tq
          i = line.length
        } else {
          tokens.push({ text: line.slice(i, close + 3), type: 'string' })
          i = close + 3
        }
        continue
      }
      let j = i + 1
      while (j < line.length && line[j] !== ch) {
        if (line[j] === '\\') j++
        j++
      }
      tokens.push({ text: line.slice(i, Math.min(j + 1, line.length)), type: 'string' })
      i = Math.min(j + 1, line.length)
      continue
    }

    if (/\s/.test(ch)) {
      let j = i
      while (j < line.length && /\s/.test(line[j])) j++
      tokens.push({ text: line.slice(i, j), type: 'whitespace' })
      i = j
      continue
    }

    if (/[A-Za-z_]/.test(ch)) {
      const rest = line.slice(i)
      const wordMatch = rest.match(WORD_RE)
      const word = wordMatch ? wordMatch[0] : ch
      const nextChar = line[i + word.length]
      if (/^[fFrRbBuU]{1,2}$/.test(word) && (nextChar === '"' || nextChar === "'")) {
        const quote = nextChar
        let j = i + word.length + 1
        while (j < line.length && line[j] !== quote) {
          if (line[j] === '\\') j++
          j++
        }
        tokens.push({ text: line.slice(i, Math.min(j + 1, line.length)), type: 'string' })
        i = Math.min(j + 1, line.length)
        continue
      }
      const type: TokenType = KEYWORDS.has(word)
        ? 'keyword'
        : BUILTINS.has(word)
          ? 'builtin'
          : 'identifier'
      tokens.push({ text: word, type })
      i += word.length
      continue
    }

    if (/[0-9]/.test(ch)) {
      const rest = line.slice(i)
      const numMatch = rest.match(/^(0[xXoObB][0-9a-fA-F_]+|\d[\d_]*(?:\.[\d_]*)?(?:[eE][+-]?\d+)?[jJ]?)/)
      const num = numMatch ? numMatch[0] : ch
      tokens.push({ text: num, type: 'number' })
      i += num.length
      continue
    }

    const two = line.slice(i, i + 2)
    if (TWO_CHAR_OPS.includes(two)) {
      tokens.push({ text: two, type: 'operator' })
      i += 2
      continue
    }

    tokens.push({ text: ch, type: 'operator' })
    i++
  }

  return { tokens, triple }
}

/** Tokenizes Python source into lines of tokens (multiline strings supported). */
export function tokenizePython(code: string): PyToken[][] {
  const lines = code.split('\n')
  const out: PyToken[][] = []
  let triple: string | null = null
  for (const line of lines) {
    const result = scanLine(line, triple)
    triple = result.triple
    out.push(result.tokens)
  }
  return out
}

/** Token id format: `L<line>:T<nonWhitespaceTokenIndexOnLine>` */
export function tokenId(line: number, index: number): string {
  return `L${line}:T${index}`
}

/** Gap id format: `L<line>:G<gapIndex>` (gap = position between non-ws tokens). */
export function gapId(line: number, gap: number): string {
  return `L${line}:G${gap}`
}

/** Number of clickable gaps on a line = number of non-whitespace tokens
 *  (gap i sits before the i-th token; the last gap sits at the end of the line). */
export function nonWhitespaceGapIds(tokens: PyToken[][], line: number): string[] {
  const lineTokens = tokens[line] ?? []
  return lineTokens
    .filter((t) => t.type !== 'whitespace')
    .map((_, gap) => gapId(line, gap))
}

export function findBugTokenId(snippet: {
  bugLine: number
  bugMatch: string
  bugOccurrence?: number
  bugGap?: number
}, tokens: PyToken[][]): string | null {
  if (snippet.bugGap !== undefined) {
    return gapId(snippet.bugLine, snippet.bugGap)
  }
  const lineTokens = tokens[snippet.bugLine] ?? []
  let occurrence = 0
  let index = 0
  for (const token of lineTokens) {
    if (token.type === 'whitespace') continue
    if (token.text === snippet.bugMatch) {
      if (occurrence === (snippet.bugOccurrence ?? 0)) {
        return tokenId(snippet.bugLine, index)
      }
      occurrence++
    }
    index++
  }
  return null
}

export function nonWhitespaceTokenIds(tokens: PyToken[][], line: number): string[] {
  const lineTokens = tokens[line] ?? []
  const ids: string[] = []
  let index = 0
  for (const token of lineTokens) {
    if (token.type === 'whitespace') continue
    ids.push(tokenId(line, index))
    index++
  }
  return ids
}
