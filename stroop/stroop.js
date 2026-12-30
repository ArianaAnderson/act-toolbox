/* ==========================================================================
   Stroop test: say the ink color aloud, one word at a time
   ==========================================================================
   Words appear one at a time at a steady pace, like a film, while one recording
   runs. The person says the color of the INK and ignores the word. Reading is
   automatic, so most people are slower when the word names another color.

   METHOD: follows Holmlund and others (2023), a spoken Stroop scored by
   computer in a clinic. https://doi.org/10.3390/brainsci13030442
     - red, green, blue, and purple ink
     - a word for 1.5 seconds, then a cross for 1.5 seconds
     - three kinds of word: matching (RED in red), different (RED in blue), and
       animals (DOG in red), which name no color
   They showed 32 words. ACT shows 64, so each time rests on more answers.
   The paper test shows a full page and counts answers in 45 seconds, so its
   norms do NOT apply here.

   HISTORY, December 30, 2026: "Color and Word" showed a full page of words. It
   was replaced by a version answered with keys, for a few hours, and then by
   this one. Rows with stroop_answer = "spoken" come from this version.

   TIMING: times include small delays from the screen and microphone, which
   differ by device. They affect every word alike, so differences between kinds
   of word are more trustworthy than the times themselves.

   Scoring is in scoring.js.
   ========================================================================== */

(function () {
  "use strict";

  const WORD_MS = 1500;       // how long each word stays
  const PACE_MS = 3000;       // from one word to the next
  const LEAD_MS = 1500;       // a cross before the first word
  const ANIMALS = ["dog", "bear", "tiger", "monkey"];
  // How many of each kind. Every pairing is used equally often.
  const PRACTICE = { match: 3, neutral: 2, differ: 3 };
  const TEST = { match: 24, neutral: 16, differ: 24 };
  const COUNTDOWN_SECONDS = 3;

  const participant = ACT.requireParticipant("stroop");
  if (!participant) return;

  // Shortcut to find an element on the page by its id
  const byId = (id) => document.getElementById(id);
  // Wait for a number of milliseconds
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let current = null;    // the recording in progress
  let running = false;
  let stopped = "";      // why the words stopped early, if they did
  let recordId = "";
  let items = [];        // the words of the test, in order
  let shown = [];        // when each appeared, in seconds from the start of the recording
  let onsets = [];       // milliseconds from each word to the voice

  // Show one screen, hide the others, and move focus to its heading
  function showStep(id) {
    document.querySelectorAll(".step").forEach((step) => { step.hidden = step.id !== id; });
    window.scrollTo(0, 0);
    byId(id).querySelector("h1").focus({ preventScroll: true });
  }
  // Show a message at the top. Empty text hides it.
  function showNotice(message) {
    byId("notice").textContent = message;
    byId("notice").hidden = !message;
  }

  /* ---- Choosing the words --------------------------------------------------- */

  // Put a list in random order
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // A random list of { word, ink, kind }. The same ink never comes twice in a
  // row, because a repeated answer is quicker.
  function makeList(counts) {
    const colors = StroopScoring.COLORS;
    const every = {
      match: colors.map((ink) => ({ word: ink, ink: ink, kind: "match" })),
      neutral: colors.flatMap((ink) => ANIMALS.map((word) => ({ word: word, ink: ink, kind: "neutral" }))),
      differ: colors.flatMap((ink) => colors.filter((word) => word !== ink).map((word) => ({ word: word, ink: ink, kind: "differ" })))
    };
    // Go through each set in random order, again and again, until there are enough
    const take = (kind) => {
      const list = [];
      while (list.length < counts[kind]) list.push(...shuffle(every[kind].slice()));
      return list.slice(0, counts[kind]);
    };
    while (true) {
      const left = shuffle(["match", "neutral", "differ"].flatMap(take));
      const list = [];
      // Take the next word whose ink differs from the one before. If none is
      // left, begin again.
      while (left.length) {
        const next = left.findIndex((item) => !list.length || item.ink !== list.at(-1).ink);
        if (next < 0) break;
        list.push(left.splice(next, 1)[0]);
      }
      if (!left.length) return list;
    }
  }

  /* ---- Showing the words ----------------------------------------------------- */

  // Put a word or a cross on the screen
  function draw(text, ink) {
    byId("word").textContent = text;
    byId("word").className = "big-number stroop-word" + (ink ? " ink-" + ink : "");
  }

  // Shows every word on a fixed timetable. Resolves with the time each appeared,
  // on the clock of performance.now(). In practice, the answer replaces the cross.
  function present(list, practice) {
    return new Promise((resolve) => {
      const times = [];
      const begin = performance.now() + LEAD_MS;
      let covered = true;  // true while a cross is showing
      draw("+");
      // Runs before each time the screen is drawn
      (function frame() {
        const now = performance.now();
        const position = Math.floor((now - begin) / PACE_MS);
        // If the computer froze and a word was never shown, later answers would be
        // matched to the wrong words, so the test starts again
        if (Math.min(position, list.length) > times.length) stopped = "The words stopped because this computer paused for a moment. Close other programs, then start again.";
        if (stopped || position >= list.length) { draw(""); resolve(times); return; }
        if (position >= 0) {
          const item = list[position];
          if (times.length <= position) {
            draw(item.word.toUpperCase(), item.ink);
            times.push(now);
            covered = false;
          } else if (!covered && now - times[position] >= WORD_MS) {
            draw(practice ? item.ink : "+");
            covered = true;
          }
        }
        requestAnimationFrame(frame);
      })();
    });
  }

  // Practice, or the test: count down, then show the words
  async function countDown(title) {
    stopped = "";
    showNotice("");
    byId("run-title").textContent = title;
    running = true;
    showStep("step-countdown");
    for (let n = COUNTDOWN_SECONDS; n > 0; n -= 1) { byId("countdown").textContent = n; await wait(1000); }
  }

  /* ---- Scores ------------------------------------------------------------------ */

  // Finds the answers in the recording. review.js calls this in place of
  // ordinary listening. Its text has one answer for each word, so staff can
  // correct it.
  async function listen(recording, onProgress) {
    if (!recording.speechAudio) throw new Error("The recording could not be prepared.");
    const audio = recording.speechAudio;
    const pace = PACE_MS / 1000;
    onsets = StroopScoring.findOnsets(audio, shown, pace);
    const transcribe = (part) => ACTVoice.transcribe(part, (message, fraction, stage) => onProgress(message, fraction, stage));
    const found = await StroopScoring.findColors(audio, shown, pace, onsets, transcribe, () => {});
    // Average voice measures. Those about pauses are left out, because the pace
    // of the words decides them.
    const voice = {};
    ["voice_pitch_hz", "voice_pitch_sd_semitones", "voice_loudness_db", "voice_hnr_db"].forEach((name) => {
      const values = found.voices.map((part) => part[name]).filter((value) => value !== undefined);
      if (values.length) voice[name] = values.reduce((sum, value) => sum + value, 0) / values.length;
    });
    return { text: found.colors.map((color) => color || "none").join(", "), voice: voice, heard: found.heard };
  }

  // Scores the answers in the staff box, one for each word
  function scoreAnswers(item) {
    if (item.state === "waiting") return { summary: "Waiting for the words." };
    const answers = item.transcript.toLowerCase().split(/[,\s]+/).filter(Boolean).map((answer) => (answer === "none" ? null : answer));
    if (answers.length !== items.length) return { summary: "There must be " + items.length + " answers, one for each word. There are " + answers.length + ". Use \"none\" where nothing was said." };
    const result = StroopScoring.score(items, answers, onsets.length ? onsets : items.map(() => null));
    return { summary: result.score + "% correct. In order, the ink colors were: " + items.map((word) => word.ink).join(", ") + ".", result: result };
  }

  const review = ACTReview.create({
    box: byId("review"), saveAll: byId("btn-save"), status: byId("score-status"), progress: byId("score-progress"),
    participant: participant, testName: "Stroop", listen: listen, score: scoreAnswers, onChange: saveScores,
    longest: 2.7  // unclear answers are heard again one by one. Measured: 87 seconds became 235.
  });

  // Store the score and show it. Runs again after staff correct an answer.
  function saveScores() {
    if (!recordId) return;
    const details = review.commonDetails();
    const result = review.items[0].result && review.items[0].result.result;
    if (result) {
      Object.assign(details, result);
      const effect = result.stroop_effect_ms;
      byId("score-number").textContent = result.score + "%";
      byId("score-text").textContent = (effect === "" ? "There were too few correct answers to measure the Stroop effect."
        : "Stroop effect: " + Math.abs(effect) + " milliseconds " + (effect < 0 ? "faster" : "slower") + " when the word named a different color.");
      const rows = [["Word matched the ink", "match"], ["Animal word", "neutral"], ["Word named a different color", "differ"]];
      byId("score-rows").replaceChildren(...rows.map(([label, kind]) => {
        const row = document.createElement("tr");
        const time = result["stroop_" + kind + "_ms"];
        [label, result["stroop_" + kind + "_correct"] + " of " + TEST[kind], time === "" ? "None" : (time / 1000).toFixed(2) + " seconds"].forEach((text, i) => {
          const cell = document.createElement(i ? "td" : "th");
          if (!i) cell.scope = "row";
          cell.textContent = text;
          row.append(cell);
        });
        return row;
      }));
      byId("score-table").hidden = false;
    }
    if (!ACT.updateRecord(recordId, details)) showNotice(ACT.STORAGE_WARNING);
  }

  /* ---- Order of the test ------------------------------------------------------ */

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

  // Practice is not recorded, scored, or stored
  async function practice() {
    await countDown("Practice: say the ink color");
    showStep("step-run");
    await present(makeList(PRACTICE), true);
    running = false;
    showStep("step-between");
    if (stopped) showNotice(stopped);
  }

  // The real test: record while the words are shown, then store and score
  async function test() {
    items = makeList(TEST);
    await countDown("Say the ink color");
    showStep("step-run");
    let recording;
    let times;
    try {
      // "started" gives the time once the browser is truly recording
      current = ACTVoice.record((LEAD_MS + items.length * PACE_MS) / 1000 + 5);
      // If recording fails first, "finished" reports the error, so nothing waits forever
      const startedAt = await Promise.race([current.started, current.finished.then(() => { throw new Error("The recording ended early."); })]);
      // If the microphone is lost partway, stop the words too
      let done = false;
      const lost = () => { if (!done && !stopped) stopped = "The recording stopped early. Check your microphone, then start again."; };
      current.finished.then(lost, lost);
      times = await present(items, false);
      shown = times.map((time) => (time - startedAt) / 1000);
      done = true;
      current.stop();
      recording = await current.finished;
    } catch (error) {
      stopped = "Recording could not start. Check your microphone, then try again.";
      ACTVoice.closeMicrophone();
      await ACTVoice.openMicrophone().catch((problem) => { stopped = problem.message; });
    }
    current = null;
    running = false;
    // A part of a test cannot be scored fairly, so it starts again
    if (stopped) { showStep("step-between"); showNotice(stopped); return; }
    ACTVoice.closeMicrophone();
    if (!recording.heard) showNotice("We heard very little sound. Please tell the study team.");
    recordId = ACT.addRecord({
      participant: participant.id, visit: participant.visit, test: "Stroop", stroop_answer: "spoken",
      started: recording.startedDate.toISOString(), ended: new Date().toISOString(), status: "Complete",
      seconds: Math.round(recording.seconds)
    });
    if (!recordId) showNotice(ACT.STORAGE_WARNING);
    review.add({ key: "answers", label: "All answers", recording: recording });
    review.setRecord(recordId);
    showStep("step-done");
  }

  /* ---- Connect the buttons ----------------------------------------------------- */

  byId("btn-mic").addEventListener("click", setUp);
  byId("btn-practice").addEventListener("click", practice);
  byId("btn-again").addEventListener("click", practice);
  byId("btn-test").addEventListener("click", test);
  // Words cannot be seen if the page is hidden, so the test stops
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden || !running) return;
    stopped = "The words stopped because this page was hidden. Please start again, and stay on this page until the end.";
    if (current) current.stop();
  });
  // Ask before leaving with work unfinished or the recording not saved
  window.addEventListener("beforeunload", (event) => { if (running || review.busy() || review.unsaved()) event.preventDefault(); });
  byId("btn-mic").disabled = false;  // everything is ready
})();
