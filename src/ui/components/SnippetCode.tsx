import { Fragment, useMemo, useRef, useState, type ReactNode } from 'react'
import { gapId, tokenizePython, tokenId, type PyToken } from '../../engine/pythonTokens'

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

/**
 * Renders syntax-highlighted Python. In clickable mode every non-whitespace
 * token AND every gap between tokens is clickable (gaps matter for
 * missing-character bugs like a forgotten colon); the gap under the pointer
 * lights up gray like the tokens do.
 *
 * Input is handled with pointer events instead of click: mouse clicks fire
 * instantly on pointerdown, touches fire on pointerup only when the finger
 * did not move (so scrolling never counts as a click). This avoids dropped
 * taps while the UI re-renders 10x per second.
 */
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
  const downRef = useRef<{ id: string; x: number; y: number } | null>(null)

  const fire = (id: string) => {
    if (onTokenClick) onTokenClick(id)
  }

  const pointerDown = (id: string) => (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') {
      e.preventDefault()
      setHovered(id)
      fire(id)
    } else {
      downRef.current = { id, x: e.clientX, y: e.clientY }
      setHovered(id)
    }
  }

  const pointerUp = (id: string) => (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') return
    const down = downRef.current
    downRef.current = null
    if (down && down.id === id && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12) {
      fire(id)
    }
  }

  const clearPointer = () => {
    downRef.current = null
  }

  const bugGap = bugTokenId?.includes(':G')
    ? bugTokenId.split(':G')[0].slice(1)
    : null
  const bugGapLine = bugGap !== null ? Number(bugGap) : null

  return (
    <div
      className={`relative select-none overflow-x-auto rounded-lg border border-white/10 bg-[#070b14] p-4 touch-manipulation ${
        dimmed ? 'opacity-60' : ''
      }`}
      onPointerLeave={() => {
        setHovered(null)
        clearPointer()
      }}
    >
      <pre className="whitespace-pre font-mono text-sm leading-6 sm:text-base">
        {lines.map((tokens, line) => {
          let index = 0
          let gap = 0
          const showGaps = clickable || bugGapLine === line
          const elements: ReactNode[] = []

          for (let i = 0; i <= tokens.length; i++) {
            if (i === tokens.length) {
              if (showGaps) {
                elements.push(
                  gapElement(
                    line,
                    gap++,
                    clickable,
                    bugTokenId,
                    hovered,
                    setHovered,
                    pointerDown,
                    pointerUp,
                    onTokenClick !== undefined,
                  ),
                )
              }
              break
            }
            const token = tokens[i]
            if (token.type === 'whitespace') {
              elements.push(<Fragment key={`w${i}`}>{token.text}</Fragment>)
              continue
            }
            if (showGaps) {
              elements.push(
                gapElement(
                  line,
                  gap++,
                  clickable,
                  bugTokenId,
                  hovered,
                  setHovered,
                  pointerDown,
                  pointerUp,
                  onTokenClick !== undefined,
                ),
              )
            }
            const id = tokenId(line, index++)
            const isBug = id === bugTokenId
            const isHovered = clickable && id === hovered
            const base = TOKEN_CLASS[token.type]
            if (clickable && onTokenClick) {
              elements.push(
                <button
                  key={i}
                  onPointerDown={pointerDown(id)}
                  onPointerUp={pointerUp(id)}
                  onPointerEnter={() => setHovered(id)}
                  className={`cursor-pointer rounded-sm px-px transition-colors ${base} ${
                    isHovered ? 'bg-slate-500/50 text-white ring-1 ring-slate-300/50' : ''
                  }`}
                >
                  {token.text}
                </button>,
              )
            } else {
              elements.push(
                <span
                  key={i}
                  className={`rounded-sm px-px ${base} ${
                    isBug ? 'bg-rose-500/30 text-white ring-1 ring-rose-400 bug-pulse' : ''
                  }`}
                >
                  {token.text}
                </span>,
              )
            }
          }

          return (
            <div key={line} className="flex">
              <span className="w-8 shrink-0 select-none pr-3 text-right text-slate-600">
                {line + 1}
              </span>
              <span>{elements}</span>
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

function gapElement(
  line: number,
  gap: number,
  clickable: boolean,
  bugTokenId: string | null,
  hovered: string | null,
  setHovered: (id: string | null) => void,
  pointerDown: (id: string) => (e: React.PointerEvent) => void,
  pointerUp: (id: string) => (e: React.PointerEvent) => void,
  interactive: boolean,
): ReactNode {
  const id = gapId(line, gap)
  const isBug = id === bugTokenId
  const isHovered = clickable && id === hovered
  if (interactive) {
    return (
      <button
        key={`g${gap}`}
        onPointerDown={pointerDown(id)}
        onPointerUp={pointerUp(id)}
        onPointerEnter={() => setHovered(id)}
        aria-label={`empty space ${gap + 1}`}
        className={`-mx-px inline-block h-[1.15em] w-[11px] rounded-sm align-middle transition-colors ${
          isHovered
            ? 'bg-slate-500/60 ring-1 ring-slate-300/50'
            : isBug
              ? 'bg-rose-500/30 ring-1 ring-rose-400'
              : 'bg-transparent'
        }`}
      />
    )
  }
  if (isBug) {
    return (
      <span
        key={`g${gap}`}
        className="mx-px inline-block h-[1.15em] w-2.5 rounded-sm align-middle bg-rose-500/30 ring-1 ring-rose-400 bug-pulse"
      />
    )
  }
  return null
}
