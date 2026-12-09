import { WordBomb } from "@wordbombio/sdk";
import { FiveLetters } from "./src/fives.js";
import { options } from "./src/options.js";

const bot = await WordBomb.connect();
const fives = new FiveLetters(bot.words);

bot.prompts(
  async (ask) => {
    const prompts = await fives.next(ask);
    console.log(`[fives] room ${ask.room} asked for ${ask.count} (${ask.languages.join(", ")}), sent ${prompts.length}`);
    return prompts;
  },
  { options },
);

bot.on("error", (e) => console.error("[fives]", e));
console.log(`[fives] ${bot.me.name} is ready to feed 5 letter prompts`);
