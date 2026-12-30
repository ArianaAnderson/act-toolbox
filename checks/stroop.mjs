/* ==========================================================================
   Checks the Stroop test: timing, scoring, and the whole test aloud
   Run: node stroop.mjs firefox             (or chromium, or webkit)
        node stroop.mjs voices chromium     with the real speech model
        ACT_LIVE=1 node stroop.mjs voices chromium     on the public website

   The first way uses tones, one pitch for each color, and a stand-in for the
   speech model that knows the pitches. It checks everything except the model.
   The second way needs a folder of computer voices, such as Samantha-red.wav,
   with 16,000 samples a second. Never use a participant's recording.
   ========================================================================== */

import fs from "node:fs";
import path from "node:path";
import { check, serveSite, openBrowser, lastRecord, fits } from "./tools.mjs";

const folder = process.argv.length > 3 ? path.resolve(process.argv[2]) : "";
const names = folder ? [...new Set(fs.readdirSync(folder).filter((name) => /-red\.wav$/.test(name)).map((name) => name.split("-")[0]))] : ["tones"];
// ACT_LIVE=1 takes the test on the public website, as TEST01, and SAVES to the
// study's Google Sheet. Only for voices.
const LIVE = folder && process.env.ACT_LIVE ? "https://arianaanderson.github.io/act-toolbox/" : "";

const TONES = { red: 300, green: 500, blue: 700, purple: 900 };
// Hears the tones: counts waves in each run of sound
const FAKE_MODEL = `;ACTVoice.loadSpeechModel = () => {}; ACTVoice.transcribe = async (audio) => {
  const words = []; let crossings = 0, sound = 0, quiet = 0;
  for (let i = 1; i < audio.length; i += 1) {
    if (Math.abs(audio[i]) > 0.02) { quiet = 0; sound += 1; } else quiet += 1;
    if (audio[i - 1] < 0 !== audio[i] < 0 && quiet < 40) crossings += 1;
    if (quiet > 1600 || i === audio.length - 1) {
      if (sound > 1600) { const hz = crossings / 2 / 0.3; words.push(["red", "green", "blue", "purple"][Math.max(0, Math.min(3, Math.round((hz - 300) / 200)))]); }
      crossings = 0; sound = 0;
    }
  }
  return { text: words.join(" "), voice: { voice_pitch_hz: 120 } };
};`;
const site = LIVE ? { url: LIVE, close() {} } : await serveSite({ edits: [
  ...(folder ? [] : [["voice.js", "", FAKE_MODEL], ["stroop.js", "WORD_MS = 1500", "WORD_MS = 600"], ["stroop.js", "PACE_MS = 3000", "PACE_MS = 1400"]]),
  ["stroop.js", "wait(1000)", "wait(50)"]
] });
const browser = await openBrowser(site, { microphone: false, allow: LIVE ? /./ : folder ? /fonts\.|jsdelivr\.net|huggingface\.co|hf\.co/ : undefined });

// Gives the page a pretend person who watches the screen and answers. how:
//   right   names the ink, later when the word is another color
//   word    reads color words, and names the ink of animals
//   mixed   right, but silent on every fifth word and wrong on every seventh
//   silent  says nothing
async function pretendPerson(page, how, voice) {
  if (folder) await page.route("**/voices/*", (route) => route.fulfill({ path: path.join(folder, path.basename(new URL(route.request().url()).pathname)), contentType: "audio/wav" }));
  await page.addInitScript(([style, name, tones]) => {
    window.answers = [];
    if (!navigator.mediaDevices) Object.defineProperty(navigator, "mediaDevices", { value: {} });
    navigator.mediaDevices.getUserMedia = async () => {
      const audio = new AudioContext();
      const output = audio.createMediaStreamDestination();
      // A quiet hiss, like a room
      const hiss = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
      hiss.getChannelData(0).forEach((_, i, all) => { all[i] = (Math.random() - 0.5) * 0.002; });
      const room = audio.createBufferSource();
      room.buffer = hiss; room.loop = true; room.connect(output); room.start();
      const sounds = {};
      for (const color of Object.keys(tones)) {
        if (name === "tones") {
          sounds[color] = audio.createBuffer(1, audio.sampleRate * 0.3, audio.sampleRate);
          sounds[color].getChannelData(0).forEach((_, i, all) => { all[i] = 0.3 * Math.sin(2 * Math.PI * tones[color] * i / audio.sampleRate); });
        } else sounds[color] = await audio.decodeAudioData(await (await fetch("/voices/" + name + "-" + color + ".wav")).arrayBuffer());
      }
      await audio.resume();
      let count = 0;
      new MutationObserver(() => {
        const box = document.getElementById("word");
        const ink = (box.className.match(/ink-(\w+)/) || [])[1];
        if (!ink || !box.textContent || box.dataset.seen === box.textContent + ink) return;
        box.dataset.seen = box.textContent + ink;
        const word = box.textContent.toLowerCase();
        const delay = word === ink ? 0.5 : tones[word] ? 0.7 : 0.6;
        if (!/^Practice/.test(document.getElementById("run-title").textContent)) count += 1;
        let say = style === "word" && tones[word] ? word : ink;
        if (style === "mixed" && count % 7 === 0) say = ink === "red" ? "blue" : "red";
        if (style === "silent" || (style === "mixed" && count % 5 === 0)) say = "";
        window.answers.push({ say: say, delay: delay });
        if (!say) return;
        const source = audio.createBufferSource();
        source.buffer = sounds[say]; source.connect(output);
        source.start(audio.currentTime + delay);
      }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
      return output.stream;
    };
  }, [how, voice, TONES]);
}

/* ---- Scoring rules, without a recording ---------------------------------- */
let page = await browser.newPage();
await browser.signIn(page);
await page.goto(site.url + "stroop/");
let r = await page.evaluate(() => {
  const items = [["red", "red", "match"], ["dog", "red", "neutral"], ["blue", "red", "differ"], ["green", "blue", "differ"], ["red", "green", "differ"]].map(([word, ink, kind]) => ({ word, ink, kind }));
  return StroopScoring.score(items, ["red", "red", "red", "green", null], [500, 600, 750, 640, null]);
});
check("score, effect, and mistakes", r.score === 60 && r.stroop_effect_ms === 250 && r.stroop_interference_ms === 150 && r.stroop_facilitation_ms === 100 && r.stroop_read_word === 1 && r.no_answer === 1, r);

// The WebKit used for these checks has no recorder, so its check ends here
if (!await page.evaluate(() => Boolean(window.MediaRecorder))) {
  console.log("      this browser cannot record, so the whole test was not taken");
  await browser.finish();
}

/* ---- The whole test ------------------------------------------------------- */
const runs = folder ? names.map((name) => [1200, "right", name]).concat([[1200, "mixed", names[0]]]) : [[1200, "right", "tones"], [375, "word", "tones"], [1200, "mixed", "tones"], [1200, "silent", "tones"]];
async function takeTest([width, how, voice]) {
  const tab = await browser.newPage(width);
  await pretendPerson(tab, how, voice);
  await browser.signIn(tab);
  await tab.goto(site.url + "stroop/");
  const label = voice + ", " + how + ": ";
  check(label + "instructions fit", await fits(tab));
  await tab.click("#btn-mic");
  await tab.click("#btn-practice");
  await tab.waitForSelector("#step-run:not([hidden])");
  check(label + "test screen fits", await fits(tab));
  await tab.waitForSelector("#step-between:not([hidden])", { timeout: 60000 });
  check(label + "practice is not stored", await tab.evaluate(() => ACT.getRecords().length) === 0);
  // Forget the last practice word, in case the first test word is the same
  await tab.evaluate(() => { window.answers = []; delete document.getElementById("word").dataset.seen; });
  await tab.click("#btn-test");
  await tab.waitForSelector("#step-done:not([hidden])", { timeout: 260000 });
  const began = Date.now();
  await tab.waitForTimeout(300);
  await tab.waitForFunction(() => !document.body.dataset.scoring, null, { timeout: 900000 });
  console.log("      " + label + "scored after " + Math.round((Date.now() - began) / 1000) + " seconds");
  const record = await lastRecord(tab);
  const given = await tab.evaluate(() => window.answers);
  check(label + "the pretend person saw every word", given.length === 64, given.length);
  const items = record.trials.split("; ").map((text) => text.match(/^(\w+)\/(\w+)=(\w+) ?(.*)$/).slice(1));
  const heardRight = items.filter((item, i) => item[2] === (given[i].say || "none")).length;
  const late = items.map((item, i) => Number(item[3]) - given[i].delay * 1000).filter((value, i) => given[i].say && items[i][3]);
  late.sort((a, b) => a - b);
  console.log("      " + label + heardRight + " of 64 answers heard correctly. Onset minus true start: " + [late[0], late[Math.floor(late.length / 2)], late.at(-1)].map(Math.round).join(", ") + " ms (lowest, middle, highest)");
  check(label + "64 words, 24 matching, 16 animals, no ink twice in a row", items.length === 64 && items.filter((item) => item[0] === item[1]).length === 24 && items.filter((item) => !TONES[item[0]]).length === 16 && items.every((item, i) => !i || item[1] !== items[i - 1][1]), record.trials);
  check(label + "answers heard", heardRight >= (folder ? 61 : 64), record.trials + " | " + record.automatic_transcript);
  console.log("      " + label + ["stroop_match_ms", "stroop_neutral_ms", "stroop_differ_ms", "stroop_effect_ms"].map((name) => name + " " + record[name]).join(", "));
  if (LIVE) {
    await tab.waitForFunction(() => /study database/.test(document.querySelector("[data-save-status]").textContent), null, { timeout: 60000 }).catch(() => {});
    console.log("      " + label + record.record_id + ". " + await tab.textContent("[data-save-status]"));
  }
  if (how === "right") check(label + "100% and a 200 ms effect", record.score >= (folder ? 95 : 100) && Math.abs(record.stroop_effect_ms - 200) <= 40, { ...record, trials: "" });
  if (how === "word") check(label + "reading the word is counted", record.score === 63 && record.stroop_read_word === 24 && record.stroop_effect_ms === "", { ...record, trials: "" });
  if (how === "silent") check(label + "silence scores 0", record.score === 0 && record.no_answer === 64, { ...record, trials: "" });
  check(label + "score is shown", await tab.isVisible("#score-number") && (await tab.textContent("#score-number")) === record.score + "%" && await fits(tab));
  if (process.env.ACT_PICTURES) await tab.screenshot({ path: process.env.ACT_PICTURES + "/stroop-" + how + ".png", fullPage: true });
  await tab.context().close();
}
// Voices go one at a time, because several speech models at once slow the computer
if (folder) for (const run of runs) await takeTest(run);
else {
  // Two at a time. More would slow the words themselves.
  await Promise.all(runs.slice(0, 2).map(takeTest));
  await Promise.all(runs.slice(2).map(takeTest));
}
await browser.finish();
