# Prompt Ladder

A Word Bomb game mode with no client of its own. Without an `index.html`, Word Bomb plays the room with its classic circle game (turns, hearts, the timer, the dictionary, every player's screen) and this application only decides what the prompts are: syllables that get harder the longer a room plays, with a quick question every few turns.

There's no client and no game state here, just one small Node process built on `bot.prompts` from `@wordbombio/sdk`.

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

4. In Word Bomb, make a room, pick the **Apps** tile, select your application and start the game. The terminal logs every time the room asks for prompts.

## Live reload

```sh
npm run dev
```

Same as `npm start`, but it restarts the process every time you save a file.

## How it plays

1. **The climb.** The first prompts are syllables with thousands of words. Every 12 prompts the room goes up a level, down to syllables with only 10 to 30 words, and it stays at the top after that.
2. **Mixed rules.** From level 3 some syllables have to start the word, and from level 5 some have to end it. The prompt box shows which.
3. **Questions.** Every 7th prompt is a question instead ("Capital of Peru?"), answered by typing the answer. Questions are in English, so they only go to English players.
4. **Every language.** Syllables come from the Words API in each player's language, so a room with several languages gets prompts for everyone.
5. **Fresh starts.** A room that hasn't asked for 3 minutes starts again at the bottom.

Turns never wait for this process: when it's slow, offline or out of prompts, the room plays normal Word Bomb syllables and asks again. Rooms with app prompts give no rewards.

## How the code is laid out

| | |
|---|---|
| `server.ts` | Connects with the key from `.env` and answers every ask with `ladder.next(ask)` |
| `src/ladder.ts` | Levels per room, syllable pools per language, level and rule, and the question order |
| `src/questions.ts` | The questions and their answers |
| `src/tuning.ts` | Word counts and rules for each level, prompts per level, and how often questions come |

To make it yours:

- Change `TIERS` in `src/tuning.ts` for a gentler or steeper climb. `words` is the range of words a syllable has in the dictionary, with `0` meaning no upper limit.
- Add questions to `src/questions.ts`. Answers are what players type, so keep them short single words, up to 32 characters.
- Questions in another language go out with that language in their `language` field, and only reach players who play in it.

## Troubleshooting

- **`MODE_OFF` in the terminal.** Game mode is off for the application. Turn it on in its settings and the feed starts by itself.
- **Key errors.** `INVALID` means `WORDBOMB_KEY` is missing or doesn't look like a key, and `AUTH_FAILED` means the key is wrong or was reset. Copy it again from https://wordbomb.io/bots into `.env` in this folder.
- **No Apps tile.** Applications are switched off on the site right now, or the room has no room key (ranked, tournament and event rooms never take apps).
- **The room waits for an app screen instead of playing the classic game.** The application published a client in the last 30 days, so Word Bomb expects it to draw. Use an application that never ran with a client.
- **"That app can't run games" when picking it.** Game mode is off, the application is deleted or banned, or its owner's account can't run applications.
- **The room only shows normal syllables.** The process isn't running or never logged an ask, so check the terminal and that the right application is picked. The very first prompt of a match is always a normal one, since the room has nothing queued yet.
- **No questions ever show up.** Questions only go to English players, so someone in the room has to play in English (`en-US`).
- **No "ends with" syllables at first.** The server builds its ends-with index for a language the first time one arrives and skips those prompts until it's ready.
- **`RATE_LIMITED` errors.** Each application gets 5,000 `syllables` calls a day. The ladder fetches 32 syllables per call and reuses them, so this only happens with a lot of busy rooms.
- **`prompt feed: ... so it wasn't sent`.** A prompt broke a rule (syllables are 1 to 6 letters, questions up to 120 characters with no links, 1 to 16 answers of up to 32 characters). Fix it in `src/questions.ts` or `src/tuning.ts`.
- **`REPLACED`.** Another process connected with the same key. Run one process per application.
