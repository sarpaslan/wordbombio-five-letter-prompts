import type { FeedMatch, WordRange } from "@wordbombio/sdk";

export interface Tier {
  words: WordRange;
  matches: readonly FeedMatch[];
}

export const TIERS: readonly Tier[] = [
  { words: [3000, 0], matches: ["contains"] },
  { words: [1200, 3000], matches: ["contains"] },
  { words: [500, 1200], matches: ["contains", "contains", "starts"] },
  { words: [200, 500], matches: ["contains", "starts"] },
  { words: [80, 200], matches: ["contains", "starts", "ends"] },
  { words: [30, 80], matches: ["contains", "ends"] },
  { words: [10, 30], matches: ["contains"] },
];

export const STEPS_PER_TIER = 12;
export const QUESTION_EVERY = 7;
export const RESET_MS = 3 * 60_000;
export const POOL = 32;
export const LENGTH: WordRange = [2, 4];
