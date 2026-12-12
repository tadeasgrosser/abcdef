let ctx: AudioContext | null = null
let muted = typeof localStorage !== 'undefined' && localStorage.getItem('pybug:muted') === '1'

export function isMuted(): boolean {
  return muted
}

export function toggleMuted(): boolean {
  muted = !muted
  try {
    localStorage.setItem('pybug:muted', muted ? '1' : '0')
  } catch {
    /* storage unavailable */
  }
  return muted
}

function ensureCtx(): AudioContext | null {
  if (muted) return null
  if (!ctx) {
    const Ctor = window.AudioContext
    if (!Ctor) return null
    ctx = new Ctor()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function vibrate(pattern: number | number[]): void {
  if (muted) return
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* haptics unsupported */
  }
}

function tone(
  freq: number,
  durationMs: number,
  type: OscillatorType,
  gain = 0.12,
  delayMs = 0,
  slideTo?: number,
): void {
  const audio = ensureCtx()
  if (!audio) return
  const t0 = audio.currentTime + delayMs / 1000
  const osc = audio.createOscillator()
  const vol = audio.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + durationMs / 1000)
  vol.gain.setValueAtTime(gain, t0)
  vol.gain.exponentialRampToValueAtTime(0.0001, t0 + durationMs / 1000)
  osc.connect(vol).connect(audio.destination)
  osc.start(t0)
  osc.stop(t0 + durationMs / 1000 + 0.02)
}

export const sfx = {
  tick(): void {
    tone(880, 70, 'square', 0.06)
  },
  zap(): void {
    vibrate(25)
    tone(440, 160, 'sawtooth', 0.1, 0, 1320)
    tone(1760, 120, 'sine', 0.08, 60)
  },
  buzz(): void {
    vibrate(60)
    tone(160, 180, 'square', 0.09)
    tone(120, 200, 'square', 0.07, 30)
  },
  fanfare(): void {
    vibrate([60, 60, 120])
    const notes = [523, 659, 784, 1047, 1319]
    notes.forEach((f, i) => tone(f, 220, 'triangle', 0.12, i * 130))
    tone(2093, 500, 'sine', 0.1, notes.length * 130)
  },
}
