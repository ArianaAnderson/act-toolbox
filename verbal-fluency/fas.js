/* ==========================================================================
   FAS Test: runs the three one-minute letters
   ==========================================================================
   Order: F, then A, then S. Each letter is recorded for 60 seconds. The words
   are found in the background, and the total is ready soon after the last one.
     - Recording and speech to text: ../assets/voice.js
     - Recordings, corrections:      ../assets/review.js
     - Scoring rules:                scorer.js
   ========================================================================== */

(function () {
  "use strict";

  const participant = ACT.requireParticipant("fas");
  if (!participant) return;

  const LETTERS = ["F", "A", "S"];
  const TEST_SECONDS = 60;
  const COUNTDOWN_SECONDS = 3;

  // Shortcut to find an element on the page by its id
  const byId = (id) => document.getElementById(id);
  // Wait for a number of milliseconds
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let position = 0;          // which letter is next
  let current = null;        // the recording in progress
  let running = false;       // true from the first letter to the last
  let recordId = "";
  let startedDate = null;
  let endedEarly = false;    // true if any letter was stopped before a minute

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

  /* ---- Scores ------------------------------------------------------------ */

  // The staff section: recordings, words, and scores for each letter
  const review = ACTReview.create({
    box: byId("review"), saveAll: byId("btn-save"), status: byId("score-status"), progress: byId("score-progress"),
    participant: participant, testName: "FAS",
    score: (item) => {
      const result = FASScorer.score(item.transcript, item.key, item.choices);
      return Object.assign(result, { summary: result.score + (result.score === 1 ? " word" : " words") + " counted" });
    },
    onChange: saveScores
  });

  // Words counted for one letter, or "" if it is not ready
  const letterScore = (key) => {
    const item = review.items.find((entry) => entry.key === key);
    return item && item.result && item.state !== "waiting" ? item.result.score : "";
  };

  // Add everything scored so far to the session record. The total appears only
  // when all three letters are done, so a partial total is never mistaken for it.
  function saveScores() {
    if (!recordId) return;
    const scores = LETTERS.map(letterScore);
    const total = scores.includes("") || review.items.some((item) => item.state === "failed" && !item.transcript)
      ? undefined : scores.reduce((sum, value) => sum + value, 0);
    const details = Object.assign(review.commonDetails(), {
      fas_f: scores[0], fas_a: scores[1], fas_s: scores[2],
      repeats: review.items.reduce((sum, item) => sum + (item.result ? item.result.repeats : 0), 0),
      words_counted: review.items.map((item) => item.key + ": " + (item.result ? item.result.words.filter((word) => word.counted).map((word) => word.text).join(", ") : "")).join(" | ")
    });
    if (total !== undefined) details.score = total;
    const kept = ACT.updateRecord(recordId, details);
    if (!kept) showNotice(ACT.STORAGE_WARNING);
    byId("score-number").textContent = total === undefined ? "" : total;
    byId("score-letters").textContent = total === undefined ? "" : LETTERS.map((letter, i) => letter + " " + scores[i]).join(", ");
  }

  /* ---- Running the test -------------------------------------------------- */

  // Runs when "Set up microphone" is pressed
  async function setUp() {
    showNotice("");
    byId("btn-mic").disabled = true;
    ACTVoice.loadSpeechModel();
    try {
      byId("mic-status").textContent = "Listening for your voice.";
      await ACTVoice.openMicrophone(() => { byId("mic-status").textContent = "We can hear you. Your microphone is working."; });
      showStep("step-ready");
    } catch (error) {
      showNotice(error.message);
    }
    byId("btn-mic").disabled = false;
  }

  // The screen before each letter. It does not say which letter is next.
  function showLetterIntro() {
    byId("letter-title").textContent = "Letter " + (position + 1) + " of " + LETTERS.length;
    byId("btn-letter").disabled = false;
    showStep("step-letter");
  }

  // One letter: count down, record for a minute, then move on
  async function runLetter() {
    byId("btn-letter").disabled = true;
    running = true;
    const letter = LETTERS[position];
    byId("countdown").textContent = COUNTDOWN_SECONDS;
    showStep("step-countdown");
    for (let n = COUNTDOWN_SECONDS; n > 0; n -= 1) { byId("countdown").textContent = n; await wait(1000); }

    // The letter is shown only now, so nobody can plan ahead.
    byId("letter").textContent = letter;
    byId("recording-title").textContent = "Say words that begin with " + letter;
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
      showNotice("Recording could not start. Check your microphone, then try this letter again.");
      ACTVoice.closeMicrophone();
      await ACTVoice.openMicrophone().catch((problem) => showNotice(problem.message));
      return showLetterIntro();
    }
    current = null;
    startedDate = startedDate || recording.startedDate;
    if (recording.seconds < TEST_SECONDS - 1) endedEarly = true;
    showNotice(recording.heard ? "" : "We heard very little sound for the last letter. Please speak closer to your microphone.");
    review.add({ key: letter, label: "Letter " + letter, recording: recording });
    position += 1;
    if (position < LETTERS.length) showLetterIntro();
    else finish();
  }

  // After the last letter: store the session and show the last screen.
  // The total is added when the words are ready.
  function finish() {
    running = false;
    ACTVoice.closeMicrophone();
    recordId = ACT.addRecord({
      participant: participant.id, visit: participant.visit, test: "FAS",
      started: startedDate.toISOString(), status: endedEarly ? "Stopped early" : "Complete",
      seconds: Math.round(review.items.reduce((sum, item) => sum + item.recording.seconds, 0))
    });
    if (!recordId) showNotice(ACT.STORAGE_WARNING);
    review.setRecord(recordId);
    saveScores();
    showStep("step-done");
  }

  /* ---- Connect the buttons ---- */

  byId("btn-mic").addEventListener("click", setUp);
  byId("btn-start").addEventListener("click", showLetterIntro);
  byId("btn-letter").addEventListener("click", runLetter);
  byId("btn-stop").addEventListener("click", () => { if (current) current.stop(); });
  // Ask before leaving with work unfinished or recordings not saved.
  window.addEventListener("beforeunload", (event) => { if (running || review.busy() || review.unsaved()) event.preventDefault(); });
  byId("btn-mic").disabled = false;
})();
