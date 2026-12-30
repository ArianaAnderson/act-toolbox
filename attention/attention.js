/* ==========================================================================
   Attention tests: Go/No-Go and 2-Back
   ==========================================================================
   Letters appear one at a time at a steady pace.
     Go/No-Go  press for every letter except X. Pressing for X shows a slip in
               impulse control. Missed letters show a lapse in attention.
     2-Back    press when the letter is the same as the one two letters ago.
               Measures working memory.
   Both were written for this website using common published methods, so
   published norms do not apply.

   TIMING: a response time starts when the browser draws the letter. Screens,
   keyboards, and touch add a delay that differs by device.
   ========================================================================== */

(function () {
  "use strict";

  const PRACTICE_LETTERS = 10;
  const TOO_FAST_MS = 100;  // too quick to be a real reaction, so left out of response times

  // count: letters in the test. shown and pace: milliseconds.
  // makeList(count) returns [{ letter, press }], where press is the right answer.
  const TASKS = {
    "go-no-go": {
      name: "Go/No-Go", count: 120, shown: 400, pace: 1500,
      lead: "Press for every letter except X. The test takes about 3 minutes.",
      text: "Letters appear one at a time. Press as quickly as you can for every letter, but do not press when you see an X.",
      reminder: "Press for every letter except X.",
      makeList: (count) => spread(count, Math.round(count / 5), 1).map((stop) => ({ letter: stop ? "X" : pick("ABCDEFHKLMNPRST"), press: !stop }))
    },
    "n-back": {
      name: "2-Back", count: 62, shown: 600, pace: 2500,
      lead: "Remember the letter from two steps ago. The test takes about 3 minutes.",
      text: "Letters appear one at a time. Press when the letter is the same as the one two letters before it. In T, K, T, press at the second T. In T, T, K, do not press.",
      reminder: "Press when the letter matches the one two letters ago.",
      makeList: (count) => {
        const list = [];
        spread(count, Math.round(count * 0.3), 2).forEach((match, i) => {
          let letter;
          if (match) letter = list[i - 2].letter;
          // Never an accidental match.
          else do { letter = pick("BCDFGHKLMNPRST"); } while (i >= 2 && letter === list[i - 2].letter);
          list.push({ letter: letter, press: match });
        });
        return list;
      }
    }
  };

  // One random letter from a string of letters
  function pick(letters) { return letters[Math.floor(Math.random() * letters.length)]; }

  // A shuffled list of true and false with the given number of trues. The
  // first few are always false.
  function spread(count, trues, firstFalse) {
    const list = Array.from({ length: count - firstFalse }, (_, i) => i < trues);
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return Array(firstFalse).fill(false).concat(list);
  }

  // Which test: the web address ends in ?task=go-no-go or ?task=n-back
  const key = new URLSearchParams(location.search).get("task");
  const task = Object.hasOwn(TASKS, key) ? TASKS[key] : null;
  if (!task) { location.replace("../tests/"); return; }
  const participant = ACT.requireParticipant(key);
  if (!participant) return;

  // Shortcut to find an element on the page by its id
  const byId = (id) => document.getElementById(id);
  // Wait for a number of milliseconds
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  // Wait until the browser is about to redraw the screen
  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  let trial = null;          // the letter being answered: { shownAt, time }
  let running = false;
  let interrupted = false;   // true if the page was hidden during the test
  let savedRow = null;       // the finished record, for "Save a copy"
  let startedDate = null;

  // Show one screen, hide the others, and move focus to its heading
  function showStep(id) {
    document.querySelectorAll(".step").forEach((step) => { step.hidden = step.id !== id; });
    window.scrollTo(0, 0);
    byId(id).querySelector("h1").focus({ preventScroll: true });
  }

  // Fill in the wording for this test
  document.title = task.name + " | Auditory Core Test";
  byId("welcome-title").textContent = task.name;
  byId("welcome-lead").textContent = task.lead;
  byId("welcome-text").textContent = task.text;
  byId("between-text").textContent = task.reminder + " There is no feedback during the test.";

  /* ---- Showing letters ------------------------------------------------------ */

  // Only the first press for each letter counts.
  function press(event) {
    if (!trial || trial.time !== null) return;
    trial.time = Math.max(0, event.timeStamp - trial.shownAt);
    byId("btn-press").classList.add("pressed");
  }

  // Runs one list. Returns [{ letter, press, time }]. time is null if not pressed.
  async function run(list, practice) {
    byId("run-title").textContent = practice ? "Practice" : task.reminder;
    byId("feedback").textContent = "";
    byId("letter").textContent = "";
    showStep("step-run");
    running = true;
    await wait(1500);
    const answers = [];
    let due = performance.now();  // fixed schedule, so small delays do not add up
    for (const item of list) {
      await nextFrame();
      byId("letter").textContent = item.letter;
      byId("feedback").textContent = "";
      byId("btn-press").classList.remove("pressed");
      trial = { shownAt: performance.now(), time: null };
      await wait(task.shown);
      byId("letter").textContent = "";
      due += task.pace;
      await wait(Math.max(0, due - performance.now()));
      answers.push({ letter: item.letter, press: item.press, time: trial.time });
      if (practice) {
        const right = (trial.time !== null) === item.press;
        trial = null;
        byId("feedback").textContent = right ? "Correct" : item.press ? "You should have pressed" : "You should not have pressed";
        await wait(900);
        due = performance.now();
      }
    }
    trial = null;
    running = false;
    return answers;
  }

  /* ---- Scoring --------------------------------------------------------------- */

  // Turn the answers into the numbers that are stored
  function score(answers) {
    const pressed = (item) => item.time !== null;
    const go = answers.filter((item) => item.press);
    const stop = answers.filter((item) => !item.press);
    const hits = go.filter(pressed);
    const falseAlarms = stop.filter(pressed).length;
    const times = hits.map((item) => item.time).filter((time) => time >= TOO_FAST_MS);
    const mean = times.length ? times.reduce((sum, time) => sum + time, 0) / times.length : null;
    const spreadMs = times.length > 1 ? Math.sqrt(times.reduce((sum, time) => sum + (time - mean) ** 2, 0) / (times.length - 1)) : null;
    // d-prime: how well the two kinds of letters were told apart. Half a letter
    // is added to each count so that perfect scores still give a number.
    const dPrime = zScore((hits.length + 0.5) / (go.length + 1)) - zScore((falseAlarms + 0.5) / (stop.length + 1));
    return {
      score: Math.round(100 * (hits.length + stop.length - falseAlarms) / answers.length), score_max: 100,
      hits: hits.length, misses: go.length - hits.length,
      false_alarms: falseAlarms, correct_rejections: stop.length - falseAlarms,
      d_prime: Number(dPrime.toFixed(2)),
      response_ms: mean === null ? "" : Math.round(mean),
      response_sd_ms: spreadMs === null ? "" : Math.round(spreadMs),
      too_fast: answers.filter((item) => pressed(item) && item.time < TOO_FAST_MS).length,
      // Each letter, + if it needed a press or - if not, then the response time.
      trials: answers.map((item) => item.letter + (item.press ? "+" : "-") + (pressed(item) ? Math.round(item.time) : "")).join(" ")
    };
  }

  // Share of the normal curve below z (Abramowitz and Stegun, formula 26.2.17).
  function normalShare(z) {
    const t = 1 / (1 + 0.2316419 * Math.abs(z));
    const tail = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return z > 0 ? 1 - tail : tail;
  }
  // The z that has the given share below it, found by halving the range.
  function zScore(share) {
    let low = -6;
    let high = 6;
    for (let i = 0; i < 50; i += 1) {
      const middle = (low + high) / 2;
      if (normalShare(middle) < share) low = middle; else high = middle;
    }
    return (low + high) / 2;
  }

  /* ---- Order of the test ------------------------------------------------------ */

  // Ten letters with feedback. Practice is not scored or stored.
  async function practice() {
    await run(task.makeList(PRACTICE_LETTERS), true);
    showStep("step-between");
  }

  // The real test: run it, score it, store it, and show the last screen
  async function test() {
    startedDate = new Date();
    interrupted = false;
    const result = score(await run(task.makeList(task.count), false));
    savedRow = Object.assign({
      participant: participant.id, visit: participant.visit, test: task.name,
      started: startedDate.toISOString(), status: interrupted ? "Interrupted" : "Complete",
      seconds: Math.round((Date.now() - startedDate) / 1000)
    }, result);
    if (!ACT.addRecord(savedRow)) {
      byId("notice").textContent = ACT.STORAGE_WARNING;
      byId("notice").hidden = false;
    }
    byId("score-number").textContent = result.score + "%";
    byId("score-text").textContent = "Correct presses: " + result.hits + ". Missed: " + result.misses + ". Pressed by mistake: " + result.false_alarms + "." +
      (result.response_ms === "" ? "" : " Average response: " + result.response_ms + " milliseconds.") +
      (interrupted ? " The page was hidden during the test, so do not use this score." : "");
    showStep("step-done");
  }

  /* ---- Connect the buttons and keys ---- */

  byId("btn-practice").addEventListener("click", practice);
  byId("btn-again").addEventListener("click", practice);
  byId("btn-test").addEventListener("click", test);
  byId("btn-press").addEventListener("pointerdown", press);
  document.addEventListener("keydown", (event) => {
    if (event.code !== "Space" || !running) return;
    event.preventDefault();  // the space bar would otherwise scroll the page
    if (!event.repeat) press(event);
  });
  byId("btn-save").addEventListener("click", () => {
    ACT.downloadText(ACT.fileName(participant, task.name.replace(/[^A-Za-z0-9]/g, ""), startedDate, "csv"), ACT.toCsv(Object.keys(savedRow), [savedRow]));
  });
  // Letters cannot be seen if the page is hidden, so the test is marked
  document.addEventListener("visibilitychange", () => { if (document.hidden && running) interrupted = true; });
  window.addEventListener("beforeunload", (event) => { if (running) event.preventDefault(); });
  byId("btn-practice").disabled = false;
})();
