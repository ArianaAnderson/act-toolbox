/* ==========================================================================
   Digit Span Test
   ==========================================================================
   Follows the same rules as prototype/DigitSequence_01_25_24.py:
     - Digits are random, 1 to 9. A digit may repeat.
     - Sets start at 3 digits.
     - At each length: two forward trials, then two reverse trials.
     - Each correct answer earns one point.
     - Standard stopping rule: a direction ends when both of its trials at
       one length are wrong. One error at a length does not end it.
     - Forward and reverse stop separately. If one ends, the other continues,
       one digit longer each round. The test ends when both have ended.
     - Forward and reverse are scored separately, and added for the total.

   Before December 30, 2026, the test ended after two errors in total. Records
   made under the standard rule have a stopping_rule value.

   Differences from the prototype:
     - Answers can be spoken or entered on a keypad. Speech is turned into
       numbers in this browser. The prototype sent it to Google. The numbers
       heard are shown, so a wrong transcription can be fixed before Done.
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
  const STOPPING_RULE = "Both trials wrong at one length, each direction separately";  // stored with the scores
  const DIGIT_INTERVAL = 1000;  // milliseconds between the starts of digits

  /* ---- Page elements ------------------------------------------------------- */
  // Shortcut to find an element on the page by its id
  const byId = (id) => document.getElementById(id);
  const steps = document.querySelectorAll(".step");
  // Wait for a number of milliseconds
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /* ---- State --------------------------------------------------------------- */
  let trials = [];          // one entry per trial given
  let startedDate = null;   // when the test began
  let running = false;      // true from the first trial to the last
  let typed = "";           // digits entered so far
  let submitAnswer = null;  // set while an answer is expected
  let speaking = null;      // the spoken answer being recorded
  let listening = false;    // true from "Say the answer" until the numbers appear
  let heard = "";           // numbers the speech model heard for this trial

  // Show one screen and move focus to its heading for screen readers.
  function showStep(id) {
    steps.forEach((step) => { step.hidden = step.id !== id; });
    byId(id).querySelector("h1").focus();
  }

  /* ---- Speaking ------------------------------------------------------------ */

  const speak = ACTVoice.speak;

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

  // Show the digits so far. Done and Delete work only when there are some.
  function showTyped() {
    byId("answer").textContent = typed;
    byId("btn-submit").disabled = typed === "" || listening;
    byId("btn-delete").disabled = typed === "" || listening;
  }

  // Show the keypad and wait. Returns the digits, "" for "I can't remember",
  // or null if the participant stops the test.
  function getAnswer(reverse) {
    typed = "";
    heard = "";
    showTyped();
    byId("speak-status").textContent = "Say the numbers, or use the keypad.";
    byId("answer-title").textContent = reverse ? "Give the numbers in reverse" : "Give the numbers in order";
    showStep("step-answer");
    return new Promise((resolve) => {
      submitAnswer = (answer) => {
        submitAnswer = null;  // ignore double clicks
        if (speaking) speaking.stop();
        resolve(answer);
      };
    });
  }

  // Words the speech model may write for a spoken digit.
  const SPOKEN = { one: 1, won: 1, two: 2, to: 2, too: 2, three: 3, tree: 3, four: 4, for: 4, fore: 4, five: 5, six: 6, sex: 6, seven: 7, eight: 8, ate: 8, nine: 9 };
  // "five, two, 7" becomes "527". Words that are not digits are skipped.
  const findDigits = (text) => (text.toLowerCase().match(/[a-z]+|[1-9]/g) || []).map((part) => SPOKEN[part] || (/[1-9]/.test(part) ? part : "")).join("");

  // First press starts listening, second press stops. It also stops by itself.
  async function speakAnswer() {
    if (speaking) { speaking.stop(); return; }
    if (!submitAnswer || listening) return;
    const button = byId("btn-speak");
    const status = byId("speak-status");
    const trial = submitAnswer;  // to notice if the trial ends while listening
    listening = true;
    button.disabled = true;
    showTyped();
    try {
      await ACTVoice.openMicrophone();
      if (submitAnswer !== trial) throw new Error("The trial ended.");
      speaking = ACTVoice.record(20);
      button.disabled = false;
      button.textContent = "I am done speaking";
      status.textContent = "Listening. Say the numbers now.";
      const recording = await speaking.finished;
      speaking = null;
      button.disabled = true;
      ACTVoice.closeMicrophone();
      if (submitAnswer !== trial) throw new Error("The trial ended.");
      status.textContent = "Finding the numbers.";
      // The smaller model is quicker, and digits are easy to recognize.
      const answer = await ACTVoice.transcribe(recording.speechAudio, (message) => {
        if (message.startsWith("Getting") && status.textContent !== message) status.textContent = message;
      }, ACT_CONFIG.smallSpeechModel);
      if (submitAnswer === trial) {
        heard = findDigits(answer.text).slice(0, 20);
        typed = heard;
        status.textContent = heard ? "If these are the numbers you said, choose Done. If not, fix them with the keypad." : "No numbers were heard. Try again, or use the keypad.";
      }
    } catch (error) {
      if (submitAnswer === trial) status.textContent = "Speaking did not work. Please use the keypad.";
    }
    speaking = null;
    listening = false;
    ACTVoice.closeMicrophone();
    button.disabled = false;
    button.textContent = "Say the answer";
    showTyped();
  }

  // Keypad and keyboard. These do nothing unless an answer is expected and the
  // microphone is not listening. 20 digits is more than any set.
  function addDigit(digit) {
    if (submitAnswer && !listening && typed.length < 20) { typed += digit; showTyped(); }
  }
  // Remove the last digit
  function deleteDigit() {
    if (submitAnswer && !listening) { typed = typed.slice(0, -1); showTyped(); }
  }
  // Submit the digits shown
  function done() {
    if (submitAnswer && !listening && typed) submitAnswer(typed);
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
      answered_by: heard ? (heard === response ? "voice" : "voice, corrected") : "keypad",
      heard: heard,
      correct: response === expected ? 1 : 0,
      response_ms: Math.round(performance.now() - askedAt)
    });
    return true;
  }

  // Points in one direction.
  const points = (direction) => trials.filter((trial) => trial.correct && trial.direction === direction).length;

  // The full test: forward, then reverse, at each length.
  async function runTest() {
    trials = [];
    startedDate = new Date();
    running = true;
    let active = [false, true];  // directions still going: false is forward, true is reverse
    for (let length = START_LENGTH; active.length; length += 1) {
      const passed = [];
      for (const reverse of active) {
        let correct = 0;
        for (let i = 0; i < TRIALS_PER_DIRECTION; i += 1) {
          if (!await runTrial(length, reverse)) return finish("Stopped early");
          correct += trials[trials.length - 1].correct;
        }
        if (correct > 0) passed.push(reverse);  // both wrong ends this direction
      }
      active = passed;
    }
    finish("Complete");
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
      score_forward: points("forward"),
      score_reverse: points("reverse"),
      longest_forward: longest("forward"),
      longest_reverse: longest("reverse"),
      stopping_rule: STOPPING_RULE,
      seconds: Math.round((Date.now() - startedDate) / 1000),
      // Compact trial list, for example "forward 527 answered 527 by voice (1)"
      trials: trials.map((t) => t.direction + " " + t.presented + " answered " + (t.response || "nothing") + " by " + t.answered_by + " (" + t.correct + ")").join("; ")
    });
    byId("done-summary").textContent = "You repeated " + score + " of " + trials.length + " sets correctly: " + points("forward") + " forward and " + points("reverse") + " in reverse. Thank you.";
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
  byId("btn-speak").addEventListener("click", speakAnswer);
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
    const columns = ["participant", "visit", "started", "trial", "direction", "length", "presented", "expected", "response", "answered_by", "heard", "correct", "response_ms"];
    const rows = trials.map((trial) => ({ participant: participant.id, visit: participant.visit, started: startedDate.toISOString(), ...trial }));
    ACT.downloadText(ACT.fileName(participant, "DigitSpan", startedDate, "csv"), ACT.toCsv(columns, rows));
  });

  // Ask before leaving in the middle of the test.
  window.addEventListener("beforeunload", (event) => { if (running) event.preventDefault(); });

  // Everything is connected, so the first button can now be used.
  document.getElementById("btn-sound").disabled = false;
})();
