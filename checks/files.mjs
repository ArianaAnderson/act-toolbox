/* ==========================================================================
   Checks scoring a recording made earlier, and the practice column
   Run: node files.mjs webkit      (or chromium, or firefox)

   The speech model is replaced by a stand-in that always hears the same words.
   ========================================================================== */

import { check, serveSite, openBrowser, lastRecord, fits } from "./tools.mjs";

const site = await serveSite({ edits: [["config.js", "", `
  ;window.Worker = class extends EventTarget {
    postMessage(message) {
      if (message.type !== "transcribe") return;
      window.heardSamples = message.audio.length;
      setTimeout(() => this.dispatchEvent(Object.assign(new Event("message"), { data: { type: "result", id: message.id, text: "dog cat cow", voice: { voice_pitch_hz: 120 } } })), 50);
    }
    terminate() {}
  };`]] });
const browser = await openBrowser(site);

// A WAV file holding a tone, or silence. Two channels, to check mixing.
function tone(seconds, loudness, rate = 8000) {
  const count = seconds * rate;
  const file = Buffer.alloc(44 + count * 4);
  file.write("RIFF", 0); file.writeUInt32LE(36 + count * 4, 4); file.write("WAVEfmt ", 8);
  [[16, 16], [24, rate], [28, rate * 4], [40, count * 4]].forEach(([place, value]) => file.writeUInt32LE(value, place));
  [[20, 1], [22, 2], [32, 4], [34, 16]].forEach(([place, value]) => file.writeUInt16LE(value, place));
  file.write("data", 36);
  for (let i = 0; i < count * 2; i += 1) file.writeInt16LE(Math.round(Math.sin(i / 10) * loudness * 32767), 44 + i * 2);
  return file;
}

for (const width of [1200, 375]) {
  const page = await browser.newPage(width);
  await browser.signIn(page);
  await page.goto(site.url + "animal-naming/");
  await page.click("details.staff summary");
  check(width + ": the file section fits", await fits(page));
  // Choose a file, score it, and wait for the last page or a message
  const use = async (name, buffer) => {
    await page.setInputFiles("#file-choice", { name, mimeType: "audio/wav", buffer });
    await page.click("#btn-file");
    await page.waitForFunction(() => !document.getElementById("btn-file").disabled);
  };
  await use("notes.wav", Buffer.from("this is not sound"));
  check(width + ": an unreadable file gives a clear message", /could not read/.test(await page.textContent("#notice")) && await page.evaluate(() => !ACT.getRecords().length));

  await page.fill("#file-date", "2025-03-10");
  await use("Jane Doe.wav", tone(75, 0.5));
  await page.waitForSelector("#score-result:not([hidden])");
  const r = await lastRecord(page);
  check(width + ": a 75-second file is cut to 60 and scored", r.score === 3 && r.seconds === 60 && r.original_seconds === 75 && r.recording_source === "file" && r.recorded_date === "2025-03-10" && r.status === "Complete", r);
  check(width + ": the model hears only 60 seconds", await page.evaluate(() => window.heardSamples) === 960000);
  check(width + ": the original file name is not stored", !JSON.stringify(r).includes("Jane"), r);
  check(width + ": the last page fits", await fits(page));
  await page.click("#btn-again");
  await use("quiet.wav", tone(5, 0));
  check(width + ": a silent file gives a warning", /very little sound/.test(await page.textContent("#notice")));
}

/* ---- Practice pattern on the Session records page -------------------------- */

const page = await browser.newPage();
await browser.signIn(page);
await page.evaluate(() => {
  const add = (test, visit, score, status = "Complete") => ACT.addRecord({ participant: "TEST01", visit, test, started: new Date().toISOString(), status, score });
  [["Digit Span", 8, 10], ["Word List", 50, 45], ["Reaction Time", 520.1, 480], ["Oral Trail Making", 40, 55], ["FAS", 30, 30], ["PHQ-9", 5, 9], ["PANAS", "", ""]]
    .forEach(([test, first, second]) => { add(test, 1, first); add(test, 2, second); });
  add("2-Back", 1, 90); add("2-Back", 2, 20, "Interrupted");
});
await page.goto(site.url + "tests/records.html");
const rows = Object.fromEntries((await page.locator("#visit-rows tr").evaluateAll((list) => list.map((row) => Array.from(row.cells, (cell) => cell.textContent)))).map((cells) => [cells[0], cells.slice(-2).join(" | ")]));
const expected = {
  "Digit Span": "+2 | Better than first visit", "Rey Auditory Verbal Learning Test": "-5 | Worse than first visit", "Reaction Time": "-40.1 | Better than first visit",
  "Oral Trail Making": "+15 | Worse than first visit", "FAS": "0 | No gain", "PHQ-9": "+4 | Not a practice test", "PANAS": " | ", "2-Back": " | "
};
check("the practice pattern is right for each kind of test", Object.keys(expected).every((test) => rows[test] === expected[test]), rows);
await browser.finish();
