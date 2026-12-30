/* ==========================================================================
   Shared tools for the automated checks
   ==========================================================================
   Every check opens the website's own files in a real browser, answers like a
   participant, and compares the saved score with the right answer.

   SAFETY: nothing here can reach the study's Google Sheet. The storage address
   is removed from config.js as it is served, and requests to Google's script
   service are blocked as well.

   Browsers, chosen by the last word of the command:
     chromium   the base of Chrome and Edge
     firefox    Firefox
     webkit     the engine inside Safari. It is close to Safari, not the same
   ========================================================================== */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import playwright from "playwright";

export const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");  // the repository
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".wav": "audio/wav", ".csv": "text/csv" };

/* ---- Results ------------------------------------------------------------- */

let failures = 0;

// Print one result. detail is shown only when the check fails.
export function check(name, passed, detail) {
  if (!passed) failures += 1;
  console.log((passed ? "ok    " : "FAIL  ") + name + (passed || detail === undefined ? "" : "  " + JSON.stringify(detail)));
}

/* ---- Website ------------------------------------------------------------- */

// Serves the repository on this computer. edits is a list of
// [file name, old text, new text], used to shorten waits; the files on disk do
// not change. An edit that finds nothing stops the check, because the code it
// expected has moved. storageUrl points at an imitation of Google, if needed.
export async function serveSite({ edits = [], storageUrl = "", files = {} } = {}) {
  const server = http.createServer((request, response) => {
    let name = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    if (name.endsWith("/")) name += "index.html";
    const file = files[name] || path.join(SITE, name);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.statusCode = 404; response.end(); return; }
    let body = fs.readFileSync(file);
    const type = TYPES[path.extname(file)] || "application/octet-stream";
    if (/html|javascript/.test(type)) {
      body = body.toString();
      if (name.endsWith("/config.js")) body = body.replace(/storageUrl: ".*"/, `storageUrl: "${storageUrl}"`);
      edits.filter(([ending]) => name.endsWith(ending)).forEach(([ending, before, after]) => {
        if (before && !body.includes(before)) { console.log("Edit not found in " + ending + ": " + before); process.exit(1); }
        body = before ? body.replace(before, after) : body + after;  // no old text: add to the end
      });
    }
    response.setHeader("Content-Type", type);
    response.end(body);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { url: "http://localhost:" + server.address().port + "/", close: () => server.close() };
}

/* ---- Browser ------------------------------------------------------------- */

// Runs in the page before its own scripts. Gives the page a microphone made of
// sound from the computer: a tone, or a voice file. It works the same in all
// three browsers. The site's own recording and converting code still runs.
function imitateMicrophone(voiceUrl) {
  let begin = () => {};  // starts the voice file
  if (!navigator.mediaDevices) Object.defineProperty(navigator, "mediaDevices", { value: {} });
  // Hold on to it. Otherwise WebKit may discard the object, and this change with
  // it, and then the real microphone is asked for and refused.
  window.pretendDevices = navigator.mediaDevices;
  navigator.mediaDevices.getUserMedia = async () => {
    const audio = new (window.AudioContext || window.webkitAudioContext)();
    const output = audio.createMediaStreamDestination();
    if (voiceUrl) {
      const sound = await audio.decodeAudioData(await (await fetch(voiceUrl)).arrayBuffer());
      begin = () => {
        const source = audio.createBufferSource();
        source.buffer = sound;
        source.connect(output);
        source.start();
      };
    } else {
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      volume.gain.value = 0.2;
      tone.connect(volume).connect(output);
      tone.start();
    }
    await audio.resume();
    return output.stream;
  };

  // The WebKit used for these checks has no recorder, although Safari does.
  // This stand-in returns the voice file, or a second of silence, so the rest
  // of each test can be checked. It says NOTHING about recording in Safari.
  if (!window.MediaRecorder) {
    window.MediaRecorder = class extends EventTarget {
      constructor() { super(); this.state = "inactive"; this.mimeType = "audio/wav"; }
      start() { this.state = "recording"; setTimeout(() => this.dispatchEvent(new Event("start"))); }
      async stop() {
        this.state = "inactive";
        const silence = new Uint8Array(44 + 32000);
        silence.set(new TextEncoder().encode("RIFF"), 0);
        silence.set(new TextEncoder().encode("WAVEfmt "), 8);
        silence.set(new TextEncoder().encode("data"), 36);
        const view = new DataView(silence.buffer);
        [[4, 32036], [16, 16], [24, 16000], [28, 32000], [40, 32000]].forEach(([place, value]) => view.setUint32(place, value, true));
        [[20, 1], [22, 1], [32, 2], [34, 16]].forEach(([place, value]) => view.setUint16(place, value, true));
        const data = voiceUrl ? await (await fetch(voiceUrl)).blob() : new Blob([silence], { type: "audio/wav" });
        this.dispatchEvent(Object.assign(new Event("dataavailable"), { data: data }));
        this.dispatchEvent(new Event("stop"));
      }
    };
    return;
  }
  // The voice file starts when recording does, so its first word is not lost.
  const start = MediaRecorder.prototype.start;
  MediaRecorder.prototype.start = function (...details) { begin(); return start.apply(this, details); };
}

// Opens a browser. allow is a pattern for outside addresses a check may use.
export async function openBrowser(site, { allow = /fonts\.(googleapis|gstatic)\.com/, voiceUrl = "", microphone = true } = {}) {
  const name = ["chromium", "firefox", "webkit"].includes(process.argv.at(-1)) ? process.argv.at(-1) : "chromium";
  const browser = await playwright[name].launch({
    // Use the installed Chrome instead of the downloaded Chromium, if asked
    ...(process.env.ACT_CHROME ? { channel: "chrome" } : {}),
    args: name === "chromium" ? ["--autoplay-policy=no-user-gesture-required"] : [],
    firefoxUserPrefs: { "media.autoplay.default": 0, "media.autoplay.blocking_policy": 0 }
  });
  console.log("Browser: " + name + " " + browser.version());

  // A new visitor with nothing stored. width 375 is the size of a phone.
  // ACT_PROXY=1 is for a computer whose network replaces site certificates.
  async function newPage(width = 1200) {
    const context = await browser.newContext({ ignoreHTTPSErrors: Boolean(process.env.ACT_PROXY), viewport: { width: width, height: width < 500 ? 740 : 900 } });
    await context.route((url) => !["localhost", "127.0.0.1"].includes(url.hostname) && !allow.test(url.href), (route) => route.abort());
    if (microphone) await context.addInitScript(imitateMicrophone, voiceUrl);
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on("pageerror", (error) => check("no script error on " + page.url(), false, error.message));
    page.on("dialog", (dialog) => dialog.accept());
    return page;
  }

  return {
    name, newPage,
    // Enter an ID as a participant would
    async signIn(page, id = "TEST01", visit = 1, code) {
      await page.goto(site.url + "tests/");
      if (await page.isVisible("#btn-change")) await page.click("#btn-change");
      await page.fill("#participant-id", id);
      await page.fill("#visit", String(visit));
      if (code !== undefined) await page.fill("#access-code", code);
      await page.click("#btn-continue");
      await page.waitForTimeout(250);
    },
    // Close, report, and tell run-all.mjs whether everything passed
    async finish() {
      await browser.close();
      site.close();
      console.log(failures ? failures + " FAILED" : "All passed");
      process.exit(failures ? 1 : 0);
    }
  };
}

// The newest saved record in this page's browser
export const lastRecord = (page) => page.evaluate(() => ACT.getRecords().at(-1));

// Does anything stick out past the side of the screen?
// Waits for the page to load and be drawn twice, so its styles are in place.
export const fits = async (page) => {
  await page.waitForLoadState("load");
  return page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(document.documentElement.scrollWidth <= innerWidth)))));
};
