/* ==========================================================================
   ACT session helpers, shared by every test
   ==========================================================================
   Handles who is taking a test and keeps a record of each session.

   WHERE INFORMATION IS KEPT (nothing is sent to a server):
     - Current participant: sessionStorage. Forgotten when the tab closes, so
       the next person at a shared computer does not inherit the ID.
     - Session records: localStorage. Kept in this browser until deleted.
     - Voice audio: never stored here. It is saved as a file by the user.

   To store data centrally later, change addRecord() to also send the record
   to an approved, secure server.
   ========================================================================== */

const ACT = (function () {
  "use strict";

  const PARTICIPANT_KEY = "act-participant";
  const RECORDS_KEY = "act-records";
  const STORAGE_WARNING = "This browser could not keep a session record. Save your file before leaving this page.";

  // Letters, numbers, and underscores. The Animal Naming scoring script
  // removes any other character from file names.
  const ID_PATTERN = /^[A-Za-z0-9_]{1,20}$/;

  /* ---- Current participant ------------------------------------------------ */

  // Returns { id, visit }, or null if none has been entered.
  function getParticipant() {
    try { return JSON.parse(sessionStorage.getItem(PARTICIPANT_KEY)); } catch (error) { return null; }
  }

  function setParticipant(id, visit) {
    sessionStorage.setItem(PARTICIPANT_KEY, JSON.stringify({ id: id, visit: visit }));
  }

  function clearParticipant() {
    sessionStorage.removeItem(PARTICIPANT_KEY);
  }

  // Used at the start of each test. Shows the ID on the page, or sends the
  // visitor to enter one and then return to this test.
  function requireParticipant(testFolder) {
    const participant = getParticipant();
    if (!participant) {
      location.replace("../tests/?next=" + testFolder);
      return null;
    }
    const bar = document.getElementById("participant-bar");
    bar.textContent = "Participant " + participant.id + ", visit " + participant.visit + ". ";
    const change = document.createElement("a");
    change.href = "../tests/";
    change.textContent = "Not you?";
    bar.append(change);
    return participant;
  }

  /* ---- Session records ---------------------------------------------------- */

  function getRecords() {
    try { return JSON.parse(localStorage.getItem(RECORDS_KEY)) || []; } catch (error) { return []; }
  }

  // Adds one session. Returns false if the browser refused to store it.
  function addRecord(record) {
    try {
      localStorage.setItem(RECORDS_KEY, JSON.stringify(getRecords().concat(record)));
      return true;
    } catch (error) {
      return false;
    }
  }

  // Adds or replaces details in the newest record with this file name. Animal
  // Naming uses it to add the score, which is ready after the record is made.
  // Returns false if the record is missing or the browser refused to store it.
  function updateRecord(file, details) {
    const records = getRecords();
    const record = records.findLast((item) => item.file === file);
    if (!record) return false;
    Object.assign(record, details);
    try {
      localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
      return true;
    } catch (error) {
      return false;
    }
  }

  function clearRecords() {
    localStorage.removeItem(RECORDS_KEY);
  }

  /* ---- Files -------------------------------------------------------------- */

  // Example: P001_V1_DigitSpan_20261229_213700.csv (local date and time)
  function fileName(participant, testName, date, extension) {
    const two = (number) => String(number).padStart(2, "0");
    const day = date.getFullYear() + two(date.getMonth() + 1) + two(date.getDate());
    const time = two(date.getHours()) + two(date.getMinutes()) + two(date.getSeconds());
    return [participant.id, "V" + participant.visit, testName, day, time].join("_") + "." + extension;
  }

  // Turns rows into spreadsheet (CSV) text. Every value is quoted, so commas
  // inside a value cannot shift the columns.
  function toCsv(columns, rows) {
    const quote = (value) => '"' + String(value ?? "").replace(/"/g, '""') + '"';
    const lines = rows.map((row) => columns.map((column) => quote(row[column])).join(","));
    return [columns.map(quote).join(",")].concat(lines).join("\r\n") + "\r\n";
  }

  // Saves text to the user's device as a file.
  function downloadText(name, text) {
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  return {
    ID_PATTERN, STORAGE_WARNING,
    getParticipant, setParticipant, clearParticipant, requireParticipant,
    getRecords, addRecord, updateRecord, clearRecords,
    fileName, toCsv, downloadText
  };
})();
