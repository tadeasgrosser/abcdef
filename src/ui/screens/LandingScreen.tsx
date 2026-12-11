export function LandingScreen({
  onHost,
  onPlay,
  onSolo,
  hostCode,
  onReturnToHost,
}: {
  onHost: () => void
  onPlay: () => void
  onSolo: () => void
  hostCode: string | null
  onReturnToHost: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center py-14 rise">
      <p className="text-xs font-bold uppercase tracking-[0.4em] text-slate-500">
        Spot the bug · Click fast · Win
      </p>
      <div className="mt-3 flex flex-wrap items-baseline justify-center gap-x-3">
        <h2 className="bg-gradient-to-r from-cyan-300 via-sky-300 to-fuchsia-400 bg-clip-text text-center text-5xl font-black uppercase tracking-tight text-transparent">
          PyBug Arena
        </h2>
        <span className="text-xs text-slate-500">made by Tadeáš Grosser</span>
      </div>
      <p className="mt-4 max-w-md text-center text-sm text-slate-400">
        Multiplayer bug-hunting on broken Python code. Qualifier time trial,
        seeded 1v1 knockout, Best-of-3 rounds.
      </p>

      <div className="mt-8 grid w-full max-w-lg gap-4 sm:grid-cols-2">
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
        onClick={onSolo}
        className="mt-8 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-widest text-slate-300 transition hover:bg-white/10"
      >
        ⚡ Single player — pick categories, play with bots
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
