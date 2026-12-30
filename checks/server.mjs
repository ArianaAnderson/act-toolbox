/* ==========================================================================
   Checks the website and the real study server (server/) together
   Run: node server.mjs chromium      (or firefox, or webkit)

   Needs Python with server/requirements.txt installed. Starts the server in a
   temporary folder, sends records and a recording from the website, then signs
   in as staff. The server's own checks are in server/test_app.py.
   ========================================================================== */

import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { SITE, check, serveSite, openBrowser, fits } from "./tools.mjs";

// A free port for the server
const port = await new Promise((resolve) => { const probe = net.createServer().listen(0, "127.0.0.1", () => { const { port: free } = probe.address(); probe.close(() => resolve(free)); }); });
const address = "http://localhost:" + port;
const site = await serveSite({ storageUrl: address + "/submit", edits: [["config.js", "requireAccessCode: false", "requireAccessCode: true"], ["config.js", "uploadRecordings: false", "uploadRecordings: true"]] });

const folder = fs.mkdtempSync(path.join(os.tmpdir(), "act-server-"));
const options = { cwd: path.join(SITE, "server"), env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1", ACT_DATA_DIR: folder + "/data", ACT_KEY_FILE: folder + "/key/key.txt", ACT_ORIGIN: site.url.slice(0, -1), ACT_LOCAL_TEST: "1" } };
const flask = (...words) => spawnSync("python3", ["-m", "flask", "--app", "app", ...words], options);
flask("make-key");
flask("add-staff", "sam", "--password", "four unrelated long words");
const server = spawn("python3", ["-m", "gunicorn", "--workers", "2", "--threads", "8", "--bind", "127.0.0.1:" + port, "app:serve()"], { ...options, stdio: "ignore" });
process.on("exit", () => { server.kill(); fs.rmSync(folder, { recursive: true, force: true }); });
for (let i = 0; i < 50; i += 1) { if (await fetch(address + "/submit").then(() => true, () => false)) break; await new Promise((resolve) => setTimeout(resolve, 200)); }

// Connections that say nothing, as browsers often open, must not block others
const silent = Array.from({ length: 4 }, () => net.connect(port, "127.0.0.1"));
await new Promise((resolve) => setTimeout(resolve, 300));
check("idle connections do not block the server", await fetch(address + "/submit", { signal: AbortSignal.timeout(5000) }).then((answer) => answer.ok, () => false));
silent.forEach((connection) => connection.destroy());

const browser = await openBrowser(site);

/* ---- Staff set the list ------------------------------------------------------ */

const staff = await browser.newPage();
await staff.goto(address);
await staff.fill("#name", "sam");
await staff.fill("#password", "four unrelated long words");
await staff.click("main button");
await staff.waitForURL(/records$/);
await staff.click("text=Participants");
await staff.fill("#people", "T9X4, plum-river-81");
await staff.click("text=Save the list");
check("staff can sign in and set the list", await staff.waitForSelector("text=Saved.", { timeout: 8000 }).then(() => true, () => false));

/* ---- A participant ------------------------------------------------------------- */

const page = await browser.newPage();
await browser.signIn(page, "T9X4", 1, "wrong-code");
await page.waitForTimeout(500);
check("a wrong code is refused", !await page.isVisible("#step-tests"));
await browser.signIn(page, "T9X4", 1, "plum-river-81");
await page.waitForSelector("#step-tests:not([hidden])");
check("the right code opens the tests", true);
const id = await page.evaluate(() => ACT.addRecord({ participant: "T9X4", visit: 1, test: "FAS", started: new Date().toISOString(), status: "Complete", score: 12 }));
await page.waitForFunction(() => !ACT.getUnsent().length);
await page.evaluate((key) => ACT.updateRecord(key, { score: 14 }), id);
await page.waitForFunction(() => !ACT.getUnsent().length);
const outcome = await page.evaluate((key) => ACT.sendRecording(new Blob(["RIFF pretend sound"], { type: "audio/wav" }), "T9X4_V1_FAS_F_20261230_100000.wav", key), id);
check("the website sends a recording", outcome === "sent", outcome);

/* ---- Staff see it ---------------------------------------------------------------- */

await staff.click("text=Records");
const row = await staff.textContent("tbody");
check("one row, with the corrected score and the recording", await staff.locator("tbody tr").count() === 1 && /14/.test(row) && /T9X4_V1_FAS_F/.test(row), row);
const [download] = await Promise.all([staff.waitForEvent("download"), staff.click("text=Download CSV")]);
check("the CSV downloads", /T9X4/.test(fs.readFileSync(await download.path(), "utf8")));
for (const width of [1200, 375]) {
  await staff.setViewportSize({ width, height: 740 });
  for (const name of ["Records", "Participants", "Activity log"]) { await staff.click("header >> text=" + name); check(width + ": " + name + " fits", await fits(staff)); if (process.env.ACT_PICTURES) await staff.screenshot({ path: process.env.ACT_PICTURES + "/server-" + name.split(" ")[0] + "-" + width + ".png", fullPage: true }); }
}
const stored = Buffer.concat(fs.readdirSync(folder + "/data", { recursive: true }).map((name) => path.join(folder, "data", name)).filter((name) => fs.statSync(name).isFile()).map((name) => fs.readFileSync(name)));
check("nothing readable is on the server's disk", !stored.includes("T9X4") && !stored.includes("pretend sound") && stored.length > 1000);
await staff.click("text=Sign out");
await staff.goto(address + "/records");
check("after signing out, records are closed", new URL(staff.url()).pathname === "/");
await browser.finish();
