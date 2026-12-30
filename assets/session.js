/* ==========================================================================
   ACT session helpers, shared by every test
   ==========================================================================
   Handles who is taking a test, keeps a record of each session, and sends
   records to the study's private storage when it is set up.

   WHERE INFORMATION IS KEPT
     - Current participant: sessionStorage. Forgotten when the tab closes, so
       the next person at a shared computer does not inherit the ID.
     - Session records: localStorage. Kept in this browser until deleted.
     - Study storage: a private Google Sheet, only if config.js has its address.
       Records that cannot be sent wait here and are tried again on every page.
     - Access codes, if config.js turns them on: with the participant in
       sessionStorage, and beside each unsent record until it is sent. Never in
       the record itself, so they are not in the Sheet's rows or in downloads.
     - Voice audio: never kept in the browser. The user saves it as a file, and
       it is sent to study storage only if config.js turns that on.

   The receiving side is storage/Code.gs.
   ========================================================================== */

const ACT = (function () {
  "use strict";

  const PARTICIPANT_KEY = "act-participant";
  const RECORDS_KEY = "act-records";
  const UNSENT_KEY = "act-unsent";     // record_id of each record not yet sent
  const CODES_KEY = "act-codes";       // record_id -> access code, until sent
  const SCHEMA_VERSION = "2.0";        // change when the meaning of a field changes
  const STORAGE_WARNING = "This browser could not keep a session record. Save your file before leaving this page.";

  // Letters, numbers, and underscores. The Animal Naming scoring script
  // removes any other character from file names.
  const ID_PATTERN = /^[A-Za-z0-9_]{1,20}$/;

  /* ---- Browser storage ---------------------------------------------------- */

  // A stored value, or fallback if it is missing or damaged
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (error) { return fallback; }
  }

  // Returns false if the browser refused, for example in private browsing.
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (error) { return false; }
  }

  /* ---- Current participant ------------------------------------------------ */

  // Returns { id, visit, code }, or null if none has been entered.
  function getParticipant() {
    try { return JSON.parse(sessionStorage.getItem(PARTICIPANT_KEY)); } catch (error) { return null; }
  }

  // code is "" unless config.js asks for access codes.
  function setParticipant(id, visit, code) {
    sessionStorage.setItem(PARTICIPANT_KEY, JSON.stringify({ id: id, visit: visit, code: code || "" }));
  }

  // Forget who is taking tests. Their records stay.
  function clearParticipant() {
    sessionStorage.removeItem(PARTICIPANT_KEY);
  }

  // Used at the start of each test. Shows the ID on the page, or sends the
  // visitor to enter one and then return to this test.
  function requireParticipant(next) {
    const participant = getParticipant();
    if (!participant) {
      location.replace("../tests/?next=" + encodeURIComponent(next));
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

  // Every record in this browser, oldest first
  const getRecords = () => read(RECORDS_KEY, []);

  // Adds one session. Returns its record_id, or "" if the browser refused.
  // Every record has a permanent, unique ID so it can be traced and updated.
  function addRecord(record) {
    const full = Object.assign({ record_id: newId(), schema_version: SCHEMA_VERSION }, record);
    if (!write(RECORDS_KEY, getRecords().concat(full))) return "";
    markUnsent(full.record_id);
    return full.record_id;
  }

  // Adds or replaces details in one record, found by record_id or file name.
  // Tests use it to add a score that is ready after the record is made.
  // Returns false if the record is missing or the browser refused to store it.
  function updateRecord(key, details) {
    const records = getRecords();
    const record = records.findLast((item) => item.record_id === key || item.file === key);
    if (!record) return false;
    // Records made by an older version of the site have no ID yet.
    record.record_id = record.record_id || newId();
    Object.assign(record, details);
    if (!write(RECORDS_KEY, records)) return false;
    markUnsent(record.record_id);
    return true;
  }

  // Delete everything in this browser. The Google Sheet is not changed.
  function clearRecords() {
    localStorage.removeItem(RECORDS_KEY);
    localStorage.removeItem(UNSENT_KEY);
    localStorage.removeItem(CODES_KEY);
  }

  // A random ID that is effectively impossible to guess or repeat.
  function newId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  /* ---- Sending to study storage ------------------------------------------- */

  // Is a storage address set in config.js?
  const storageOn = () => Boolean(ACT_CONFIG.storageUrl);
  // The record_id of every record waiting to be sent
  const getUnsent = () => read(UNSENT_KEY, []);
  let sending = null;  // the send in progress, so records are not sent twice at once

  // Put a new or changed record in line to be sent, with the access code of the
  // person taking the test, and start sending.
  function markUnsent(id) {
    madeRecord = true;
    if (!storageOn()) { showSaveStatus(); return; }
    const person = getParticipant();
    const record = getRecords().find((item) => item.record_id === id);
    if (person && person.code && record && record.participant === person.id) {
      write(CODES_KEY, Object.assign(read(CODES_KEY, {}), { [id]: person.code }));
    }
    if (!getUnsent().includes(id)) write(UNSENT_KEY, getUnsent().concat(id));
    sendRecords();
    showSaveStatus();
  }

  // One request to storage/Code.gs. Throws unless storage confirms it was saved.
  // The text type avoids a browser pre-check that Google Apps Script rejects.
  async function post(body) {
    const response = await fetch(ACT_CONFIG.storageUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body)
    });
    const answer = await response.json();
    // refused is true when storage answered no, rather than not answering.
    if (!answer.ok) throw Object.assign(new Error(answer.error || "Not saved"), { refused: true });
  }

  // Asks storage whether an ID and access code belong together. Returns "yes",
  // "no", or "unknown" if storage could not be reached. Unknown lets the person
  // continue, because storage checks the code again before it saves anything.
  async function checkAccess(id, code) {
    try {
      await post({ action: "check", participant: id, access_code: code });
      return "yes";
    } catch (error) {
      return error.refused ? "no" : "unknown";
    }
  }

  // Send every waiting record. Anything that fails stays in the list.
  function sendRecords() {
    if (!storageOn()) return Promise.resolve();
    sending = sending || (async () => {
      const failed = [];
      let id;
      while ((id = getUnsent().find((item) => !failed.includes(item)))) {
        const record = getRecords().find((item) => item.record_id === id);
        try {
          if (record) await post({ action: "record", record: record, access_code: read(CODES_KEY, {})[id] || "" });
          // Keep it waiting if it was changed while being sent.
          const now = getRecords().find((item) => item.record_id === id);
          if (!record || JSON.stringify(now) === JSON.stringify(record)) {
            write(UNSENT_KEY, getUnsent().filter((item) => item !== id));
            const codes = read(CODES_KEY, {});
            delete codes[id];
            write(CODES_KEY, codes);
          }
        } catch (error) {
          failed.push(id);
        }
      }
    })().finally(() => {
      sending = null;
      showSaveStatus();
      document.dispatchEvent(new Event("act-sent"));  // records.js updates its table
    });
    return sending;
  }

  // Send one voice recording. Returns "off", "sent", or "failed".
  async function sendRecording(blob, name, recordId) {
    if (!storageOn() || !ACT_CONFIG.uploadRecordings) return "off";
    try {
      // The audio as text (base64), which can travel inside JSON
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      await sendRecords();  // storage accepts audio only for a record it already has
      await post({ action: "recording", record_id: recordId, name: name, type: blob.type, data: data, access_code: (getParticipant() || {}).code || "" });
      return "sent";
    } catch (error) {
      return "failed";
    }
  }

  // Tells participants truthfully where their information goes. Fills every
  // element marked data-storage-note, so the text always matches config.js.
  function showStorageNotes() {
    const sent = storageOn() && ACT_CONFIG.uploadRecordings;
    const recording = sent ? "Your recording and scores are sent to the study team's private storage."
      : storageOn() ? "Your recording stays on this device. The words and scores are sent to the study team's private storage."
        : "Your recording and scores stay on this device. They are not uploaded.";
    const answers = storageOn() ? "Your answers are sent to the study team's private storage."
      : "Your answers stay on this device. They are not uploaded.";
    document.querySelectorAll("[data-storage-note]").forEach((element) => {
      element.textContent = element.dataset.storageNote === "recording" ? recording : answers;
    });
  }

  // Says whether results reached storage. Fills every element marked
  // data-save-status, once this page has made or changed a record.
  let madeRecord = false;
  function showSaveStatus() {
    if (!madeRecord) return;
    const text = !storageOn() ? "Your results are saved in this browser."
      : sending ? "Saving your results. Please keep this page open."
        : !getUnsent().length ? "Your results are saved in the study database."
          : "Your results are saved in this browser, but have not reached the study database yet. They will be sent when this website is open and online.";
    document.querySelectorAll("[data-save-status]").forEach((element) => {
      if (element.textContent !== text) element.textContent = text;
    });
  }

  // Hides scores from participants if config.js says so. Scores are still stored.
  function applyScoreSetting() {
    if (ACT_CONFIG.showScores) return;
    document.querySelectorAll("[data-score]").forEach((element) => { element.hidden = true; });
  }

  /* ---- Files -------------------------------------------------------------- */

  // Example: P001_V1_DigitSpan_20261229_213700.csv (local date and time)
  function fileName(participant, testName, date, extension) {
    // Two digits, so 7 becomes 07
    const two = (number) => String(number).padStart(2, "0");
    const day = date.getFullYear() + two(date.getMonth() + 1) + two(date.getDate());
    const time = two(date.getHours()) + two(date.getMinutes()) + two(date.getSeconds());
    return [participant.id, "V" + participant.visit, testName, day, time].join("_") + "." + extension;
  }

  // Turns rows into spreadsheet (CSV) text. Every value is quoted, so commas
  // inside a value cannot shift the columns.
  function toCsv(columns, rows) {
    // Wrap one value in quotation marks, doubling any inside it
    const quote = (value) => '"' + String(value ?? "").replace(/"/g, '""') + '"';
    const lines = rows.map((row) => columns.map((column) => quote(row[column])).join(","));
    return [columns.map(quote).join(",")].concat(lines).join("\r\n") + "\r\n";
  }

  // Saves text to the user's device as a file.
  function downloadText(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type: type || "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  /* ---- On every page ------------------------------------------------------ */
  showStorageNotes();
  applyScoreSetting();
  sendRecords();                                    // try again to send what is waiting
  window.addEventListener("online", sendRecords);   // and when the connection returns

  return {
    ID_PATTERN, STORAGE_WARNING,
    getParticipant, setParticipant, clearParticipant, requireParticipant,
    getRecords, addRecord, updateRecord, clearRecords,
    storageOn, getUnsent, sendRecords, sendRecording, checkAccess,
    fileName, toCsv, downloadText
  };
})();
