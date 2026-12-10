export function LandingScreen({
  mode,
  onMode,
  onHost,
  onPlay,
  onTest,
  hostCode,
  onReturnToHost,
}: {
  mode: 'local' | 'online'
  onMode: (mode: 'local' | 'online') => void
  onHost: () => void
  onPlay: () => void
  onTest: () => void
  hostCode: string | null
  onReturnToHost: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center py-14 rise">
      <p className="text-xs font-bold uppercase tracking-[0.4em] text-slate-500">
        Spot the bug · Click fast · Win
      </p>
      <h2 className="mt-3 bg-gradient-to-r from-cyan-300 via-sky-300 to-fuchsia-400 bg-clip-text text-center text-5xl font-black uppercase tracking-tight text-transparent">
        PyBug Arena
      </h2>
      <p className="mt-4 max-w-md text-center text-sm text-slate-400">
        Multiplayer bug-hunting on broken Python code. Qualifier time trial,
        seeded 1v1 knockout, Best-of-3 final.
      </p>

      <div className="mt-8 flex gap-1 rounded-lg border border-white/10 bg-white/5 p-1">
        <button
          type="button"
          onClick={() => onMode('online')}
          className={`rounded-md px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
            mode === 'online'
              ? 'bg-lime-500/20 text-lime-200'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Online room
        </button>
        <button
          type="button"
          onClick={() => onMode('local')}
          className={`rounded-md px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
            mode === 'local'
              ? 'bg-cyan-500/25 text-cyan-200'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          On this device
        </button>
      </div>
      <p className="mt-3 text-xs text-slate-500">
        {mode === 'online'
          ? 'Players join from any device with the room code.'
          : 'Everything runs in this browser — for quick solo testing.'}
      </p>

      <div className="mt-6 grid w-full max-w-lg gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={onHost}
          className="rounded-2xl border border-cyan-400/40 bg-cyan-500/10 p-6 text-left transition hover:border-cyan-300 hover:bg-cyan-500/20"
        >
          <div className="text-2xl font-black uppercase tracking-wider text-cyan-200">
            Host
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Pick the bug categories, get a room code and run the tournament
            from the host panel.
          </p>
        </button>
        <button
          type="button"
          onClick={onPlay}
          className="rounded-2xl border border-fuchsia-400/40 bg-fuchsia-500/10 p-6 text-left transition hover:border-fuchsia-300 hover:bg-fuchsia-500/20"
        >
          <div className="text-2xl font-black uppercase tracking-wider text-fuchsia-200">
            Play
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Enter the room code and your nickname, then race everyone to the
            buggy token.
          </p>
        </button>
      </div>

      <button
        type="button"
        onClick={onTest}
        className="mt-8 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-widest text-slate-300 transition hover:bg-white/10"
      >
        ⚡ Single player — solo playthrough with bots
      </button>

      {hostCode && (
        <button
          type="button"
          onClick={onReturnToHost}
          className="mt-3 rounded-lg border border-amber-400/40 bg-amber-500/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-amber-200 transition hover:bg-amber-500/20"
        >
          ↩ Return to host screen (room {hostCode})
        </button>
      )}
    </div>
  )
}
