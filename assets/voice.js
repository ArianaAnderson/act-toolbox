/* ==========================================================================
   ACT voice tools, shared by the spoken tests
   ==========================================================================
   Used by verbal-fluency/, word-list/, voice-sample/, spoken-tasks/, stroop/,
   and digit-span/.
   Animal Naming came first and has its own copy of these steps in recorder.js.

     ACTVoice.openMicrophone()            ask permission and start the level bar
     ACTVoice.record(seconds, options)    record; see the function for options
     ACTVoice.closeMicrophone()           turn the microphone off
     ACTVoice.loadSpeechModel(model)      start the download early
     ACTVoice.transcribe(audio, ...)      recording to words and voice measures
     ACTVoice.estimateAffect(audio, ...)  recording to emotion estimates
     ACTVoice.readWords(text)             transcript to emotion estimates
     ACTVoice.speak(text)                 say something aloud

   Audio never leaves the browser through this file. transcriber.js does the
   listening on this device.
   ========================================================================== */

const ACTVoice = (function () {
  "use strict";

  const SPEECH_SAMPLE_RATE = 16000;  // samples per second the speech model needs
  const VOICE_LEVEL = 0.02;          // loudness (0 to 1) that counts as a voice

  // Phones and tablets get the smaller model, because the larger one can use up
  // their memory and close the page. iPads report themselves as Macs.
  const isHandheld = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent)) || navigator.deviceMemory < 4;
  const affectModels = isHandheld ? ACT_CONFIG.affectModels.slice(0, 1) : ACT_CONFIG.affectModels;
  const defaultModel = isHandheld ? ACT_CONFIG.smallSpeechModel : ACT_CONFIG.largeSpeechModel;

  let stream = null;        // live microphone audio
  let audioContext = null;  // browser audio engine
  let analyser = null;      // measures loudness
  let heardVoice = false;   // true once sound passes VOICE_LEVEL
  let onLost = null;        // called if the microphone disconnects

  /* ---- Microphone --------------------------------------------------------- */

  // Turn a microphone error into instructions the participant can follow.
  function explain(error) {
    const messages = {
      NotAllowedError: "Microphone access is blocked. Allow the microphone for this site in your browser settings, then try again.",
      NotFoundError: "No microphone was found. Connect one, then try again.",
      NotReadableError: "Another app may be using your microphone. Close it, then try again."
    };
    return messages[error.name] || "The microphone could not be started. Reload the page and try again.";
  }

  // Asks permission and starts the level bar. Throws an Error whose message can
  // be shown to the participant. whenHeard runs once a voice is heard.
  async function openMicrophone(whenHeard) {
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      throw new Error("This browser cannot record audio here. Open this page in a current version of Chrome, Safari, Edge, or Firefox.");
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        // Clean-up is off so the voice is as natural as possible for analysis.
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      await audioContext.resume();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;
      audioContext.createMediaStreamSource(stream).connect(analyser);
      stream.getAudioTracks()[0].addEventListener("ended", () => { if (onLost) onLost(); });
    } catch (error) {
      closeMicrophone();
      throw new Error(explain(error));
    }
    heardVoice = false;
    let told = false;
    const bars = document.querySelectorAll(".level-fill");
    // Runs before each screen redraw until closeMicrophone() removes analyser.
    (function drawLevel() {
      if (!analyser) return;
      const samples = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(samples);
      const loudness = Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
      // Multiplied so that normal speech fills a good part of the bar.
      bars.forEach((bar) => bar.style.setProperty("--level", Math.min(1, loudness * 6)));
      if (loudness > VOICE_LEVEL) heardVoice = true;
      if (heardVoice && !told) { told = true; if (whenHeard) whenHeard(); }
      requestAnimationFrame(drawLevel);
    })();
  }

  // Turn the microphone off. The browser's recording light goes out.
  function closeMicrophone() {
    if (stream) stream.getTracks().forEach((track) => track.stop());
    stream = null;
    analyser = null;
  }

  /* ---- Recording ---------------------------------------------------------- */

  // Records for up to `seconds`. Returns { stop, started, finished }:
  //   stop()     ends early
  //   started    promise of the time recording began, on the clock of
  //              performance.now(). Stroop needs it to time answers.
  //   finished   promise of { file, extension, seconds, startedDate, heard,
  //              speechAudio }. speechAudio is null if it could not be prepared.
  // options.onTick(secondsLeft, fractionDone) runs several times a second.
  function record(seconds, options) {
    const settings = options || {};
    const pieces = [];       // recorded audio, as the browser delivers it
    const recorder = new MediaRecorder(stream);
    let startedAt = 0;
    let startedDate = null;
    let ticker = 0;
    let timer = 0;
    heardVoice = false;  // now tracks this recording only

    // Safe to call twice, for example by the timer and the button
    let tellStarted;
    const started = new Promise((resolve) => { tellStarted = resolve; });
    const stop = () => { if (recorder.state !== "inactive") recorder.stop(); };
    onLost = stop;  // keep what was said if the microphone is unplugged

    const finished = new Promise((resolve, reject) => {
      recorder.addEventListener("dataavailable", (event) => { if (event.data.size) pieces.push(event.data); });
      recorder.addEventListener("error", reject);
      // The time begins only once the browser is truly recording.
      recorder.addEventListener("start", () => {
        startedAt = performance.now();
        startedDate = new Date();
        tellStarted(startedAt);
        timer = setTimeout(stop, seconds * 1000);
        ticker = setInterval(() => {
          const elapsed = Math.min(seconds, (performance.now() - startedAt) / 1000);
          if (settings.onTick) settings.onTick(Math.ceil(seconds - elapsed), elapsed / seconds);
        }, 100);
      });
      recorder.addEventListener("stop", async () => {
        clearTimeout(timer);
        clearInterval(ticker);
        onLost = null;
        const original = new Blob(pieces, { type: recorder.mimeType });
        const result = {
          file: original,
          extension: original.type.includes("mp4") ? "m4a" : original.type.includes("ogg") ? "ogg" : "webm",
          seconds: Math.min(seconds, (performance.now() - startedAt) / 1000),
          startedDate: startedDate || new Date(),
          heard: heardVoice,
          speechAudio: null
        };
        try {
          const audio = await audioContext.decodeAudioData(await original.arrayBuffer());
          const count = Math.min(audio.length, Math.floor(seconds * audio.sampleRate));
          result.file = makeWav(audio, count);
          result.extension = "wav";
          result.seconds = count / audio.sampleRate;
          result.speechAudio = await makeSpeechAudio(audio, result.seconds);
        } catch (error) {
          // Keep the original recording if it could not be converted.
        }
        resolve(result);
      });
    });
    recorder.start();
    return { stop: stop, started: started, finished: finished };
  }

  // Convert to one channel at the rate the speech model needs.
  async function makeSpeechAudio(audio, seconds) {
    const converter = new OfflineAudioContext(1, Math.ceil(seconds * SPEECH_SAMPLE_RATE), SPEECH_SAMPLE_RATE);
    const source = converter.createBufferSource();
    source.buffer = audio;
    source.connect(converter.destination);
    source.start();
    return (await converter.startRendering()).getChannelData(0);
  }

  // Build a 16-bit, single-channel WAV file from decoded audio.
  function makeWav(audio, sampleCount) {
    const HEADER_BYTES = 44;
    const view = new DataView(new ArrayBuffer(HEADER_BYTES + sampleCount * 2));
    // Put letters into the file, one byte each
    const text = (offset, value) => Array.from(value).forEach((letter, i) => view.setUint8(offset + i, letter.charCodeAt(0)));
    // Standard WAV header. "true" means little-endian, which WAV requires.
    text(0, "RIFF");
    view.setUint32(4, HEADER_BYTES - 8 + sampleCount * 2, true);
    text(8, "WAVEfmt ");
    view.setUint32(16, 16, true);                    // length of format section
    view.setUint16(20, 1, true);                     // 1 = uncompressed audio
    view.setUint16(22, 1, true);                     // one channel (mono)
    view.setUint32(24, audio.sampleRate, true);      // samples per second
    view.setUint32(28, audio.sampleRate * 2, true);  // bytes per second
    view.setUint16(32, 2, true);                     // bytes per sample
    view.setUint16(34, 16, true);                    // bits per sample
    text(36, "data");
    view.setUint32(40, sampleCount * 2, true);
    // Average all channels into one, then scale -1..1 to 16-bit whole numbers.
    const channels = Array.from({ length: audio.numberOfChannels }, (_, c) => audio.getChannelData(c));
    for (let i = 0; i < sampleCount; i += 1) {
      const mixed = channels.reduce((sum, channel) => sum + channel[i], 0) / channels.length;
      view.setInt16(HEADER_BYTES + i * 2, Math.round(Math.max(-1, Math.min(1, mixed)) * 32767), true);
    }
    return new Blob([view], { type: "audio/wav" });
  }

  /* ---- Listening: speech to text and voice analysis ------------------------ */

  let worker = null;       // transcriber.js, once started
  let lastJob = 0;         // number of the newest job
  const jobs = new Map();  // job number -> { resolve, reject, onProgress }

  // Start transcriber.js in the background and pass its messages to the job
  // each one belongs to.
  function startWorker() {
    if (worker) return;
    worker = new Worker("../assets/transcriber.js", { type: "module" });
    worker.addEventListener("message", ({ data }) => {
      const job = jobs.get(data.id);
      // Download progress has no job number, so every waiting job hears it.
      if (data.type === "progress") jobs.forEach((item) => item.onProgress("Getting the speech model. This happens once in each browser.", data.percent / 100, "download"));
      if (!job) return;
      if (data.type === "part") job.onProgress("Listening to the recording.", (data.done + 0.5) / data.total, "listen");
      if (data.type === "result") { jobs.delete(data.id); job.resolve(data); }
      if (data.type === "error") { jobs.delete(data.id); job.reject(new Error(data.message)); }
    });
    // Runs if the speech tools cannot start, for example with no connection. The
    // next job starts a new worker, so "Try again" works.
    const stop = () => {
      if (worker) worker.terminate();
      worker = null;
      jobs.forEach((job) => job.reject(new Error("The speech tools could not start.")));
      jobs.clear();
    };
    worker.addEventListener("error", stop);
    worker.addEventListener("message", ({ data }) => { if (data.type === "stopped") stop(); });
  }

  // Give the worker one job. Returns a promise of its result message.
  // onProgress(message, fraction, stage): stage is "download" or "listen".
  function runJob(message, onProgress) {
    return new Promise((resolve, reject) => {
      lastJob += 1;
      jobs.set(lastJob, { resolve: resolve, reject: reject, onProgress: onProgress || (() => {}) });
      try {
        startWorker();
        worker.postMessage(Object.assign({ id: lastJob }, message));
      } catch (error) {
        jobs.delete(lastJob);
        reject(error);
      }
    });
  }

  // Download the model while the participant reads the instructions.
  function loadSpeechModel(model) {
    try { startWorker(); worker.postMessage({ type: "load", model: model || defaultModel }); } catch (error) { /* transcribe() reports it */ }
  }

  // Promise of { text, voice }. Rejects if the recording cannot be transcribed.
  // connected is true for ordinary speech, which adds voice arousal.
  function transcribe(audio, onProgress, model, connected) {
    if (!audio) return Promise.reject(new Error("The recording could not be prepared."));
    return runJob({ type: "transcribe", model: model || defaultModel, audio: audio, connected: Boolean(connected) }, onProgress);
  }

  // Promise of { affect }, for example { affect: { NEU: 0.7, SAD: 0.3 } }.
  function estimateAffect(audio, onProgress) {
    return runJob({ type: "affect", models: affectModels, audio: audio }, onProgress);
  }

  // Emotion in what was said, rather than how. Promise of { affect }, for
  // example { affect: { happiness: 0.6, neutral: 0.4 } }, or null if too few words.
  function readWords(text) {
    return runJob({ type: "words", model: ACT_CONFIG.wordEmotionModel, text: text });
  }

  /* ---- Speaking ----------------------------------------------------------- */

  // Say something with the browser's built-in voice. Finishes when the voice
  // does, or after a time limit, because some browsers never report the end.
  function speak(text) {
    return new Promise((resolve) => {
      const speech = new SpeechSynthesisUtterance(text);
      speech.lang = "en-US";
      speech.onend = resolve;
      speech.onerror = resolve;
      setTimeout(resolve, 2000 + text.length * 120);
      window.speechSynthesis.speak(speech);
    });
  }

  return {
    defaultModel, affectModels, isHandheld,
    openMicrophone, closeMicrophone, record,
    loadSpeechModel, transcribe, estimateAffect, readWords, speak
  };
})();
