/* ==========================================================================
   Animal Naming Test: 60-second voice recorder
   ==========================================================================
   What this script does, in order:
     1. Asks for microphone permission and shows a live level bar.
     2. Counts down 3, 2, 1.
     3. Records for 60 seconds, then stops automatically.
     4. Converts the audio to a WAV file, cut to at most 60 seconds.
     5. Lets the participant listen, save the file, or record again.

   What it does NOT do:
     - It does not upload audio. The recording stays in browser memory until
       the participant saves it, and is lost when the page closes.
     - It does not transcribe or score. Scoring rules live in ./scoring/.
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
  const VOICE_LEVEL = 0.02;      // loudness (0 to 1) that counts as "we can hear you"

  /* ---- Page elements ----------------------------------------------------- */
  const byId = (id) => document.getElementById(id);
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

  async function setUpMicrophone() {
    showNotice("");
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

  async function prepareFile(pieces) {
    releaseMicrophone();
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }

    // Browsers record in different formats: WebM in Chrome, MP4 in Safari.
    const original = new Blob(pieces, { type: recorder.mimeType });
    let file = original;
    let extension = original.type.includes("mp4") ? "m4a" : original.type.includes("ogg") ? "ogg" : "webm";
    let seconds = Math.min(TEST_SECONDS, (performance.now() - startedAt) / 1000);

    try {
      // WAV plays everywhere and is the format the scoring script works in.
      const audio = await audioContext.decodeAudioData(await original.arrayBuffer());
      const sampleCount = Math.min(audio.length, TEST_SECONDS * audio.sampleRate);
      file = makeWav(audio, sampleCount);
      extension = "wav";
      seconds = sampleCount / audio.sampleRate;
    } catch (error) {
      // Never lose a recording because conversion failed: keep the original.
      if (!original.size) {
        showStep("step-welcome");
        showNotice("No audio was captured. Please try again.");
        return;
      }
    }

    if (fileUrl) URL.revokeObjectURL(fileUrl);  // free the previous recording
    fileUrl = URL.createObjectURL(file);
    playback.src = fileUrl;
    saveLink.href = fileUrl;
    // Example: P001_V1_AnimalNaming_20261229_213700.wav
    saveLink.download = ACT.fileName(participant, "AnimalNaming", startedDate, extension);

    // Keep a record of the session in this browser. The audio is not included.
    const kept = ACT.addRecord({
      participant: participant.id,
      visit: participant.visit,
      test: "Animal Naming",
      started: startedDate.toISOString(),
      status: seconds >= TEST_SECONDS - 1 ? "Complete" : "Stopped early",
      seconds: Math.round(seconds),
      file: saveLink.download
    });
    unsaved = true;
    confirmDiscard = false;
    againButton.textContent = "Record again";

    byId("done-summary").textContent = "You recorded " + Math.round(seconds) + " seconds. Listen to check that your voice is clear, then save it.";
    if (!kept) showNotice(ACT.STORAGE_WARNING);
    if (!heardVoice) {
      showNotice("We heard very little sound. Play the recording back, and record again if you cannot hear yourself.");
    }
    showStep("step-done");
  }

  // Build a 16-bit, single-channel WAV file from decoded audio.
  function makeWav(audio, sampleCount) {
    const HEADER_BYTES = 44;
    const view = new DataView(new ArrayBuffer(HEADER_BYTES + sampleCount * 2));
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

  /* ---- Step 5: save or record again -------------------------------------- */

  function recordAgain() {
    // An unsaved recording needs a second click before it is thrown away.
    if (unsaved && !confirmDiscard) {
      confirmDiscard = true;
      againButton.textContent = "Discard and record again";
      showNotice("You have not saved this recording. Save it first, or choose Discard and record again.");
      return;
    }
    unsaved = false;
    playback.pause();
    showNotice("");
    showStep("step-welcome");
  }

  /* ---- Connect the buttons ----------------------------------------------- */
  micButton.addEventListener("click", setUpMicrophone);
  startButton.addEventListener("click", startTest);
  stopButton.addEventListener("click", finishRecording);
  againButton.addEventListener("click", recordAgain);
  saveLink.addEventListener("click", () => { unsaved = false; showNotice(""); });

  // Ask before closing the page if a recording is running or not yet saved.
  window.addEventListener("beforeunload", (event) => {
    if (unsaved || (recorder && recorder.state === "recording")) event.preventDefault();
  });

  // Everything is connected, so the first button can now be used.
  document.getElementById("btn-mic").disabled = false;
})();
