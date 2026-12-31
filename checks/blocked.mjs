/* ==========================================================================
   Checks that a blocked download is reported, not waited for forever
   Run: node blocked.mjs firefox    (or chromium, or webkit)

   Hospital networks may block the outside library that runs the speech model.
   ========================================================================== */

import { check, serveSite, openBrowser } from "./tools.mjs";

const site = await serveSite();
const browser = await openBrowser(site);  // outside downloads are blocked
const page = await browser.newPage();
await browser.signIn(page);
await page.goto(site.url + "voice-sample/");

// Twice, because "Try again" must also give an answer
for (const attempt of ["first try", "try again"]) {
  const answer = await page.evaluate(() => Promise.race([
    ACTVoice.readWords("I felt happy to see my sister").then(() => "a result", (error) => error.message),
    new Promise((resolve) => setTimeout(() => resolve("still waiting"), 10000))
  ]));
  check("blocked library is reported, " + attempt, /could not start/.test(answer), answer);
}
await browser.finish();
