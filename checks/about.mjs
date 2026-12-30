/* ==========================================================================
   Checks that every test shows its introduction, and that old links work
   Run: node about.mjs chromium      (or firefox, or webkit)
   ========================================================================== */

import fs from "node:fs";
import { SITE, check, serveSite, openBrowser, fits } from "./tools.mjs";

const site = await serveSite();
const browser = await openBrowser(site);
// The keys in tests/tests.js
const keys = Array.from(fs.readFileSync(SITE + "/tests/tests.js", "utf8").matchAll(/^ {4}"([a-z0-9-]+)": "/gm), (match) => match[1]);
const page = await browser.newPage(375);

await page.goto(site.url + "tests/");
await page.fill("#participant-id", "TEST01");
await page.click("#btn-continue");

const missing = [];
for (const key of keys) {
  await page.goto(site.url + "tests/?next=" + key);
  await page.waitForURL((url) => !url.pathname.includes("/tests/"));
  await page.waitForSelector("h1");
  const visible = await page.locator(".about").first().isVisible().catch(() => false);
  if (!visible || await page.locator(".about p strong").count() !== 3) missing.push(key);
}
check("all " + keys.length + " tests show an introduction", !missing.length, missing);

await page.goto(site.url + "tests/about.html#stroop");
check("the About page lists every test", await page.locator(".about").count() === keys.length);
check("the About page fits a phone", await fits(page));

await page.goto(site.url + "spoken-tasks/?task=stroop");
await page.waitForURL(/\/stroop\/$/);
check("the old Stroop address opens the new page", true);
await browser.finish();
