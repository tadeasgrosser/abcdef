import type { ReactNode } from 'react'

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-xl border border-white/10 bg-white/[0.03] shadow-[0_0_24px_rgba(0,0,0,0.5)] ${className}`}
    >
      {children}
    </div>
  )
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-[11px] font-bold uppercase tracking-[0.3em] text-cyan-300/70">
      {children}
    </h2>
  )
}

const BUTTON_VARIANTS = {
  cyan: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/30 hover:border-cyan-300',
  magenta:
    'border-fuchsia-400/50 bg-fuchsia-500/15 text-fuchsia-200 hover:bg-fuchsia-500/30 hover:border-fuchsia-300',
  lime: 'border-lime-400/50 bg-lime-500/15 text-lime-200 hover:bg-lime-500/30 hover:border-lime-300',
  amber: 'border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/30 hover:border-amber-300',
  rose: 'border-rose-400/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/30 hover:border-rose-300',
  ghost: 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10',
} as const

export function Button({
  onClick,
  children,
  disabled = false,
  variant = 'cyan',
  className = '',
}: {
  onClick?: () => void
  children: ReactNode
  disabled?: boolean
  variant?: keyof typeof BUTTON_VARIANTS
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg border px-4 py-2 text-sm font-bold uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${BUTTON_VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

const CHIP_TONES = {
  slate: 'border-white/15 bg-white/5 text-slate-300',
  cyan: 'border-cyan-400/40 bg-cyan-500/10 text-cyan-300',
  magenta: 'border-fuchsia-400/40 bg-fuchsia-500/10 text-fuchsia-300',
  lime: 'border-lime-400/40 bg-lime-500/10 text-lime-300',
  amber: 'border-amber-400/40 bg-amber-500/10 text-amber-300',
  rose: 'border-rose-400/40 bg-rose-500/10 text-rose-300',
} as const

export function Chip({
  children,
  tone = 'slate',
  className = '',
}: {
  children: ReactNode
  tone?: keyof typeof CHIP_TONES
  className?: string
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${CHIP_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  )
}

export function TimerBar({
  remainingMs,
  totalMs,
}: {
  remainingMs: number
  totalMs: number
}) {
  const ratio = Math.max(0, Math.min(1, remainingMs / totalMs))
  const danger = ratio < 0.33
  const urgent = remainingMs <= 3000 && remainingMs > 0
  return (
    <div
      className={`h-2 w-full overflow-hidden rounded-full bg-white/10 ${
        urgent ? 'timer-urgent' : ''
      }`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-100 ${
          urgent ? 'bg-rose-400' : danger ? 'bg-rose-500' : 'bg-cyan-400'
        }`}
        style={{ width: `${ratio * 100}%` }}
      />
    </div>
  )
}
