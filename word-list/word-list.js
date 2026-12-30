/* ==========================================================================
   Word List Test: runs both parts
   ==========================================================================
   Part 1
     A1 to A5   List A is spoken, then recalled, five times
     B1         List B is spoken, then recalled
     A6         List A is recalled without hearing it again
   Part 2, after the delay in config.js (at least 20 minutes)
     A7         List A is recalled without hearing it again
     Recognition: 45 words, "was this on the first list?"

   Words are spoken one second apart. Recall lasts up to 60 seconds.
   Both parts share one session record. Part 1 stores the time it ended, so
   part 2 works after the page is closed, in the same browser.

   Scores: score is the total of A1 to A5 (0 to 75). See docs/DATA_DICTIONARY.md.
   ========================================================================== */

(function () {
  "use strict";

  const participant = ACT.requireParticipant("word-list");
  if (!participant) return;

  const RECALL_SECONDS = 60;
  const WORD_INTERVAL = 1000;  // milliseconds between the starts of words
  const DELAY_MINUTES = ACT_CONFIG.wordListDelayMinutes;
  const WAITING = "Waiting for part 2";

  // Wording follows the Look AHEAD form named in words.js.
  const FIRST = "I am going to read a list of words. Listen carefully, for when I stop you are to repeat back as many words as you can remember. It doesn't matter in what order you repeat them, just try to remember as many as you can.";
  const AGAIN = "Now I am going to read the same words again, and once again, when I stop I want you to tell me as many words as you can remember, including words you said the first time. It doesn't matter in what order you say them, just say as many words as you can remember, whether or not you said them before.";
  const SECOND_LIST = "Now I am going to read a second list of words. Listen carefully, for when I stop you are to repeat back as many words as you can remember. It doesn't matter in what order you repeat them, just try to remember as many as you can.";
  const RECALL = "Now tell me all the words you can remember from the first list, the list I repeated a number of times.";
  const trial = (key, list, title, text, play) => ({ key: key, list: list, title: title, text: text, play: play });
  const PART_1 = [
    trial("A1", "A", "Round 1 of 7", FIRST, true),
    trial("A2", "A", "Round 2 of 7", AGAIN, true),
    trial("A3", "A", "Round 3 of 7", AGAIN, true),
    trial("A4", "A", "Round 4 of 7", AGAIN, true),
    trial("A5", "A", "Round 5 of 7", AGAIN, true),
    trial("B1", "B", "Round 6 of 7", SECOND_LIST, true),
    trial("A6", "A", "Round 7 of 7", RECALL, false)
  ];
  const PART_2 = [trial("A7", "A", "Remember the first list", RECALL, false)];

  const byId = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let trials = PART_1;       // the trials of the part being given
  let position = 0;
  let current = null;        // the recording in progress
  let running = false;
  let recordId = "";         // set at once in part 2, and at the end of part 1
  let startedDate = null;
  let endedAt = null;        // when the last recall of part 1 ended
  let delayMinutes = 0;      // true length of the delay, stored with the scores

  function showStep(id) {
    document.querySelectorAll(".step").forEach((step) => { step.hidden = step.id !== id; });
    byId(id).querySelector("h1").focus();
  }
  function showNotice(message) {
    byId("notice").textContent = message;
    byId("notice").hidden = !message;
  }
  const getRecord = () => ACT.getRecords().find((record) => record.record_id === recordId);

  /* ---- Scores ------------------------------------------------------------ */

  const review = ACTReview.create({
    box: byId("review"), saveAll: byId("btn-save"), status: byId("score-status"), progress: byId("score-progress"),
    participant: participant, testName: "WordList",
    score: (item) => {
      const result = WordList.scoreRecall(item.transcript, item.key[0], item.choices);
      return Object.assign(result, { summary: result.score + " of 15 recalled" });
    },
    onChange: saveScores
  });

  function saveScores() {
    if (!recordId) return;
    const before = getRecord() || {};
    const done = review.items.filter((item) => item.result && (item.state === "done" || item.transcript));
    const common = review.commonDetails();
    const details = {};
    if (trials === PART_2) {
      // Keep part 1 as it was. Part 2 text and files go in their own columns.
      details.delayed_transcript = common.transcript;
      details.delayed_automatic_transcript = common.automatic_transcript;
      details.delayed_file = common.file;
      if (common.score_source === "Edited") details.score_source = "Edited";
    } else {
      Object.assign(details, common);
    }
    done.forEach((item) => {
      const key = item.key.toLowerCase();  // recall_a1, repeats_a1, intrusions_a1
      details["recall_" + key] = item.result.score;
      details["repeats_" + key] = item.result.repeats;
      details["intrusions_" + key] = item.result.intrusions.length + item.result.otherList.length;
    });
    const now = Object.assign({}, before, details);
    const learning = ["a1", "a2", "a3", "a4", "a5"].map((key) => now["recall_" + key]);
    if (!learning.includes(undefined)) {
      details.score = learning.reduce((sum, value) => sum + value, 0);
      details.learning = details.score - 5 * learning[0];           // gain beyond the first trial
    }
    if (now.recall_a5 !== undefined && now.recall_a6 !== undefined) details.lost_after_list_b = now.recall_a5 - now.recall_a6;
    if (now.recall_a5 && now.recall_a7 !== undefined) details.retention_pct = Math.round(100 * now.recall_a7 / now.recall_a5);
    if (!ACT.updateRecord(recordId, details)) showNotice(ACT.STORAGE_WARNING);
    showScores(Object.assign(now, details));
  }

  function showScores(record) {
    const lines = [];
    const add = (label, value) => { if (value !== undefined && value !== "") lines.push(label + ": " + value); };
    add("Total learning, rounds 1 to 5", record.score === undefined ? undefined : record.score + " of 75");
    add("Each round", ["a1", "a2", "a3", "a4", "a5"].map((key) => record["recall_" + key] ?? "?").join(", "));
    add("Second list", record.recall_b1);
    add("First list after the second list", record.recall_a6);
    add("First list after the delay", record.recall_a7);
    if (record.recognition_hits !== undefined) add("Recognition", record.recognition_hits + " of 15 correct yes, " + record.recognition_false_alarms + " of 30 wrong yes");
    byId("score-text").textContent = lines.join(". ") + ".";
  }

  /* ---- Microphone and sound ----------------------------------------------- */

  const playTest = () => { window.speechSynthesis.cancel(); ACTVoice.speak("Testing. One, two, three."); };

  async function setUp() {
    showNotice("");
    if (!window.speechSynthesis) {
      showNotice("This browser cannot speak the words. Open this page in a current version of Chrome, Safari, Edge, or Firefox.");
      return;
    }
    byId("btn-mic").disabled = true;
    playTest();  // must follow the click directly, or phones block the sound
    ACTVoice.loadSpeechModel();
    try {
      await ACTVoice.openMicrophone(() => { byId("mic-status").textContent = "We can hear you. Your microphone is working."; });
      showStep("step-ready");
    } catch (error) {
      showNotice(error.message);
    }
    byId("btn-mic").disabled = false;
  }

  /* ---- Recall trials ------------------------------------------------------ */

  function showTrial() {
    const now = trials[position];
    byId("trial-title").textContent = now.title;
    byId("trial-instructions").textContent = now.text;
    byId("btn-trial").textContent = now.play ? "Play the list" : "Start speaking";
    byId("btn-trial").disabled = false;
    showStep("step-trial");
  }

  async function runTrial() {
    byId("btn-trial").disabled = true;
    running = true;
    const now = trials[position];
    startedDate = startedDate || new Date();
    if (trials === PART_2 && !delayMinutes) delayMinutes = minutesSince(getRecord());
    if (now.play) {
      showStep("step-listen");
      window.speechSynthesis.cancel();
      await wait(800);
      for (const word of now.list === "B" ? WordList.LIST_B : WordList.LIST_A) {
        // Wait for both the voice and the full interval before the next word.
        await Promise.all([ACTVoice.speak(word), wait(WORD_INTERVAL)]);
      }
    }
    let recording;
    try {
      current = ACTVoice.record(RECALL_SECONDS, {
        onTick: (left, fraction) => {
          byId("timer").textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
          byId("progress-fill").style.transform = "scaleX(" + fraction + ")";
        }
      });
      showStep("step-recording");
      recording = await current.finished;
    } catch (error) {
      // The words were already heard, so this round cannot simply be repeated.
      running = false;
      ACTVoice.closeMicrophone();
      showNotice("Recording could not start. Tell the study team, then reload this page to start again.");
      return;
    }
    current = null;
    showNotice(recording.heard ? "" : "We heard very little sound that time. Please speak closer to your microphone.");
    review.add({ key: now.key, label: now.key === "B1" ? "Second list" : "First list, " + (now.play ? "round " + now.key[1] : now.key === "A6" ? "after the second list" : "after the delay"), recording: recording });
    position += 1;
    if (position < trials.length) showTrial();
    else if (trials === PART_1) finishPart1();
    else runRecognition();
  }

  function finishPart1() {
    running = false;
    ACTVoice.closeMicrophone();
    endedAt = new Date();
    recordId = ACT.addRecord({
      participant: participant.id, visit: participant.visit, test: "Word List",
      started: startedDate.toISOString(), status: WAITING, part_1_ended: endedAt.toISOString(),
      seconds: Math.round((endedAt - startedDate) / 1000)
    });
    review.setRecord(recordId);
    byId("done-title").textContent = "Part 1 is finished";
    byId("done-lead").textContent = "Come back in " + DELAY_MINUTES + " minutes for part 2, using this same browser. Until then, you can do other tests. Avoid the FAS and Animal Naming tests, because their words can mix with these.";
    showStep("step-done");
    if (recordId) saveScores();
    else showNotice(ACT.STORAGE_WARNING + " Part 2 will not be possible.");
  }

  /* ---- Part 2: yes or no questions ---------------------------------------- */

  function shuffle(list) {
    const mixed = list.slice();
    for (let i = mixed.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
    }
    return mixed;
  }

  async function runRecognition() {
    ACTVoice.closeMicrophone();
    const questions = shuffle([].concat(
      WordList.LIST_A.map((word) => ({ word: word, from: "A" })),
      WordList.LIST_B.map((word) => ({ word: word, from: "B" })),
      WordList.NEW_WORDS.map((word) => ({ word: word, from: "new" }))
    ));
    showStep("step-recognition");
    for (let i = 0; i < questions.length; i += 1) {
      byId("recognition-word").textContent = questions[i].word;
      byId("recognition-count").textContent = (i + 1) + " of " + questions.length;
      window.speechSynthesis.cancel();
      ACTVoice.speak(questions[i].word);
      questions[i].yes = await new Promise((resolve) => {
        byId("btn-yes").onclick = () => resolve(true);
        byId("btn-no").onclick = () => resolve(false);
      });
    }
    const countYes = (from) => questions.filter((question) => question.from === from && question.yes).length;
    running = false;
    ACT.updateRecord(recordId, {
      status: "Complete",
      delay_minutes: delayMinutes,
      recognition_hits: countYes("A"),
      recognition_false_alarms: countYes("B") + countYes("new"),
      recognition_false_alarms_list_b: countYes("B"),
      recognition_answers: questions.map((question) => question.word + "=" + (question.yes ? "yes" : "no")).join("; ")
    });
    review.setRecord(recordId);
    byId("done-title").textContent = "Test finished";
    byId("done-lead").textContent = "Thank you. Please keep this page open until scoring is done.";
    byId("staff-warning").hidden = true;
    showStep("step-done");
    saveScores();
  }

  /* ---- Which part comes next ---------------------------------------------- */

  const minutesSince = (record) => Math.floor((Date.now() - new Date(record.part_1_ended)) / 60000);

  // If part 1 is stored for this participant and visit, offer part 2.
  function choosePart() {
    const waiting = ACT.getRecords().findLast((record) => record.test === "Word List" && record.status === WAITING &&
      record.participant === participant.id && record.visit === participant.visit);
    if (!waiting) {
      byId("later-note").textContent = "There is a short second part " + DELAY_MINUTES + " minutes later.";
      byId("btn-mic").disabled = false;
      return;
    }
    trials = PART_2;
    recordId = waiting.record_id;
    byId("welcome-title").textContent = "Word List Test, part 2";
    byId("welcome-lead").textContent = "Say the words you remember from the first list, then answer some yes or no questions. This takes about 5 minutes.";
    byId("later-note").hidden = true;
    byId("restart-line").hidden = false;
    (function checkTime() {
      const left = DELAY_MINUTES - minutesSince(waiting);
      byId("btn-mic").disabled = left > 0;
      byId("wait-note").hidden = left <= 0;
      byId("wait-note").textContent = "Part 2 opens in " + left + (left === 1 ? " minute." : " minutes.");
      if (left > 0) setTimeout(checkTime, 5000);
    })();
  }

  byId("btn-mic").addEventListener("click", setUp);
  byId("btn-replay").addEventListener("click", playTest);
  byId("btn-start").addEventListener("click", () => { window.speechSynthesis.cancel(); showTrial(); });
  byId("btn-trial").addEventListener("click", runTrial);
  byId("btn-stop").addEventListener("click", () => { if (current) current.stop(); });
  byId("btn-restart").addEventListener("click", () => {
    ACT.updateRecord(recordId, { status: "Part 2 not done" });
    location.reload();
  });
  window.addEventListener("beforeunload", (event) => { if (running || review.busy() || review.unsaved()) event.preventDefault(); });
  choosePart();
})();
