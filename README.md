# 5 Letter Prompts

A Word Bomb game mode with no client of its own. Without an `index.html`, Word Bomb plays the room with its classic circle game (turns, hearts, the timer, the dictionary, every player's screen) and this application only decides what the prompts are: every one is exactly 5 letters long.

There's no client and no game state here, just one small Node process built on `bot.prompts` and `bot.words.pick` from `@wordbombio/sdk`.

<img src="docs/classic.webp" width="480" alt="The classic game with a 5 letter prompt">

*Word Bomb's classic circle game with a 5 letter prompt: UNDAT, from words like FOUNDATION.*

## Run it

You need Node 22.12 or newer.

1. Make an application at https://wordbomb.io/bots and turn on **Game mode** in its settings.
2. Copy `.env.example` to `.env` and paste the application's key in:

   ```
   WORDBOMB_KEY=wbb_...
   ```

3. Install and start it:

   ```sh
   npm install
   npm start
   ```

4. In Word Bomb, make a room, pick **App** mode and your application in the room settings, and start the game. The terminal logs every time the room asks for prompts.

## Live reload

```sh
npm run dev
```

Same as `npm start`, but it restarts the process every time you save a file.

## Test it

```sh
npm test
```

The tests ask the feed for prompts like a room does with `createTestFeed` from `@wordbombio/sdk/testing`, and its words come from `createTestWords`, a stand-in for `bot.words` with fixed answers, so they need no key and connect to nothing. They check that prompts come out 5 letters long in every language a room asks for, that a chunk fewer than 30 words contain is left out, that the host can turn starts and ends prompts off, and that a spent daily quota stops the picks until it resets.

## How it plays

1. **Five letters.** Every prompt is 5 letters of a real word. The words come from `bot.words.pick`: 7 to 14 letters, common words first, and plain ones only (no spaces, hyphens or apostrophes), so a prompt is never the whole word it came from, and that word always solves it.
   - **Mostly contains** (the pool keeps one starts or ends prompt for every 3 contains ones, `EDGES_PER_CONTAINS`): 5 letters from inside the word, like `TERNA` from INTERNATIONAL. `bot.words.count` only counts parts of up to 4 letters, so a chunk is kept only when at least 30 dictionary words contain each of its two 4-letter halves (`MIN_WORDS`). That weeds out chunks almost nothing else contains, like `OKKEE` from BOOKKEEPER; up to 3 chunks are tried per word.
   - **Some starts and ends**: the word's first 5 letters (`INTER...`) or its last 5 (`...ATION`).
2. **Every language.** Each language a room plays gets its own pool, and a room with several languages gets prompts for each of them in turn.
3. **No counts.** Word Bomb counts words only for parts of 1 to 4 letters, so these prompts show without a word count.

Turns never wait for this process: when it's slow, offline or out of prompts, the room plays normal Word Bomb syllables and asks again. Rooms with app prompts give no rewards.

## Options

Hosts pick this in room settings before a match. `src/options.ts` declares it, `server.ts` passes it to `bot.prompts`, and every ask brings the room's value in `ask.options`.

| Option | |
|---|---|
| Starts and ends prompts | On by default, mixing in one starts or ends prompt for every 3 contains ones. Off feeds contains prompts only. |

## How the code is laid out

| | |
|---|---|
| `server.ts` | Connects with the key from `.env`, declares the options and answers every ask with `fives.next(ask)` |
| `src/fives.ts` | A pool of 5 letter prompts per language, built from word picks and counts |
| `src/options.ts` | The option hosts pick |
| `test/fives.test.ts` | The feed, asked like a room asks it, on a stand-in for `bot.words` |

A language's pool starts empty, so its first ask waits for 8 picks and their counts. After that every ask is answered right away with a random mix from the pool while 8 more picks run in the background, until the pool holds 240 prompts. From then on it makes no more picks or counts, so a busy feed stays far under the daily quotas (10,000 `pick` and 10,000 `count` calls). The pools live in memory, so a restart fills them again from scratch.

To make it yours, change `LENGTH` in `src/fives.ts` for another prompt length (1 to 6 letters; words are picked at least 2 letters longer), `POOL` for a bigger or smaller pool, or the `pick` query for rarer words.

## Troubleshooting

- **`MODE_OFF` in the terminal.** Game mode is off for the application. Turn it on in its settings and the feed starts by itself.
- **Key errors.** `INVALID` means `WORDBOMB_KEY` is missing or doesn't look like a key, and `AUTH_FAILED` means the key is wrong or was reset. Copy it again from https://wordbomb.io/bots into `.env` in this folder.
- **No App mode.** Applications are switched off on the site right now, or the room has no room key (ranked, tournament and event rooms never take apps).
- **The room shows the app's loading screen instead of the classic game.** Word Bomb treats an application it hasn't heard from as one that draws its own game. Start the process: the room switches to the classic game as soon as it connects, or after the match when one is already running.
- **`FORBIDDEN` in the terminal, or "That app can't run games" when picking it.** Game mode is off, the application is deleted or banned, or its owner's account can't run applications. The process tries again every 5 minutes, and at once when the application's settings change.
- **The room only shows normal syllables.** The process isn't running or never logged an ask, so check the terminal and that the right application is picked.
- **`no words for ...`.** Word picks failed for that language. Its players get normal Word Bomb syllables, and the feed tries that language again a minute later.
- **`QUOTA_SPENT` in the terminal.** The application used today's 10,000 `pick` or `count` calls. The feed waits for the quota to reset at 00:00 UTC, and rooms play normal Word Bomb syllables meanwhile. Every restart, including each save under `npm run dev`, fills the pools again from scratch, at about 180 picks and several hundred counts for each language rooms ask for, so a day of restarts spends the quota fast.
- **`ALREADY_RUNNING`.** Another process is running with the same key. This one takes over by itself within a minute of the other stopping. Run one process per application.
