/* ==========================================================================
   Browser check: what can this browser do?
   ==========================================================================
   Two uses:
     1. Staff open checks/ on the live website and press the buttons. This
        opens every page and tries a real recording. It answers no tests, so
        no record is made and nothing reaches the study's Google Sheet.
     2. serve-local.py serves the website on one computer with storage turned
        off, and opens this page with ?report=1. Only then does it also answer
        tests and check their scores, and send the results to serve-local.py.
        Used for real Safari, which the other checks cannot control.
   ========================================================================== */

(function () {
  "use strict";

  // Shortcut to find an element on the page by its id
  const byId = (id) => document.getElementById(id);
  // Wait for a number of milliseconds
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const PARTICIPANT = "act-participant";  // the name session.js uses
  // Answering tests is allowed only on this computer with storage turned off.
  const local = ["localhost", "127.0.0.1"].includes(location.hostname) && !ACT.storageOn();
  const report = local && new URLSearchParams(location.search).has("report");
  const results = [];

  // Add one result to the page
  function show(name, passed, detail) {
    const line = document.createElement("li");
    line.textContent = (passed ? "OK: " : "PROBLEM: ") + name + (detail ? ". " + detail : "");
    byId("results").append(line);
    results.push({ name: name, passed: passed, detail: detail || "" });
  }

  // Say what is happening now
  const say = (text) => { byId("progress").textContent = text; };

  // Run some work, and turn an error or a long wait into a result
  async function attempt(name, seconds, work) {
    try {
      const late = wait(seconds * 1000).then(() => { throw new Error("No answer after " + seconds + " seconds"); });
      show(name, true, await Promise.race([work(), late]));
    } catch (error) {
      show(name, false, error.message || String(error));
    }
  }

  // Stop with a message unless something is true
  function expect(isTrue, message) { if (!isTrue) throw new Error(message); }

  /* ---- Opening pages out of sight ------------------------------------------ */

  // Opens one page and returns its window. Script errors are collected in
  // window.problems.
  async function openPage(address) {
    byId("frame-box").replaceChildren();
    const frame = document.createElement("iframe");
    const loaded = new Promise((resolve) => frame.addEventListener("load", resolve));
    frame.src = address;
    byId("frame-box").append(frame);
    const problems = [];
    // Listen as early as the browser allows, before the page's own scripts
    const early = setInterval(() => {
      const page = frame.contentWindow;
      if (page && page.location.href !== "about:blank" && !page.problems) {
        page.problems = problems;
        page.addEventListener("error", (event) => problems.push(event.message || "A file did not load"), true);
      }
    }, 1);
    await loaded;
    clearInterval(early);
    await wait(150);
    frame.contentWindow.problems = problems;
    return frame.contentWindow;
  }

  // Sign in as a pretend person while work runs, then put back whoever was here
  async function asTestPerson(work) {
    const before = sessionStorage.getItem(PARTICIPANT);
    ACT.setParticipant("TEST01", 1);
    try { await work(); } finally {
      byId("frame-box").replaceChildren();
      if (before === null) sessionStorage.removeItem(PARTICIPANT); else sessionStorage.setItem(PARTICIPANT, before);
    }
  }

  // Part 1: browser features, then every test linked from the Tests page
  async function checkPages() {
    say("Checking the pages.");
    show("This browser", true, navigator.userAgent);
    show("Can keep records", (() => { try { localStorage.setItem("act-check", "1"); localStorage.removeItem("act-check"); return true; } catch (error) { return false; } })());
    show("Can record", Boolean(navigator.mediaDevices && window.MediaRecorder));
    show("Can speak instructions", Boolean(window.speechSynthesis));
    show("Can run the speech model", typeof WebAssembly === "object" && typeof Worker === "function");
    await asTestPerson(async () => {
      const list = new DOMParser().parseFromString(await (await fetch("../tests/")).text(), "text/html");
      const links = Array.from(list.querySelectorAll("#step-tests a.btn")).map((link) => link.getAttribute("href")).filter((address) => address.startsWith("../"));
      let opened = 0;
      for (const address of links) {
        say("Opening " + (opened + 1) + " of " + links.length + ".");
        try {
          const page = await openPage(address);
          expect(!page.problems.length, page.problems.join("; "));
          expect(!page.location.pathname.endsWith("/tests/"), "It returned to the Tests page");
          expect(page.document.querySelector("h1").textContent.trim(), "It has no title");
          expect(page.document.documentElement.scrollWidth <= page.innerWidth, "It is wider than the screen");
          opened += 1;
        } catch (error) { show(address.replace("../", ""), false, error.message); }
      }
      show("Test pages open", opened === links.length && opened > 0, opened + " of " + links.length);
    });
    say("Finished checking the pages.");
  }

  /* ---- Recording and speech to text ---------------------------------------- */

  // Part 2: a real recording, played back and turned into words
  async function checkRecording(imitation) {
    say("Starting the microphone.");
    let made = null;
    await attempt("Recording", imitation ? 20 : 60, async () => {
      await ACTVoice.openMicrophone();
      say("Recording for 5 seconds. Say: one, two, three, four, five.");
      try { made = await ACTVoice.record(5).finished; } finally { ACTVoice.closeMicrophone(); }
      expect(made.speechAudio, "The recording could not be converted");
      expect(made.heard, "No sound was heard");
      byId("playback").src = URL.createObjectURL(made.file);
      byId("playback").hidden = false;
      return made.seconds.toFixed(1) + " seconds. Play it below to hear it";
    });
    if (!imitation && made && made.speechAudio) await checkSpeech(made.speechAudio);
    say("Finished.");
  }

  // The real speech model, given sound at 16,000 samples a second
  async function checkSpeech(audio, model) {
    say("Turning speech into words. This can take several minutes the first time.");
    await attempt("Speech to text", 600, async () => {
      const started = Date.now();
      const result = await ACTVoice.transcribe(audio, (text, part) => say(text + " " + Math.round(part * 100) + "%"), model);
      expect(result.text.trim(), "No words were found");
      return "It heard: " + result.text.trim() + " (" + Math.round((Date.now() - started) / 1000) + " seconds)";
    });
  }

  /* ---- Scores, only with storage turned off --------------------------------- */

  // form: [position of the answer chosen for every question, column, expected].
  // forms.mjs checks many more answers. These confirm this browser agrees.
  const FORM_SCORES = [
    ["pcl-5", 4, "score", 80], ["gad-7", 3, "score", 21], ["phq-9", 3, "score", 27], ["pss-10", 0, "score", 16],
    ["pcl-m", 4, "score", 85], ["nsi", 4, "score", 88], ["ces", 4, "score", 41], ["drri-2-we-sf", 5, "score", 54],
    ["swls", 6, "score", 35], ["ham-a", 4, "score", 56], ["panas", 4, "positive_affect", 50], ["panas-now", 0, "negative_affect", 10],
    ["promis-29", 0, "anxiety_t", 40.3], ["promis-29", 0, "physical_function_t", 57]
  ];

  // Fill in a form like a person, and compare the stored score
  async function checkForm([form, position, column, expected]) {
    const page = await openPage("../questionnaires/?form=" + form);
    const rater = page.document.getElementById("rater");
    if (rater) rater.value = "R1";
    page.document.querySelectorAll("fieldset").forEach((group) => {
      const inputs = group.querySelectorAll("input");
      if (inputs.length) inputs[Math.min(position, inputs.length - 1)].click();
    });
    const before = ACT.getRecords().length;
    page.document.getElementById("btn-finish").click();
    await wait(50);
    expect(ACT.getRecords().length === before + 1, "No record was made");
    const found = ACT.getRecords().at(-1)[column];
    expect(found === expected, column + " was " + found + ", not " + expected);
    return column + " " + found;
  }

  // Practice Stroop at its true speed, to check that every word is drawn on
  // time. Its scoring is checked by stroop.mjs, which can speak.
  async function checkStroop() {
    const page = await openPage("../stroop/");
    // Safari draws nothing in a frame that is out of view, so bring it into view
    const box = byId("frame-box");
    box.style.cssText = "position: static; width: 100%; height: 600px;";
    box.scrollIntoView();
    const word = page.document.getElementById("word");
    const times = [];
    const watcher = new page.MutationObserver(() => {
      if (/ink-/.test(word.className) && word.textContent && word.dataset.last !== word.textContent + word.className) {
        word.dataset.last = word.textContent + word.className;
        times.push(performance.now());
      }
    });
    watcher.observe(word, { childList: true, attributes: true, attributeFilter: ["class"] });
    page.document.getElementById("btn-practice").click();
    while (page.document.getElementById("step-between").hidden) await wait(100);
    watcher.disconnect();
    box.style.cssText = "";
    expect(times.length === 8, times.length + " words shown, not 8");
    const gaps = times.slice(1).map((time, i) => time - times[i]);
    const worst = Math.round(Math.max(...gaps.map((gap) => Math.abs(gap - 3000))));
    expect(worst <= 100, "A word was " + worst + " milliseconds off time");
    return "8 words, at most " + worst + " milliseconds off time";
  }

  // Everything that can run without a person. serve-local.py receives it.
  async function runAll() {
    await checkPages();
    await asTestPerson(async () => {
      for (const form of FORM_SCORES) await attempt(form[0] + " score", 20, () => checkForm(form));
      say("Showing the Stroop practice.");
      await attempt("Stroop, word timing", 60, checkStroop);
    });
    ACT.clearRecords();
    // A tone in place of a person. Safari may refuse sound until someone clicks.
    navigator.mediaDevices.getUserMedia = async () => {
      const audio = new AudioContext();
      const tone = audio.createOscillator();
      const output = audio.createMediaStreamDestination();
      tone.connect(output);
      tone.start();
      await audio.resume();
      return output.stream;
    };
    await checkRecording(true);
    const voice = await fetch("/voice.wav");  // optional, given to serve-local.py
    if (voice.ok) {
      const sound = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await voice.arrayBuffer());
      await checkSpeech(sound.getChannelData(0));
    }
    say("Finished. You can close this tab.");
    await fetch("/results", { method: "POST", body: JSON.stringify(results, null, 1) });
  }

  /* ---- Buttons --------------------------------------------------------------- */

  // Run one part with both buttons off, so parts cannot overlap
  async function withButtonsOff(work) {
    const buttons = [byId("btn-pages"), byId("btn-record")];
    buttons.forEach((button) => { button.disabled = true; });
    try { await work(); } catch (error) { show("This check", false, error.message); }
    buttons.forEach((button) => { button.disabled = false; });
  }
  byId("btn-pages").addEventListener("click", () => withButtonsOff(checkPages));
  byId("btn-record").addEventListener("click", () => withButtonsOff(() => checkRecording(false)));
  if (report) withButtonsOff(runAll);
})();
