# PyBug Arena

A fast, dark-mode, esports-styled multiplayer web game for 14–17 year olds
learning Python basics (**int, float, str, bool, and/or/not, if/elif/else,
for, while**). Players race to click the buggy token in broken Python code.

Built with **React + Vite + Tailwind CSS v4 + TypeScript**.

## Game flow

| Phase | What happens |
| --- | --- |
| **A · Lobby** | Host generates a 5-char room code (no ambiguous `0/O/1/I`); students join with a validated nickname (2–12 chars, school-friendly). |
| **B · Qualifier** | 5 rounds, 15.0s each. Correct click locks in your time. Wrong click: **+3.0s penalty + 1.5s red lockout**. Hitting **5 misclicks** or timing out scores 15.0s + penalties. Post-round bug reveal + explanation. |
| **C · Leaderboard** | Ranked by total time; ties broken by fewest misclicks, then **sudden-death rounds** on a fresh snippet (capped, then join order). |
| **D · Bracket** | Seeded 1v1 knockout, `#1 vs #N`. Odd count → highest seed gets a **VIP Break** bye; later odd rounds → highest seed without a previous bye. Duels: first correct click wins, wrong clicks = 1.5s lockout, 30s timeout = rematch with a fresh snippet. Final two play a **Best-of-3 Grand Final**. Same-millisecond ties → fewer misclicks wins, else replay. |
| **E · Spectators** | Eliminated/on-bye players watch the live bracket and tap **match predictions** (before each duel and each final game) to build bragging-rights streaks. |

## Run locally

```bash
npm install
npm run dev
```

Open the printed localhost URL. You land on the join screen; switch tabs in
the top-right header:

1. **Host** tab — copy the room code, press **+5 Bots** or **+6 Bots** (tests
   even/odd brackets), then **Start 5-Round Qualifier**.
2. **Player** tab — join with the room code + nickname, then click the buggy
   token before the timer runs out.
3. **Spectator** tab — watch the bracket, make predictions, check streaks.

Host panel controls:

- **+5 / +6 Bots** — add mock players (use 5→6 players for even, 4→5 for odd).
- **Simulate Bot Clicks** — bots auto-play the current qualifier round / duel
  (on by default; feedback then auto-advances. Turn it off to pace rounds
  manually as host).
- **Force End Round / Next Round / Start Bracket / Start Next Match /
  Continue** — one contextual button drives every stage forward manually.
- **Turbo 4x** — run all timers at 4× speed for fast solo playthroughs.
- **Reset Tournament** — fresh room, fresh bracket.

Headless engine test (no browser):

```bash
npm run smoke
```

Runs five full tournaments (even/odd player counts, bots-only, with-human) and
asserts each reaches a champion.

## Add Python bug snippets

All snippets live in one config file: [`src/config/snippets.ts`](src/config/snippets.ts).
The entries currently there are **disposable placeholders**
([`src/config/snippets.examples.ts`](src/config/snippets.examples.ts)) — delete
the spread and paste the real ones. Each entry:

```ts
{
  id: 'ex-while-1',            // unique
  title: 'Countdown',
  topic: 'while',              // 'int'|'float'|'str'|'bool'|'operators'|'if'|'for'|'while'
  difficulty: 1,               // 1–3; qualifier ramps 1→3 over its 5 rounds
  code: 'count = 3\nwhile count > 0:\n    print(count)',
  bugLine: 2,                  // 0-based buggy line
  bugMatch: 'count',           // exact token text that is the bug (single token)
  bugOccurrence: 0,            // optional nth occurrence of bugMatch on the line
  explanation: '...',          // shown to everyone after the round
}
```

Snippets are shared by the qualifier, duels and the final; none repeat within
a tournament until the pool runs dry.

## Architecture

```
src/
  engine/            # pure game logic — no React, no DOM
    types.ts         # all state/type definitions
    config.ts        # tunable rules (timers, penalties, caps)
    roomCode.ts      # 5-char code generator
    nickname.ts      # nickname validation + profanity filter
    pythonTokens.ts  # Python tokenizer (drives highlighting + clickable tokens)
    selection.ts     # snippet pool w/ difficulty ramp + no-repeat
    leaderboard.ts   # totals, tie detection, ranking
    bracket.ts       # seeded pairing + bye rules
    host/
      HostEngine.ts  # authoritative tournament state machine + tick loop
      bots.ts        # bot skills and click scheduling
    transport/
      GameConnection.ts  # the ONLY interface the UI talks to
  config/snippets.ts # snippet pool (single source of truth)
  ui/                # React components + screens (consume GameConnection only)
```

**Swapping in Cloudflare Workers + Durable Objects later:** implement the same
`GameConnection` interface (subscribe / getState / join / clicks / predict /
host actions) as `createWebSocketConnection(url)` backed by a Durable Object
running the `HostEngine` tick loop server-side. No UI code changes needed —
the UI never touches engine internals.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + production build |
| `npm run lint` | oxlint |
| `npm run smoke` | Headless full-tournament engine tests |
