/* ==========================================================================
   ACT study storage: receives scores and puts them in a private Google Sheet
   ==========================================================================
   This runs in Google Apps Script, attached to the study's Google Sheet. It
   does not run on the website. Setup steps: docs/STORAGE_SETUP.md

   WHAT IT DOES
     - doPost receives one record or one recording from the website.
     - Records go in the "Records" tab, one row each. If a score is corrected
       later, the same row is updated, found by its record_id.
     - Every change is also added to the "History" tab, so nothing is lost.
     - Recordings, if turned on, go in a private Drive folder.

   WHAT IT CANNOT DO
     - It never sends stored data back. Someone with the web address can add
       records but cannot read any. Only people the Sheet is shared with can.

   LIMITING WHO CAN SUBMIT
     List approved participant IDs in the "Participants" tab, one per row. If
     that list has any ID, records with other IDs are refused.
     An access code can go beside each ID, in the second column. That ID is then
     accepted only with its code. An ID with no code beside it needs none.
   ========================================================================== */

var RECORDS = "Records";
var HISTORY = "History";
var PARTICIPANTS = "Participants";
var FOLDER_NAME = "ACT recordings (private)";
var MAX_FIELDS = 120;             // refuse records that are not from ACT
var MAX_VALUE_LENGTH = 20000;     // characters in one cell
var MAX_AUDIO_LENGTH = 25000000;  // characters of encoded audio, about 18 MB
var ID_PATTERN = /^[A-Za-z0-9_]{1,20}$/;
var RECORD_ID_PATTERN = /^[A-Za-z0-9-]{16,40}$/;
var PARTICIPANT_COLUMNS = ["participant", "access_code"];
var FIRST_COLUMNS = ["received", "record_id", "participant", "visit", "test", "started", "status", "score", "score_source"];

/* ---- Run once by hand, from the Apps Script editor ------------------------ */

// Makes the tabs, and asks for the permissions this script needs.
function setUp() {
  getTab(RECORDS, FIRST_COLUMNS);
  getTab(HISTORY, ["received", "record_id", "record"]);
  getTab(PARTICIPANTS, PARTICIPANT_COLUMNS);
  getFolder();
}

/* ---- Messages from the website -------------------------------------------- */

// Every message says what it is in "action". The answer is { ok: true }, or
// { ok: false, error } with the reason.
function doPost(event) {
  var lock = LockService.getScriptLock();  // one at a time, so rows cannot mix
  try {
    var message = JSON.parse(event.postData.contents);
    lock.waitLock(30000);
    if (message.action === "record") saveRecord(message.record, message.access_code);
    else if (message.action === "recording") saveRecording(message);
    else if (message.action === "check") checkParticipant(message.participant, message.access_code);
    else throw new Error("Unknown request");
    SpreadsheetApp.flush();
    return reply({ ok: true });
  } catch (error) {
    return reply({ ok: false, error: String(error.message || error) });
  } finally {
    lock.releaseLock();
  }
}

// Opening the address in a browser shows only that it works.
function doGet() {
  return reply({ ok: true, message: "ACT study storage is running." });
}

// Answers are always JSON text.
function reply(answer) {
  return ContentService.createTextOutput(JSON.stringify(answer)).setMimeType(ContentService.MimeType.JSON);
}

/* ---- Records --------------------------------------------------------------- */

// Check a record, then add its row or update the row it already has.
function saveRecord(record, code) {
  if (!record || !RECORD_ID_PATTERN.test(record.record_id)) throw new Error("Missing record ID");
  checkParticipant(record.participant, code);
  var names = Object.keys(record);
  if (names.length > MAX_FIELDS) throw new Error("Too many fields");
  names.forEach(function (name) {
    if (!/^[a-z][a-z0-9_]{0,50}$/.test(name)) throw new Error("Unexpected field name");
    if (String(record[name]).length > MAX_VALUE_LENGTH) throw new Error("A value is too long");
  });

  var sheet = getTab(RECORDS, FIRST_COLUMNS);
  var columns = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  // Add a column for anything a newer version of the website sends.
  var added = names.filter(function (name) { return columns.indexOf(name) === -1; });
  if (added.length) {
    sheet.getRange(1, columns.length + 1, 1, added.length).setValues([added]);
    columns = columns.concat(added);
  }

  var row = findRow(sheet, columns.indexOf("record_id") + 1, record.record_id);
  var now = new Date().toISOString();
  // Put the values in the order of the Sheet's columns. Missing ones are blank.
  var values = columns.map(function (name) { return safeCell(name === "received" ? now : record[name]); });
  sheet.getRange(row || sheet.getLastRow() + 1, 1, 1, columns.length).setValues([values]);
  getTab(HISTORY, ["received", "record_id", "record"]).appendRow([safeCell(now), safeCell(record.record_id), safeCell(JSON.stringify(record).slice(0, 49000))]);
}

// Stops with an error unless this ID, and its code if it has one, are allowed.
// A wrong ID and a wrong code give the same message, so nobody can use this to
// find out which IDs exist.
function checkParticipant(id, code) {
  if (!ID_PATTERN.test(id)) throw new Error("Invalid participant ID");
  var sheet = getTab(PARTICIPANTS, PARTICIPANT_COLUMNS);
  if (sheet.getLastRow() < 2) return;  // no list, so any ID is accepted
  var people = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues()
    .map(function (row) { return { id: String(row[0]).trim(), code: String(row[1]).trim() }; })
    .filter(function (person) { return person.id; });
  if (!people.length) return;
  var allowed = people.some(function (person) {
    return person.id === id && (!person.code || person.code === String(code || "").trim());
  });
  if (!allowed) throw new Error("This participant ID and access code are not on the study list");
}

// Row number of a record, or 0 if it is new.
function findRow(sheet, column, id) {
  if (sheet.getLastRow() < 2) return 0;
  var ids = sheet.getRange(2, column, sheet.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < ids.length; i += 1) if (ids[i][0] === id) return i + 2;
  return 0;
}

// Text gets a leading apostrophe, which Sheets hides. It keeps IDs such as 007
// unchanged and stops submitted text from running as a formula.
function safeCell(value) {
  if (value === undefined || value === null) return "";
  return typeof value === "number" ? value : "'" + String(value);
}

/* ---- Recordings ------------------------------------------------------------- */

// Check a voice recording, then save it as a file in the Drive folder.
function saveRecording(message) {
  if (!RECORD_ID_PATTERN.test(message.record_id)) throw new Error("Missing record ID");
  if (!/^[A-Za-z0-9_]{1,120}\.(wav|webm|m4a|ogg)$/.test(message.name)) throw new Error("Invalid file name");
  // File names begin with the ID, for example P001_V1_FAS_F_...
  checkParticipant(message.name.split(/_V\d+_/)[0], message.access_code);
  if (!/^audio\//.test(message.type) || String(message.data).length > MAX_AUDIO_LENGTH) throw new Error("Invalid recording");
  // Only accept audio for a record that already exists.
  var sheet = getTab(RECORDS, FIRST_COLUMNS);
  var columns = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  if (!findRow(sheet, columns.indexOf("record_id") + 1, message.record_id)) throw new Error("No matching record");
  var file = Utilities.newBlob(Utilities.base64Decode(message.data), message.type.split(";")[0], message.name);
  getFolder().createFile(file).setDescription("ACT record " + message.record_id);
}

/* ---- Helpers ------------------------------------------------------------------ */

// A tab by name, made with its headings if it does not exist.
function getTab(name, headings) {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(name);
  if (!sheet) {
    sheet = book.insertSheet(name);
    sheet.getRange(1, 1, 1, headings.length).setValues([headings]).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// The private Drive folder. Its ID is remembered, so it can be renamed or moved.
function getFolder() {
  var settings = PropertiesService.getScriptProperties();
  var id = settings.getProperty("folderId");
  if (id) return DriveApp.getFolderById(id);
  var folder = DriveApp.createFolder(FOLDER_NAME);
  settings.setProperty("folderId", folder.getId());
  return folder;
}
