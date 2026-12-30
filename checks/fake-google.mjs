/* ==========================================================================
   An imitation of Google Sheets that runs the real storage/Code.gs
   ==========================================================================
   Lets storage be checked without touching the study's Google Sheet. It keeps
   rows in memory only and forgets them at the end. Used by storage.mjs.
   ========================================================================== */

import http from "node:http";
import fs from "node:fs";
import vm from "node:vm";
import { SITE } from "./tools.mjs";

export async function startFakeGoogle() {
  const tabs = {};        // tab name -> imitation tab
  const properties = {};  // script settings
  const state = { down: false };  // true imitates Google being unreachable

  // Like Sheets: ' forces text, = starts a formula, digits become numbers
  const asCell = (value) => {
    if (typeof value !== "string") return value;
    if (value[0] === "'") return value.slice(1);
    if (value[0] === "=") return "#FORMULA";  // a formula reaching the Sheet would be a security fault
    return /^\d+$/.test(value) ? Number(value) : value;
  };

  // One tab, with only the commands Code.gs uses
  function makeTab() {
    const rows = [];
    return {
      rows: rows,
      getLastRow: () => rows.length,
      getLastColumn: () => Math.max(0, ...rows.map((row) => row.length)),
      setFrozenRows() {},
      appendRow(row) { rows.push(row.map(asCell)); },
      getRange: (row, column, height, width) => ({
        getValues: () => Array.from({ length: height }, (_, i) => Array.from({ length: width }, (_, j) => (rows[row - 1 + i] || [])[column - 1 + j] ?? "")),
        setValues(values) {
          values.forEach((line, i) => line.forEach((value, j) => {
            rows[row - 1 + i] = rows[row - 1 + i] || [];
            rows[row - 1 + i][column - 1 + j] = asCell(value);
          }));
          return this;
        },
        setFontWeight() { return this; }
      })
    };
  }

  // The Google services Code.gs calls
  const folder = { getId: () => "folder", createFile: () => ({ setDescription() {} }) };
  const google = {
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => ({ getSheetByName: (name) => tabs[name], insertSheet: (name) => (tabs[name] = makeTab()) }) },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: (text) => ({ text: text, setMimeType() { return this; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (name) => properties[name], setProperty: (name, value) => { properties[name] = value; } }) },
    DriveApp: { getFolderById: () => folder, createFolder: () => folder },
    Utilities: { base64Decode: (text) => Buffer.from(text, "base64"), newBlob: (bytes, type, name) => ({ type, name }) }
  };
  vm.createContext(google);
  vm.runInContext(fs.readFileSync(SITE + "/storage/Code.gs", "utf8"), google);
  google.setUp();

  const server = http.createServer((request, response) => {
    response.setHeader("Access-Control-Allow-Origin", "*");
    // Google refuses the browser's pre-check, so the website must not cause one
    if (request.method === "OPTIONS") { response.statusCode = 405; response.end(); return; }
    if (state.down) { response.statusCode = 500; response.end("down"); return; }
    let body = "";
    request.on("data", (piece) => { body += piece; });
    request.on("end", () => response.end((request.method === "POST" ? google.doPost({ postData: { contents: body } }) : google.doGet()).text));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    url: "http://127.0.0.1:" + server.address().port + "/",
    state: state,
    rows: (tab) => tabs[tab].rows,
    allow: (id, code) => tabs.Participants.rows.push(code ? [id, code] : [id])  // add to the study list
  };
}
