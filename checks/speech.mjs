/* ==========================================================================
   Checks the real speech model: Animal Naming, from sound to score
   Run: node speech.mjs voice.wav firefox    (or chromium, or webkit)

   voice.wav is any short recording of someone naming animals. None is included,
   because recordings do not belong in this public repository. Use a computer
   voice, never a participant. The first run downloads the model.
   ========================================================================== */

import path from "node:path";
import { check, serveSite, openBrowser, lastRecord } from "./tools.mjs";

const site = await serveSite({ files: { "/voice.wav": path.resolve(process.argv[2]) } });
const browser = await openBrowser(site, { voiceUrl: "/voice.wav", allow: /fonts\.|jsdelivr\.net|huggingface\.co|hf\.co/ });
const page = await browser.newPage();
await browser.signIn(page);
await page.goto(site.url + "animal-naming/");
const seconds = await page.evaluate(async () => (await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await (await fetch("/voice.wav")).arrayBuffer())).duration);
await page.click("#btn-mic");
await page.click("#btn-start");
await page.waitForSelector("#step-recording:not([hidden])");
await page.waitForTimeout(Math.min(58, seconds + 1) * 1000);
await page.click("#btn-stop");
const started = Date.now();
await page.waitForSelector("#score-result:not([hidden])", { timeout: 480000 });
const record = await lastRecord(page);
console.log("      heard: " + (record.transcript || record.automatic_transcript));
console.log("      score " + record.score + ", ready " + Math.round((Date.now() - started) / 1000) + " seconds after recording");
check("a recording becomes words and a score", record.score > 0, record);
await browser.finish();
