/* ==========================================================================
   ACT recording review, shared by the spoken tests
   ==========================================================================
   Builds the "study staff" part of the last screen in verbal-fluency/,
   word-list/, voice-sample/, and spoken-tasks/. For each recording it:
     1. shows a player and a Save recording link
     2. turns the speech into words, in this browser
     3. shows the words in a box so staff can correct them
     4. asks the test to score the words, and again after any correction

   A test uses it like this:
     const review = ACTReview.create({ box, saveAll, status, progress,
                                       participant, testName, score, onChange });
     review.add({ key, label, recording });
     review.setRecord(recordId);      once the session record exists

     box       element that receives the recordings
     saveAll   button that saves every recording as a file
     status    element that receives progress messages, from wait.js
     progress  the progress bar
     testName  used in file names, for example "FAS"
     score     function (item) that returns { summary, words }
                 summary  one line of text, such as "12 words"
                 words    optional [{ text, counted, reason }], shown as
                          buttons. Pressing one counts or uncounts that word.
     onChange  function (items) that runs after every new score
     connected optional. true for ordinary speech, which adds voice arousal
     longest   optional. how many times longer scoring may take than usual
     listen    optional function (recording, onProgress) that returns a promise
                 of { text, voice, heard }, for a test that finds its words in
                 its own way, as Stroop does. heard is exactly what the speech
                 model wrote, if text is tidied
   ========================================================================== */

const ACTReview = (function () {
  "use strict";

  // Shortcut for a new page element with its details filled in
  const make = (tag, details) => Object.assign(document.createElement(tag), details || {});

  // One review section. Each test page makes one.
  function create(options) {
    const items = [];       // one for each recording
    let recordId = "";
    let number = 0;         // makes element IDs unique

    // Words still being transcribed, and recordings that failed.
    const waiting = () => items.filter((item) => item.state === "waiting");
    // Recordings that could not be turned into words
    const failed = () => items.filter((item) => item.state === "failed");
    // True while any recording is still being listened to
    const busy = () => waiting().length > 0;
    // True if any recording exists only in this page
    const unsaved = () => items.some((item) => !item.saved);

    /* ---- Status line --------------------------------------------------- */
    const wait = ACTWait.create(options.status, options.progress);

    // Say how long is left, or that the work is done. Runs when a recording is
    // added or finished, and when listening begins after a download.
    function showStatus() {
      if (busy()) {
        wait.start(waiting().reduce((sum, item) => sum + item.recording.seconds, 0), options.longest);
      } else if (failed().length) {
        wait.stop("Some recordings could not be turned into words. The recordings are not affected. Study staff can try again or type the words below.");
      } else {
        wait.stop(items.length ? "Scoring is done." : "");
      }
    }

    /* ---- Scoring ------------------------------------------------------- */

    // Score one recording's words and redraw its result.
    function rescore(item) {
      item.edited = item.automatic === null || item.transcript !== item.automatic || item.choices.size > 0;
      const result = options.score(item);
      item.result = result;
      item.view.summary.textContent = result.summary;
      item.view.words.replaceChildren(...(result.words || []).map((word, position) => {
        const button = make("button", { type: "button", className: "word", textContent: word.text });
        button.setAttribute("aria-pressed", String(word.counted));
        if (word.reason) {
          button.title = word.reason;
          button.append(make("small", { textContent: " " + word.reason }));
        }
        button.addEventListener("click", () => {
          item.choices.set(position, !word.counted);  // staff decision wins over the rules
          rescore(item);
          item.view.words.children[position].focus();
        });
        return button;
      }));
      options.onChange(items);
    }

    // Turn one recording into words, then score it. Runs again for Try again.
    async function transcribe(item) {
      item.state = "waiting";
      item.view.retry.hidden = true;
      showStatus();
      try {
        let began = 0;           // when listening to this recording began
        let downloaded = false;  // true if it had to wait for the speech model
        const listen = options.listen || ((recording, onProgress) => ACTVoice.transcribe(recording.speechAudio, onProgress, undefined, options.connected));
        const answer = await listen(item.recording, (message, fraction, stage) => {
          if (stage === "download" && !began) { downloaded = true; wait.downloading(fraction); }
          if (stage === "listen" && !began) { began = Date.now(); if (downloaded) showStatus(); }
        });
        // A test that hears parts twice does not show this device's usual speed
        if (began && !options.longest) ACTWait.learn((Date.now() - began) / 1000, item.recording.seconds);
        item.state = "done";
        item.automatic = answer.text;
        item.heard = answer.heard || answer.text;
        item.voice = answer.voice;
        // Keep anything staff typed while waiting.
        if (!item.typed) { item.transcript = answer.text; item.view.text.value = answer.text; }
      } catch (error) {
        item.state = "failed";
        item.view.retry.hidden = !item.recording.speechAudio;
      }
      rescore(item);
      showStatus();
    }

    /* ---- Building the page --------------------------------------------- */

    // Add one recording: build its player, word buttons, and text box, then
    // start listening to it.
    function add(details) {
      number += 1;
      const recording = details.recording;
      const url = URL.createObjectURL(recording.file);
      const item = {
        key: details.key,
        label: details.label,
        recording: recording,
        fileName: ACT.fileName(options.participant, options.testName + "_" + details.key, recording.startedDate, recording.extension),
        state: "waiting",      // then "done" or "failed"
        automatic: null,       // words from the speech model, never changed later
        transcript: "",        // words being scored, which staff may correct
        choices: new Map(),    // words staff counted or uncounted by hand
        voice: null,           // measurements from vocal.js
        edited: false,
        typed: false,
        saved: false,
        view: {}
      };

      const section = make("section", { className: "take" });
      const textId = "words-" + number;
      const save = make("a", { className: "btn secondary", href: url, download: item.fileName, textContent: "Save recording" });
      save.addEventListener("click", () => { item.saved = true; });
      item.view.summary = make("p", { className: "take-summary" });
      item.view.words = make("div", { className: "words" });
      item.view.text = make("textarea", { id: textId, rows: 3, spellcheck: false });
      item.view.text.addEventListener("input", () => { item.typed = true; });
      const update = make("button", { type: "button", className: "btn secondary", textContent: "Update score" });
      update.addEventListener("click", () => {
        item.transcript = item.view.text.value;
        item.choices.clear();  // word positions may have changed
        rescore(item);
      });
      item.view.retry = make("button", { type: "button", className: "btn secondary", textContent: "Try again", hidden: true });
      item.view.retry.addEventListener("click", () => transcribe(item));

      const field = make("div", { className: "field" });
      field.append(make("label", { htmlFor: textId, textContent: "Words heard" }), item.view.text);
      const actions = make("div", { className: "actions" });
      actions.append(update, save, item.view.retry);
      const player = make("audio", { controls: true, src: url });
      player.setAttribute("aria-label", "Play recording: " + details.label);
      section.append(make("h3", { textContent: details.label }), item.view.summary, item.view.words, player, field, actions);
      options.box.append(section);

      items.push(item);
      transcribe(item);
      return item;
    }

    /* ---- The session record -------------------------------------------- */

    // Details every spoken test stores in the same way.
    function commonDetails() {
      const scored = items.filter((item) => item.result);
      const notes = {
        score_source: scored.some((item) => item.edited) ? "Edited" : "Automatic",
        transcript: scored.map((item) => item.key + ": " + item.transcript).join(" | "),
        automatic_transcript: scored.map((item) => item.key + ": " + (item.heard || "")).join(" | "),
        speech_model: ACTVoice.defaultModel,
        file: items.map((item) => item.fileName).join("; ")
      };
      // Voice measures, averaged over the recordings that have each one.
      const voices = items.map((item) => item.voice).filter(Boolean);
      new Set(voices.flatMap((voice) => Object.keys(voice))).forEach((name) => {
        const values = voices.map((voice) => voice[name]).filter((value) => value !== undefined);
        notes[name] = Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2));
      });
      return notes;
    }

    // Send the audio to study storage, if config.js allows it. A recording that
    // was sent does not need to be saved by hand.
    function setRecord(id) {
      recordId = id;
      items.filter((item) => !item.sent).forEach(async (item) => {
        item.sent = true;
        const outcome = await ACT.sendRecording(item.recording.file, item.fileName, recordId);
        if (outcome === "sent") item.saved = true;
        else item.sent = false;
      });
    }

    // One button on the participant's screen saves every recording as a file.
    options.saveAll.addEventListener("click", async () => {
      for (const link of options.box.querySelectorAll("a[download]")) {
        link.click();
        // Browsers can drop downloads that start at the same moment.
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
    });

    return { add, items, busy, unsaved, commonDetails, setRecord };
  }

  return { create };
})();
