import type { FedPrompt, FeedMatch, PromptAsk, Words } from "@wordbombio/sdk";

const LENGTH = 5;
const WORD: [number, number] = [LENGTH + 2, 14];
const POOL = 240;
const PICKS_PER_ASK = 8;
const RETRY_MS = 60_000;

interface Five {
  syllable: string;
  match: FeedMatch;
}

interface Pool {
  fives: Five[];
  growing: Promise<void> | null;
  retryAt: number;
}

export class FiveLetters {
  private readonly pools = new Map<string, Pool>();

  constructor(private readonly words: Words) {}

  async next(ask: PromptAsk): Promise<FedPrompt[]> {
    const decks = await Promise.all(ask.languages.map((language) => this.deck(language)));
    const out: FedPrompt[] = [];
    for (let i = 0; out.length < ask.count && decks.some((deck) => deck.length); i++) {
      const five = decks[i % decks.length]?.pop();
      if (five) out.push(five);
    }
    return out;
  }

  private async deck(language: string): Promise<FedPrompt[]> {
    let pool = this.pools.get(language);
    if (!pool) {
      pool = { fives: [], growing: null, retryAt: 0 };
      this.pools.set(language, pool);
    }
    if (pool.fives.length < POOL && Date.now() >= pool.retryAt) pool.growing ??= this.grow(pool, language);
    if (!pool.fives.length) await pool.growing;
    return shuffle(pool.fives.map((five) => ({ ...five, language })));
  }

  private async grow(pool: Pool, language: string): Promise<void> {
    try {
      const words = await Promise.all(Array.from({ length: PICKS_PER_ASK }, () => this.pick(language)));
      const seen = new Set(pool.fives.map(idOf));
      for (const five of words.flatMap(fivesOf)) {
        if (pool.fives.length >= POOL || seen.has(idOf(five))) continue;
        seen.add(idOf(five));
        pool.fives.push(five);
      }
      if (!pool.fives.length) pool.retryAt = Date.now() + RETRY_MS;
    } catch (e) {
      console.error(`[fives] no words for ${language}:`, e instanceof Error ? e.message : e);
      pool.retryAt = Date.now() + RETRY_MS;
    } finally {
      pool.growing = null;
    }
  }

  private async pick(language: string): Promise<string | null> {
    return (await this.words.pick({ language, length: WORD, common: true, plain: true })) ?? (await this.words.pick({ language, length: WORD, plain: true }));
  }
}

const idOf = (five: Five) => `${five.match}:${five.syllable}`;

function fivesOf(word: string | null): Five[] {
  if (!word) return [];
  const letters = [...word.normalize("NFC")];
  if (letters.length < WORD[0]) return [];
  return [
    { syllable: letters.slice(0, LENGTH).join(""), match: "starts" },
    { syllable: letters.slice(-LENGTH).join(""), match: "ends" },
  ];
}

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = items[i] as T;
    items[i] = items[j] as T;
    items[j] = a;
  }
  return items;
}
