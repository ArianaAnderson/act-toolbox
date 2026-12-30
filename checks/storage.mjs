/* ==========================================================================
   Checks sending scores and access codes, against an imitation of Google
   Run: node storage.mjs webkit    (or chromium, or firefox)
   ========================================================================== */

import { check, serveSite, openBrowser } from "./tools.mjs";
import { startFakeGoogle } from "./fake-google.mjs";

const google = await startFakeGoogle();
const site = await serveSite({ storageUrl: google.url, edits: [["config.js", "requireAccessCode: false", "requireAccessCode: true"]] });
const browser = await openBrowser(site);
const page = await browser.newPage();
google.allow("T9X4", "plum-river-81");

const add = (details) => page.evaluate((given) => ACT.addRecord({ participant: "T9X4", visit: 1, test: "Digit Span", started: new Date().toISOString(), status: "Complete", ...given }), details);
const waiting = () => page.evaluate(() => ACT.getUnsent().length);
// Records rows as objects, using the heading row
const saved = () => google.rows("Records").slice(1).map((row) => Object.fromEntries(google.rows("Records")[0].map((name, i) => [name, row[i]])));

await browser.signIn(page, "T9X4", 1, "wrong");
check("a wrong code is refused", !await page.isVisible("#step-tests"), await page.textContent("#notice"));
await browser.signIn(page, "T9X4", 1, "plum-river-81");
check("the right code opens the tests", await page.isVisible("#step-tests"));

// A new form brings new columns, which storage must add by itself
await add({ test: "PROMIS-29", score: "", anxiety_t: 57.7 });
await page.waitForFunction(() => !ACT.getUnsent().length);
check("a record arrives with its new column", saved()[0].test === "PROMIS-29" && saved()[0].anxiety_t === 57.7, saved());

google.state.down = true;
const id = await add({ score: 3, item_answers: "=1+1" });
await page.waitForTimeout(500);
check("a record waits while Google is unreachable", await waiting() === 1);
await page.evaluate(() => ACT.clearParticipant());
google.state.down = false;
await page.reload();
await page.waitForFunction(() => !ACT.getUnsent().length);
check("it is sent on the next page, once", saved().filter((row) => row.record_id === id).length === 1, saved());
check("text that looks like a formula stays text", saved()[1].item_answers === "=1+1", saved()[1]);

await browser.signIn(page, "T9X4", 1, "plum-river-81");
await page.evaluate((key) => ACT.updateRecord(key, { score: 5 }), id);
await page.waitForFunction(() => !ACT.getUnsent().length);
check("a corrected score replaces the row", saved().length === 2 && saved()[1].score === 5, saved());
check("access codes never reach the saved rows", !JSON.stringify([google.rows("Records"), google.rows("History")]).includes("plum-river"));
await browser.finish();
