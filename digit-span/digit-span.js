/* ==========================================================================
   Digit Span Test
   ==========================================================================
   Follows the rules of the original prototype,
   prototype/DigitSequence_01_25_24.py:
     - Digits are random, 1 to 9. A digit may repeat.
     - Sets start at 3 digits.
     - At each length: two forward trials, then two reverse trials.
     - Each correct answer earns one point.
     - The test stops after two errors IN TOTAL, across both directions.
     - Otherwise the next round is one digit longer.

   Differences from the prototype:
     - Answers are entered on a keypad, not spoken. The prototype sent speech
       to Google for transcription, which this static website does not do.
     - Digits start one second apart. The prototype did not control timing.
     - The score is reported out of the number of trials given.
   ========================================================================== */

(function () {
  "use strict";

  const participant = ACT.requireParticipant("digit-span");
  if (!participant) return;

  /* ---- Test rules ---------------------------------------------------------- */
  const START_LENGTH = 3;       // digits in the first set
  const TRIALS_PER_DIRECTION = 2; // trials per direction at each length
  const MAX_ERRORS = 2;         // total errors that end the test
  const DIGIT_INTERVAL = 1000;  // milliseconds between the starts of digits

  /* ---- Page elements ------------------------------------------------------- */
  const byId = (id) => document.getElementById(id);
  const steps = document.querySelectorAll(".step");
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /* ---- State --------------------------------------------------------------- */
  let trials = [];          // one entry per trial given
  let startedDate = null;   // when the test began
  let running = false;      // true from the first trial to the last
  let typed = "";           // digits entered so far
  let submitAnswer = null;  // set while an answer is expected

  // Show one screen and move focus to its heading for screen readers.
  function showStep(id) {
    steps.forEach((step) => { step.hidden = step.id !== id; });
    byId(id).querySelector("h1").focus();
  }

  /* ---- Speaking ------------------------------------------------------------ */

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

  // Say the instruction, then each digit at a steady pace.
  async function speakDigits(digits, reverse) {
    // Wording from the prototype
    await speak(reverse ? "Memorize the sequence, and repeat in reverse:" : "Memorize the sequence, and repeat it back:");
    await wait(500);
    for (const digit of digits) {
      // Wait for both the voice and the full interval before the next digit.
      await Promise.all([speak(String(digit)), wait(DIGIT_INTERVAL)]);
    }
  }

  /* ---- Answering ----------------------------------------------------------- */

  function showTyped() {
    byId("answer").textContent = typed;
    byId("btn-submit").disabled = typed === "";
    byId("btn-delete").disabled = typed === "";
  }

  // Show the keypad and wait. Returns the digits, "" for "I can't remember",
  // or null if the participant stops the test.
  function getAnswer(reverse) {
    typed = "";
    showTyped();
    byId("answer-title").textContent = reverse ? "Enter the numbers in reverse" : "Enter the numbers in order";
    showStep("step-answer");
    return new Promise((resolve) => {
      submitAnswer = (answer) => {
        submitAnswer = null;  // ignore double clicks
        resolve(answer);
      };
    });
  }

  function addDigit(digit) {
    if (submitAnswer && typed.length < 20) { typed += digit; showTyped(); }
  }
  function deleteDigit() {
    if (submitAnswer) { typed = typed.slice(0, -1); showTyped(); }
  }
  function done() {
    if (submitAnswer && typed) submitAnswer(typed);
  }

  /* ---- Running the test ---------------------------------------------------- */

  // Gives one trial and scores it. Returns false if the participant stopped.
  async function runTrial(length, reverse) {
    const digits = Array.from({ length: length }, () => 1 + Math.floor(Math.random() * 9));
    byId("listen-direction").textContent = reverse ? "You will repeat these numbers in reverse." : "You will repeat these numbers in the same order.";
    showStep("step-listen");
    await speakDigits(digits, reverse);

    const askedAt = performance.now();
    const response = await getAnswer(reverse);
    if (response === null) return false;

    const expected = (reverse ? digits.slice().reverse() : digits).join("");
    trials.push({
      trial: trials.length + 1,
      direction: reverse ? "reverse" : "forward",
      length: length,
      presented: digits.join(""),
      expected: expected,
      response: response,
      correct: response === expected ? 1 : 0,
      response_ms: Math.round(performance.now() - askedAt)
    });
    return true;
  }

  const countErrors = () => trials.filter((trial) => !trial.correct).length;

  // The full test, in the same order as the prototype.
  async function runTest() {
    trials = [];
    startedDate = new Date();
    running = true;
    for (let length = START_LENGTH; ; length += 1) {
      for (const reverse of [false, true]) {
        for (let i = 0; i < TRIALS_PER_DIRECTION; i += 1) {
          if (!await runTrial(length, reverse)) return finish("Stopped early");
          if (countErrors() >= MAX_ERRORS) return finish("Complete");
        }
      }
    }
  }

  // Longest set answered correctly in one direction, or 0 if none.
  function longest(direction) {
    return Math.max(0, ...trials.filter((t) => t.correct && t.direction === direction).map((t) => t.length));
  }

  // Score, store the record, and show the last screen.
  function finish(status) {
    running = false;
    const score = trials.reduce((sum, trial) => sum + trial.correct, 0);
    const kept = ACT.addRecord({
      participant: participant.id,
      visit: participant.visit,
      test: "Digit Span",
      started: startedDate.toISOString(),
      status: status,
      score: score,
      trials_given: trials.length,
      longest_forward: longest("forward"),
      longest_reverse: longest("reverse"),
      seconds: Math.round((Date.now() - startedDate) / 1000),
      // Compact trial list, for example "forward 527 answered 527 (1)"
      trials: trials.map((t) => t.direction + " " + t.presented + " answered " + (t.response || "nothing") + " (" + t.correct + ")").join("; ")
    });
    byId("done-summary").textContent = "You repeated " + score + " of " + trials.length + " sets correctly. Thank you.";
    if (!kept) {
      byId("notice").textContent = ACT.STORAGE_WARNING;
      byId("notice").hidden = false;
    }
    showStep("step-done");
  }

  /* ---- Connect the buttons ------------------------------------------------- */

  // The first sound must follow a click, or phones will block it.
  function checkSound() {
    if (!window.speechSynthesis) {
      byId("notice").textContent = "This browser cannot speak the numbers. Open this page in a current version of Chrome, Safari, Edge, or Firefox.";
      byId("notice").hidden = false;
      return;
    }
    window.speechSynthesis.cancel();
    speak("Testing. One, two, three.");
    showStep("step-sound");
  }

  byId("btn-sound").addEventListener("click", checkSound);
  byId("btn-replay").addEventListener("click", checkSound);
  byId("btn-start").addEventListener("click", () => {
    window.speechSynthesis.cancel();
    if (!running) runTest();
  });
  document.querySelectorAll("[data-digit]").forEach((button) => {
    button.addEventListener("click", () => addDigit(button.dataset.digit));
  });
  byId("btn-delete").addEventListener("click", deleteDigit);
  byId("btn-submit").addEventListener("click", done);
  byId("btn-forgot").addEventListener("click", () => { if (submitAnswer) submitAnswer(""); });
  byId("btn-quit").addEventListener("click", () => { if (submitAnswer) submitAnswer(null); });

  // Keyboard: number keys, Backspace, and Enter for Done.
  document.addEventListener("keydown", (event) => {
    if (!submitAnswer || event.ctrlKey || event.metaKey || event.altKey) return;
    if (/^[1-9]$/.test(event.key)) addDigit(event.key);
    else if (event.key === "Backspace") deleteDigit();
    // Let Enter press a focused button that is not part of the keypad.
    else if (event.key === "Enter" && !(event.target.matches("button") && !event.target.dataset.digit)) {
      event.preventDefault();
      done();
    }
  });

  // Save the trial-by-trial results as a spreadsheet.
  byId("btn-save").addEventListener("click", () => {
    const columns = ["participant", "visit", "started", "trial", "direction", "length", "presented", "expected", "response", "correct", "response_ms"];
    const rows = trials.map((trial) => ({ participant: participant.id, visit: participant.visit, started: startedDate.toISOString(), ...trial }));
    ACT.downloadText(ACT.fileName(participant, "DigitSpan", startedDate, "csv"), ACT.toCsv(columns, rows));
  });

  // Ask before leaving in the middle of the test.
  window.addEventListener("beforeunload", (event) => { if (running) event.preventDefault(); });

  // Everything is connected, so the first button can now be used.
  document.getElementById("btn-sound").disabled = false;
})();
