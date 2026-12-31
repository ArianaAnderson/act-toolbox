/* ==========================================================================
   Speech to text and voice analysis, inside the browser
   ==========================================================================
   Turns a recording into words, measures the voice, and can estimate emotion.
   Used by every voice test. It runs as a Web Worker, which is a separate
   background thread, so the page stays responsive while it works.

   PRIVACY: the audio is never sent anywhere. The speech model is downloaded
   TO this computer, and the recording is processed here.

   What is downloaded, once per browser (it is then kept in the cache):
     - Transformers.js, the library that runs the model, from jsDelivr
     - Whisper, OpenAI's open speech model, from Hugging Face
     - For the Voice Sample only, ACT's own models that find emotion in the
       voice and in the words, from this website
   Model names are set in config.js.

   Messages from the page (voice.js, or recorder.js in animal-naming):
     { type: "load", model }                  download and prepare the model
     { type: "transcribe", id, model, audio, connected }
                                              audio is 16,000 samples a second.
                                              connected is true for ordinary
                                              speech, and adds voice arousal
     { type: "affect", id, models, audio }    estimate emotion from the voice.
                                              models is a list; they are averaged
     { type: "words", id, model, text }
                                              estimate emotion from the words
   Messages back to the page:
     { type: "progress", percent }            download progress
     { type: "ready" }                        model is ready
     { type: "part", id, done, total }        progress through the recording
     { type: "result", id, text, voice }      finished transcript, voice measures
     { type: "result", id, affect }           emotion estimates that add to 1. From
                                              words, null if there are too few
     { type: "error", id, message }           something failed
     { type: "stopped" }                      the library could not be downloaded.
                                              voice.js then starts afresh

   Scoring is separate, in each test's own folder.
   ========================================================================== */

import { measureVoice } from "./vocal.js";
import { findArousal } from "./arousal.js";
import { cutPassages, toShares, averageShares } from "./word-emotion.js";

/* ---- The library that runs the models ------------------------------------ */

// The version is fixed so an update to the library cannot change the results.
const LIBRARY = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.4.0";
let library = null;  // a promise of the library, once asked for

// Gets the library the first time it is needed. It is not imported at the top of
// this file, because Firefox does not report it when such an import is blocked,
// and the page would wait forever.
function getLibrary() {
  library = library || import(LIBRARY).then((loaded) => {
    const { env } = loaded;
    // The emotion models are stored on this website. Their folders in config.js
    // are counted from voice-sample/.
    env.localModelPath = new URL("../voice-sample/", import.meta.url).pathname;
    openFile = env.fetch;
    env.fetch = fetchOnce;
    return loaded;
  }, () => {
    postMessage({ type: "stopped" });
    throw new Error("The speech tools could not start.");
  });
  return library;
}

// The library opens each file on this website twice: once to see how large it
// is, and once to read it. It leaves the first copy unread, and browsers then
// make the second wait, which can stop a large file from ever arriving. So
// close the first copy when the second is asked for.
const opened = new Map();  // web address -> the copy opened first
let openFile;               // the library's own way to open a file
async function fetchOnce(address, options) {
  const url = String(address && address.url || address);
  if (!/\/(affect|word)-models\//.test(url)) return openFile(address, options);
  const earlier = opened.get(url);
  opened.delete(url);
  // A copy that is being read cannot be closed, and does not need to be.
  if (earlier && !earlier.body.locked) await earlier.body.cancel().catch(() => {});
  // "no-store": the library keeps its own saved copy, so the browser need not.
  const response = await openFile(address, { ...options, cache: "no-store" });
  if (!response.ok || !response.body) return response;
  if (!earlier) { opened.set(url, response); return response; }
  // The website sends files compressed, so the size it states is too small, and
  // the library would keep moving the file to make room. State the true size.
  // Kept in memory, not as a blob: browsers may put a large blob on disk, and
  // refuse it when they allow too little space there.
  const file = await response.arrayBuffer();
  return new Response(file, { headers: { "content-length": String(file.byteLength) } });
}

/* ---- Settings ------------------------------------------------------------ */
const SAMPLE_RATE = 16000;      // samples per second that Whisper requires
const MAX_PART_SECONDS = 28;    // Whisper listens to at most 30 seconds at once
const MIN_PART_SECONDS = 15;    // earliest place to look for a pause to cut at
const WINDOW_SECONDS = 0.3;     // length of the pause to look for
const SILENCE_LEVEL = 0.003;    // a part with nothing louder than this is skipped

const AFFECT_SECONDS = 8;       // length of each piece checked for emotion. If this
                                // changes, change test_affect.py and test again.

const models = new Map();       // model name -> the loaded model, or a promise of it
let queue = Promise.resolve();  // work is done one job at a time, in order

/* ---- Load a model -------------------------------------------------------- */

// task is the kind of model, in the words Transformers.js uses. Asking twice
// returns the same model rather than downloading it again.
function load(model, task) {
  if (models.has(model)) return models.get(model);
  const files = {};  // bytes downloaded so far, for each file of the model
  // The emotion models come from this site, and the speech model from Hugging Face.
  // Jobs run one at a time, so this cannot change in the middle of a download.
  const onThisSite = task === "audio-classification" || task === "text-classification";
  const loading = getLibrary().then(({ pipeline, env }) => {
    env.allowLocalModels = onThisSite;
    return pipeline(task, model, {
      device: "wasm",  // runs in every current browser, with or without a graphics card
      dtype: "q8",     // compressed model: a smaller download with similar accuracy
      local_files_only: onThisSite,  // never look elsewhere for the emotion models
      progress_callback: (event) => {
        if (event.status !== "progress" || !event.total) return;
        // Files arrive side by side, so add them up for one percentage.
        files[event.file] = { loaded: event.loaded, total: event.total };
        // Total of "loaded" or "total" bytes over all files
        const sum = (key) => Object.values(files).reduce((total, file) => total + file[key], 0);
        postMessage({ type: "progress", percent: Math.floor(100 * sum("loaded") / sum("total")) });
      }
    });
  });
  models.set(model, loading);
  // After a failure, such as a lost connection, the next request tries again.
  loading.catch(() => models.delete(model));
  return loading;
}

// The speech-to-text model
const loadSpeech = (model) => load(model, "automatic-speech-recognition");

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

// Words and voice measures for one recording. Word lists and single answers
// are not connected speech, so voice arousal is not worked out for them.
async function transcribe(id, model, audio, connected) {
  const transcriber = await loadSpeech(model);
  const parts = splitAtPauses(audio).filter(hasSound);
  const text = [];
  for (let i = 0; i < parts.length; i += 1) {
    postMessage({ type: "part", id: id, done: i, total: parts.length });
    const result = await transcriber(parts[i]);
    text.push(result.text.trim());
  }
  const voice = measureVoice(audio);
  const arousal = connected ? findArousal(audio) : undefined;
  if (arousal !== undefined) voice.voice_arousal = arousal;
  postMessage({ type: "result", id: id, text: text.join(" "), voice: voice });
}

/* ---- Estimate emotion ---------------------------------------------------- */

// Combines the opinions of several models about one piece of speech. Their
// shares are multiplied, so an emotion needs support from every model, then
// scaled to add to 1. This is how the models were tested together.
function combine(opinions) {
  const joined = {};
  opinions.flat().forEach(({ label, score }) => {
    joined[label] = (joined[label] || 0) + Math.log(Math.max(score, 1e-9)) / opinions.length;
  });
  Object.keys(joined).forEach((label) => { joined[label] = Math.exp(joined[label]); });
  const total = Object.values(joined).reduce((sum, share) => sum + share, 0);
  Object.keys(joined).forEach((label) => { joined[label] /= total; });
  return joined;
}

// Checks the recording in short pieces and averages them. Returns, for example,
// { NEU: 0.7, SAD: 0.2, ... }. The labels come from the models.
async function estimateAffect(id, models, audio) {
  const classifiers = [];
  for (const model of models) classifiers.push(await load(model, "audio-classification"));
  const size = AFFECT_SECONDS * SAMPLE_RATE;
  const parts = [];
  for (let start = 0; start < audio.length; start += size) parts.push(audio.subarray(start, start + size));
  // Pieces under two seconds, or silent, say little about emotion.
  const useful = parts.filter((part) => part.length >= 2 * SAMPLE_RATE && hasSound(part));
  const affect = {};
  for (let i = 0; i < useful.length; i += 1) {
    postMessage({ type: "part", id: id, done: i, total: useful.length });
    const opinions = [];
    for (const classify of classifiers) opinions.push(await classify(useful[i], { top_k: null }));
    Object.entries(combine(opinions)).forEach(([label, share]) => { affect[label] = (affect[label] || 0) + share / useful.length; });
  }
  postMessage({ type: "result", id: id, affect: affect });
}

/* ---- Estimate emotion from the words ------------------------------------- */

// Reads the transcript in passages of whole sentences, up to 80 words each. Returns, for example,
// { happiness: 0.5, neutral: 0.4, ... }. The text stays on this device.
async function readWords(id, model, text) {
  const passages = cutPassages(text);
  if (!passages.length) { postMessage({ type: "result", id: id, affect: null }); return; }
  const classify = await load(model, "text-classification");
  const scored = [];
  for (const passage of passages) scored.push({ text: passage, shares: toShares(await classify(passage, { top_k: null })) });
  postMessage({ type: "result", id: id, affect: averageShares(scored) });
}

/* ---- Messages from the page ---------------------------------------------- */

self.addEventListener("message", (event) => {
  const { type, id, model, models, audio, connected, text } = event.data;
  // Each job waits for the one before it.
  queue = queue.then(async () => {
    try {
      if (type === "load") { await loadSpeech(model); postMessage({ type: "ready" }); }
      if (type === "transcribe") await transcribe(id, model, audio, connected);
      if (type === "affect") await estimateAffect(id, models, audio);
      if (type === "words") await readWords(id, model, text);
    } catch (error) {
      postMessage({ type: "error", id: id, message: String(error && error.message || error) });
    }
  });
});
