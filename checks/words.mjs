/* ==========================================================================
   Checks the real "emotion in the words" model in a browser
   Run: node words.mjs firefox    (or chromium, or webkit)

   Needs the internet, and downloads about 125 MB. It uses made-up sentences,
   never anything a participant said.
   ========================================================================== */

import { check, serveSite, openBrowser } from "./tools.mjs";

const site = await serveSite();
const browser = await openBrowser(site, { allow: /fonts\.|jsdelivr\.net|huggingface\.co|hf\.co|^blob:/ });
const page = await browser.newPage();
await browser.signIn(page);
await page.goto(site.url + "voice-sample/");

// Each text and the emotion that should come first
for (const [expected, text] of [
  ["happiness", "Yesterday was wonderful. My daughter came to visit and we laughed all afternoon. I love her so much."],
  ["sadness", "I felt so sad yesterday. I miss my brother and I cried in the evening. It was a lonely day."],
  ["anger", "My neighbor makes me furious. He is so rude and I hate how he treats people. I was so angry."],
  ["fear", "I was terrified. I heard a noise in the dark and I was scared someone was there. I am so nervous now."],
  ["neutral", "I got up at seven. I drove to the store and bought bread. Then I went to work until five."]
]) {
  const shares = (await page.evaluate((words) => ACTVoice.readWords(words), text)).affect;
  const order = Object.keys(shares).sort((a, b) => shares[b] - shares[a]);
  const total = Object.values(shares).reduce((sum, share) => sum + share, 0);
  console.log("      " + expected + ": " + order.map((name) => name + " " + Math.round(shares[name] * 100)).join(", "));
  check(expected + " words are read as " + expected, order[0] === expected && Math.abs(total - 1) < 0.001, shares);
}
const few = await page.evaluate(() => ACTVoice.readWords("[BLANK_AUDIO] yes I did"));
check("too few words gives no result", few.affect === null, few);
await browser.finish();
