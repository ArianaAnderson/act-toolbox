/* ==========================================================================
   Checks the spoken and key-press tests from start to finish
   Run: node spoken.mjs firefox    (or chromium, or webkit)

   Waits are shortened, and the speech model is replaced with a fixed
   transcript, so this checks the pages and scoring. speech.mjs checks the real
   speech model.
   ========================================================================== */

import { check, serveSite, openBrowser, lastRecord } from "./tools.mjs";

// What the "speech model" hears in each part of each test
const LIST_1 = "drum curtain bell coffee";
const LIST_2 = "pipe wall alarm sugar student";
const HEARD = {
  now: "Maria had a bakery truck. A brown dog, blue collar.", later: "A brown dog and a truck",
  A: Array.from({ length: 25 }, (_, i) => i + 1).join(", "), B: "1A 2B 3C 4D 5E 6F 7G 8H 9I 10J 11K 12L 13",
  actions: "run running eat table sleep",
  passage: "The north wind and the sun had a quarrel",
  turn1: "garden 7", turn2: "paper window", turn3: "yellow", turn4: "table music"
};

const site = await serveSite({
  edits: [
    // Speak instantly, remembering what was said, and skip the model download
    ["voice.js", "", ";window.said = []; ACTVoice.speak = async (text) => { said.push(text); }; ACTVoice.loadSpeechModel = () => {};" +
      // Emotion in the words: happy if a word says so, and null for very few words
      " window.readings = []; ACTVoice.readWords = async (text) => { readings.push(text); if (window.failWords) throw new Error(); const happy = /happy/.test(text) ? 0.7 : 0.1; return { affect: text.split(' ').length < 5 ? null : { happiness: happy, sadness: 0.05, anger: 0.05, fear: 0.05, disgust: 0.05, surprise: 0.05, neutral: 0.75 - happy } }; };"],
    ["review.js", "", `;(() => { const create = ACTReview.create; ACTReview.create = (options) => {
      const view = create(options); const add = view.add;
      view.add = (part) => { ACTVoice.transcribe = async () => ({ text: (${JSON.stringify(HEARD)})[part.key] || ${JSON.stringify(LIST_1 + " " + LIST_2)}, voice: { voice_pitch_hz: 120 } }); return add(part); };
      return view; }; })();`],
    ["digit-span.js", "DIGIT_INTERVAL = 1000", "DIGIT_INTERVAL = 1"],
    ["digit-span.js", "wait(500)", "wait(1)"],
    ["word-list.js", "WORD_INTERVAL = 1000", "WORD_INTERVAL = 1"],
    ["word-list.js", "wait(800)", "wait(1)"],
    ["fas.js", "await wait(1000)", "await wait(5)"],
    ["voice-sample.js", "await wait(1000)", "await wait(5)"],
    ["spoken-task.js", "await wait(1000)", "await wait(5)"],
    ["config.js", "wordListDelayMinutes: 20", "wordListDelayMinutes: 0"],
    ["config.js", "storyDelayMinutes: 20", "storyDelayMinutes: 0"],
    ["attention.js", "shown: 400, pace: 1500", "shown: 60, pace: 120"],
    ["attention.js", "shown: 600, pace: 2500", "shown: 60, pace: 120"],
    ["attention.js", "wait(1500)", "wait(20)"],
    ["attention.js", "TOO_FAST_MS = 100", "TOO_FAST_MS = 0"],
    ["attention.js", "trial = { shownAt", "window.current = item; trial = { shownAt"]
  ]
});
const browser = await openBrowser(site);
const page = await browser.newPage();

// The last page must show the score and say whether the results were saved
async function checkLastPage(name) {
  const shown = await page.locator("[data-score]").first().isVisible();
  const saved = await page.locator("[data-save-status]").first().isVisible();
  check(name + " shows its score and whether it was saved", shown && saved, { shown, saved });
}

/* ---- Digit Span ---------------------------------------------------------- */
// One mark per trial: 1 right, 0 "I can't remember", q stop. The order is two
// forward then two reverse at each length, leaving out a direction once ended.
for (const [marks, status, forward, reverse, trials] of [
  ["0000", "Complete", 0, 0, 4], ["10010000", "Complete", 1, 1, 8], ["11q", "Stopped early", 2, 0, 2]
]) {
  await browser.signIn(page);
  await page.goto(site.url + "digit-span/");
  await page.click("#btn-sound");
  await page.click("#btn-start");
  for (const mark of marks) {
    await page.waitForSelector("#step-answer:not([hidden])");
    if (mark === "q") { await page.click("#btn-quit"); break; }
    if (mark === "0") { await page.click("#btn-forgot"); } else {
      // The digits spoken since the last instruction
      const said = await page.evaluate(() => window.said);
      const start = said.findLastIndex((text) => text.startsWith("Memorize"));
      const digits = said.slice(start + 1);
      if (said[start].includes("reverse")) digits.reverse();
      for (const digit of digits) await page.click(`[data-digit="${digit}"]`);
      await page.click("#btn-submit");
    }
    await page.waitForTimeout(120);
  }
  await page.waitForSelector("#step-done:not([hidden])");
  const r = await lastRecord(page);
  await checkLastPage("Digit Span " + marks);
  check("Digit Span " + marks, r.status === status && r.score_forward === forward && r.score_reverse === reverse && r.trials_given === trials, r);
}

/* ---- Word List, both versions and both parts ----------------------------- */
// Records rounds until the page moves on from asking for them
async function recallRounds() {
  await page.click("#btn-mic");
  await page.click("#btn-start");
  do {
    await page.click("#btn-trial");
    await page.waitForSelector("#step-recording:not([hidden])");
    await page.waitForTimeout(200);
    await page.click("#btn-stop");
    await page.waitForFunction(() => ["step-trial", "step-done", "step-recognition"].some((id) => !document.getElementById(id).hidden));
  } while (await page.isVisible("#step-trial"));
}
for (const [visit, version, words] of [[1, 1, LIST_1], [2, 2, LIST_2]]) {
  await browser.signIn(page, "TEST01", visit);
  await page.goto(site.url + "word-list/");
  await recallRounds();
  let r = await lastRecord(page);
  const known = words.split(" ").length;
  await checkLastPage("Word List version " + version);
  check("Word List version " + version + " part 1", r.word_list_version == version && r.score === known * 5, r);
  await page.goto(site.url + "word-list/");
  await recallRounds();
  // The yes or no part: say yes only to the words above
  for (let i = 0; i < 45; i += 1) {
    const word = await page.textContent("#recognition-word");
    await page.click(words.split(" ").includes(word) ? "#btn-yes" : "#btn-no");
  }
  await page.waitForSelector("#step-done:not([hidden])");
  r = await lastRecord(page);
  check("Word List version " + version + " part 2", r.status === "Complete" && r.recall_a7 === known && r.recognition_hits === known && r.recognition_false_alarms === 0, r);
}

/* ---- FAS and Voice Sample ------------------------------------------------ */
await page.goto(site.url + "verbal-fluency/");
await page.click("#btn-mic");
await page.click("#btn-start");
for (let letter = 0; letter < 3; letter += 1) {
  await page.click("#btn-letter");
  await page.waitForSelector("#step-recording:not([hidden])");
  await page.waitForTimeout(200);
  await page.click("#btn-stop");
}
await page.waitForSelector("#step-done:not([hidden])");
await page.waitForTimeout(300);
let r = await lastRecord(page);
await checkLastPage("FAS");
check("FAS finishes with a score", r.test.startsWith("FAS") && Number.isInteger(r.score), r);
await page.goto(site.url + "voice-sample/");
await page.click("#btn-mic");
await page.click("#btn-start");
await page.waitForSelector("#step-recording:not([hidden])");
await page.waitForTimeout(300);
await page.click("#btn-stop");
await page.waitForSelector("#step-done:not([hidden])");
await page.waitForTimeout(300);
r = await lastRecord(page);
await checkLastPage("Voice Sample");
check("Voice Sample saves voice measures", r.voice_pitch_hz === 120, r);
check("Voice Sample stores emotion in the words", r.words_happiness_pct === 10 && r.words_neutral_pct === 65 && r.words_emotion_model.includes("go_emotions"), r);
check("Voice Sample shows emotion in the words", (await page.locator("#word-emotions tr").count()) === 7 && (await page.textContent("#word-emotions tr")).startsWith("Neutral"));
// A corrected transcript is read again, and too few words clears the old values
await page.click("details.staff:not(#limits) summary");
const correct = async (text) => { await page.fill("#review textarea", text); await page.click("#review button:text(\"Update score\")"); await page.waitForTimeout(150); return lastRecord(page); };
r = await correct("I was so happy to see my sister");
check("a corrected transcript changes the emotion in the words", r.words_happiness_pct === 70 && (await page.textContent("#word-emotions tr")).startsWith("Happiness"), r);
r = await correct("too short");
check("too few words gives no emotion result", r.words_happiness_pct === "" && r.words_emotion_model === "" && /too few/.test(await page.textContent("#words-status")), r);
await page.evaluate(() => { window.failWords = true; });
r = await correct("I was happy but the model did not load");
check("a failed download offers Try again", await page.isVisible("#btn-words") && r.words_happiness_pct === "" && r.voice_pitch_hz === 120, r);
await page.evaluate(() => { window.failWords = false; });
await page.click("#btn-words");
await page.waitForTimeout(150);
check("Try again works", (await lastRecord(page)).words_happiness_pct === 70 && !(await page.isVisible("#btn-words")));

/* ---- The spoken tasks --------------------------------------------- */
for (const [task, right] of [
  ["hearing-check", (x) => x.score > 0], ["story-recall", (x) => x.score > 0], ["story-later", (x) => x.score > 0],
  ["oral-trails", (x) => x.status === "Complete" || x.status === "Stopped early"],
  ["action-fluency", (x) => x.score === 4], ["reading", (x) => x.test.length > 0],
  ["art-talk", (x) => x.score > 0]
]) {
  await page.goto(site.url + "spoken-tasks/?task=" + task);
  const before = await page.evaluate(() => ACT.getRecords().length);
  await page.click("#btn-mic");
  await page.click("#btn-start");
  do {
    await page.click("#btn-part");
    await page.waitForSelector("#step-recording:not([hidden])");
    await page.waitForTimeout(200);
    await page.click("#btn-stop");
    await page.waitForFunction(() => !document.getElementById("step-part").hidden || !document.getElementById("step-done").hidden);
  } while (await page.isVisible("#step-part"));
  await page.waitForTimeout(300);
  r = await lastRecord(page);
  await checkLastPage(task);
  check("spoken task " + task, await page.evaluate(() => ACT.getRecords().length) === before + 1 && right(r), r);
}

/* ---- Attention ----------------------------------------------------------- */
for (const task of ["go-no-go", "n-back"]) {
  await page.goto(site.url + "attention/?task=" + task);
  await page.click("#btn-practice");
  await page.waitForSelector("#step-between:not([hidden])", { timeout: 30000 });
  await page.click("#btn-test");
  // Answer every letter correctly, as soon as it appears
  await page.evaluate(() => {
    let last = null;
    setInterval(() => {
      if (window.current && window.current !== last) {
        last = window.current;
        if (last.press) document.dispatchEvent(new KeyboardEvent("keydown", { code: "Space", bubbles: true }));
      }
    }, 3);
  });
  await page.waitForSelector("#step-done:not([hidden])", { timeout: 60000 });
  r = await lastRecord(page);
  await checkLastPage(task);
  check(task + " finishes with a score", r.status === "Complete" && r.score !== undefined, { ...r, trials: "" });
  console.log("      " + task + " score " + r.score + " of " + r.score_max);
}
await browser.finish();
