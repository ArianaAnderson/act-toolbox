/* ==========================================================================
   Draws the five pictures in docs/diagrams/
   Run from the checks/ folder, after "npm install" there:
        node ../docs/diagrams.mjs

   What each picture says was read from the code named in docs/DIAGRAMS.md. If
   that code changes, change the text here and run this again. No internet needed.
   ========================================================================== */

import fs from "node:fs";
import { createRequire } from "node:module";

// Playwright is installed in checks/, where this is run
const playwright = createRequire(process.cwd() + "/")("playwright");
const folder = new URL("diagrams/", import.meta.url);
fs.mkdirSync(folder, { recursive: true });

/* ---- Building blocks ------------------------------------------------------ */

// Who runs each place. The color is the same in every picture.
const PLACES = {
  github: ["GitHub", "#073363", "#e6eff9"], jsdelivr: ["jsDelivr", "#b3470b", "#fdeee3"], hugging: ["Hugging Face", "#7a5a00", "#fdf4d3"],
  google: ["Google", "#1a6b3c", "#e5f5eb"], device: ["Participant's device", "#5b2c83", "#f2eaf9"], cloud: ["Temporary cloud workspace", "#555", "#eee"],
  public: ["Public research data", "#0b6470", "#e2f4f6"]
};
const tag = (place, text) => `<span class="tag" style="background:${PLACES[place][1]}">${text || PLACES[place][0]}</span>`;
// A colored box. dashed means it happens only sometimes, or is turned off.
const box = (place, title, text, dashed) => `<div class="box${dashed ? " dashed" : ""}" style="border-color:${PLACES[place][1]};background:${PLACES[place][2]}"><b>${title}</b>${text ? `<p>${text}</p>` : ""}</div>`;
const arrow = (direction, label, dashed) => {
  const line = direction === "right" ? '<path d="M2 12H48M38 3l11 9-11 9"/>' : '<path d="M12 2V32M3 23l9 10 9-10"/>';
  const size = direction === "right" ? 'width="52" height="24"' : 'width="24" height="36"';
  return `<div class="arrow ${direction}">${label ? `<small>${label}</small>` : ""}<svg ${size} fill="none" stroke="#456" stroke-width="3"${dashed ? ' stroke-dasharray="6 5"' : ""}>${line}</svg></div>`;
};
const row = (columns, ...cells) => `<div class="row" style="grid-template-columns:${columns}">${cells.join("")}</div>`;
const code = (text) => `<code>${text}</code>`;

/* ---- The pictures --------------------------------------------------------- */

const source = (place, title, files, when) => row("250px 1fr 64px", `<div class="who">${tag(place)}<p>${title}</p></div>`, box(place, files, when), arrow("right"));
const step = (number, what, files, places) => `<div class="step"><i>${number}</i><div>${what}</div><div>${files}</div><div>${places}</div></div>`;

const PICTURES = {
  "1-where-files-come-from": ["Where every website file comes from", `
    <div class="split"><div class="stack">
      ${source("github", "GitHub Pages, from your act-toolbox repository", "Every page, test, form, and scoring rule", "Test pages, word lists, answer keys, " + code("config.js") + ", " + code("session.js") + ". Loaded when a page opens.")}
      ${source("github", "Same repository", "<u>Your trained models</u>", "Emotion in the voice: Whisper part (63 MB) and WavLM part (135 MB). Emotion in the words (124 MB). Voice arousal (a small file). Loaded only for the tests that use them.")}
      ${source("jsdelivr", "Public software library", "Transformers.js 4.4.0 and its engine", "The software that runs speech models inside the browser. Loaded at the first spoken test.")}
      ${source("hugging", "Public models, not yours", "Whisper small.en or base.en, by OpenAI", "Turns speech into words. Small (about 250 MB) on computers. Base (about 80 MB) on phones, and for Digit Span.")}
      ${source("google", "Google Fonts", "Two fonts", "Appearance only. The tests work without them.")}
    </div><div class="tall">${tag("device")}<h2>The browser</h2><p>All files come here.</p><p>Tests run here.</p><p>Speech becomes words here.</p><p><b>Scores are worked out here.</b></p><p>Large models are kept in the browser, so later visits usually skip the download.</p></div></div>
    <p class="note"><b>Not used by the website:</b> Perplexity's cloud, ${code("/home/user/workspace")}, and your computer. <b>Your trained models are not on Hugging Face.</b></p>`],

  "2-start-to-final-score": ["From opening the website to the final score", `
    <div class="step head"><i></i><div>What happens</div><div>Files that do it</div><div>From, or kept at</div></div>
    ${step(1, "<b>Open the Tests page</b>, or a link to one test", code("tests/index.html") + " " + code("tests.js"), tag("github"))}
    ${step(2, "<b>Enter participant ID and visit</b>", code("tests.js") + " " + code("session.js"), tag("github"))}
    ${step(3, "<b>The chosen test opens</b>", "That test's " + code("index.html") + ", plus " + code("config.js") + " " + code("session.js"), tag("github"))}
    <div class="branch"><i>4</i>
      ${box("github", "Forms", "Choose answers<br>" + code("questionnaire.js") + "<br>" + code("forms.js") + " and two more form lists")}
      ${box("github", "Key-press tests", "Press keys or tap<br>" + code("attention.js") + "<br>" + code("reaction-time.js"))}
      ${box("github", "Interviewer ratings", "Staff enter ratings<br>" + code("caps-5.js") + "<br>HAM-A and HAM-D use the form files")}
      ${box("hugging", "Spoken tests", "Record, then Whisper turns speech into words<br>" + code("voice.js") + " or " + code("recorder.js") + "<br>" + code("transcriber.js") + "<br>" + tag("github") + tag("jsdelivr") + tag("hugging"))}
    </div>
    ${step(5, "<b>The browser works out the score</b>", "Form rules: " + code("questionnaire.js") + "<br>Animals and FAS: " + code("scorer.js") + " and word lists<br>Other spoken tests: " + code("tasks.js") + " " + code("scoring.js") + " or the test's own file", tag("github"))}
    ${step(6, "<b>The record is saved in the browser</b>", code("session.js"), tag("device"))}
    ${step(7, "<b>The record is sent to your private Google Sheet</b>", code("session.js") + " to " + code("storage/Code.gs"), tag("google"))}
    ${step(8, "<b>The score is shown</b>, and staff can correct a transcript. The score is then worked out again and the same row is updated", code("review.js") + " or the test's own file", tag("github"))}
    <p class="note">Spoken tests save a first record when recording ends, then add the score once it is ready. If the browser is offline, the record waits and is sent later.</p>`],

  "3-voice-sample-detail": ["Voice Sample: which model does what", `
    <div class="center" style="width:620px">${box("device", "One minute of speech, recorded in the browser", "The sound stays in the browser unless staff save it")}</div>
    ${row("1fr 1fr 1fr", arrow("down"), arrow("down"), arrow("down", "Only if staff press the button", true))}
    ${row("1fr 1fr 1fr",
      box("hugging", "Speech to words", "<b>Whisper</b>, by OpenAI<br>Small on computers, base on phones<br><br>" + tag("hugging", "From Hugging Face")),
      box("github", "Voice measures and arousal", "Pitch, loudness, pauses<br>" + code("vocal.js") + "<br>Arousal, 0 to 100<br>" + code("arousal.js") + " " + code("arousal-model.js") + "<br>" + tag("github", "Your model, from GitHub")),
      box("github", "Emotion in the voice", "8-second pieces<br>" + code("whisper-v2") + " on every device<br>" + code("wavlm-v2") + " added on computers<br><br>" + tag("github", "Your models, from GitHub"), true))}
    ${row("1fr 1fr 1fr", arrow("down"), "<div></div>", "<div></div>")}
    ${row("1fr 1fr 1fr", box("github", "Emotion in the words", "Transcript, up to 80 words at a time<br>" + code("words-v2") + "<br><br>" + tag("github", "Your model, from GitHub")),
      box("device", "Results from this side", "Voice measures<br>Voice arousal<br>Words per minute"), box("device", "Results from this side", "Percent for 5 emotions and neutral<br>Name of the models used", true))}
    ${row("1fr 1fr 1fr", arrow("down"), arrow("down"), arrow("down", "", true))}
    ${box("google", "One row in your private Google Sheet", "Transcript, voice measures, arousal, percent for 6 emotions and neutral in the words, and emotion in the voice if it was run. The sound is not sent.")}
    <p class="note">The emotion and arousal results are exploratory. They are not a measure of mood or PTSD.</p>`],

  "4-where-data-goes": ["Where participant data goes", `
    <div class="flow">
      <section><h2>${tag("device")}</h2>
        ${box("device", "ID and visit", "Kept until the tab closes")}
        ${box("device", "Session record", "ID, visit, date, answers or transcript, and scores. Kept in this browser until deleted")}
        ${box("device", "Waiting list", "Records not sent yet. Tried again whenever the site is open and online")}
        ${box("device", "Voice recording", "In memory only. Lost when the page closes, unless saved as a file")}
      </section>
      <div class="between">${arrow("right", "Records")}<div style="height:150px"></div>${arrow("right", "Sound: off now", true)}</div>
      <section><h2>${tag("google", "Your Google account")}</h2>
        ${box("google", "Receiving script", code("storage/Code.gs") + "<br>Checks each record. It can add data but never sends data back")}
        ${arrow("down")}
        ${box("google", "Private Google Sheet", "<b>Records:</b> one row for each session<br><b>History:</b> every version of each record<br><b>Participants:</b> allowed IDs, if you list them")}
        ${box("google", "Private Drive folder for recordings", "Turned off: " + code("uploadRecordings: false"), true)}
      </section>
      <div class="between top">${arrow("right", "Sheet is read by")}</div>
      <section><h2>${tag("device", "Study staff")}</h2>
        ${box("device", "Open the Sheet", "Only people it is shared with")}
        ${box("device", "Session records page", "Shows only this browser's records. Download as CSV or JSON")}
        ${box("device", "Save a recording", "From the test page, to that computer. Staff choose where to keep it")}
      </section>
    </div>
    <div class="never"><b>Scores, answers, transcripts, and recordings are not sent to:</b> GitHub, Hugging Face, jsDelivr, Google Fonts, or Perplexity.<br>Those that supply files to the browser can still see an ordinary web request, such as the internet address and browser type.</div>
    <p class="note">Delete on the Session records page clears this browser only. The Google Sheet keeps its copy.</p>`],

  "5-how-your-models-got-here": ["How your trained models got onto the website", `
    ${row("1fr 64px 1fr 64px 1fr", box("public", "Public data and starting models", "<b>Voice:</b> CREMA-D, MELD, CMU-MOSEI, EARS<br><b>Words:</b> crowd-enVENT, EmpatheticDialogues, CMU-MOSEI, GoEmotions, MELD<br><b>Starting models:</b> Whisper, WavLM, RoBERTa, from Hugging Face"), arrow("right"),
      box("cloud", "Training, December 2026", "Temporary cloud workspace, run by Perplexity<br>" + code("/home/user/workspace") + "<br><br>Used to make the models. <b>The website never connects to it</b>"), arrow("right"),
      box("github", "Your GitHub repository", "Training code, settings, results, and papers<br><br>" + code("github.com/ArianaAnderson/<wbr>act-toolbox")))}
    ${row("1fr 64px 1fr 64px 1fr", "<div></div>", "<div></div>", "<div></div>", "<div></div>", arrow("down", "Two copies of the models"))}
    ${row("1fr 64px 2.2fr", box("device", "Participant's browser", "Downloads the small copies and runs them there"), `<div class="flip">${arrow("right")}</div>`,
      `<div class="pair">${box("github", "Small copies, for the website", code("voice-sample/affect-models/") + "<br>" + code("voice-sample/word-models/") + "<br>" + code("assets/arousal-model.js"))}${box("github", "Full copies, for researchers", "Release " + code("model-checkpoints-v2") + "<br>The website does not use these. Arousal has no larger copy")}</div>`)}
    <p class="note"><b>Your trained models are on GitHub, not on Hugging Face.</b> The arousal model learned from CREMA-D alone.</p>`]
};

/* ---- Draw ------------------------------------------------------------------ */

const STYLE = `
  * { box-sizing: border-box; } body { margin: 0; font: 20px/1.4 Arial, sans-serif; color: #0b2239; }
  #picture { width: 1500px; padding: 44px 48px 36px; background: #fff; } h1 { color: #073363; font-size: 40px; margin: 0 0 30px; }
  p { margin: 6px 0 0; } code { font: 17px "DejaVu Sans Mono", monospace; background: #ffffffb0; padding: 1px 4px; border-radius: 4px; }
  .tag { display: inline-block; color: #fff; font-size: 17px; font-weight: bold; padding: 4px 11px; border-radius: 14px; margin: 3px 4px 3px 0; }
  .box { border: 3px solid; border-radius: 12px; padding: 15px 18px; height: 100%; } .box > b { font-size: 22px; } .dashed { border-style: dashed; }
  .row { display: grid; gap: 14px; align-items: stretch; margin: 10px 0; } .arrow { display: flex; flex-direction: column; align-items: center; justify-content: center; }
  .arrow small { font-size: 17px; color: #345; text-align: center; margin-bottom: 4px; } .center { margin: 0 auto; text-align: center; }
  .split { display: grid; grid-template-columns: 1fr 300px; gap: 8px; } .stack .row { margin: 0 0 14px; } .who { align-self: center; } .who p { font-size: 18px; }
  .tall { border: 3px solid #5b2c83; background: #f2eaf9; border-radius: 12px; padding: 26px 20px; margin-bottom: 14px; display: flex; flex-direction: column; justify-content: center; } .tall .tag { align-self: flex-start; } .tall h2 { margin: 12px 0 0; } .tall p { margin-top: 16px; }
  .step { display: grid; grid-template-columns: 56px 1fr 1.05fr 230px; gap: 18px; align-items: center; border: 2px solid #b9cbe0; border-radius: 12px; padding: 13px 18px; margin: 9px 0; } .step > div { min-width: 0; line-height: 1.6; }
  .head { border: 0; font-weight: bold; color: #345; padding-block: 0; } i { font-style: normal; } .step:not(.head) > i, .branch > i { width: 44px; height: 44px; border-radius: 50%; background: #073363; color: #fff; display: grid; place-items: center; font-weight: bold; font-size: 22px; }
  .branch { display: grid; grid-template-columns: 56px repeat(3, 1fr) 1.35fr; gap: 14px; align-items: center; padding-left: 20px; margin: 9px 0; } .branch .box { line-height: 1.6; }
  .flow { display: grid; grid-template-columns: 1fr 120px 1.15fr 120px 1fr; gap: 6px; } section { display: flex; flex-direction: column; gap: 14px; } section .box { height: auto; } section h2 { margin: 0; } .between { display: flex; flex-direction: column; justify-content: center; }
  .top { justify-content: flex-start; padding-top: 62px; } .never { border: 3px solid #a12622; background: #fdecea; border-radius: 12px; padding: 16px 20px; margin-top: 26px; } .note { color: #345; margin-top: 22px; } .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; border: 3px solid #073363; border-radius: 16px; padding: 14px; } .flip { display: grid; } .flip svg { transform: scaleX(-1); }`;

const browser = await playwright.chromium.launch();
// Sharp enough to print on one page
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 1.5 });
for (const [name, [title, body]] of Object.entries(PICTURES)) {
  await page.setContent(`<!doctype html><html lang="en"><style>${STYLE}</style><body><div id="picture"><h1>${title}</h1>${body}</div></body></html>`);
  // Stop if anything is wider than the box around it
  const wide = await page.evaluate(() => [...document.querySelectorAll("#picture *")].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth).map((e) => e.className + ": " + e.textContent.slice(0, 60)));
  if (wide.length) throw new Error(name + " does not fit: " + wide.join(" | "));
  await page.locator("#picture").screenshot({ path: new URL(name + ".png", folder).pathname });
  console.log("drew", name);
}
await browser.close();
