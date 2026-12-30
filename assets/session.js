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
     - Voice audio: never kept in the browser. The user saves it as a file, and
       it is sent to study storage only if config.js turns that on.

   The receiving side is storage/Code.gs.
   ========================================================================== */

const ACT = (function () {
  "use strict";

  const PARTICIPANT_KEY = "act-participant";
  const RECORDS_KEY = "act-records";
  const UNSENT_KEY = "act-unsent";     // record_id of each record not yet sent
  const SCHEMA_VERSION = "2.0";        // change when the meaning of a field changes
  const STORAGE_WARNING = "This browser could not keep a session record. Save your file before leaving this page.";

  // Letters, numbers, and underscores. The Animal Naming scoring script
  // removes any other character from file names.
  const ID_PATTERN = /^[A-Za-z0-9_]{1,20}$/;

  /* ---- Browser storage ---------------------------------------------------- */

  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (error) { return fallback; }
  }

  // Returns false if the browser refused, for example in private browsing.
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (error) { return false; }
  }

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

  function clearRecords() {
    localStorage.removeItem(RECORDS_KEY);
    localStorage.removeItem(UNSENT_KEY);
  }

  // A random ID that is effectively impossible to guess or repeat.
  function newId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  /* ---- Sending to study storage ------------------------------------------- */

  const storageOn = () => Boolean(ACT_CONFIG.storageUrl);
  const getUnsent = () => read(UNSENT_KEY, []);
  let sending = null;  // the send in progress, so records are not sent twice at once

  function markUnsent(id) {
    if (!storageOn()) return;
    if (!getUnsent().includes(id)) write(UNSENT_KEY, getUnsent().concat(id));
    sendRecords();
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
    if (!answer.ok) throw new Error(answer.error || "Not saved");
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
          if (record) await post({ action: "record", record: record });
          // Keep it waiting if it was changed while being sent.
          const now = getRecords().find((item) => item.record_id === id);
          if (!record || JSON.stringify(now) === JSON.stringify(record)) {
            write(UNSENT_KEY, getUnsent().filter((item) => item !== id));
          }
        } catch (error) {
          failed.push(id);
        }
      }
    })().finally(() => {
      sending = null;
      document.dispatchEvent(new Event("act-sent"));  // records.js updates its table
    });
    return sending;
  }

  // Send one voice recording. Returns "off", "sent", or "failed".
  async function sendRecording(blob, name, recordId) {
    if (!storageOn() || !ACT_CONFIG.uploadRecordings) return "off";
    try {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      await sendRecords();  // storage accepts audio only for a record it already has
      await post({ action: "recording", record_id: recordId, name: name, type: blob.type, data: data });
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
  sendRecords();                                    // try again to send what is waiting
  window.addEventListener("online", sendRecords);   // and when the connection returns

  return {
    ID_PATTERN, STORAGE_WARNING,
    getParticipant, setParticipant, clearParticipant, requireParticipant,
    getRecords, addRecord, updateRecord, clearRecords,
    storageOn, getUnsent, sendRecords, sendRecording,
    fileName, toCsv, downloadText
  };
})();
