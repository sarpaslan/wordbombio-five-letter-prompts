import { WordBomb } from "@wordbombio/sdk";
import { Ladder } from "./src/ladder.js";

const bot = await WordBomb.connect();
const ladder = new Ladder(bot.words);

bot.prompts(async (ask) => {
  const prompts = await ladder.next(ask);
  console.log(`[ladder] room ${ask.room} asked for ${ask.count} (${ask.languages.join(", ")}), sent ${prompts.length} at level ${ladder.level(ask.room)}`);
  return prompts;
});

bot.on("error", (e) => console.error("[ladder]", e));
console.log(`[ladder] ${bot.me.name} is ready to feed prompts`);
