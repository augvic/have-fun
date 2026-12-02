<div align="center">

<img src="icon.svg" width="140" alt="Have Fun icon: a smiling speech bubble on a purple, pink and orange gradient" />

# Have Fun

**A multiplayer party game for the local network: questions, charades and drawings, everyone playing on their own phone.**

[![Node.js](https://img.shields.io/badge/Node.js-24%2B-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES2023-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript)
[![TypeScript](https://img.shields.io/badge/types-TypeScript%20%28JSDoc%29-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socketdotio&logoColor=white)](https://socket.io)
[![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?logo=sqlite&logoColor=white)](https://nodejs.org/api/sqlite.html)
<br>
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)](https://developer.mozilla.org/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-663399?logo=css&logoColor=white)](https://developer.mozilla.org/docs/Web/CSS)
[![Web Audio](https://img.shields.io/badge/Web%20Audio-synthesized%20sounds-FF7A1A)](https://developer.mozilla.org/docs/Web/API/Web_Audio_API)
[![No build](https://img.shields.io/badge/build-none-8B5CF6)](#technical-decisions)
[![Languages](https://img.shields.io/badge/languages-PT%20%7C%20EN-E0409A)](#languages)
[![Architecture](https://img.shields.io/badge/architecture-Fractal%20Component%20Architecture-1F1640)](https://github.com/augvic/fractal-component-architecture)

[About](#about) · [Features](#features) · [How to play](#how-to-play) · [Running it](#running-it) · [Architecture](#architecture) · [Technical decisions](#technical-decisions) · [Development](#development)

</div>

---

## About

**Have Fun** was made for get-togethers and parties: one computer runs the server and everyone joins from their phone's browser on the same Wi-Fi. No app to install, no account, no internet — just the local network.

Every match mixes four kinds of rounds: **multiple choice** questions, **fill in the blank**, **charades** and **drawing** on a board everyone watches live. The server runs the whole match — phases, timers, points — and each player only sees what they should: only the person acting or drawing receives the secret word.

Questions are managed in a password-protected **admin area** and stored in a SQLite database on the machine running the server.

## Features

### The game

| Category | How it works |
|---|---|
| 🔤 **Multiple choice** | 2 to 6 options, one correct. The fastest correct answer earns a bonus. |
| ✍️ **Fill in the blank** | The text has `___` blanks; alternative answers are accepted, and accents, capitalization and small typos are tolerated. |
| 🎭 **Charades** | On their turn, each player secretly gets something to act out; the others type guesses. |
| 🎨 **Drawing** | On their turn, each player secretly draws on a board streamed live to everyone; the others type guesses. |

- **Lobby with several matches**: anyone can create a room choosing its name, number of players, rounds, active categories and the time for each category, with the **estimated duration** calculated as you go.
- **Exact guesses with "🔥 You're close!"**: in charades and drawing the answer must be exact, but similar guesses tell you you're almost there.
- **Hints that cost points**: the actor/drawer can reveal registered hints; each hint halves what a correct guess is worth.
- **Animated scoreboard**, bonus awards at the end (🧠 Genius, ⚡ Lightning, 🎭 Drama Star, 🎨 Great Artist), podium and confetti.
- **Reconnection**: reloaded the page or lost Wi-Fi? The player goes back to the same match, with the same points.
- **The match owner** can adjust the room, skip result screens, end the match and play again.

### The experience

- **Built for phones**: responsive layout, full-screen drawing board, −/+ buttons instead of a numeric keyboard, background scrolling locked behind modals (iOS included).
- **Animations on everything that enters and leaves**: screens crossfade, lists slide when they reorder, heights grow smoothly.
- **Light and dark themes**, remembered by the browser.
- **Sounds synthesized on the fly** (Web Audio, no audio files at all): clicks, countdown, correct, wrong, "you're close", fanfare… with a mute button, and working even with the iPhone on silent mode.
- <a id="languages"></a>**Portuguese or English**, chosen when the server starts — it applies to the game, the admin area and the terminal messages.

### Admin area (`/admin`)

- Password-only login (`HttpOnly` session cookie, constant-time comparison, delay on wrong passwords).
- Create, edit and delete questions in a form that adapts to each category, with a preview of the blanks.
- Search, category filter, counters, **export** and **import** questions as JSON.

## How to play

```mermaid
flowchart LR
    A[Waiting room] -->|everyone ready| B[3-2-1 countdown]
    B --> C[Round intro]
    C -->|question| D[Answer] --> E[Result]
    C -->|charades/drawing| F[Turn prep] --> G[Each player's turn] --> H[Turn result]
    H -->|next player| F
    E --> I[Scoreboard]
    H -->|everyone played| I
    I -->|next round| C
    I -->|last round| J[Bonus awards] --> K[Podium]
```

| Scoring | |
|---|---|
| Correct answer | **+100** |
| First to get it right | **+25** ⚡ (in charades/drawing, only without hints) |
| Actor/drawer | **+50** per player who guessed it |
| Each revealed hint | a correct guess is worth half (100 → 50 → 25…) |
| Bonus award at the end | **+150** each |

Each round's category is drawn from the active ones (never the same one twice in a row, if there is another).

## Running it

Requirement: [Node.js](https://nodejs.org) **24 or newer** (the SQLite it uses comes built in).

```bash
git clone --recurse-submodules https://github.com/augvic/have-fun.git
cd have-fun
./init.sh            # Linux / Mac  —  on Windows: double-click init.bat
```

The script asks for the **language**, checks for Node.js, installs dependencies on the first run, asks for the **admin password** (hidden while typing) and starts the server. The terminal shows the address for the others to join, for example `http://192.168.0.10:3000`.

To run it by hand:

```bash
npm install
ADMIN_PASSWORD=mypassword npm start
```

| Variable | Purpose | Default |
|---|---|---|
| `PORT` | server port | `3000` |
| `ADMIN_PASSWORD` | admin area password | `admin` |
| `HAVEFUN_LANG` | language: `pt` or `en` | `pt` |
| `DATA_DIR` | folder of the question database | the user's data folder (below) |

If other devices can't connect, open the port in the firewall (e.g. `sudo ufw allow 3000/tcp`).

### Where the questions live

In a SQLite database (`have-fun.db`) outside the project, in each system's user data folder. On the first run it is created with sample questions in the chosen language.

| System | Folder |
|---|---|
| Linux | `~/.local/share/have-fun/` (or `$XDG_DATA_HOME/have-fun/`) |
| Windows | `%APPDATA%\Have Fun\` |
| Mac | `~/Library/Application Support/Have Fun/` |

## Architecture

The code follows the **[Fractal Component Architecture](https://github.com/augvic/fractal-component-architecture)** (included as a submodule in `fractal-component-architecture/`): the software is a tree of components and **the folder tree is the architecture**. Each component is a folder with an `index.js` holding one class; dependencies are received through the constructor and wired together in a composition root.

```text
have-fun/                      development level: scripts, package.json, tsconfig, tests
├── icon.svg
├── init.sh  init.bat          start-up (language, dependencies, admin password)
├── tests/
│   └── bot_players/           automatic players for testing matches
└── have_fun/                  the software
    ├── server/                Node server — index.js is the composition root
    │   ├── actions/           use cases: create/join/leave a match, play, log in, question CRUD…
    │   ├── matches/           open matches
    │   │   └── match/         one match: phases, timers and points
    │   │       ├── match_view/       the state as each player sees it
    │   │       ├── drawing/          drawing strokes, validated
    │   │       ├── awards/           end-of-game awards
    │   │       └── settings_parser/  settings kept within limits
    │   ├── question_bank/     questions in memory + SQLite database + validation + samples
    │   ├── contracts/         abstract dependencies (storage, messenger, match listener)
    │   ├── http/              HTTP adapter: pages, admin API, session
    │   ├── realtime/          socket.io adapter: each "act" becomes a use case
    │   └── …                  configuration, sessions, answer judging, network addresses…
    ├── app/                   browser pages — index.js is the composition root
    │   ├── game/              the game: connection, state, screens (one per phase), board, sounds, controls
    │   ├── admin/             admin area
    │   └── morph/  theme/  scroll_lock/   shared by both pages
    ├── translations/          texts (Portuguese is the key; English) — used by the server and the pages
    ├── rules/                 times, points, categories and limits — used by the server and the pages
    └── entities/              shapes of the data exchanged between server and pages (types only)
```

**On the server**, the outer layer is thin: HTTP routes and socket.io only translate each request into one use case call (`actions/`) and always reply in the same shape. Game rule errors (`PublicError`) reach the player as they are; any other error is logged and becomes "Internal error.". The match doesn't know about socket.io: it reports changes through a contract (`MatchListener`), and a separate component delivers the messages.

**In the browser** there is no framework: each screen is a class that returns HTML from the state, and a custom *morphing* component applies only the differences to the DOM, animating what enters, leaves or moves.

`rules/`, `translations/` and `entities/` sit at the program level because the server and the pages use the very same files — the duration estimate in the browser uses exactly the times and weights the server uses to draw rounds.

## Technical decisions

- **Authoritative server with per-player views.** Phases, timers and points live only on the server. On every change, each player receives a personalized state: the secret word and unrevealed hints only reach whoever's turn it is, and each player's guesses only go to them. The client compensates for the clock difference with the server so timers match on every device.
- **No build step, strict typing.** The browser loads ES modules straight from the server; types are written in JSDoc and checked by TypeScript in `strict` mode (`npm run check`), separately for the Node and DOM environments. The data exchanged between server and pages (`entities/`) uses unions discriminated by phase, so each screen gets the exact type of its phase.
- **SQLite built into Node** (`node:sqlite`): no native dependency to compile, and the database lives in the user's data folder, never in the repository.
- **Custom DOM morphing** (`app/morph/`), with keyed elements, exit animations, FLIP for reordering lists and height transitions on containers — the screen is re-rendered every 250 ms (because of the timers) without losing focus or the text in input fields.
- **Lightweight live drawing**: coordinates normalized from 0 to 1 (independent of screen size), sent in batches every 40 ms, validated and capped on the server; anyone joining mid-turn receives the whole drawing.
- **Sounds generated in code** with oscillators and filtered noise (Web Audio), unlocked on the first tap as browsers require, and playing even with the iPhone on silent (audio session in media mode).
- **Forgiving answers**: comparison ignoring accents, capitalization and punctuation, with Levenshtein distance for small typos and detection of "close" guesses.
- **Translation with Portuguese as the key**: `t('Sala de espera')` returns the English text when the language is English; the same module serves the server and the pages.

## Development

```bash
npm run check                    # type-checks the server and the pages
npm run bots                     # two bots join the first open match and play by themselves
npm run bots -- --host 3 --rounds 4 --categories multiple,draw   # bots create and play a whole match
```

To play alone with several players in the same browser, open other tabs with `?jogador=2`, `?jogador=3`… — each one is a separate profile.

Runtime dependencies: only **Express** and **Socket.IO**. Development dependencies are **TypeScript** (type checking), the Node/Express types and the Socket.IO client used by the bots.
