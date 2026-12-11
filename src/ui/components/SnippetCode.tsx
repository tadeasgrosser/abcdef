import { useMemo, useState } from 'react'
import { tokenizePython, tokenId, type PyToken } from '../../engine/pythonTokens'

const TOKEN_CLASS: Record<PyToken['type'], string> = {
  keyword: 'text-fuchsia-400',
  builtin: 'text-cyan-300',
  string: 'text-lime-300',
  number: 'text-amber-300',
  comment: 'text-slate-500 italic',
  operator: 'text-slate-400',
  identifier: 'text-slate-200',
  whitespace: '',
}

interface SnippetCodeProps {
  code: string
  clickable?: boolean
  onTokenClick?: (tokenId: string) => void
  bugTokenId?: string | null
  lockedMs?: number
  dimmed?: boolean
}

export function SnippetCode({
  code,
  clickable = false,
  onTokenClick,
  bugTokenId = null,
  lockedMs = 0,
  dimmed = false,
}: SnippetCodeProps) {
  const lines = useMemo(() => tokenizePython(code), [code])
  const [hovered, setHovered] = useState<string | null>(null)

  return (
    <div
      className={`relative overflow-x-auto rounded-lg border border-white/10 bg-[#070b14] p-4 ${
        dimmed ? 'opacity-60' : ''
      }`}
      onPointerLeave={() => setHovered(null)}
    >
      <pre className="whitespace-pre font-mono text-sm leading-6 sm:text-base">
        {lines.map((tokens, line) => {
          let index = 0
          return (
            <div key={line} className="flex">
              <span className="w-8 shrink-0 select-none pr-3 text-right text-slate-600">
                {line + 1}
              </span>
              <span>
                {tokens.map((token, i) => {
                  if (token.type === 'whitespace') {
                    return <span key={i}>{token.text}</span>
                  }
                  const id = tokenId(line, index++)
                  const isBug = id === bugTokenId
                  const isHovered = clickable && id === hovered
                  const base = TOKEN_CLASS[token.type]
                  if (clickable && onTokenClick) {
                    return (
                      <button
                        key={i}
                        onClick={() => onTokenClick(id)}
                        onPointerEnter={() => setHovered(id)}
                        onPointerDown={() => setHovered(id)}
                        className={`cursor-pointer rounded-sm px-px transition-colors active:bg-cyan-300/50 active:text-white ${base} ${
                          isHovered
                            ? 'bg-slate-500/50 text-white ring-1 ring-slate-300/50'
                            : ''
                        }`}
                      >
                        {token.text}
                      </button>
                    )
                  }
                  return (
                    <span
                      key={i}
                      className={`rounded-sm px-px ${base} ${
                        isBug ? 'bg-rose-500/30 text-white ring-1 ring-rose-400 bug-pulse' : ''
                      }`}
                    >
                      {token.text}
                    </span>
                  )
                })}
              </span>
            </div>
          )
        })}
      </pre>
      {lockedMs > 0 && (
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-rose-600/30 backdrop-blur-[2px]">
          <span className="rounded-lg border border-rose-400/60 bg-black/60 px-4 py-2 text-sm font-bold uppercase tracking-[0.3em] text-rose-200">
            Locked {(lockedMs / 1000).toFixed(1)}s
          </span>
        </div>
      )}
    </div>
  )
}
