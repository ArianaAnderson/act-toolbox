/* ==========================================================================
   Stroop test: name the ink color, one word at a time
   ==========================================================================
   A color word appears in colored ink. The person presses 1, 2, or 3 for the
   INK color and ignores the word. Reading is automatic, so most people are
   slower when the word and ink differ. That slowdown is the Stroop effect.

   METHOD: 60 words in random order. In 30 the word matches the ink, and in 30
   it does not, as in the computer version by Gur and others:
   https://www.nature.com/articles/1395721
   The colors are red, green, and blue, as in Golden's paper test. That test
   shows 100 items in columns and counts answers spoken in 45 seconds, so its
   norms do NOT apply here. Pressing a key also gives a smaller effect than
   speaking: https://pmc.ncbi.nlm.nih.gov/articles/PMC8200406/

   HISTORY: before December 30, 2026 this was "Color and Word", spoken answers
   to a full page of words. Those rows keep that name, and are not comparable.

   TIMING: a response time starts when the browser draws the word. Screens,
   keyboards, and touch add a delay that differs by device.
   ========================================================================== */

(function () {
  "use strict";

  const COLORS = ["red", "green", "blue"];  // in the order of keys 1, 2, 3
  const PRACTICE_WORDS = 12;   // half match, half do not
  const TEST_WORDS = 60;
  const LONGEST_WAIT = 3000;   // milliseconds before moving on without an answer
  const GAP = 500;             // blank time before each word, in milliseconds
  const FEEDBACK_TIME = 900;   // how long practice feedback stays, in milliseconds
  const TOO_FAST_MS = 200;     // too quick to be a real choice, so left out of response times

  const participant = ACT.requireParticipant("stroop");
  if (!participant) return;

  // Shortcut to find an element on the page by its id
  const byId = (id) => document.getElementById(id);
  // Wait for a number of milliseconds
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let answer = null;        // while a word is showing: function (color, time)
  let running = false;
  let interrupted = false;  // true if the page was hidden during the test
  let savedRow = null;      // the finished record, for "Save a copy"
  let startedDate = null;

  // Show one screen, hide the others, and move focus to its heading
  function showStep(id) {
    document.querySelectorAll(".step").forEach((step) => { step.hidden = step.id !== id; });
    window.scrollTo(0, 0);
    byId(id).querySelector("h1").focus({ preventScroll: true });
  }

  /* ---- Choosing the words --------------------------------------------------- */

  // A shuffled list of { word, ink }. Half match, and every color and every
  // pair of colors is used equally often. The same item never appears twice in
  // a row, because a repeat is answered faster.
  function makeList(count) {
    const matching = COLORS.map((color) => ({ word: color, ink: color }));
    const different = COLORS.flatMap((word) => COLORS.filter((ink) => ink !== word).map((ink) => ({ word: word, ink: ink })));
    // Repeat a short list until it fills half of the test
    const fill = (items) => Array.from({ length: count / 2 }, (_, i) => items[i % items.length]);
    const list = fill(matching).concat(fill(different));
    const repeats = () => list.some((item, i) => i > 0 && item.word === list[i - 1].word && item.ink === list[i - 1].ink);
    do {
      for (let i = list.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
    } while (repeats());
    return list;
  }

  /* ---- Showing the words ----------------------------------------------------- */

  // Shows one word and waits. Returns { color, time }, or nulls if too slow.
  async function ask(item) {
    byId("word").textContent = "";
    await wait(GAP);
    await new Promise((resolve) => requestAnimationFrame(resolve));  // just before the screen is drawn
    byId("feedback").textContent = "";
    byId("word").textContent = item.word.toUpperCase();
    byId("word").className = "big-number letter-box ink-" + item.ink;
    const shownAt = performance.now();
    return new Promise((resolve) => {
      const finish = (color, time) => {
        clearTimeout(limit);
        answer = null;  // only the first answer counts
        resolve({ color: color, time: time === null ? null : Math.max(0, time - shownAt) });
      };
      const limit = setTimeout(() => finish(null, null), LONGEST_WAIT);
      answer = finish;
    });
  }

  // Runs one list. Returns every item with its answer.
  async function run(list, practice) {
    byId("run-title").textContent = practice ? "Practice: what color is the ink?" : "What color is the ink?";
    byId("feedback").textContent = "";
    showStep("step-run");
    running = true;
    const answers = [];
    for (const item of list) {
      byId("count").textContent = (answers.length + 1) + " of " + list.length;
      const given = await ask(item);
      answers.push(Object.assign({}, item, given));
      if (practice) {
        byId("feedback").textContent = given.color === item.ink ? "Correct" : (given.color ? "" : "Too slow. ") + "The ink was " + item.ink + ".";
        await wait(FEEDBACK_TIME);
      }
    }
    running = false;
    return answers;
  }

  /* ---- Scoring --------------------------------------------------------------- */

  // The middle value, which a few very slow answers do not pull upward
  function median(numbers) {
    if (!numbers.length) return "";
    const sorted = numbers.slice().sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return Math.round(sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2);
  }

  // Turn the answers into the numbers that are stored
  function score(answers) {
    const right = (item) => item.color === item.ink;
    // Correct answers and their middle response time, for one kind of word
    const summarize = (items) => ({
      correct: items.filter(right).length,
      time: median(items.filter((item) => right(item) && item.time >= TOO_FAST_MS).map((item) => item.time))
    });
    const match = summarize(answers.filter((item) => item.word === item.ink));
    const differ = summarize(answers.filter((item) => item.word !== item.ink));
    return {
      score: Math.round(100 * answers.filter(right).length / answers.length), score_max: 100,
      stroop_match_correct: match.correct, stroop_differ_correct: differ.correct,
      stroop_match_ms: match.time, stroop_differ_ms: differ.time,
      // The Stroop effect. Blank if either kind has no usable time.
      stroop_effect_ms: match.time === "" || differ.time === "" ? "" : differ.time - match.time,
      // Mistakes where the person gave the word instead of the ink
      stroop_read_word: answers.filter((item) => item.word !== item.ink && item.color === item.word).length,
      no_answer: answers.filter((item) => !item.color).length,
      too_fast: answers.filter((item) => item.color && item.time < TOO_FAST_MS).length,
      // Each word, its ink, the answer, and the response time
      trials: answers.map((item) => item.word + "/" + item.ink + "=" + (item.color ? item.color + " " + Math.round(item.time) : "none")).join("; ")
    };
  }

  /* ---- Order of the test ------------------------------------------------------ */

  // Practice gives feedback. It is not scored or stored.
  async function practice() {
    await run(makeList(PRACTICE_WORDS), true);
    showStep("step-between");
  }

  // The real test: run it, score it, store it, and show the last screen
  async function test() {
    startedDate = new Date();
    interrupted = false;
    const result = score(await run(makeList(TEST_WORDS), false));
    savedRow = Object.assign({
      participant: participant.id, visit: participant.visit, test: "Stroop",
      started: startedDate.toISOString(), status: interrupted ? "Interrupted" : "Complete",
      seconds: Math.round((Date.now() - startedDate) / 1000)
    }, result);
    if (!ACT.addRecord(savedRow)) {
      byId("notice").textContent = ACT.STORAGE_WARNING;
      byId("notice").hidden = false;
    }
    const effect = result.stroop_effect_ms;
    byId("score-number").textContent = result.score + "%";
    byId("score-text").textContent = (effect === "" ? "There were too few correct answers to measure the Stroop effect."
      : "Stroop effect: " + Math.abs(effect) + " milliseconds " + (effect < 0 ? "faster" : "slower") + " when the word and ink differed (" + result.stroop_differ_ms + " against " + result.stroop_match_ms + ").") +
      " Correct when they matched: " + result.stroop_match_correct + " of " + TEST_WORDS / 2 + ". When they differed: " + result.stroop_differ_correct + " of " + TEST_WORDS / 2 + "." +
      (interrupted ? " The page was hidden during the test, so do not use this score." : "");
    showStep("step-done");
  }

  /* ---- Connect the buttons and keys ------------------------------------------- */

  byId("btn-practice").addEventListener("click", practice);
  byId("btn-again").addEventListener("click", practice);
  byId("btn-test").addEventListener("click", test);
  // Tapping counts when the finger lands, not when it lifts
  document.querySelectorAll("[data-color]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => { if (answer) answer(button.dataset.color, event.timeStamp); });
  });
  document.addEventListener("keydown", (event) => {
    if (!answer || event.repeat || !/^[123]$/.test(event.key)) return;
    answer(COLORS[Number(event.key) - 1], event.timeStamp);
  });
  byId("btn-save").addEventListener("click", () => {
    ACT.downloadText(ACT.fileName(participant, "Stroop", startedDate, "csv"), ACT.toCsv(Object.keys(savedRow), [savedRow]));
  });
  // Words cannot be seen if the page is hidden, so the test is marked
  document.addEventListener("visibilitychange", () => { if (document.hidden && running) interrupted = true; });
  window.addEventListener("beforeunload", (event) => { if (running) event.preventDefault(); });
  byId("btn-practice").disabled = false;  // everything is ready
})();
