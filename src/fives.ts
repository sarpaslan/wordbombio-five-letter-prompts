import { WordBombError, type FedPrompt, type FeedMatch, type PromptAsk, type Words } from "@wordbombio/sdk";
import type { options } from "./options.js";

const LENGTH = 5;
const WORD: [number, number] = [LENGTH + 2, 14];
const POOL = 240;
const PICKS_PER_ASK = 8;
const RETRY_MS = 60_000;
const EDGES_PER_CONTAINS = 1 / 3;
const CONTAINS_TRIES = 3;
const COUNTED = 4;
const MIN_WORDS = 30;

interface Five {
  syllable: string;
  match: FeedMatch;
}

interface Pool {
  contains: Five[];
  edges: Five[];
  growing: Promise<void> | null;
  retryAt: number;
}

export class FiveLetters {
  private readonly pools = new Map<string, Pool>();

  constructor(private readonly words: Words) {}

  async next(ask: PromptAsk<typeof options>): Promise<FedPrompt[]> {
    const decks = await Promise.all(ask.languages.map((language) => this.deck(language, ask.options.edges)));
    const out: FedPrompt[] = [];
    for (let i = 0; out.length < ask.count && decks.some((deck) => deck.length); i++) {
      const five = decks[i % decks.length]?.pop();
      if (five) out.push(five);
    }
    return out;
  }

  private async deck(language: string, edges: boolean): Promise<FedPrompt[]> {
    let pool = this.pools.get(language);
    if (!pool) {
      pool = { contains: [], edges: [], growing: null, retryAt: 0 };
      this.pools.set(language, pool);
    }
    if (sizeOf(pool) < POOL && Date.now() >= pool.retryAt) pool.growing ??= this.grow(pool, language);
    if (!sizeOf(pool)) await pool.growing;
    return shuffle([...pool.contains, ...(edges ? pool.edges : [])]).map((five) => ({ ...five, language }));
  }

  private async grow(pool: Pool, language: string): Promise<void> {
    try {
      const picked = await Promise.all(Array.from({ length: PICKS_PER_ASK }, () => this.pick(language)));
      const words = picked.flatMap((word) => {
        const letters = word ? [...word.normalize("NFC")] : [];
        return letters.length >= WORD[0] ? [letters] : [];
      });
      const inner = await Promise.all(words.map((letters) => this.inside(letters, language)));
      const seen = new Set([...pool.contains, ...pool.edges].map(idOf));
      const add = (list: Five[], five: Five | null) => {
        if (!five || sizeOf(pool) >= POOL || seen.has(idOf(five))) return;
        seen.add(idOf(five));
        list.push(five);
      };
      words.forEach((letters, i) => {
        add(pool.contains, inner[i] ?? null);
        if (pool.edges.length < pool.contains.length * EDGES_PER_CONTAINS) add(pool.edges, edgeOf(letters));
      });
      if (!sizeOf(pool)) pool.retryAt = Date.now() + RETRY_MS;
    } catch (e) {
      console.error(`[fives] no words for ${language}:`, e instanceof Error ? e.message : e);
      const spent = e instanceof WordBombError && e.code === "QUOTA_SPENT";
      pool.retryAt = Date.now() + (spent ? (e.retryAfterMs ?? RETRY_MS) : RETRY_MS);
    } finally {
      pool.growing = null;
    }
  }

  private async pick(language: string): Promise<string | null> {
    return (await this.words.pick({ language, length: WORD, common: true, plain: true })) ?? (await this.words.pick({ language, length: WORD, plain: true }));
  }

  private async inside(letters: string[], language: string): Promise<Five | null> {
    const starts = shuffle(Array.from({ length: letters.length - LENGTH - 1 }, (_, i) => i + 1)).slice(0, CONTAINS_TRIES);
    for (const start of starts) {
      const chunk = letters.slice(start, start + LENGTH);
      if (await this.common(chunk, language)) return { syllable: chunk.join(""), match: "contains" };
    }
    return null;
  }

  private async common(chunk: string[], language: string): Promise<boolean> {
    const parts = chunk.length <= COUNTED ? [chunk] : [chunk.slice(0, COUNTED), chunk.slice(-COUNTED)];
    const counts = await Promise.all(parts.map((part) => this.words.count(part.join(""), { language })));
    return Math.min(...counts) >= MIN_WORDS;
  }
}

const idOf = (five: Five) => `${five.match}:${five.syllable}`;

const sizeOf = (pool: Pool) => pool.contains.length + pool.edges.length;

function edgeOf(letters: string[]): Five {
  return Math.random() < 0.5 ? { syllable: letters.slice(0, LENGTH).join(""), match: "starts" } : { syllable: letters.slice(-LENGTH).join(""), match: "ends" };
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
