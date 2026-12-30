/* ==========================================================================
   Checks the CAPS-5 rating page: official scoring rules, then a full entry
   Run: node caps-5.mjs firefox    (or chromium, or webkit)
   ========================================================================== */

import { check, serveSite, openBrowser, lastRecord, fits } from "./tools.mjs";

const site = await serveSite();
const browser = await openBrowser(site);
const page = await browser.newPage();
await browser.signIn(page);
await page.goto(site.url + "caps-5/");

/* ---- Scoring rules ------------------------------------------------------- */
const score = (details) => page.evaluate((given) => CAPS5_SCORING.score(given), details);
const all = (value) => Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i + 1, value]));
const base = { ratings: all(0), related: all("definite"), eventMet: true, delayed: false, overOneMonth: true };
// The fewest symptoms that still meet every rule for PTSD
const smallest = { ...all(0), 1: 2, 6: 2, 8: 2, 9: 2, 15: 2, 16: 2, 23: 2 };

let r = await score({ ...base, ratings: all(4) });
check("highest ratings: total 80, 20 symptoms, diagnosis", r.total === 80 && r.symptoms === 20 && r.diagnosis && r.dissociative, r);
r = await score({ ...base, ratings: all(4), related: all("unlikely") });
check("symptoms unlikely to be trauma-related are not counted", r.total === 36 && r.symptoms === 9 && !r.diagnosis, r);
r = await score({ ...base, ratings: smallest });
check("smallest diagnosis: total 12", r.total === 12 && r.diagnosis && !r.dissociative, r);
for (const item of [1, 6, 8, 16, 23]) {
  r = await score({ ...base, ratings: { ...smallest, [item]: 1 } });
  check("no diagnosis when item " + item + " is below 2", !r.diagnosis, r);
}
check("no diagnosis at one month or less", !(await score({ ...base, ratings: smallest, overOneMonth: false })).diagnosis);
check("no diagnosis without a qualifying event", !(await score({ ...base, ratings: smallest, eventMet: false })).diagnosis);
r = await score({ ...base, ratings: { ...smallest, 29: 2 }, delayed: true });
check("dissociative and delayed subtypes, without changing the total", r.dissociative && r.delayed && r.total === 12, r);

/* ---- Full entry ---------------------------------------------------------- */
const pick = (name, value) => page.check(`[name="${name}"][value="${value}"]`);
await page.click("#btn-finish");
check("asks for the interviewer ID", /interviewer ID/.test(await page.textContent("#notice")));
await page.fill("#rater", "R1");
await pick("item-a", "yes");
for (let i = 1; i <= 20; i += 1) await pick("item-" + i, smallest[i]);
for (const i of [9, 15, 16]) await pick("related-" + i, "probable");
await page.reload();
check("the draft returns after a reload", await page.isChecked('[name="related-16"][value="probable"]') && await page.inputValue("#rater") === "R1");
await pick("item-21", "no");
await pick("item-22", "yes");
await page.fill("#duration-months", "0.5");
for (const i of [23, 24, 25, 26, 27, 29, 30]) await pick("item-" + i, smallest[i]);
await page.click("#btn-finish");
check("notices months that do not match", /does not match/.test(await page.textContent("#notice")));
await page.fill("#duration-months", "14");
await page.click("#btn-finish");
await page.waitForSelector("#step-done:not([hidden])");
r = await lastRecord(page);
check("saves total 12 and a diagnosis", r.score === 12 && r.ptsd_criteria_met === "yes", r);

const phone = await browser.newPage(375);
await browser.signIn(phone);
await phone.goto(site.url + "caps-5/");
check("fits a phone screen", await fits(phone));
await browser.finish();
