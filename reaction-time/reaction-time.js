/* ==========================================================================
   Reaction Time: how quickly a person responds
   ==========================================================================
   Follows the Deary-Liewald task (Deary, Liewald, and Nissan, 2011):
   https://doi.org/10.3758/s13428-010-0024-1
     Part 1  one square. Press when a cross appears. 8 practice, 20 test trials.
     Part 2  four squares. Press the key for the square with the cross.
             8 practice, 40 test trials, each square 10 times.
   The cross comes after a random wait of 1 to 3 seconds.

   Written for this website, with two additions so nobody can get stuck: a trial
   ends after 5 seconds with no answer, and squares can be tapped. Published
   norms do not apply.

   TIMING: a response time starts when the browser draws the cross. Screens,
   keyboards, and touch add a delay that differs by device.
   ========================================================================== */

(function () {
  "use strict";

  const MIN_GAP_MS = 1000;    // shortest wait before a cross
  const MAX_GAP_MS = 3000;    // longest wait
  const LIMIT_MS = 5000;      // a trial with no answer ends here
  const TOO_FAST_MS = 100;    // too quick to be a real reaction, so left out of the times

  // keys: one for each square, from left to right. labels are shown below them.
  const PARTS = [
    {
      name: "simple", practice: 8, trials: 20, keys: [" "], labels: ["Space bar"],
      title: "Reaction Time", lead: "Part 1 of 2: one square. This part takes about 2 minutes.",
      text: "Watch the square. As soon as a cross appears in it, press the space bar as quickly as you can. Do not press before the cross appears.",
      reminder: "Press as soon as you see the cross."
    },
    {
      name: "choice", practice: 8, trials: 40, keys: ["z", "x", ",", "."], labels: ["Z", "X", "comma ,", "period ."],
      title: "Reaction Time, part 2", lead: "Part 2 of 2: four squares. This part takes about 3 minutes.",
      text: "A cross will appear in one of four squares. Press the key for that square as quickly as you can: Z, X, comma, or period, from left to right. Use two fingers of each hand.",
      reminder: "Press the key for the square with the cross."
    }
  ];

  const participant = ACT.requireParticipant("reaction-time");
  if (!participant) return;

  // Shortcut to find an element on the page by its id
  const byId = (id) => document.getElementById(id);
  // Wait for a number of milliseconds
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  // Wait until the browser is about to redraw the screen
  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

  let part = PARTS[0];       // the part being taken
  let trial = null;          // the cross on screen: { shownAt, answer(position, time) }
  let early = 0;             // presses made while no cross was showing
  let running = false;
  let practicing = false;    // true during practice, which is never stored
  let interrupted = false;   // true if the page was hidden during a test
  let startedDate = null;    // when the first test part began
  let savedRow = null;       // the finished record, for "Save a copy"
  const results = {};        // answers for each part, by name

  // Show one screen, hide the others, and move focus to its heading
  function showStep(id) {
    document.querySelectorAll(".step").forEach((step) => { step.hidden = step.id !== id; });
    window.scrollTo(0, 0);
    byId(id).querySelector("h1").focus({ preventScroll: true });
  }

  // Show the instructions for one part, and draw its squares
  function openPart(next) {
    part = next;
    byId("welcome-title").textContent = part.title;
    byId("welcome-lead").textContent = part.lead;
    byId("welcome-text").textContent = part.text;
    byId("between-text").textContent = part.reminder + " There is no feedback during the test.";
    byId("squares").replaceChildren(...part.labels.map((label, position) => {
      const square = document.createElement("button");
      square.type = "button";
      square.className = "reaction-square";
      square.setAttribute("aria-label", "Square " + (position + 1) + ", " + label);
      const cross = document.createElement("span");
      cross.className = "cross";
      const name = document.createElement("small");
      name.textContent = label;
      square.append(cross, name);
      square.addEventListener("pointerdown", (event) => press(position, event.timeStamp));
      return square;
    }));
    showStep("step-welcome");
  }

  /* ---- Trials ----------------------------------------------------------------- */

  // Where each cross appears: every square equally often, in random order
  function makeOrder(count) {
    const order = Array.from({ length: count }, (_, i) => i % part.keys.length);
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }

  // A key or tap. Only the first one for each cross counts.
  function press(position, time) {
    if (!running) return;
    if (trial) trial.answer(position, time); else early += 1;
  }

  // Runs one set of trials. Returns { answers, early }. Each answer is
  // { place, pressed, time }, with null for the last two if nothing was pressed.
  async function run(count, practice) {
    byId("run-title").textContent = practice ? "Practice" : part.reminder;
    byId("feedback").textContent = "";
    showStep("step-run");
    running = true;
    practicing = practice;
    early = 0;
    const answers = [];
    for (const place of makeOrder(count)) {
      await wait(MIN_GAP_MS + Math.random() * (MAX_GAP_MS - MIN_GAP_MS));
      await nextFrame();
      const cross = byId("squares").children[place].querySelector(".cross");
      cross.textContent = "\u00d7";
      byId("feedback").textContent = "";
      const answer = await new Promise((resolve) => {
        const shownAt = performance.now();
        const limit = setTimeout(() => resolve({ pressed: null, time: null }), LIMIT_MS);
        trial = { answer: (position, time) => { clearTimeout(limit); trial = null; resolve({ pressed: position, time: Math.max(0, time - shownAt) }); } };
      });
      trial = null;
      cross.textContent = "";
      answers.push(Object.assign({ place: place }, answer));
      if (practice) byId("feedback").textContent = answer.pressed === null ? "Too slow" : answer.pressed === place ? "Correct" : "Wrong square";
    }
    running = false;
    return { answers: answers, early: early };
  }

  /* ---- Scoring ------------------------------------------------------------------ */

  // Average and spread of the right answers in one part, and what went wrong
  function summarize(name) {
    const { answers, early: tooSoon } = results[name];
    const right = answers.filter((item) => item.pressed === item.place);
    const times = right.map((item) => item.time).filter((time) => time >= TOO_FAST_MS);
    const mean = times.length ? times.reduce((sum, time) => sum + time, 0) / times.length : null;
    const spread = times.length > 1 ? Math.sqrt(times.reduce((sum, time) => sum + (time - mean) ** 2, 0) / (times.length - 1)) : null;
    return {
      [name + "_ms"]: mean === null ? "" : Math.round(mean),
      [name + "_sd_ms"]: spread === null ? "" : Math.round(spread),
      [name + "_correct"]: right.length,
      [name + "_errors"]: answers.filter((item) => item.pressed !== null && item.pressed !== item.place).length,
      [name + "_no_answer"]: answers.filter((item) => item.pressed === null).length,
      [name + "_too_fast"]: right.length - times.length,
      [name + "_early"]: tooSoon,
      // Each trial: the square with the cross, the square pressed, then the time
      [name + "_trials"]: answers.map((item) => (item.place + 1) + ">" + (item.pressed === null ? "none" : (item.pressed + 1) + ":" + Math.round(item.time))).join(" ")
    };
  }

  /* ---- Order of the test ---------------------------------------------------------- */

  // Practice has feedback. It is not scored or stored.
  async function practice() {
    await run(part.practice, true);
    showStep("step-between");
  }

  // The scored trials for this part, then the next part or the last screen
  async function test() {
    startedDate = startedDate || new Date();
    results[part.name] = await run(part.trials, false);
    if (part === PARTS[0]) openPart(PARTS[1]); else finish();
  }

  // Score both parts, store them, and show the last screen
  function finish() {
    const details = Object.assign(summarize("simple"), summarize("choice"));
    savedRow = Object.assign({
      participant: participant.id, visit: participant.visit, test: "Reaction Time",
      started: startedDate.toISOString(), status: interrupted ? "Interrupted" : "Complete",
      seconds: Math.round((Date.now() - startedDate) / 1000), score: details.choice_ms
    }, details);
    if (!ACT.addRecord(savedRow)) {
      byId("notice").textContent = ACT.STORAGE_WARNING;
      byId("notice").hidden = false;
    }
    byId("score-number").textContent = details.choice_ms === "" ? "No score" : details.choice_ms + " ms";
    byId("score-text").textContent = "Four squares: " + details.choice_correct + " of " + PARTS[1].trials + " correct. One square: " +
      (details.simple_ms === "" ? "no score" : details.simple_ms + " ms on average") + "." +
      (interrupted ? " The page was hidden during the test, so do not use this score." : "");
    showStep("step-done");
  }

  /* ---- Connect the buttons and keys ---- */

  byId("btn-practice").addEventListener("click", practice);
  byId("btn-again").addEventListener("click", practice);
  byId("btn-test").addEventListener("click", test);
  document.addEventListener("keydown", (event) => {
    const position = part.keys.indexOf(event.key.toLowerCase());
    if (!running || position === -1 || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();  // the space bar would otherwise scroll the page
    if (!event.repeat) press(position, event.timeStamp);
  });
  byId("btn-save").addEventListener("click", () => {
    ACT.downloadText(ACT.fileName(participant, "ReactionTime", startedDate, "csv"), ACT.toCsv(Object.keys(savedRow), [savedRow]));
  });
  // The cross cannot be seen if the page is hidden, so the test is marked
  document.addEventListener("visibilitychange", () => { if (document.hidden && running && !practicing) interrupted = true; });
  window.addEventListener("beforeunload", (event) => { if (running) event.preventDefault(); });

  openPart(PARTS[0]);
  byId("btn-practice").disabled = false;
})();
