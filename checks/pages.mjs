/* ==========================================================================
   Checks that every link opens its test, and that every page fits the screen
   Run: node pages.mjs webkit      (or chromium, or firefox)
   ========================================================================== */

import fs from "node:fs";
import { SITE, check, serveSite, openBrowser, fits } from "./tools.mjs";

const site = await serveSite();
const browser = await openBrowser(site);
// The keys in tests/tests.js, which is what links such as ?next=pss-10 use
const keys = Array.from(fs.readFileSync(SITE + "/tests/tests.js", "utf8").matchAll(/^ {4}"([a-z0-9-]+)": "/gm), (match) => match[1]);

for (const width of [1200, 375]) {
  const page = await browser.newPage(width);

  // Without an ID, a test sends the person to the ID form, then on to the test
  await page.goto(site.url + "caps-5/");
  await page.waitForURL(/tests\/\?next=caps-5/);
  await page.fill("#participant-id", "TEST01");
  await page.click("#btn-continue");
  await page.waitForURL(/caps-5\/$/);
  check(width + ": a direct link asks for the ID, then opens the test", true);

  const problems = [];
  for (const key of keys) {
    await page.goto(site.url + "tests/?next=" + key);
    await page.waitForURL((url) => !url.pathname.includes("/tests/")).catch(() => problems.push(key + " did not open"));
    await page.waitForSelector("h1");
    if (!await fits(page)) problems.push(key + " is too wide");
  }
  check(width + ": all " + keys.length + " tests open and fit", !problems.length, problems);

  // The Tests page, the home page, and the list of keys must agree
  await page.goto(site.url + "tests/");
  const listed = await page.locator(".test-list a").count();
  await page.goto(site.url);
  const home = await page.locator("#all-tests a[href*='next=']").count();
  check(width + ": both menus list every test", home === keys.length && listed === keys.length, { listed, home, keys: keys.length });
  check(width + ": home page fits", await fits(page));
  await page.goto(site.url + "tests/records.html");
  check(width + ": session records page fits", await fits(page));
  // Pages for research teams: they fit, and their links inside the site work
  for (const name of ["analyses/", "materials/", "affect-paper/"]) {
    await page.goto(site.url + name);
    const links = await page.locator("a").evaluateAll((all) => all.map((link) => link.href));
    const broken = [];
    for (const link of links.filter((item) => item.startsWith(site.url))) if (!(await page.request.get(link)).ok()) broken.push(link);
    // Links to files on GitHub must name files that exist here
    for (const link of links.filter((item) => item.includes("/blob/main/"))) if (!fs.existsSync(SITE + "/" + link.split("/blob/main/")[1].split("#")[0])) broken.push(link);
    check(width + ": " + name + " fits, and its links work", await fits(page) && !broken.length, broken);
  }
  // Every test named on the veterans page must exist
  await page.goto(site.url + "veterans/");
  const named = await page.locator("a[href*='next=']").evaluateAll((links) => links.map((link) => link.getAttribute("href").split("next=")[1]));
  check(width + ": veterans page fits, and its tests exist", await fits(page) && named.length > 15 && named.every((key) => keys.includes(key)), named);
}
await browser.finish();
