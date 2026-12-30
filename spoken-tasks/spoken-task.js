/* ==========================================================================
   Spoken tasks: runs whichever test the web address names
   ==========================================================================
   Order: instructions, microphone check, then each part (instructions,
   countdown or spoken words, recording), then scoring. The words are found in
   the background while later parts are recorded.
   The last page shows the score. Recordings and corrections are in a closed
   section for staff.
   ========================================================================== */

(function () {
  "use strict";

  // Which test: the web address ends in, for example, ?task=oral-trails
  const key = new URLSearchParams(location.search).get("task");
  const task = Object.hasOwn(SPOKEN_TASKS, key) ? SPOKEN_TASKS[key] : null;
  // Stroop used to be on this page, so old links to it go to its new page
  if (!task) { location.replace(key === "stroop" ? "../stroop/" : "../tests/"); return; }
  const participant = ACT.requireParticipant(key);
  if (!participant) return;

  const COUNTDOWN_SECONDS = 3;
  // Shortcut to find an element on the page by its id
  const byId = (id) => document.getElementById(id);
  // Wait for a number of milliseconds
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let position = 0;       // which part is next
  let current = null;     // the recording in progress
  let running = false;
  let recordId = "";
  let startedDate = null;
  let info = {};          // for a test that follows another: { first, minutes }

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

  /* ---- Instructions -------------------------------------------------------- */

  document.title = task.name + " | Auditory Core Test";
  byId("welcome-title").textContent = task.name;
  byId("welcome-lead").textContent = task.lead;
  byId("welcome-text").textContent = task.text;
  if (task.tip) { byId("welcome-tip").textContent = task.tip; byId("welcome-tip").hidden = false; }
  if (task.next) { byId("done-next").textContent = task.next; byId("done-next").hidden = false; }

  // A later part needs the first part, in this browser, at this visit, and
  // enough time since it ended. Returns false, with a message, if not ready.
  function readyToFollow() {
    if (!task.follows) return true;
    const first = ACT.getRecords().findLast((record) => record.test === task.follows && record.participant === participant.id && String(record.visit) === String(participant.visit));
    if (!first) {
      showNotice("Please do " + task.follows + " first, on this device and with the same participant ID and visit number.");
      return false;
    }
    const minutes = (Date.now() - new Date(first.ended)) / 60000;
    const left = Math.ceil(ACT_CONFIG.storyDelayMinutes - minutes);
    if (left > 0) {
      showNotice("It is too early for this part. Please come back in " + left + (left === 1 ? " minute." : " minutes."));
      return false;
    }
    info = { first: first, minutes: Math.round(minutes) };
    return true;
  }

  /* ---- Scores -------------------------------------------------------------- */

  // The staff section: recordings, words, and scores for each part
  const review = ACTReview.create({
    box: byId("review"), saveAll: byId("btn-save"), status: byId("score-status"), progress: byId("score-progress"),
    participant: participant, testName: task.name.replace(/[^A-Za-z]/g, ""), connected: task.connected,
    score: (item) => Object.assign(task.parts.find((part) => part.key === item.key).score(item), { seconds: Number(item.recording.seconds.toFixed(1)) }),
    onChange: saveScores
  });

  // The score is stored only when every part has been scored, so a partial
  // score is never mistaken for a full one.
  function saveScores() {
    if (!recordId) return;
    const details = review.commonDetails();
    const ready = review.items.length === task.parts.length && review.items.every((item) => item.result && (item.state === "done" || item.transcript));
    if (ready) {
      // Read the first part again: staff may have corrected its score.
      if (info.first) info.first = ACT.getRecords().find((record) => record.record_id === info.first.record_id) || info.first;
      const result = task.finish(Object.fromEntries(review.items.map((item) => [item.key, item.result])), info);
      Object.assign(details, result.details, { score: result.score });
      if (result.max) details.score_max = result.max;
      byId("score-number").textContent = result.score;
      byId("score-text").textContent = result.text;
      byId("score-note").textContent = result.note;
    }
    if (!ACT.updateRecord(recordId, details)) showNotice(ACT.STORAGE_WARNING);
  }

  /* ---- Running the test ----------------------------------------------------- */

  // Runs when "Set up microphone" is pressed
  async function setUp() {
    showNotice("");
    if (!readyToFollow()) return;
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

  // Instructions for the next part
  function showPart() {
    const part = task.parts[position];
    byId("part-title").textContent = part.title;
    byId("part-count").textContent = task.parts.length > 1 ? "Part " + (position + 1) + " of " + task.parts.length : "";
    byId("part-text").textContent = part.text;
    byId("btn-part").disabled = false;
    showStep("step-part");
  }

  // One part: play the words or count down, record, then move on
  async function runPart() {
    byId("btn-part").disabled = true;
    running = true;
    const part = task.parts[position];
    if (part.say) {
      showStep("step-listen");
      // One sentence at a time: some browser voices stop after about 15 seconds.
      for (const sentence of part.say.match(/[^.]+\./g)) await ACTVoice.speak(sentence.trim());
    } else {
      byId("countdown").textContent = COUNTDOWN_SECONDS;
      showStep("step-countdown");
      for (let n = COUNTDOWN_SECONDS; n > 0; n -= 1) { byId("countdown").textContent = n; await wait(1000); }
    }
    byId("recording-title").textContent = part.prompt;
    byId("stimulus").replaceChildren();
    let recording;
    try {
      current = ACTVoice.record(part.seconds, {
        onTick: (left) => { byId("timer").textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"); }
      });
      if (part.show) part.show(byId("stimulus"));
      showStep("step-recording");
      recording = await current.finished;
    } catch (error) {
      current = null;
      showNotice("Recording could not start. Check your microphone, then try this part again.");
      ACTVoice.closeMicrophone();
      await ACTVoice.openMicrophone().catch((problem) => showNotice(problem.message));
      showPart();
      return;
    }
    current = null;
    startedDate = startedDate || recording.startedDate;
    showNotice(recording.heard ? "" : "We heard very little sound. Please speak closer to your microphone.");
    review.add({ key: part.key, label: part.title, recording: recording });
    position += 1;
    if (position < task.parts.length) showPart();
    else finish();
  }

  // After the last part: store the session and show the last screen.
  // The score is added when the words are ready.
  function finish() {
    running = false;
    ACTVoice.closeMicrophone();
    recordId = ACT.addRecord({
      participant: participant.id, visit: participant.visit, test: task.name,
      started: startedDate.toISOString(), ended: new Date().toISOString(), status: "Complete",
      seconds: Math.round(review.items.reduce((sum, item) => sum + item.recording.seconds, 0))
    });
    if (!recordId) showNotice(ACT.STORAGE_WARNING);
    review.setRecord(recordId);
    saveScores();
    showStep("step-done");
  }

  byId("btn-mic").addEventListener("click", setUp);
  byId("btn-start").addEventListener("click", showPart);
  byId("btn-part").addEventListener("click", runPart);
  byId("btn-stop").addEventListener("click", () => { if (current) current.stop(); });
  // Ask before leaving with work unfinished or recordings not saved.
  window.addEventListener("beforeunload", (event) => { if (running || review.busy() || review.unsaved()) event.preventDefault(); });
  if (task.follows) readyToFollow();
  byId("btn-mic").disabled = false;
})();
