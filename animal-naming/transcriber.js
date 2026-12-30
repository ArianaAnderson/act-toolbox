/* ==========================================================================
   Animal Naming Test: speech to text, inside the browser
   ==========================================================================
   Turns a recording into words. It runs as a Web Worker, which is a separate
   background thread, so the page stays responsive while it works.

   PRIVACY: the audio is never sent anywhere. The speech model is downloaded
   TO this computer, and the recording is processed here.

   What is downloaded, once per browser (it is then kept in the cache):
     - Transformers.js, the library that runs the model, from jsDelivr
     - Whisper, OpenAI's open speech model, from Hugging Face

   Messages from recorder.js:
     { type: "load", model }                  download and prepare the model
     { type: "transcribe", id, audio }        audio is 16,000 samples a second
   Messages back to recorder.js:
     { type: "progress", percent }            download progress
     { type: "ready" }                        model is ready
     { type: "part", id, done, total }        progress through the recording
     { type: "result", id, text }             finished transcript
     { type: "error", id, message }           something failed

   Scoring is separate. See scorer.js.
   ========================================================================== */

// The version is fixed so an update to the library cannot change the results.
import { pipeline, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.4.0";

env.allowLocalModels = false;  // the model is on Hugging Face, not in this repo

/* ---- Settings ------------------------------------------------------------ */
const SAMPLE_RATE = 16000;      // samples per second that Whisper requires
const MAX_PART_SECONDS = 28;    // Whisper listens to at most 30 seconds at once
const MIN_PART_SECONDS = 15;    // earliest place to look for a pause to cut at
const WINDOW_SECONDS = 0.3;     // length of the pause to look for
const SILENCE_LEVEL = 0.003;    // a part with nothing louder than this is skipped

let transcriber = null;         // the loaded model, or the promise of one

/* ---- Load the model ------------------------------------------------------ */

function load(model) {
  if (transcriber) return transcriber;
  const files = {};  // bytes downloaded so far, for each file of the model
  transcriber = pipeline("automatic-speech-recognition", model, {
    device: "wasm",  // runs in every current browser, with or without a graphics card
    dtype: "q8",     // compressed model: a smaller download with similar accuracy
    progress_callback: (event) => {
      if (event.status !== "progress" || !event.total) return;
      files[event.file] = { loaded: event.loaded, total: event.total };
      const sum = (key) => Object.values(files).reduce((total, file) => total + file[key], 0);
      postMessage({ type: "progress", percent: Math.floor(100 * sum("loaded") / sum("total")) });
    }
  });
  // After a failure, such as a lost connection, the next request tries again.
  transcriber.catch(() => { transcriber = null; });
  return transcriber;
}

/* ---- Split the recording at pauses --------------------------------------- */

// Loudness (root mean square) of the audio between two positions.
function loudness(audio, start, end) {
  let sum = 0;
  for (let i = start; i < end; i += 1) sum += audio[i] * audio[i];
  return Math.sqrt(sum / Math.max(1, end - start));
}

// Cuts long audio at the quietest moment, so no word is cut in half. The parts
// do not overlap, so no animal can be heard twice.
function splitAtPauses(audio) {
  const windowSize = Math.round(WINDOW_SECONDS * SAMPLE_RATE);
  const parts = [];
  let start = 0;
  while (audio.length - start > MAX_PART_SECONDS * SAMPLE_RATE) {
    const last = start + MAX_PART_SECONDS * SAMPLE_RATE - windowSize;
    let quietest = Infinity;
    let cut = last;
    for (let i = start + MIN_PART_SECONDS * SAMPLE_RATE; i <= last; i += windowSize / 4) {
      const level = loudness(audio, i, i + windowSize);
      if (level < quietest) { quietest = level; cut = i + windowSize / 2; }
    }
    parts.push(audio.subarray(start, cut));
    start = cut;
  }
  parts.push(audio.subarray(start));
  return parts;
}

// True if any moment is loud enough to be speech. Whisper can invent words
// when it is given silence, so silent parts are never sent to it.
function hasSound(audio) {
  const windowSize = Math.round(WINDOW_SECONDS * SAMPLE_RATE);
  for (let i = 0; i < audio.length; i += windowSize) {
    if (loudness(audio, i, Math.min(audio.length, i + windowSize)) > SILENCE_LEVEL) return true;
  }
  return false;
}

/* ---- Transcribe ---------------------------------------------------------- */

async function transcribe(id, audio) {
  const model = await transcriber;
  const parts = splitAtPauses(audio).filter(hasSound);
  const text = [];
  for (let i = 0; i < parts.length; i += 1) {
    postMessage({ type: "part", id: id, done: i, total: parts.length });
    const result = await model(parts[i]);
    text.push(result.text.trim());
  }
  postMessage({ type: "result", id: id, text: text.join(" ") });
}

self.addEventListener("message", async (event) => {
  const { type, id, model, audio } = event.data;
  try {
    if (type === "load") { await load(model); postMessage({ type: "ready" }); }
    if (type === "transcribe") { await load(model); await transcribe(id, audio); }
  } catch (error) {
    postMessage({ type: "error", id: id, message: String(error && error.message || error) });
  }
});
