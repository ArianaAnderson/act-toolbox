/* ==========================================================================
   Session records page: list, download, and delete records in this browser
   ========================================================================== */

(function () {
  "use strict";

  // Columns in the downloaded file. "trials" is used by Digit Span only.
  const CSV_COLUMNS = ["participant", "visit", "test", "started", "status", "score",
    "trials_given", "longest_forward", "longest_reverse", "seconds", "file", "trials"];

  const byId = (id) => document.getElementById(id);
  let confirmDelete = false;  // true after the first click on Delete

  // Redraw the table from what is stored.
  function showRecords() {
    const records = ACT.getRecords();
    byId("empty").hidden = records.length > 0;
    byId("filled").hidden = records.length === 0;
    byId("rows").replaceChildren(...records.map((record) => {
      const row = document.createElement("tr");
      const score = record.score === undefined ? "Not scored" : record.score + " of " + record.trials_given;
      [record.participant, record.visit, record.test, new Date(record.started).toLocaleString(),
        record.status, score, record.file || "None"].forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;  // textContent, so stored text can never run as code
        row.append(cell);
      });
      return row;
    }));
  }

  byId("btn-download").addEventListener("click", () => {
    const today = new Date().toISOString().slice(0, 10);
    ACT.downloadText("ACT_records_" + today + ".csv", ACT.toCsv(CSV_COLUMNS, ACT.getRecords()));
  });

  // Deleting cannot be undone, so it takes two clicks.
  byId("btn-clear").addEventListener("click", (event) => {
    if (!confirmDelete) {
      confirmDelete = true;
      event.target.textContent = "Yes, delete all records";
      byId("clear-status").textContent = "This cannot be undone. Download the CSV first if you need these records.";
      return;
    }
    ACT.clearRecords();
    showRecords();
  });

  showRecords();
})();
