/* ==========================================================================
   Checks Reaction Time from start to score, with known answers
   Run: node reaction-time.mjs firefox     (or chromium, or webkit)
   ========================================================================== */

import { check, serveSite, openBrowser, lastRecord, fits } from "./tools.mjs";

// The random waits are shortened, so the check does not take five minutes.
const site = await serveSite({ edits: [
  ["reaction-time.js", "MIN_GAP_MS = 1000", "MIN_GAP_MS = 20"], ["reaction-time.js", "MAX_GAP_MS = 3000", "MAX_GAP_MS = 40"],
  ["reaction-time.js", "LIMIT_MS = 5000", "LIMIT_MS = 600"]
] });
const browser = await openBrowser(site);

// Take the test. plan(part, trial) says what to do at each cross: "right",
// "wrong", or "none". The answer comes 200 milliseconds after the cross.
async function take(page, plan, tap) {
  await page.goto(site.url + "reaction-time/");
  for (const part of [0, 1]) {
    await page.waitForSelector("#btn-practice:visible:enabled");
    check("part " + (part + 1) + " instructions fit", await fits(page));
    for (const button of ["#btn-practice", "#btn-test"]) {
      const total = button === "#btn-practice" ? 8 : [20, 40][part];
      const actions = Array.from({ length: total }, (_, i) => (button === "#btn-practice" ? "right" : plan(part, i)));
      // Runs in the page: watches for each cross and answers it
      await page.evaluate(({ actions, tap }) => {
        const keys = [[" "], ["z", "x", ",", "."]];
        const squares = document.getElementById("squares");
        let count = 0;
        window.places = [];
        if (window.watcher) window.watcher.disconnect();
        window.watcher = new MutationObserver(() => {
          const place = Array.from(squares.children).findIndex((square) => square.querySelector(".cross").textContent);
          if (place === -1) return;
          const action = actions[count];
          count += 1;
          window.places.push(place);
          if (action === "none") return;
          const target = action === "right" ? place : (place + 1) % squares.children.length;
          setTimeout(() => {
            if (tap) squares.children[target].dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
            else document.dispatchEvent(new KeyboardEvent("keydown", { key: keys[squares.children.length === 1 ? 0 : 1][target], bubbles: true }));
          }, 200);
        });
        window.watcher.observe(squares, { subtree: true, childList: true, characterData: true });
      }, { actions, tap });
      await page.click(button);
      if (button === "#btn-practice") { check("part " + (part + 1) + " squares fit", await fits(page)); await page.waitForSelector("#step-between:not([hidden])", { timeout: 60000 }); }
    }
    if (part === 0) await page.waitForFunction(() => /part 2/.test(document.getElementById("welcome-title").textContent) && !document.getElementById("step-welcome").hidden, null, { timeout: 60000 });
  }
  await page.waitForSelector("#step-done:not([hidden])", { timeout: 60000 });
  return lastRecord(page);
}

let page = await browser.newPage();
await browser.signIn(page);
let r = await take(page, (part, i) => (part === 1 && i < 3 ? "wrong" : part === 1 && i < 5 ? "none" : "right"), false);
check("keys: right, wrong, and missed answers are counted", r.simple_correct === 20 && r.choice_correct === 35 && r.choice_errors === 3 && r.choice_no_answer === 2, r);
check("keys: times are near the known 200 milliseconds", r.simple_ms >= 185 && r.simple_ms < 260 && r.choice_ms >= 185 && r.choice_ms < 260 && r.score === r.choice_ms, r);
const places = await page.evaluate(() => window.places);
check("each square is used 10 times", [0, 1, 2, 3].every((place) => places.filter((item) => item === place).length === 10), places);
check("every trial is stored, and names are valid", r.choice_trials.split(" ").length === 40 && r.simple_trials.split(" ").length === 20 && Object.keys(r).every((name) => /^[a-z][a-z0-9_]*$/.test(name)), r);
check("one record is saved", await page.evaluate(() => ACT.getRecords().length) === 1);


// The records page shows both parts of that session
await page.goto(site.url + "tests/records.html");
const shown = await page.locator("#reaction-rows tr").allTextContents();
check("records page shows both parts", shown.length === 2 && shown[0].includes(r.simple_ms + " ms") && shown[1].includes(r.choice_ms + " ms") && shown[1].includes("35 of 40"), shown);

page = await browser.newPage(375);
await browser.signIn(page);
r = await take(page, () => "right", true);
check("phone size: taps work", r.simple_correct === 20 && r.choice_correct === 40 && r.status === "Complete", r);
check("phone size: last page fits", await fits(page));
await page.goto(site.url + "tests/records.html");
check("phone size: records page fits", await fits(page));
await browser.finish();
