/* ==========================================================================
   Checks the website for common security and privacy mistakes
   Run: node security.mjs chromium      (or firefox, or webkit)

   This is a developer check. It does not replace an outside security review.
   ========================================================================== */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { SITE, check, serveSite, openBrowser } from "./tools.mjs";

/* ---- Files in the public repository --------------------------------------- */

const names = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: SITE, encoding: "utf8" }).trim().split("\n");
const texts = names.filter((name) => /\.(js|mjs|html|css|py|gs|md|json|cff|csv|txt)$/.test(name)).map((name) => [name, fs.readFileSync(path.join(SITE, name), "utf8")]);

const SECRETS = /-----BEGIN [A-Z ]*PRIVATE KEY|AIza[\w-]{35}|gh[pousr]_\w{30,}|github_pat_\w{30,}|sk-[\w-]{32,}|AKIA[A-Z0-9]{16}|hf_[A-Za-z]{30,}/;
const leaks = texts.filter(([, text]) => SECRETS.test(text)).map(([name]) => name);
check("no passwords or keys in the public files", !leaks.length, leaks);
const private_ = names.filter((name) => (/\.(wav|m4a|mp3|webm|ogg|db|enc)$/.test(name) && !name.endsWith("scoring/silence.wav")) || /ACT_records/.test(name));
check("no recordings, databases, or downloaded records in the public files", !private_.length, private_);

// Ways that text could be turned into code
const site_ = texts.filter(([name]) => /\.(js|html)$/.test(name) && !name.startsWith("checks/"));
const risky = site_.filter(([, text]) => /\.innerHTML\s*\+?=|\.outerHTML\s*=|insertAdjacentHTML|document\.write\(|\beval\(|new Function\(/.test(text)).map(([name]) => name);
check("no page turns text into code", !risky.length, risky);

/* ---- In a browser ----------------------------------------------------------- */

const site = await serveSite();
const browser = await openBrowser(site);
const page = await browser.newPage();
const outside = new Set();
page.on("request", (request) => { const host = new URL(request.url()).hostname; if (host && !["localhost", "127.0.0.1"].includes(host)) outside.add(host); });
await browser.signIn(page);

// Stored text with code in it must be shown as text
const attack = "<img src=x onerror='window.attacked = true'><script>window.attacked = true</script>";
await page.evaluate((text) => ACT.addRecord({ participant: text, visit: 1, test: text, started: new Date().toISOString(), status: text, score: text }), attack);
await page.goto(site.url + "tests/records.html");
await page.waitForTimeout(500);
check("code stored in a record is shown, not run", await page.evaluate(() => !window.attacked) && (await page.textContent("#rows")).includes("onerror"));
await page.evaluate(() => ACT.clearRecords());

// The web address must not be able to send someone elsewhere, or run code
for (const next of ["https://example.com", "//example.com", "javascript:window.attacked=true", "__proto__", "constructor", encodeURIComponent(attack)]) {
  await page.goto(site.url + "tests/?next=" + next);
  await page.waitForTimeout(150);
  check("a harmful link is ignored: " + next.slice(0, 30), page.url().startsWith(site.url) && await page.evaluate(() => !window.attacked), page.url());
}
for (const address of ["questionnaires/?form=__proto__", "attention/?task=constructor", "spoken-tasks/?task=toString"]) {
  await page.goto(site.url + address);
  await page.waitForTimeout(150);
  check("an unknown test name is ignored: " + address, page.url().startsWith(site.url));
}

// IDs that could hold a name are refused
await page.goto(site.url + "tests/");
if (await page.isVisible("#btn-change")) await page.click("#btn-change");
await page.fill("#participant-id", "Jane Doe");
await page.click("#btn-continue");
check("an ID with a space is refused", !await page.isVisible("#step-tests"));

// Before anyone speaks, pages may contact only the font service
const keys = Array.from(fs.readFileSync(SITE + "/tests/tests.js", "utf8").matchAll(/^ {4}"([a-z0-9-]+)": "/gm), (match) => match[1]);
await browser.signIn(page);
for (const key of keys) { await page.goto(site.url + "tests/?next=" + key); await page.waitForURL((url) => !url.pathname.includes("/tests/")); }
const unexpected = [...outside].filter((host) => !/^fonts\.(googleapis|gstatic)\.com$/.test(host));
check("opening all " + keys.length + " tests contacts only the font service", !unexpected.length, unexpected);
await browser.finish();
