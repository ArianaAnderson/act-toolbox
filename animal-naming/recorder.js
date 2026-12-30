/* ==========================================================================
   Animal Naming Test: 60-second voice recorder
   ==========================================================================
   What this script does, in order:
     1. Asks for microphone permission and shows a live level bar.
     2. Counts down 3, 2, 1.
     3. Records for 60 seconds, then stops automatically.
     4. Converts the audio to a WAV file, cut to at most 60 seconds.
     5. Lets the participant listen, save the file, or record again.
     6. Scores the recording automatically and shows the result. The words can
        be corrected and scored again.

   Staff can also score a recording they already have. It skips steps 1 to 3.

   What it does NOT do:
     - It does not upload audio, unless ../assets/config.js turns that on. The
       recording stays in browser memory and is lost when the page closes.
     - It does not hold the speech model or the scoring rules. Those are in
       ../assets/transcriber.js and scorer.js. Both run in this browser.
   ========================================================================== */

(function () {
  "use strict";

  // Every test needs a participant ID. Without one, this sends the visitor to
  // the Tests page and returns null.
  const participant = ACT.requireParticipant("animal-naming");
  if (!participant) return;

  /* ---- Settings ---------------------------------------------------------- */
  const TEST_SECONDS = 60;       // length of the test
  const COUNTDOWN_SECONDS = 3;   // countdown before recording starts
  const MAX_FILE_MB = 100;       // larger files can use up the browser's memory
  const VOICE_LEVEL = 0.02;      // loudness (0 to 1) that counts as "we can hear you"

  // Subscales, in the order shown. scorer.js works them out.
  const SUBSCALES = {
    animals_dogs: "Dogs", animals_birds: "Birds", animals_horses: "Horses", animals_snakes: "Snakes", animals_fish: "Fish",
    animals_other: "All other animals", animals_one_kind: "Named only one kind",
    overlap_dogs: "Said dog and also a breed (1 = yes)", overlap_birds: "Said bird and also a kind (1 = yes)",
    overlap_horses: "Said horse and also a breed (1 = yes)", overlap_snakes: "Said snake and also a kind (1 = yes)",
    overlap_fish: "Said fish and also a kind (1 = yes)",
    animals_said: "Animals said, counting repeats", animal_repeats: "Animals repeated", plural_overlaps: "Singular and plural both said",
    animal_set_loss: "Set loss from animals", other_words: "Words that are not animals", other_word_repeats: "Other words repeated",
    total_set_loss: "Total set loss", total_repeats: "Total repeats"
  };

  // Speech models are named in ../assets/config.js. Phones and tablets get the
  // smaller one, because the larger one can use up their memory and close the page.
  const isHandheld = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent)) ||  // iPads report as Macs
    navigator.deviceMemory < 4;
  const SPEECH_MODEL = isHandheld ? ACT_CONFIG.smallSpeechModel : ACT_CONFIG.largeSpeechModel;
  const SPEECH_SAMPLE_RATE = 16000;  // samples per second the speech model needs

  /* ---- Page elements ----------------------------------------------------- */
  // Shortcut to find an element on the page by its id
  const byId = (id) => document.getElementById(id);
  const waiting = ACTWait.create(byId("score-status"), byId("score-progress"));  // the "please wait" message
  const steps = document.querySelectorAll(".step");
  const levelBars = document.querySelectorAll(".level-fill");
  const notice = byId("notice");
  const micButton = byId("btn-mic");
  const startButton = byId("btn-start");
  const stopButton = byId("btn-stop");
  const saveLink = byId("btn-save");
  const againButton = byId("btn-again");
  const playback = byId("playback");

  /* ---- State that changes as the test runs ------------------------------- */
  let stream = null;         // live microphone audio
  let audioContext = null;   // browser audio engine: level bar and WAV conversion
  let analyser = null;       // measures loudness for the level bar
  let recorder = null;       // the browser's MediaRecorder
  let startedAt = 0;         // clock time when recording began
  let startedDate = null;    // calendar date and time, for the session record
  let stopTimer = 0;         // timer that ends the test at 60 seconds
  let heardVoice = false;    // true once sound passes VOICE_LEVEL
  let fileUrl = "";          // temporary in-browser address of the finished file
  let unsaved = false;       // true while a recording exists that was not saved
  let confirmDiscard = false; // true after the first "Record again" click
  let wakeLock = null;       // keeps phone screens on during the test

  let transcriber = null;    // background worker that turns speech into words
  let speechAudio = null;    // the latest recording, prepared for the speech model
  let scoringId = 0;         // number of the latest recording, to ignore late results
  let scoring = false;       // true while a recording is being transcribed
  let modelReady = false;    // true once the speech model has downloaded
  let voice = null;          // voice measures for the latest recording, from vocal.js
  let recordedSeconds = 0;   // length of the latest recording
  let listeningSince = 0;    // clock time when the speech model began on it
  let automatic = null;      // the automatic result, kept when words are corrected

  /* ---- Small helpers ----------------------------------------------------- */

  // Show one screen, hide the others, and move focus to its heading.
  function showStep(id) {
    steps.forEach((step) => { step.hidden = step.id !== id; });
    byId(id).querySelector("h1").focus();
  }

  // Show a message at the top of the page. An empty message hides it.
  function showNotice(message) {
    notice.textContent = message;
    notice.hidden = !message;
  }

  // Wait for a number of milliseconds.
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // Turn a microphone error into instructions the participant can follow.
  function explainMicError(error) {
    if (error.name === "NotAllowedError") {
      return "Microphone access is blocked. Allow the microphone for this site in your browser settings, then try again.";
    }
    if (error.name === "NotFoundError") {
      return "No microphone was found. Connect one, then try again.";
    }
    if (error.name === "NotReadableError") {
      return "Another app may be using your microphone. Close it, then try again.";
    }
    return "The microphone could not be started. Reload the page and try again.";
  }

  /* ---- Step 1: microphone permission ------------------------------------- */

  // Runs when "Set up microphone" is pressed. Asks permission, starts the level
  // bar, and moves to the ready screen.
  async function setUpMicrophone() {
    showNotice("");
    startTranscriber();  // begin the download now, so scoring is quicker later
    // Older browsers, and pages not served over HTTPS, cannot record.
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      showNotice("This browser cannot record audio here. Open this page in a current version of Chrome, Safari, Edge, or Firefox.");
      return;
    }

    micButton.disabled = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        // Audio clean-up is turned off so the voice is recorded as naturally
        // as possible, which matters for later vocal-affect analysis.
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });

      // Connect the microphone to the level bar. It is not sent to the speakers.
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      await audioContext.resume();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;
      audioContext.createMediaStreamSource(stream).connect(analyser);

      // If the microphone is unplugged mid-test, keep what was recorded.
      stream.getAudioTracks()[0].addEventListener("ended", microphoneLost);

      heardVoice = false;
      byId("mic-status").textContent = "Listening for your voice.";
      showStep("step-ready");
      requestAnimationFrame(updateDisplay);
    } catch (error) {
      releaseMicrophone();
      showNotice(explainMicError(error));
    } finally {
      micButton.disabled = false;
    }
  }

  // Turn the microphone off, so the browser's recording icon goes away.
  function releaseMicrophone() {
    if (stream) stream.getTracks().forEach((track) => track.stop());
    stream = null;
    analyser = null;
  }

  // Runs if the microphone disconnects by itself.
  function microphoneLost() {
    showNotice("The microphone disconnected, so the test stopped early.");
    if (recorder && recorder.state === "recording") {
      finishRecording();
    } else {
      releaseMicrophone();
      showStep("step-welcome");
    }
  }

  /* ---- Level bar and timer display --------------------------------------- */

  // Redraws many times per second for as long as the microphone is on.
  function updateDisplay() {
    if (!analyser) return;

    // Loudness is the root mean square (RMS) of the latest audio samples.
    const samples = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(samples);
    const sumOfSquares = samples.reduce((sum, value) => sum + value * value, 0);
    const loudness = Math.sqrt(sumOfSquares / samples.length);
    // Multiplied so that normal speech fills a good part of the bar.
    levelBars.forEach((bar) => bar.style.setProperty("--level", Math.min(1, loudness * 6)));

    if (loudness > VOICE_LEVEL && !heardVoice) {
      heardVoice = true;
      byId("mic-status").textContent = "We can hear you. Your microphone is working.";
    }

    // Time left comes from the clock, so the display cannot drift.
    if (recorder && recorder.state === "recording" && startedAt) {
      const elapsed = Math.min(TEST_SECONDS, (performance.now() - startedAt) / 1000);
      const left = Math.ceil(TEST_SECONDS - elapsed);
      byId("timer").textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
      byId("progress-fill").style.transform = "scaleX(" + elapsed / TEST_SECONDS + ")";
    }
    requestAnimationFrame(updateDisplay);
  }

  /* ---- Steps 2 and 3: countdown, then record ----------------------------- */

  // Runs when "Start" is pressed. Counts down, then starts the recording.
  async function startTest() {
    showNotice("");
    showStep("step-countdown");
    for (let n = COUNTDOWN_SECONDS; n > 0; n -= 1) {
      byId("countdown").textContent = n;
      await wait(1000);
    }
    // The microphone may have been unplugged during the countdown.
    if (!stream) return;

    heardVoice = false;  // now tracks whether the TEST contains any sound
    startedAt = 0;
    const pieces = [];   // audio arrives from the browser in pieces
    byId("timer").textContent = "1:00";
    byId("progress-fill").style.transform = "scaleX(0)";

    try {
      recorder = new MediaRecorder(stream);
      recorder.addEventListener("dataavailable", (event) => {
        if (event.data.size) pieces.push(event.data);
      });
      recorder.addEventListener("stop", () => prepareFile(pieces));
      // The 60 seconds begin only once the browser is truly recording.
      recorder.addEventListener("start", () => {
        startedAt = performance.now();
        startedDate = new Date();
        stopTimer = setTimeout(finishRecording, TEST_SECONDS * 1000);
        showStep("step-recording");
      });
      recorder.start();
    } catch (error) {
      releaseMicrophone();
      showStep("step-welcome");
      showNotice("Recording could not start. Reload the page and try again.");
      return;
    }

    // Keep the screen awake where supported. The test still works without it.
    try { wakeLock = await navigator.wakeLock.request("screen"); } catch (error) { wakeLock = null; }
  }

  // Ends the test: at 60 seconds, on "Stop early", or if the microphone is lost.
  function finishRecording() {
    clearTimeout(stopTimer);
    if (recorder && recorder.state !== "inactive") recorder.stop();
  }

  /* ---- Step 4: turn the recording into a WAV file ------------------------ */

  // Runs once the recording stops. Makes the file, then finishes the session.
  async function prepareFile(pieces) {
    releaseMicrophone();
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }

    // Browsers record in different formats: WebM in Chrome, MP4 in Safari.
    const original = new Blob(pieces, { type: recorder.mimeType });
    let file = original;
    let extension = original.type.includes("mp4") ? "m4a" : original.type.includes("ogg") ? "ogg" : "webm";
    let seconds = Math.min(TEST_SECONDS, (performance.now() - startedAt) / 1000);
    speechAudio = null;

    try {
      // WAV plays everywhere and is the format the scoring script works in.
      const audio = await audioContext.decodeAudioData(await original.arrayBuffer());
      const sampleCount = Math.min(audio.length, TEST_SECONDS * audio.sampleRate);
      file = makeWav(audio, sampleCount);
      extension = "wav";
      seconds = sampleCount / audio.sampleRate;
      // A failure here must not affect the saved file, so it is caught separately.
      speechAudio = await makeSpeechAudio(audio, seconds).catch(() => null);
    } catch (error) {
      // Never lose a recording because conversion failed: keep the original.
      if (!original.size) {
        showStep("step-welcome");
        showNotice("No audio was captured. Please try again.");
        return;
      }
    }

    finishSession(file, extension, seconds, {});
  }

  /* ---- A recording made earlier ------------------------------------------ */

  // Runs when staff choose "Score this file". Uses the first 60 seconds, and
  // then does everything a live recording does. Any sound file this browser can
  // play will work.
  async function scoreFile() {
    const chosen = byId("file-choice").files[0];
    showNotice("");
    if (!chosen) { showNotice("Choose a sound file first."); return; }
    if (chosen.size > MAX_FILE_MB * 1e6) { showNotice("This file is larger than " + MAX_FILE_MB + " MB. Cut it to one minute, then try again."); return; }
    byId("btn-file").disabled = true;
    try {
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      const audio = await audioContext.decodeAudioData(await chosen.arrayBuffer());
      const sampleCount = Math.min(audio.length, TEST_SECONDS * audio.sampleRate);
      const seconds = sampleCount / audio.sampleRate;
      speechAudio = await makeSpeechAudio(audio, seconds);
      heardVoice = speechAudio.some((value) => Math.abs(value) > VOICE_LEVEL);
      startedDate = new Date();
      // The original file name is not stored, because it could hold a real name.
      finishSession(makeWav(audio, sampleCount), "wav", seconds, {
        recording_source: "file", recorded_date: byId("file-date").value, original_seconds: Math.round(audio.duration)
      });
    } catch (error) {
      showNotice("This browser could not read that file. Try a WAV, MP3, or M4A file.");
    } finally {
      byId("btn-file").disabled = false;
    }
  }

  /* ---- The last screen, for both kinds of recording ---------------------- */

  // Stores the session record, shows the last screen, and starts scoring.
  // extra holds details stored only for a recording that came from a file.
  function finishSession(file, extension, seconds, extra) {
    const fromFile = extra.recording_source === "file";
    recordedSeconds = seconds;
    if (fileUrl) URL.revokeObjectURL(fileUrl);  // free the previous recording
    fileUrl = URL.createObjectURL(file);
    playback.src = fileUrl;
    saveLink.href = fileUrl;
    // Example: P001_V1_AnimalNaming_20261229_213700.wav
    saveLink.download = ACT.fileName(participant, "AnimalNaming", startedDate, extension);

    // Keep a record of the session in this browser. The audio is not included.
    const kept = ACT.addRecord(Object.assign({
      participant: participant.id,
      visit: participant.visit,
      test: "Animal Naming",
      started: startedDate.toISOString(),
      // A shorter file is not marked as stopped early, because nobody can tell why
      status: fromFile || seconds >= TEST_SECONDS - 1 ? "Complete" : "Stopped early",
      seconds: Math.round(seconds),
      file: saveLink.download
    }, extra));
    unsaved = !fromFile;  // staff already have the original file
    confirmDiscard = false;
    againButton.textContent = fromFile ? "Back to the start" : "Record again";
    byId("done-title").textContent = fromFile ? "The file is ready" : "Your recording is ready";

    byId("done-summary").textContent = fromFile ? "Using " + Math.round(seconds) + " seconds of the file." + (extra.original_seconds > TEST_SECONDS ? " The rest was left out, because the test is one minute." : "") : "You recorded " + Math.round(seconds) + " seconds. Listen to check that your voice is clear, then save it.";
    if (!kept) showNotice(ACT.STORAGE_WARNING);
    // Goes to the study's private folder only if config.js allows it.
    else {
      const name = saveLink.download;
      ACT.sendRecording(file, name, kept).then((outcome) => {
        if (outcome === "sent" && saveLink.download === name) unsaved = false;
      });
    }
    if (!heardVoice) {
      showNotice(fromFile ? "This file has very little sound. Play it back before using the score." : "We heard very little sound. Play the recording back, and record again if you cannot hear yourself.");
    }
    showStep("step-done");
    scoreRecording();
  }

  // Build a 16-bit, single-channel WAV file from decoded audio.
  function makeWav(audio, sampleCount) {
    const HEADER_BYTES = 44;
    const view = new DataView(new ArrayBuffer(HEADER_BYTES + sampleCount * 2));
    // Put letters into the file, one byte each
    const writeText = (offset, text) => {
      for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
    };

    // Standard WAV header. "true" means little-endian, which WAV requires.
    writeText(0, "RIFF");
    view.setUint32(4, HEADER_BYTES - 8 + sampleCount * 2, true);  // size of the rest
    writeText(8, "WAVEfmt ");
    view.setUint32(16, 16, true);                    // length of format section
    view.setUint16(20, 1, true);                     // 1 = uncompressed audio
    view.setUint16(22, 1, true);                     // one channel (mono)
    view.setUint32(24, audio.sampleRate, true);      // samples per second
    view.setUint32(28, audio.sampleRate * 2, true);  // bytes per second
    view.setUint16(32, 2, true);                     // bytes per sample
    view.setUint16(34, 16, true);                    // bits per sample
    writeText(36, "data");
    view.setUint32(40, sampleCount * 2, true);       // size of the audio

    // Average all channels into one, then scale -1..1 to 16-bit whole numbers.
    const channels = [];
    for (let c = 0; c < audio.numberOfChannels; c += 1) channels.push(audio.getChannelData(c));
    for (let i = 0; i < sampleCount; i += 1) {
      const mixed = channels.reduce((sum, channel) => sum + channel[i], 0) / channels.length;
      const limited = Math.max(-1, Math.min(1, mixed));
      view.setInt16(HEADER_BYTES + i * 2, Math.round(limited * 32767), true);
    }
    return new Blob([view], { type: "audio/wav" });
  }

  /* ---- Step 6: automatic scoring ----------------------------------------- */

  // Convert the recording to one channel at the rate the speech model needs.
  async function makeSpeechAudio(audio, seconds) {
    const converter = new OfflineAudioContext(1, Math.ceil(seconds * SPEECH_SAMPLE_RATE), SPEECH_SAMPLE_RATE);
    const source = converter.createBufferSource();
    source.buffer = audio;
    source.connect(converter.destination);
    source.start();
    return (await converter.startRendering()).getChannelData(0);
  }

  // Start the background worker and the model download, unless already running.
  function startTranscriber() {
    ACTScorer.load().catch(() => {});  // word lists; scoring tries again if this fails
    if (transcriber) return;
    try {
      transcriber = new Worker("../assets/transcriber.js", { type: "module" });
    } catch (error) {
      return;  // very old browser: scoreRecording() offers typing instead
    }
    transcriber.addEventListener("message", (event) => handleTranscriber(event.data));
    // Runs if the worker itself cannot start, for example with no connection.
    transcriber.addEventListener("error", transcriberFailed);
    transcriber.postMessage({ type: "load", model: SPEECH_MODEL });
  }

  // The worker could not start. Close it, so the next try begins fresh.
  function transcriberFailed() {
    if (transcriber) transcriber.terminate();
    transcriber = null;
    modelReady = false;
    if (scoring) scoringFailed();
  }

  // Send the recording to the worker. The page stays usable while it runs.
  function scoreRecording() {
    scoringId += 1;
    automatic = null;
    voice = null;
    byId("transcript").value = "";
    byId("score-result").hidden = true;
    byId("score-edit").hidden = true;
    byId("btn-retry").hidden = true;
    startTranscriber();
    if (!transcriber || !speechAudio) {
      scoringFailed();
      return;
    }
    scoring = true;
    listeningSince = 0;
    if (modelReady) waiting.start(recordedSeconds); else waiting.downloading(0);
    transcriber.postMessage({ type: "transcribe", id: scoringId, model: SPEECH_MODEL, audio: speechAudio });
  }

  // Messages from transcriber.js. Its header lists them.
  function handleTranscriber(message) {
    if (message.type === "ready") modelReady = true;
    if (message.type === "error" && message.id === undefined) return;  // early download failed; scoring tries again
    if (!scoring) return;
    if (message.type === "progress" && !modelReady) waiting.downloading(message.percent / 100);
    if (message.id !== scoringId) return;  // about an earlier recording
    if (message.type === "part") {
      // Only the first part starts the clock
      if (!listeningSince) { listeningSince = Date.now(); waiting.start(recordedSeconds); }
    }
    if (message.type === "error") scoringFailed();
    if (message.type === "result") {
      scoring = false;
      if (listeningSince) ACTWait.learn((Date.now() - listeningSince) / 1000, recordedSeconds);
      byId("transcript").value = message.text;
      voice = message.voice;
      updateScore(true);
    }
  }

  // The recording is safe. Offer another try, or typing the words by hand.
  function scoringFailed() {
    scoring = false;
    waiting.stop("Automatic scoring did not work. Your recording is not affected. Check your internet connection and try again, or type the words below.");
    byId("btn-retry").hidden = !speechAudio;
    byId("score-edit").hidden = false;
  }

  // Score the words in the box, show the result, and add it to the session record.
  async function updateScore(isAutomatic) {
    const transcript = byId("transcript").value;
    const id = scoringId;
    try {
      await ACTScorer.load();
    } catch (error) {
      byId("score-edit").hidden = false;
      waiting.stop("The animal lists could not be loaded. Check your internet connection, then choose Update score.");
      return;
    }
    if (id !== scoringId) return;  // a new recording was made while waiting

    const result = ACTScorer.score(transcript);
    if (isAutomatic) automatic = { score: result.score, transcript: transcript };
    // Choosing "Update score" without changing a word is still automatic.
    const edited = !automatic || transcript !== automatic.transcript;

    byId("score-number").textContent = result.score;
    byId("score-counted").textContent = result.counted.join(", ") || "None";
    byId("score-removed").textContent = result.removed.join(", ");
    byId("score-removed-line").hidden = result.removed.length === 0;
    byId("score-result").hidden = !ACT_CONFIG.showScores;
    byId("subscales").replaceChildren(...Object.keys(SUBSCALES).map((name) => {
      const row = document.createElement("tr");
      const label = document.createElement("th");
      label.scope = "row";
      label.textContent = SUBSCALES[name];
      const value = document.createElement("td");
      value.textContent = result.subscales[name];
      row.append(label, value);
      return row;
    }));
    byId("score-edit").hidden = false;
    byId("btn-retry").hidden = true;

    const kept = ACT.updateRecord(saveLink.download, Object.assign({
      score: result.score,
      score_source: edited ? "Edited" : "Automatic",
      automatic_score: automatic ? automatic.score : "",
      animals_counted: result.counted.join("; "),
      overlaps_removed: result.removed.join("; "),
      transcript: transcript,
      automatic_transcript: automatic ? automatic.transcript : "",
      speech_model: automatic ? SPEECH_MODEL : ""
    }, result.subscales, voice));
    waiting.stop((edited ? "Scored from the corrected words." : "Scored automatically.") +
      (kept ? "" : " This browser could not save the score, so write it down."));
  }

  /* ---- Step 5: save or record again -------------------------------------- */

  // Go back to the first screen. The session record already made is kept.
  function recordAgain() {
    // An unsaved recording needs a second click before it is thrown away.
    if (unsaved && !confirmDiscard) {
      confirmDiscard = true;
      againButton.textContent = "Discard and record again";
      showNotice("You have not saved this recording. Save it first, or choose Discard and record again.");
      return;
    }
    unsaved = false;
    scoring = false;
    waiting.stop("");
    scoringId += 1;  // a late result for the old recording is ignored
    playback.pause();
    showNotice("");
    showStep("step-welcome");
  }

  /* ---- Connect the buttons ----------------------------------------------- */
  micButton.addEventListener("click", setUpMicrophone);
  startButton.addEventListener("click", startTest);
  stopButton.addEventListener("click", finishRecording);
  againButton.addEventListener("click", recordAgain);
  byId("btn-file").addEventListener("click", scoreFile);
  byId("btn-rescore").addEventListener("click", () => updateScore(false));
  byId("btn-retry").addEventListener("click", scoreRecording);
  saveLink.addEventListener("click", () => { unsaved = false; showNotice(""); });

  // Ask before closing the page if a recording is running, not yet saved, or
  // still being scored.
  window.addEventListener("beforeunload", (event) => {
    if (unsaved || scoring || (recorder && recorder.state === "recording")) event.preventDefault();
  });

  // Everything is connected, so the first button can now be used.
  byId("btn-mic").disabled = false;
  byId("btn-file").disabled = false;
})();
