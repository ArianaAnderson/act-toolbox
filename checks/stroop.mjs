/* ==========================================================================
   Checks the Stroop test at full speed settings, by keyboard and by touch
   Run: node stroop.mjs firefox    (or chromium, or webkit)
   ========================================================================== */

import { check, serveSite, openBrowser, lastRecord, fits } from "./tools.mjs";

// Only the waits between words are shortened. The answer limit is shorter too,
// so words left unanswered do not take three seconds each.
const site = await serveSite({ edits: [
  ["stroop.js", "GAP = 500", "GAP = 20"], ["stroop.js", "FEEDBACK_TIME = 900", "FEEDBACK_TIME = 10"],
  ["stroop.js", "LONGEST_WAIT = 3000", "LONGEST_WAIT = 700"]
] });
const browser = await openBrowser(site);

// Answers every word. style: "right", "word" (reads the word), or "none".
// Correct answers take longer when the word and ink differ, like a person.
async function play(page, style, touch) {
  await page.evaluate(([how, tap]) => {
    const colors = ["red", "green", "blue"];
    let last = "";
    clearInterval(window.player);
    window.player = setInterval(() => {
      const box = document.getElementById("word");
      const place = document.getElementById("count").textContent + document.getElementById("run-title").textContent;
      if (!box.textContent || place === last) return;
      last = place;
      const ink = box.className.match(/ink-(\w+)/)[1];
      const word = box.textContent.toLowerCase();
      const color = how === "right" ? ink : word;
      if (how === "none") return;
      setTimeout(() => {
        if (tap) document.querySelector(`[data-color=${color}]`).dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        else document.dispatchEvent(new KeyboardEvent("keydown", { key: String(colors.indexOf(color) + 1), bubbles: true }));
      }, word === ink ? 230 : 330);
    }, 4);
  }, [style, touch]);
}

for (const [width, style, touch] of [[1200, "right", false], [375, "word", true], [1200, "none", false]]) {
  const page = await browser.newPage(width);
  await browser.signIn(page);
  await page.goto(site.url + "stroop/");
  check(width + ": instructions fit", await fits(page));
  await play(page, style, touch);
  await page.click("#btn-practice");
  await page.waitForSelector("#step-between:not([hidden])", { timeout: 60000 });
  check("practice is not stored", await page.evaluate(() => ACT.getRecords().length) === 0);
  await page.click("#btn-test");
  check(width + ": test screen fits", await fits(page));
  await page.waitForSelector("#step-done:not([hidden])", { timeout: 90000 });
  const r = await lastRecord(page);
  const items = r.trials.split("; ").map((text) => text.split("=")[0]);
  check("60 words, half matching, none twice in a row", items.length === 60 && items.filter((item) => item.split("/")[0] === item.split("/")[1]).length === 30 && items.every((item, i) => item !== items[i - 1]), r.trials);
  if (style === "right") check("all correct, slower when they differ", r.score === 100 && r.stroop_effect_ms > 50 && r.stroop_effect_ms < 200 && r.stroop_read_word === 0, r);
  if (style === "word") check("reading the word scores 50% and is counted", r.score === 50 && r.stroop_match_correct === 30 && r.stroop_differ_correct === 0 && r.stroop_read_word === 30 && r.stroop_effect_ms === "", r);
  if (style === "none") check("no answers score 0", r.score === 0 && r.no_answer === 60 && r.stroop_effect_ms === "", r);
}
await browser.finish();
