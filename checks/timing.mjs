/* ==========================================================================
   Measures how long people wait for a score after each spoken test
   Run: node timing.mjs voice.wav chromium
   To use the installed Chrome instead:
        ACT_CHROME=1 node timing.mjs voice.wav chromium

   voice.wav is 60 seconds of a computer voice, never a participant. Every test
   is taken from start to finish with the real speech model, and the clock runs
   from the last page appearing to the score. Each answer lasts as many seconds
   as TESTS says, so real waits depend on how long people talk, and on their
   computer. Tests that use only keys or buttons score at once, so they are not
   here. The downloads are timed separately, because they happen once.
   ========================================================================== */

import path from "node:path";
import { check, serveSite, openBrowser, lastRecord } from "./tools.mjs";

// [name, page, seconds of talking in each part]
const TESTS = [
  ["Animal Naming", "animal-naming/", [60]],
  ["FAS", "verbal-fluency/", [60, 60, 60]],
  ["Word List, part 1", "word-list/", [15, 15, 15, 15, 15, 15, 15]],
  ["Story Recall", "spoken-tasks/?task=story-recall", [30]],
  ["Story Recall, later", "spoken-tasks/?task=story-later", [30]],
  ["Oral Trail Making", "spoken-tasks/?task=oral-trails", [10, 30]],
  ["Action Fluency", "spoken-tasks/?task=action-fluency", [60]],
  ["Reading Aloud", "spoken-tasks/?task=reading", [45]],
  ["Talk About Art", "spoken-tasks/?task=art-talk", [40]],
  ["Hearing Check", "spoken-tasks/?task=hearing-check", [4, 4, 4, 4]],
  ["Voice Sample", "voice-sample/", [60]]
];

const site = await serveSite({
  files: { "/voice.wav": path.resolve(process.argv[2]) },
  // Story Recall's second part normally waits 20 minutes. Spoken instructions are skipped.
  edits: [["config.js", "storyDelayMinutes: 20", "storyDelayMinutes: 0"], ["voice.js", "", ";ACTVoice.speak = async () => {};"]]
});
const browser = await openBrowser(site, { voiceUrl: "/voice.wav", allow: /fonts\.|jsdelivr\.net|huggingface\.co|hf\.co/ });
const page = await browser.newPage();
await browser.signIn(page);

// Download the models first, so the tests below time only the listening
await page.goto(site.url + "voice-sample/");
let began = Date.now();
await page.evaluate(async () => {
  const quiet = new Float32Array(16000 * 2).map(() => Math.random() / 100);
  await ACTVoice.transcribe(quiet, () => {});
  await ACTVoice.transcribe(quiet, () => {}, ACT_CONFIG.smallSpeechModel);
});
console.log("      speech models ready after " + Math.round((Date.now() - began) / 1000) + " seconds, once in each browser");

for (const [name, address, parts] of TESTS) {
  await page.goto(site.url + address);
  await page.click("#btn-mic");
  await page.click("#btn-start");
  for (const seconds of parts) {
    // Pages with several parts have a button that starts each one
    const next = page.locator("#btn-part:visible, #btn-letter:visible, #btn-trial:visible");
    await page.locator("#btn-part:visible, #btn-letter:visible, #btn-trial:visible, #step-recording:not([hidden])").first().waitFor();
    if (await next.count()) await next.first().click();
    await page.waitForSelector("#step-recording:not([hidden])");
    // One second early, because some parts end by themselves
    await page.waitForTimeout((seconds - 1) * 1000);
    await page.locator("#btn-stop").click({ timeout: 2000 }).catch(() => {});
    // The recording screen stays up for a moment while the sound is prepared
    await page.waitForSelector("#step-recording", { state: "hidden" });
  }
  await page.waitForSelector("#step-done:not([hidden])");
  began = Date.now();
  await page.waitForTimeout(300);
  const promised = await page.locator("#score-status").textContent();
  await page.waitForFunction(() => !document.body.dataset.scoring, null, { timeout: 900000 });
  const waited = Math.round((Date.now() - began) / 1000);
  // Some pages score one part, then the next, with a moment in between
  await page.waitForTimeout(1500);
  const record = await lastRecord(page);
  const scored = record.score !== undefined || record.voice_pitch_hz !== undefined;
  check(name + ": " + waited + " seconds", scored && !await page.evaluate(() => document.body.dataset.scoring), record);
  console.log("      told: " + promised);
}
await browser.finish();
