/* ==========================================================================
   Checks every questionnaire: scoring, missing answers, and layout
   Run: node forms.mjs firefox     (or chromium, or webkit)
   ========================================================================== */

import { check, serveSite, openBrowser, lastRecord, fits } from "./tools.mjs";

const site = await serveSite();
const browser = await openBrowser(site);
const page = await browser.newPage();
await browser.signIn(page);

// Fill in one form and finish. choose(item) gives the position of the answer,
// both counted as on paper: item 1 is first, and answer 0 is the first choice.
// null leaves an item alone. Returns the saved record, or { notice } if refused.
async function run(key, choose) {
  await page.goto(site.url + "questionnaires/?form=" + key);
  const before = await page.evaluate(() => ACT.getRecords().length);
  if (await page.locator("#rater").count()) await page.fill("#rater", "R1");
  const count = await page.locator("fieldset").count();
  for (let i = 0; i < count; i += 1) {
    const group = page.locator("fieldset").nth(i);
    if (!await group.isVisible()) continue;  // questions that do not apply
    const answer = choose(i + 1);
    if (answer === null) continue;
    const box = group.locator("input[type=number]");
    if (await box.count()) await box.fill(String(answer));
    else await group.locator("input").nth(answer).check();
  }
  await page.click("#btn-finish");
  if (await page.isHidden("#step-done")) return { notice: await page.textContent("#notice") };
  const record = await lastRecord(page);
  record.safety = await page.isVisible("#safety");
  record.count = count;
  check(key + " saved one record with valid column names",
    await page.evaluate(() => ACT.getRecords().length) === before + 1 && Object.keys(record).every((name) => /^[a-z][a-z0-9_]*$/.test(name)));
  return record;
}

let r;  // the latest record

/* ---- PROMIS-29 ----------------------------------------------------------- */
// Items whose first answer is worth 5: physical function, good sleep, social.
const REVERSED = [1, 2, 3, 4, 17, 18, 21, 22, 23, 24];
// Expected values are typed from the scoring manual, not read from the website.
const T = (record) => ["physical_function_t", "anxiety_t", "depression_t", "fatigue_t", "sleep_disturbance_t", "social_participation_t", "pain_interference_t", "pain_intensity"].map((name) => record[name]).join(" ");
r = await run("promis-29", (i) => (i === 29 ? 0 : REVERSED.includes(i) ? 4 : 0));
check("PROMIS-29 every topic at its lowest", r.count === 29 && r.score === "" && T(r) === "22.5 40.3 41 33.7 32 27.5 41.6 0", r);
r = await run("promis-29", (i) => (i === 29 ? 10 : REVERSED.includes(i) ? 0 : 4));
check("PROMIS-29 every topic at its highest", T(r) === "57 81.6 79.4 75.8 73.3 64.2 75.6 10", r);
r = await run("promis-29", (i) => (i === 29 ? 5 : 2));
check("PROMIS-29 middle answers, totals of 12", T(r) === "36.7 63.4 62.2 57 54.3 44.2 61.2 5", r);
r = await run("promis-29", () => 0);
check("PROMIS-29 first answer to everything", T(r) === "57 40.3 41 33.7 54.3 64.2 41.6 0" && /^1=5; .*17=5; 18=5; 19=1; .*29=0$/.test(r.item_answers), r);
r = await run("promis-29", (i) => (i === 6 || i === 29 ? null : 0));
check("PROMIS-29 refuses missing answers", /: 6; 29\./.test(r.notice), r);

/* ---- PANAS --------------------------------------------------------------- */
const POSITIVE = [1, 3, 5, 9, 10, 12, 14, 16, 17, 19];
for (const key of ["panas", "panas-now"]) {
  r = await run(key, (i) => (POSITIVE.includes(i) ? 4 : 0));
  check(key + " positive 50, negative 10", r.count === 20 && r.positive_affect === 50 && r.negative_affect === 10 && r.score === "", r);
  r = await run(key, (i) => (POSITIVE.includes(i) ? 0 : 4));
  check(key + " positive 10, negative 50", r.positive_affect === 10 && r.negative_affect === 50, r);
}
check("PANAS time frames differ", r.test === "PANAS right now" && /right now/.test(await page.textContent("#form-instructions")) === true);

/* ---- PTSD and military forms --------------------------------------------- */
r = await run("pcl-m", () => 0); check("PCL-M lowest 17", r.score === 17 && r.symptom_pattern_met === "no", r);
r = await run("pcl-m", () => 4); check("PCL-M highest 85", r.score === 85 && r.symptom_pattern_met === "yes", r);
r = await run("pcl-m", (i) => ([1, 6, 7, 8, 13, 14].includes(i) ? 2 : 0)); check("PCL-M smallest full pattern", r.score === 29 && r.symptom_pattern_met === "yes", r);
r = await run("pcl-m", (i) => ([1, 6, 7, 13, 14].includes(i) ? 2 : 0)); check("PCL-M one symptom short", r.symptom_pattern_met === "no", r);
const M_REVERSED = [2, 6, 11, 17, 19, 22, 24, 27, 30, 34];
r = await run("m-ptsd", (i) => (M_REVERSED.includes(i) ? 4 : 0)); check("Mississippi lowest 35, no safety message", r.score === 35 && !r.safety, r);
r = await run("m-ptsd", (i) => (M_REVERSED.includes(i) ? 0 : 4)); check("Mississippi highest 175, safety message", r.score === 175 && r.safety, r);
for (const item of [8, 10, 15]) {
  r = await run("m-ptsd", (i) => (i === item ? 1 : M_REVERSED.includes(i) ? 4 : 0));
  check("Mississippi item " + item + " shows the safety message", r.safety && r.score === 36, r);
}
r = await run("pc-ptsd-5", (i) => (i === 1 ? 0 : 1)); check("PC-PTSD-5 no event 0", r.score === 0 && /1=not asked/.test(r.item_answers), r);
r = await run("pc-ptsd-5", () => 1); check("PC-PTSD-5 highest 5", r.score === 5 && r.at_or_above_4 === "yes", r);
r = await run("pc-ptsd-5", (i) => (i === 3 ? null : 1)); check("PC-PTSD-5 refuses a missing answer", /: 2\./.test(r.notice), r);
r = await run("ces", () => 0); check("CES 0, light", r.score === 0 && r.exposure_range === "Light", r);
r = await run("ces", () => 3); check("CES fourth answers 33", r.score === 33, r);
r = await run("ces", () => 4); check("CES highest 41, heavy", r.score === 41 && r.exposure_range === "Heavy", r);
r = await run("drri-2-we-sf", () => 0); check("DRRI-2 lowest 9", r.score === 9, r);
r = await run("drri-2-we-sf", () => 5); check("DRRI-2 highest 54", r.score === 54, r);
r = await run("mids", () => 0); check("MIDS no event 0", r.score === 0 && r.moral_event_reported === "no", r);
r = await run("mids", (i) => (i === 7 ? 3 : i === 8 ? 12 : i === 9 ? 6 : 4)); check("MIDS highest 72", r.score === 72 && r.years_since_event === 12 && r.at_or_above_27 === "yes", r);
r = await run("mids", (i) => (i === 9 ? 12 : 1)); check("MIDS refuses 12 months", /Months ago/.test(r.notice), r);
r = await run("nsi", () => 4); check("NSI highest 88 and its three parts", r.score === 88 && r.somatic_sensory === 44 && r.affective === 28 && r.cognitive === 16, r);

/* ---- Creative Forces ----------------------------------------------------- */
r = await run("swls", () => 3); check("SWLS 20, neutral", r.score === 20 && r.satisfaction_range === "Neutral", r);
r = await run("swls", () => 6); check("SWLS highest 35", r.score === 35, r);
r = await run("session-before", (i) => i); check("Session ratings before", r.pain === 1 && r.well_being === 10 && r.score === "", r);
r = await run("session-after", (i) => 10 - i); check("Session ratings after", r.pain === 9 && r.test === "Session ratings after", r);
r = await run("creative-forces", (i) => (i === 3 ? 4 : i === 4 ? 0 : i >= 42 ? 3 : i >= 36 && i % 2 ? 0 : 4));
check("Creative Forces best answers", r.sense_of_purpose === 100 && r.engaged_citizenship === 100 && r.resilience_mean === 5 && r.social_support === 24, r);

/* ---- General forms ------------------------------------------------------- */
r = await run("phq-9", (i) => (i === 9 ? 1 : i < 10 ? 0 : 1)); check("PHQ-9 item 9 shows the safety message", r.score === 1 && r.safety, r);
r = await run("phq-9", (i) => (i < 10 ? 0 : null)); check("PHQ-9 item 10 not needed at 0", r.score === 0 && !r.safety, r);
r = await run("gad-7", () => 3); check("GAD-7 highest 21", r.score === 21, r);
r = await run("pcl-5", () => 4); check("PCL-5 highest 80", r.score === 80, r);
r = await run("pss-10", () => 0); check("PSS-10 all Never 16", r.count === 10 && r.score === 16, r);
r = await run("pss-10", (i) => ([4, 5, 7, 8].includes(i) ? 0 : 4)); check("PSS-10 highest 40", r.score === 40, r);
r = await run("pss-10", (i) => ([4, 5, 7, 8].includes(i) ? 4 : 0)); check("PSS-10 lowest 0", r.score === 0, r);
const ERQ_SUPPRESSION = [2, 4, 6, 9];
r = await run("erq", (i) => (ERQ_SUPPRESSION.includes(i) ? 0 : 6)); check("ERQ only reappraisal", r.count === 10 && r.reappraisal_mean === 7 && r.suppression_mean === 1 && r.score === "", r);
r = await run("erq", (i) => (i <= 2 ? 6 : 0)); check("ERQ averages, 12 over 6 and 10 over 4", r.reappraisal_mean === 2 && r.suppression_mean === 2.5 && /^1=7; 2=7; 3=1;/.test(r.item_answers), r);
r = await run("erq", (i) => (i === 10 ? null : 3)); check("ERQ refuses a missing answer", /: 10\./.test(r.notice), r);
r = await run("lec-5", () => 0); check("LEC-5 17 events", r.events_happened === 17, r);
r = await run("ham-a", () => 4); check("HAM-A highest 56", r.score === 56, r);
r = await run("ham-d", (i) => (i === 16 ? 3 : 0)); check("HAM-D lowest 0, one item not assessed", r.score === 0 && /16=not assessed/.test(r.item_answers), r);

/* ---- Alcohol, drugs, and gambling ---------------------------------------- */
r = await run("audit-c", () => 0); check("AUDIT-C never drinks 0, rest not asked", r.score === 0 && r.item_answers === "1=0; 2=not asked; 3=not asked", r);
r = await run("audit-c", () => 4); check("AUDIT-C highest 12", r.score === 12 && r.at_or_above_5 === "yes", r);
r = await run("audit-c", (i) => (i === 1 ? 3 : 0)); check("AUDIT-C 3 from the first question", r.score === 3 && r.at_or_above_3 === "yes" && r.at_or_above_4 === "no" && /how often you drink/.test(await page.textContent("#score-note")), r);

// TAPS, as numbered on the page: 1 tobacco, 2 which drink question, 3 five
// drinks, 4 four drinks, 5 drugs, 6 medicine, then part 2. Answer 4 is Never.
const TAPS = ["tobacco", "alcohol", "marijuana", "stimulants", "heroin", "opioids", "sedatives", "adhd_medicine", "other_drug"];
const points = (record) => TAPS.map((name) => record["taps_" + name]).join(" ");
r = await run("taps", (i) => (i === 2 ? 0 : 4)); check("TAPS no use, part 2 not asked", points(r) === "0 0 0 0 0 0 0 0 0" && r.score === "" && /2-1=not asked/.test(r.item_answers), r);
for (const version of [0, 1]) {
  r = await run("taps", (i) => (i === 2 ? version : i <= 6 ? 0 : 1));
  check("TAPS every Yes, drink question " + version, points(r) === "3 4 3 3 3 3 3 3 1" && (version ? /1-2=not asked.*2-2b=not asked/ : /1-3=not asked.*2-2a=not asked/).test(r.item_answers), r);
}
r = await run("taps", (i) => (i === 1 ? 3 : i === 2 ? 1 : i <= 6 ? 4 : 1)); check("TAPS tobacco only", points(r) === "3 0 0 0 0 0 0 0 0", r);
r = await run("taps", (i) => (i === 2 ? 0 : i <= 6 ? 0 : 0)); check("TAPS all No in part 2", points(r) === "0 0 0 0 0 0 0 0 0" && /2-1=0; 2-1a=not asked/.test(r.item_answers), r);

r = await run("cudit-r", () => 0); check("CUDIT-R no use 0", r.score === 0 && r.cannabis_used === "no", r);
r = await run("cudit-r", (i) => (i === 1 ? 1 : i === 9 ? 2 : 4)); check("CUDIT-R highest 32", r.score === 32 && r.at_or_above_12 === "yes", r);
r = await run("cudit-r", (i) => (i === 1 || i === 9 ? 1 : i < 8 ? 1 : 0)); check("CUDIT-R 8, last question worth 2", r.score === 8 && r.at_or_above_8 === "yes" && r.at_or_above_12 === "no", r);

r = await run("bbgs", () => 0); check("BBGS 0", r.score === 0 && r.gambling_screen_positive === "no", r);
r = await run("bbgs", (i) => (i === 3 ? 1 : 0)); check("BBGS one Yes", r.score === 1 && r.gambling_screen_positive === "yes", r);

// BAM as numbered on the page: 7 to 13 are 7A to 7G, 14 to 23 are items 8 to 17
const BAM = (record) => [record.bam_risk, record.bam_protective, record.bam_use].join(" ");
r = await run("bam", () => 0); check("BAM all lowest, 5 and 7 not asked", BAM(r) === "0 0 0" && /5=not asked/.test(r.item_answers) && /7G=not asked/.test(r.item_answers), r);
const BAM_WORDS = [1, 14, 15, 18, 21, 23];  // answered in words, not days
r = await run("bam", (i) => (BAM_WORDS.includes(i) ? 4 : i === 20 ? 1 : 30)); check("BAM all highest", BAM(r) === "180 180 90" && r.score === "", r);
r = await run("bam", (i) => (BAM_WORDS.includes(i) ? 2 : i === 20 ? 0 : 1)); check("BAM middle answers", BAM(r) === "48 33 3", r);
r = await run("bam", (i) => (BAM_WORDS.includes(i) || i === 20 ? 0 : i === 2 ? 31 : 1)); check("BAM refuses 31 days", /: 2\./.test(r.notice), r);

// Follow-up questions must appear while typing, or the next click is lost
await page.goto(site.url + "questionnaires/?form=bam");
await page.locator("[name=item-6]").pressSequentially("12");
check("BAM drug questions appear while typing", await page.isVisible("#question-7"));
await page.locator("[name=item-14]").nth(4).click();
check("BAM the next click is kept", await page.locator("[name=item-14]").nth(4).isChecked());

/* ---- Pain and loneliness ------------------------------------------------- */
r = await run("peg", (i) => [7, 5, 4][i - 1]); check("PEG average 5.3", r.score === 5.3 && r.pain_average === 7, r);
r = await run("peg", () => 10); check("PEG highest 10", r.score === 10, r);
r = await run("ucla-3", () => 0); check("UCLA-3 lowest 3", r.score === 3 && r.at_or_above_6 === "no", r);
r = await run("ucla-3", () => 1); check("UCLA-3 6", r.score === 6 && r.at_or_above_6 === "yes", r);

/* ---- Layout: every form at three screen sizes ---------------------------- */
await page.goto(site.url + "questionnaires/?form=pss-10");
const keys = await page.evaluate(() => Object.keys(ACT_FORMS.forms));
for (const width of [1200, 800, 375]) {
  const screen = await browser.newPage(width);
  await browser.signIn(screen);
  const problems = [];
  for (const key of keys) {
    await screen.goto(site.url + "questionnaires/?form=" + key);
    if (!await fits(screen)) problems.push(key + " scrolls sideways");
    // Answers that stick out of their box, including hidden questions
    problems.push(...await screen.evaluate((form) => {
      document.querySelectorAll("[hidden][id^=block]").forEach((block) => { block.hidden = false; });
      return Array.from(document.querySelectorAll(".choices")).filter((list) => Array.from(list.children).some((choice) =>
        choice.getBoundingClientRect().right > list.getBoundingClientRect().right + 1 || choice.scrollWidth > choice.clientWidth + 1
      )).map((list) => form + " " + list.closest("fieldset").id);
    }, key));
  }
  check(keys.length + " forms fit a screen " + width + " wide", !problems.length, problems);
}
await browser.finish();
