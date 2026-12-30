/* ==========================================================================
   Session records page: list, compare visits, download, and delete
   ==========================================================================
   Shows only what is stored in this browser. The study's private Google Sheet,
   if set up, holds records from every device.
   ========================================================================== */

(function () {
  "use strict";

  // These columns come first in the download. Every other detail follows, in
  // the order it was first stored. docs/DATA_DICTIONARY.md explains each one.
  const FIRST_COLUMNS = ["record_id", "participant", "visit", "test", "started", "status", "score", "score_max", "score_source"];

  // Shortcut to find an element on the page by its id
  const byId = (id) => document.getElementById(id);
  const make = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });  // textContent, so stored text can never run as code
  // Today as 2026-12-30, for file names
  const today = () => new Date().toISOString().slice(0, 10);
  let confirmDelete = false;  // true after the first click on Delete

  // The Rey list is stored under its first name, "Word List", so that old and
  // new records match. Pages show its full name.
  const testName = (stored) => (stored === "Word List" ? "Rey Auditory Verbal Learning Test" : stored);
  // Its records also say which words were used, because the two versions may
  // not be equally hard.
  const describeTest = (record) => testName(record.test) + (record.word_list_version ? ", version " + record.word_list_version : "");

  // Tests that people often do better on the second time, because of practice.
  // 1 means a higher score is better, -1 means a lower score is (times).
  // Questionnaires, ratings, and free speech are left out: they have no practice.
  const PRACTICE_TESTS = {
    "Animal Naming": 1, "Digit Span": 1, "Word List": 1, "FAS": 1, "Story Recall": 1, "Story Recall, later": 1,
    "Action Fluency": 1, "Stroop": 1, "Go/No-Go": 1, "2-Back": 1, "Oral Trail Making": -1, "Reaction Time": -1
  };

  // Describes the change from the first visit to the latest, without judging it.
  function describePractice(test, change) {
    if (!Object.hasOwn(PRACTICE_TESTS, test)) return "Not a practice test";
    const gain = change * PRACTICE_TESTS[test];
    return gain > 0 ? "Better than first visit" : gain < 0 ? "Worse than first visit" : "No gain";
  }

  // The score as text, with the highest possible score if there is one
  function describeScore(record) {
    if (record.score === undefined) return "Not scored";
    const outOf = record.trials_given || record.score_max;  // Digit Span is out of the trials given
    return outOf ? record.score + " of " + outOf : String(record.score);
  }

  // Whether this record has reached the private Google Sheet
  function describeStorage(record, unsent) {
    if (!ACT.storageOn()) return "This browser";
    return unsent.includes(record.record_id) ? "Waiting to send" : "Sent";
  }

  // The two parts of Reaction Time: column prefix, name, and number of trials.
  // docs/DATA_DICTIONARY.md explains the columns.
  const REACTION_PARTS = [["simple", "One square", 20], ["choice", "Four squares (score)", 40]];

  // Two table rows for each Reaction Time session, one for each part.
  function showReactionTimes(records) {
    const sessions = records.filter((record) => record.test === "Reaction Time");
    byId("reaction").hidden = sessions.length === 0;
    byId("reaction-rows").replaceChildren(...sessions.flatMap((record) => REACTION_PARTS.map(([part, name, trials]) => {
      // An interrupted session has blanks, which must not look like zero
      const count = (column) => record[part + "_" + column] ?? "";
      const time = (column) => (count(column) === "" ? "" : count(column) + " ms");
      const right = count("correct") === "" ? "" : count("correct") + " of " + trials;
      const row = document.createElement("tr");
      row.append(...[record.participant, record.visit, new Date(record.started).toLocaleString(), name, time("ms"), time("sd_ms"), right,
        count("errors"), count("no_answer"), count("too_fast"), count("early")].map((value) => make("td", value)));
      return row;
    })));
  }

  // Redraw everything from what is stored.
  function showRecords() {
    const records = ACT.getRecords();
    const unsent = ACT.getUnsent();
    byId("empty").hidden = records.length > 0;
    byId("filled").hidden = records.length === 0;
    byId("btn-send").hidden = unsent.length === 0 || !ACT.storageOn();
    byId("storage-status").textContent = !ACT.storageOn() ? "Private study storage is not set up, so scores are kept in this browser only."
      : unsent.length ? unsent.length + " waiting to be sent to private study storage. They are tried again each time a page opens."
        : "Scores are also sent to private study storage.";
    byId("rows").replaceChildren(...records.map((record) => {
      const row = document.createElement("tr");
      row.append(...[record.participant, record.visit, describeTest(record), new Date(record.started).toLocaleString(),
        record.status, describeScore(record), describeStorage(record, unsent)].map((value) => make("td", value)));
      return row;
    }));

    showReactionTimes(records);

    // Participants for the visit table. Keep the current choice if possible.
    const chosen = byId("who").value;
    const people = [...new Set(records.map((record) => record.participant))].sort();
    byId("who").replaceChildren(...people.map((id) => make("option", id)));
    if (people.includes(chosen)) byId("who").value = chosen;
    showVisits();
  }

  // One row for each test, one column for each visit, and the change.
  function showVisits() {
    const records = ACT.getRecords().filter((record) => record.participant === byId("who").value && record.score !== undefined);
    const visits = [...new Set(records.map((record) => record.visit))].sort((a, b) => a - b);
    const head = document.createElement("tr");
    head.append(make("th", "Test"), ...visits.map((visit) => make("th", "Visit " + visit)), make("th", "Change"), make("th", "Practice pattern"));
    byId("visit-head").replaceChildren(head);
    byId("visit-rows").replaceChildren(...[...new Set(records.map((record) => record.test))].map((test) => {
      const scores = visits.map((visit) => {
        const record = records.findLast((item) => item.test === test && item.visit === visit);
        // An interrupted test, or one with no total, has no score to compare
        return record && record.score !== "" && record.status !== "Interrupted" ? Number(record.score) : null;
      });
      const known = scores.filter((score) => score !== null);
      const change = Number((known[known.length - 1] - known[0]).toFixed(2));
      const row = document.createElement("tr");
      row.append(make("td", testName(test)), ...scores.map((score) => make("td", score === null ? "" : score)),
        make("td", known.length < 2 ? "" : change > 0 ? "+" + change : change),
        make("td", known.length < 2 ? "" : describePractice(test, change)));
      return row;
    }));
  }

  // Every column used by any record, main ones first
  function allColumns(records) {
    return [...new Set(FIRST_COLUMNS.concat(...records.map((record) => Object.keys(record))))];
  }

  /* ---- Buttons ---------------------------------------------------------------- */

  byId("who").addEventListener("change", showVisits);
  byId("btn-send").addEventListener("click", ACT.sendRecords);
  document.addEventListener("act-sent", showRecords);

  // One spreadsheet row for each record
  byId("btn-download").addEventListener("click", () => {
    const records = ACT.getRecords();
    ACT.downloadText("ACT_records_" + today() + ".csv", ACT.toCsv(allColumns(records), records));
  });

  // The JSON file describes itself, so it can be understood on its own later.
  byId("btn-json").addEventListener("click", () => {
    const file = {
      title: "Auditory Core Test session records",
      created: new Date().toISOString(),
      schema_version: "2.0",
      data_dictionary: "https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/DATA_DICTIONARY.md",
      software: "https://github.com/ArianaAnderson/act-toolbox",
      identifiers: "record_id is a permanent random ID for each session. participant is a study code, never a name.",
      records: ACT.getRecords()
    };
    ACT.downloadText("ACT_records_" + today() + ".json", JSON.stringify(file, null, 2), "application/json");
  });

  // Deleting cannot be undone, so it takes two clicks.
  byId("btn-clear").addEventListener("click", (event) => {
    if (!confirmDelete) {
      confirmDelete = true;
      event.target.textContent = "Yes, delete all records";
      byId("clear-status").textContent = "This cannot be undone. Download the records first if you need them.";
      return;
    }
    confirmDelete = false;
    event.target.textContent = "Delete all records";
    ACT.clearRecords();
    showRecords();
  });

  showRecords();
})();
