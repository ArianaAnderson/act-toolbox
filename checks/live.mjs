/* ==========================================================================
   Takes every test on the PUBLIC website and times the scoring
   Run: node live.mjs voice.wav chromium
        ACT_ONLY=spoken node live.mjs voice.wav chromium    spoken tests only

   WARNING: unlike the other checks, this SAVES about 45 rows in the study's
   Google Sheet, as participant TEST01. Use it after an update, to confirm that
   scores really arrive. Leave TEST01 out of every analysis.

   voice.wav is 60 seconds of a computer voice, never a participant. Stroop is
   taken by stroop.mjs with ACT_LIVE=1, because it needs a voice that answers.
   ========================================================================== */

import fs from "node:fs";
import { check, openBrowser, lastRecord } from "./tools.mjs";

const site = { url: "https://arianaanderson.github.io/act-toolbox/", close() {} };
const spokenOnly = process.env.ACT_ONLY === "spoken";
const browser = await openBrowser(site, { voiceUrl: "/voice.wav", allow: /./ });
const page = await browser.newPage();

// The voice file comes from this computer. The two 20-minute waits are skipped,
// and spoken instructions finish at once.
await page.route("**/voice.wav", (route) => route.fulfill({ body: fs.readFileSync(process.argv[2]), contentType: "audio/wav" }));
await page.route("**/assets/config.js", async (route) => {
  const response = await route.fetch();
  const body = (await response.text()).replace("wordListDelayMinutes: 20", "wordListDelayMinutes: 0").replace("storyDelayMinutes: 20", "storyDelayMinutes: 0");
  await route.fulfill({ response, body });
});
await page.addInitScript(() => {
  if (window.speechSynthesis) window.speechSynthesis.speak = (speech) => setTimeout(() => speech.onend && speech.onend(new Event("end")), 5);
});
await browser.signIn(page);

// Wait for the last page, the score, and the message that it was saved
async function finish(name) {
  await page.waitForSelector("#step-done:not([hidden])", { timeout: 400000 });
  const began = Date.now();
  await page.waitForTimeout(300);
  await page.waitForFunction(() => !document.body.dataset.scoring, null, { timeout: 900000 });
  const waited = Math.round((Date.now() - began) / 1000);
  const saved = await page.waitForFunction(() => /study database/.test(document.querySelector("[data-save-status]").textContent), null, { timeout: 60000 }).then(() => true, () => false);
  const record = await lastRecord(page);
  check(name + ": scored in " + waited + " seconds, " + (saved ? "saved" : "NOT saved") + ", score " + (record.score ?? "none") + ", " + record.record_id, saved);
}

// Take one test. A problem in one does not stop the rest.
async function take(name, address, steps) {
  try {
    await page.goto(site.url + address);
    await steps();
    await finish(name);
  } catch (error) {
    check(name, false, error.message.split("\n")[0]);
  }
}

/* ---- Tests without a microphone ------------------------------------------- */

if (!spokenOnly) {
  await page.goto(site.url + "tests/");
  const forms = await page.evaluate(() => Array.from(document.querySelectorAll('a[href*="form="]')).map((link) => new URL(link.href).searchParams.get("form")));
  for (const form of forms) {
    await take(form, "questionnaires/?form=" + form, async () => {
      if (await page.locator("#rater").count()) await page.fill("#rater", "R1");
      const groups = page.locator("fieldset");
      for (let i = 0; i < await groups.count(); i += 1) {
        const group = groups.nth(i);
        if (!await group.isVisible()) continue;
        const number = group.locator("input[type=number]");
        if (await number.count()) await number.fill("2"); else await group.locator("input").nth(1).check();
      }
      await page.click("#btn-finish");
    });
  }

  await take("Digit Span", "digit-span/", async () => {
    await page.click("#btn-sound");
    await page.click("#btn-start");
    for (let i = 0; i < 4; i += 1) {
      await page.waitForSelector("#step-answer:not([hidden])", { timeout: 40000 });
      await page.click("#btn-forgot");
      await page.waitForTimeout(150);
    }
  });

  for (const task of ["go-no-go", "n-back"]) {
    await take(task, "attention/?task=" + task, async () => {
      await page.click("#btn-practice");
      await page.waitForSelector("#step-between:not([hidden])", { timeout: 120000 });
      await page.click("#btn-test");
    });
  }

  // Both parts. The same key is pressed over and over, so most answers in part 2
  // are wrong. That is fine here: this only checks that a score is stored.
  await take("Reaction Time", "reaction-time/", async () => {
    for (const key of [" ", "z"]) {
      await page.waitForSelector("#btn-practice:visible:enabled");
      const timer = setInterval(() => page.keyboard.press(key).catch(() => {}), 400);
      await page.click("#btn-practice");
      await page.waitForSelector("#step-between:not([hidden])", { timeout: 120000 });
      await page.click("#btn-test");
      await page.waitForFunction(() => document.getElementById("step-run").hidden, null, { timeout: 400000 });
      clearInterval(timer);
    }
  });

  await take("CAPS-5", "caps-5/", async () => {
    const pick = (name, value) => page.check(`[name="${name}"][value="${value}"]`);
    await page.fill("#rater", "R1");
    await pick("item-a", "yes");
    for (let i = 1; i <= 20; i += 1) await pick("item-" + i, 0);
    await pick("item-21", "no");
    await pick("item-22", "yes");
    await page.fill("#duration-months", "3");
    for (const i of [23, 24, 25, 26, 27, 29, 30]) await pick("item-" + i, 0);
    await page.click("#btn-finish");
  });
}

/* ---- Spoken tests: [name, page, seconds of talking in each part] ----------- */

for (const [name, address, parts] of [
  ["Animal Naming", "animal-naming/", [60]], ["FAS", "verbal-fluency/", [60, 60, 60]],
  ["Word List, part 1", "word-list/", [15, 15, 15, 15, 15, 15, 15]], ["Word List, part 2", "word-list/", [15]],
  ["Story Recall", "spoken-tasks/?task=story-recall", [30]], ["Story Recall, later", "spoken-tasks/?task=story-later", [30]],
  ["Oral Trail Making", "spoken-tasks/?task=oral-trails", [10, 30]], ["Action Fluency", "spoken-tasks/?task=action-fluency", [60]],
  ["Reading Aloud", "spoken-tasks/?task=reading", [45]], ["Hearing Check", "spoken-tasks/?task=hearing-check", [4, 4, 4, 4]],
  ["Talk About Art", "spoken-tasks/?task=art-talk", [40]],
  ["Voice Sample", "voice-sample/", [60]]
]) {
  await take(name, address, async () => {
    await page.click("#btn-mic");
    await page.click("#btn-start");
    for (const seconds of parts) {
      // Pages with several parts have a button that starts each one
      await page.locator("#btn-part:visible, #btn-letter:visible, #btn-trial:visible, #step-recording:not([hidden])").first().waitFor({ timeout: 60000 });
      const next = page.locator("#btn-part:visible, #btn-letter:visible, #btn-trial:visible");
      if (await next.count()) await next.first().click();
      await page.waitForSelector("#step-recording:not([hidden])", { timeout: 60000 });
      await page.waitForTimeout((seconds - 1) * 1000);
      await page.locator("#btn-stop").click({ timeout: 2000 }).catch(() => {});
      await page.waitForSelector("#step-recording", { state: "hidden" });
    }
    if (name === "Word List, part 2") {
      await page.waitForSelector("#step-recognition:not([hidden])");
      for (let i = 0; i < 45; i += 1) await page.click(i % 3 ? "#btn-no" : "#btn-yes");
    }
  });
}
await browser.finish();
