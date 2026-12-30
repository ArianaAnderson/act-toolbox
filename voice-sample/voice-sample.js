/* ==========================================================================
   Voice Sample: one minute of free speech, measured for vocal affect
   ==========================================================================
   Records, then stores the measures from ../assets/vocal.js. The emotion
   estimate runs only when study staff choose it, because it is exploratory and
   needs another download. Voice arousal, also exploratory, is always included.
   ========================================================================== */

(function () {
  "use strict";

  const participant = ACT.requireParticipant("voice-sample");
  if (!participant) return;

  const TEST_SECONDS = 60;
  const COUNTDOWN_SECONDS = 3;

  // Plain names for the measures. vocal.js explains how each is found.
  const LABELS = {
    voice_pitch_hz: "Typical pitch (Hz)",
    voice_pitch_sd_semitones: "Pitch variation (semitones)",
    voice_pitch_change_pct: "Pitch unsteadiness (%)",
    voice_loudness_db: "Loudness (dB, relative)",
    voice_loudness_sd_db: "Loudness variation (dB)",
    voice_loudness_change_db: "Loudness unsteadiness (dB)",
    voice_brightness_db: "Brightness, high against low sound (dB)",
    voice_hnr_db: "Voice clarity, harmonics to noise (dB)",
    voice_speech_pct: "Time spent speaking (%)",
    voice_pauses: "Pauses of half a second or more",
    voice_longest_pause_s: "Longest pause (seconds)",
    voice_first_response_s: "Time before speaking (seconds)",
    words_per_minute: "Words per minute",
    voice_arousal: "Voice arousal, exploratory (0 to 100)"
  };
  // Labels used by the emotion model
  const EMOTIONS = { ANG: "Anger", CAL: "Calm", DIS: "Disgust", FEA: "Fear", HAP: "Happiness", NEU: "Neutral", SAD: "Sadness", SUR: "Surprise" };

  // Shortcut to find an element on the page by its id
  const byId = (id) => document.getElementById(id);
  // Wait for a number of milliseconds
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  // The recording in progress, whether one is running, and the stored record
  let current = null;
  let running = false;
  let recordId = "";

  // Show one screen, hide the others, and move focus to its heading
  function showStep(id) {
    document.querySelectorAll(".step").forEach((step) => { step.hidden = step.id !== id; });
    byId(id).querySelector("h1").focus();
  }
  // Show a message at the top. Empty text hides it.
  function showNotice(message) {
    byId("notice").textContent = message;
    byId("notice").hidden = !message;
  }

  /* ---- Measures ----------------------------------------------------------- */

  // Number of words in some text
  const countWords = (text) => (text.match(/[A-Za-z0-9']+/g) || []).length;

  // The staff section: the recording, its words, and corrections
  const review = ACTReview.create({
    box: byId("review"), saveAll: byId("btn-save"), status: byId("score-status"), progress: byId("score-progress"),
    participant: participant, testName: "VoiceSample", connected: true,
    score: (item) => ({ summary: countWords(item.transcript) + " words" }),
    onChange: saveMeasures
  });

  // Store the measures and list them for staff. Runs again after a correction.
  function saveMeasures() {
    const item = review.items[0];
    if (!recordId || !item || item.state === "waiting") return;
    const details = review.commonDetails();
    details.words_per_minute = Math.round(countWords(item.transcript) * 60 / item.recording.seconds);
    if (!ACT.updateRecord(recordId, details)) showNotice(ACT.STORAGE_WARNING);
    byId("measures").replaceChildren(...Object.keys(LABELS).filter((name) => details[name] !== undefined).map((name) => {
      const row = document.createElement("tr");
      const label = document.createElement("th");
      label.scope = "row";
      label.textContent = LABELS[name];
      const value = document.createElement("td");
      value.textContent = details[name];
      row.append(label, value);
      return row;
    }));
  }

  // Runs only when staff press the button. Shows each emotion as a percent.
  async function estimateEmotion() {
    const status = byId("affect-status");
    byId("btn-affect").disabled = true;
    status.textContent = "Getting the emotion model. This happens once in each browser.";
    try {
      const { affect } = await ACTVoice.estimateAffect(review.items[0].recording.speechAudio, (message) => {
        if (message.startsWith("Listening") && status.textContent !== message) status.textContent = message;
      });
      const sorted = Object.entries(affect).sort((a, b) => b[1] - a[1]);
      if (!sorted.length) throw new Error("No speech");
      const text = sorted.map(([label, share]) => (EMOTIONS[label] || label) + " " + Math.round(share * 100) + "%").join(", ");
      status.textContent = text;
      ACT.updateRecord(recordId, { affect_estimate: text, affect_model: ACT_CONFIG.affectModel });
      byId("btn-affect").hidden = true;
    } catch (error) {
      status.textContent = "The emotion estimate did not work. Check the internet connection and that the recording has speech, then try again.";
      byId("btn-affect").disabled = false;
    }
  }

  /* ---- Recording ----------------------------------------------------------- */

  // Runs when "Set up microphone" is pressed
  async function setUp() {
    showNotice("");
    byId("btn-mic").disabled = true;
    ACTVoice.loadSpeechModel();
    try {
      await ACTVoice.openMicrophone(() => { byId("mic-status").textContent = "We can hear you. Your microphone is working."; });
      showStep("step-ready");
    } catch (error) {
      showNotice(error.message);
    }
    byId("btn-mic").disabled = false;
  }

  // Count down, record, store the session, and show the last screen
  async function run() {
    running = true;
    byId("countdown").textContent = COUNTDOWN_SECONDS;
    showStep("step-countdown");
    for (let n = COUNTDOWN_SECONDS; n > 0; n -= 1) { byId("countdown").textContent = n; await wait(1000); }
    let recording;
    try {
      current = ACTVoice.record(TEST_SECONDS, {
        onTick: (left, fraction) => {
          byId("timer").textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
          byId("progress-fill").style.transform = "scaleX(" + fraction + ")";
        }
      });
      showStep("step-recording");
      recording = await current.finished;
    } catch (error) {
      running = false;
      ACTVoice.closeMicrophone();
      showStep("step-welcome");
      showNotice("Recording could not start. Check your microphone and try again.");
      return;
    }
    current = null;
    running = false;
    ACTVoice.closeMicrophone();
    if (!recording.heard) showNotice("We heard very little sound. Play the recording to check it.");
    recordId = ACT.addRecord({
      participant: participant.id, visit: participant.visit, test: "Voice Sample",
      started: recording.startedDate.toISOString(),
      status: recording.seconds >= TEST_SECONDS - 1 ? "Complete" : "Stopped early",
      seconds: Math.round(recording.seconds)
    });
    if (!recordId) showNotice(ACT.STORAGE_WARNING);
    byId("btn-affect").disabled = !recording.speechAudio;
    review.add({ key: "speech", label: "Recording", recording: recording });
    review.setRecord(recordId);
    showStep("step-done");
  }

  /* ---- Connect the buttons ---- */

  byId("btn-mic").addEventListener("click", setUp);
  byId("btn-start").addEventListener("click", run);
  byId("btn-stop").addEventListener("click", () => { if (current) current.stop(); });
  byId("btn-affect").addEventListener("click", estimateEmotion);
  // Ask before leaving with work unfinished or a recording not saved
  window.addEventListener("beforeunload", (event) => { if (running || review.busy() || review.unsaved()) event.preventDefault(); });
  byId("btn-mic").disabled = false;
})();
