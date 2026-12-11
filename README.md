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
| **D · Bracket** | Seeded 1v1 knockout, `#1 vs #N`, **every match Best-of-3**. Odd count → highest seed gets a **VIP Break** bye; later odd rounds → highest seed without a previous bye. All matches of a round run **at the same time on the same bug** — speed is judged only inside each pair. First correct click wins the game, wrong clicks = 1.5s lockout, 30s timeout = nobody scores and the next game gets a fresh snippet. |
| **E · After elimination** | There is no spectator mode: knocked-out players keep seeing every bug and can still solve each snippet **for fun** — it never counts toward any match. |

## Play online (multi-device)

The game ships with a real backend: a **Cloudflare Worker + Durable Object**
per room runs the authoritative `HostEngine` server-side and syncs everyone
over WebSockets. One command puts it on the internet:

```bash
npx wrangler login     # opens a browser; sign in (free account)
npm run deploy
```

`npm run deploy` builds the app and prints a public URL like
`https://pybug-arena.<your-subdomain>.workers.dev`. Anyone opens that link on
any device (phone/laptop), the host taps **Host**, picks categories, and
shares the room code; players tap **Play**, enter the code + nickname. No
install, no server to manage — free tier is enough for a classroom.

Test it on your machine first with `npm run dev:worker` (builds and serves
the real backend at `http://localhost:8787`); open a second browser window
in incognito to join as a second player.

## Run locally

```bash
npm install
npm run dev
```

Open the printed localhost URL. The landing screen gives you two options
plus a test mode:

- **Host** — pick the bug categories (any 1–5 of: Syntax, If / Elif / Else,
  While Loops, Wrong Variables, Math), then **Continue** to reveal the room
  code and the host panel.
- **Play** — type the room code (shown on the host screen) and a nickname to
  join the lobby.
- **⚡ Single player** — one click: joins you as `Tester`, adds 5 bots, turns
  on bot clicks and starts the qualifier, so you can play a full tournament
  solo immediately.

After entering, the top-right tabs switch between **Player** and **Host**
views (in single player you get both too — but the Player screen has its own
**Next ▸** button so you never have to switch):

1. **Host** tab — copy the room code, press **+5 Bots** or **+6 Bots** (tests
   even/odd brackets), toggle categories (lobby only), then **Start 5-Round
   Qualifier**.
2. **Player** tab — click the buggy token before the timer runs out; after
   elimination you keep solving every bug for fun.

Host panel controls:

- **+5 / +6 Bots** — add mock players (use 5→6 players for even, 4→5 for odd).
- **Simulate Bot Clicks** — bots auto-play the current qualifier round / duel
  (turn off to pace rounds manually as host).
- **Force End Round / Next Round / Finish Qualifier / Start Knockout Bracket /
  Start Round / End Round / Continue** — one contextual button drives every
  stage forward manually. Nothing auto-advances: feedback, leaderboard and
  round starts all wait for the host (or the solo player's **Next ▸**).
- **Turbo 4x** — run all timers at 4× speed for fast solo playthroughs.
- **Reset Tournament** — fresh room, fresh bracket.

Headless engine test (no browser):

```bash
npm run smoke
```

Runs five full tournaments (even/odd player counts, bots-only, with-human) and
asserts each reaches a champion.

## Bug snippets & categories

The game ships with **100 real faulty Python snippets** split into 5
categories of 20, one file per category in
[`src/config/snippets/`](src/config/snippets/):

| File | Category | Difficulty | Snippet ids |
| --- | --- | --- | --- |
| [`syntax.ts`](src/config/snippets/syntax.ts) | Syntax | 1 | `syn-01` … `syn-20` |
| [`conditionals.ts`](src/config/snippets/conditionals.ts) | If / Elif / Else | 2 | `con-21` … `con-40` |
| [`whileLoops.ts`](src/config/snippets/whileLoops.ts) | While Loops | 2 | `whl-41` … `whl-60` |
| [`variables.ts`](src/config/snippets/variables.ts) | Wrong Variables | 2 | `var-61` … `var-80` |
| [`math.ts`](src/config/snippets/math.ts) | Math | 3 | `mat-81` … `mat-100` |

**Teacher category picker:** in the **Host** tab lobby there is a row of
toggle chips (Syntax, If / Elif / Else, While Loops, Wrong Variables, Math).
Turn categories on/off freely — at least one must stay active — and the
qualifier, duels and final only draw from the selected ones. Default: all 5.
The picker locks once the qualifier starts.

Each entry:

```ts
{
  id: 'whl-41',                // unique
  title: "'cislo' never changes",
  category: 'while',           // 'syntax'|'conditionals'|'while'|'variables'|'math'
  difficulty: 2,               // 1–3; qualifier ramps 1→3 over its 5 rounds
  code: 'cislo = 1\nwhile cislo <= 5:\n    print(cislo)',
  bugLine: 1,                  // 0-based buggy line
  bugMatch: 'cislo',           // exact token text that is the bug (single token)
  bugOccurrence: 0,            // optional nth occurrence of bugMatch on the line
  explanation: '...',          // shown to everyone after the round
}
```

To edit or add snippets, change the matching category file (or add a new one
and spread it in [`src/config/snippets/index.ts`](src/config/snippets/index.ts)).
`npm run smoke` validates all snippets: unique ids, `bugLine` in range, and
every `bugMatch` resolving to a real clickable token. Snippets are shared by
the qualifier, duels and the final; none repeat within a tournament until the
pool runs dry.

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
  config/
    snippets/          # snippet pool (single source of truth)
      index.ts         # combines all category files into SNIPPETS
      syntax.ts        # 20 syntax bugs (difficulty 1)
      conditionals.ts  # 20 if/elif/else bugs (difficulty 2)
      whileLoops.ts    # 20 while-loop bugs (difficulty 2)
      variables.ts     # 20 wrong-variable bugs (difficulty 2)
      math.ts          # 20 math bugs (difficulty 3)
  ui/                # React components + screens (consume GameConnection only)
```

**Multiplayer backend:** `server/worker.ts` routes `/api/room/<CODE>/ws` to a
`GameRoom` Durable Object that runs `HostEngine` and broadcasts state 10×/s;
`src/engine/transport/WsGameConnection.ts` implements the same
`GameConnection` interface on the client. The UI never touches engine
internals, so local and online share every screen.

Notes: rooms are in-memory per Durable Object — a room survives as long as
it has players (and briefly after); a cold evict starts a fresh lobby. Host
controls are not password-protected — share the URL only with your class.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + production build |
| `npm run lint` | oxlint |
| `npm run smoke` | Headless full-tournament engine tests |
