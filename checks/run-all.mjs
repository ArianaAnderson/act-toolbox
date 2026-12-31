/* ==========================================================================
   Runs every check in Chromium, Firefox, and WebKit, one after another
   Run: node run-all.mjs             all three browsers
        node run-all.mjs firefox     one browser

   Prints one line per check, and the details of anything that failed.
   speech.mjs is left out because it needs a sound file. See README.md.
   ========================================================================== */

import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const folder = path.dirname(fileURLToPath(import.meta.url));
const browsers = process.argv.length > 2 ? process.argv.slice(2) : ["chromium", "firefox", "webkit"];
const checks = ["pages", "about", "animals", "forms", "stroop", "caps-5", "spoken", "blocked", "reaction-time", "files", "storage", "server", "security"];
let failed = 0;

for (const browser of browsers) {
  for (const name of checks) {
    const run = spawnSync("node", [path.join(folder, name + ".mjs"), browser], { encoding: "utf8", timeout: 600000 });
    const lines = (run.stdout + run.stderr).split("\n");
    const passed = lines.filter((line) => line.startsWith("ok")).length;
    if (run.status !== 0) failed += 1;
    console.log((run.status === 0 ? "ok    " : "FAIL  ") + browser + " " + name + ": " + passed + " passed");
    // The failed lines, or the end of the output if the check itself stopped
    if (run.status !== 0) console.log((lines.some((line) => line.startsWith("FAIL")) ? lines.filter((line) => line.startsWith("FAIL")) : lines.slice(-25)).join("\n"));
  }
}
console.log(failed ? failed + " checks FAILED" : "Everything passed");
process.exit(failed ? 1 : 0);
