import type { FedPrompt, FeedMatch, PromptAsk, Words } from "@wordbombio/sdk";
import { QUESTION_LANGUAGE, QUESTIONS } from "./questions.js";
import { LENGTH, POOL, QUESTION_EVERY, RESET_MS, STEPS_PER_TIER, TIERS } from "./tuning.js";

interface Climb {
  step: number;
  question: number;
  at: number;
}

export class Ladder {
  private readonly climbs = new Map<string, Climb>();
  private readonly pools = new Map<string, string[]>();
  private readonly loading = new Map<string, Promise<string[]>>();

  constructor(private readonly words: Words) {}

  async next(ask: PromptAsk): Promise<FedPrompt[]> {
    const climb = this.climb(ask.room);
    const languages = ask.languages;
    const out: FedPrompt[] = [];
    for (let i = 0; i < ask.count; i++) {
      climb.step++;
      if (climb.step % QUESTION_EVERY === 0 && languages.includes(QUESTION_LANGUAGE)) {
        const q = QUESTIONS[climb.question++ % QUESTIONS.length];
        if (q) out.push({ question: q.question, answers: q.answers, language: QUESTION_LANGUAGE });
        continue;
      }
      const tierAt = Math.min(Math.floor(climb.step / STEPS_PER_TIER), TIERS.length - 1);
      const tier = TIERS[tierAt];
      if (!tier) continue;
      const match = tier.matches[climb.step % tier.matches.length] ?? "contains";
      const language = languages.length ? languages[i % languages.length] : undefined;
      const syllable = await this.syllable(language, match, tierAt);
      if (syllable) out.push(language ? { syllable, match, language } : { syllable, match });
    }
    return out;
  }

  level(room: string): number {
    const climb = this.climbs.get(room);
    return climb ? Math.min(Math.floor(climb.step / STEPS_PER_TIER), TIERS.length - 1) + 1 : 1;
  }

  private climb(room: string): Climb {
    const now = Date.now();
    for (const [key, old] of this.climbs) if (now - old.at > RESET_MS) this.climbs.delete(key);
    let climb = this.climbs.get(room);
    if (!climb) {
      climb = { step: 0, question: Math.floor(Math.random() * QUESTIONS.length), at: now };
      this.climbs.set(room, climb);
    }
    climb.at = now;
    return climb;
  }

  private async syllable(language: string | undefined, match: FeedMatch, tierAt: number): Promise<string | null> {
    const key = `${language ?? ""}|${match}|${tierAt}`;
    let pool = this.pools.get(key);
    if (!pool?.length) {
      pool = await this.fill(key, language, match, tierAt);
      this.pools.set(key, pool);
    }
    return pool.pop() ?? null;
  }

  private fill(key: string, language: string | undefined, match: FeedMatch, tierAt: number): Promise<string[]> {
    const known = this.loading.get(key);
    if (known) return known;
    const tier = TIERS[tierAt];
    const loading = (tier ? this.words.syllables({ language, kind: match, count: tier.words, n: POOL, length: LENGTH }) : Promise.resolve([]))
      .then((rolls) => shuffle(rolls.map((r) => r.syllable)))
      .catch((e: unknown) => {
        console.error(`[ladder] no ${match} syllables for ${language ?? "the default language"}:`, e instanceof Error ? e.message : e);
        return [];
      })
      .finally(() => this.loading.delete(key));
    this.loading.set(key, loading);
    return loading;
  }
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
