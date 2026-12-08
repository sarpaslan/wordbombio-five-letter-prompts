import assert from "node:assert/strict";
import { test } from "node:test";
import { solves, WordBombError } from "@wordbombio/sdk";
import { createTestWords } from "@wordbombio/sdk/testing";
import { FiveLetters } from "../src/fives.js";

const WORDS: Record<string, string[]> = {
  "en-US": ["INTERNATIONAL", "BOOKKEEPER", "UMBRELLAS", "ADVENTURE", "TELEPHONE", "WONDERFUL"],
  "fr-FR": ["MAGNIFIQUE", "ORDINATEUR", "CHOCOLATIER", "ATMOSPHERE", "PAPILLONS", "BOULANGERIE"],
};

const ask = (count: number, languages: string[]) => ({ room: "TEST", count, languages });

test("feeds 5 letter prompts cut from picked words in every language the room plays, leaving out ones too few words contain", async () => {
  const picked = new Map<string, number>();
  const words = createTestWords({
    pick: ({ language }) => {
      const n = picked.get(language) ?? 0;
      picked.set(language, n + 1);
      return WORDS[language]?.[n % 6] ?? null;
    },
    count: (pattern) => (pattern.includes("N") ? 12 : 100),
  });
  const fives = new FiveLetters(words);
  const prompts = await fives.next(ask(6, ["en-US", "fr-FR"]));
  assert.equal(prompts.length, 6);
  assert.deepEqual(new Set(prompts.map((prompt) => prompt.language)), new Set(["en-US", "fr-FR"]));
  for (const prompt of prompts) {
    assert.ok("syllable" in prompt);
    assert.equal([...prompt.syllable].length, 5);
    assert.ok(WORDS[prompt.language ?? ""]?.some((word) => solves(word, prompt.syllable, prompt.match)));
  }
  const inside = (await fives.next(ask(100, ["en-US", "fr-FR"]))).flatMap((prompt) => ("syllable" in prompt && prompt.match === "contains" ? [prompt.syllable] : []));
  assert.ok(inside.length);
  assert.deepEqual(inside.filter((syllable) => syllable.includes("N")), []);
});

test("stops asking for words until the daily quota resets", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 0 });
  t.mock.method(console, "error", () => {});
  const words = createTestWords({
    pick: () => {
      throw new WordBombError("QUOTA_SPENT", "bot.words.pick: the application used today's pick quota", undefined, 3_600_000);
    },
  });
  const fives = new FiveLetters(words);
  const picks = () => words.calls.filter((call) => call.op === "pick").length;
  assert.deepEqual(await fives.next(ask(4, ["en-US"])), []);
  const spent = picks();
  t.mock.timers.tick(120_000);
  assert.deepEqual(await fives.next(ask(4, ["en-US"])), []);
  assert.equal(picks(), spent);
  t.mock.timers.tick(3_600_000);
  await fives.next(ask(4, ["en-US"]));
  assert.ok(picks() > spent);
});
