/* ==========================================================================
   Session records page: list, download, and delete records in this browser
   ========================================================================== */

(function () {
  "use strict";

  // Columns in the downloaded file. The second row is Digit Span only, except
  // "seconds" and "file". The last two rows are Animal Naming only:
  //   score_source     "Automatic", or "Edited" if someone corrected the transcript
  //   automatic_score  score before any correction, to check accuracy later
  //   speech_model     which speech model made the transcript
  const CSV_COLUMNS = ["participant", "visit", "test", "started", "status", "score",
    "trials_given", "longest_forward", "longest_reverse", "seconds", "file", "trials",
    "score_source", "automatic_score", "animals_counted", "overlaps_removed",
    "transcript", "automatic_transcript", "speech_model"];

  const byId = (id) => document.getElementById(id);
  let confirmDelete = false;  // true after the first click on Delete

  // Redraw the table from what is stored.
  function showRecords() {
    const records = ACT.getRecords();
    byId("empty").hidden = records.length > 0;
    byId("filled").hidden = records.length === 0;
    byId("rows").replaceChildren(...records.map((record) => {
      const row = document.createElement("tr");
      // Digit Span is out of the trials given. Animal Naming is a plain count.
      let score = "Not scored";
      if (record.score !== undefined) score = record.trials_given ? record.score + " of " + record.trials_given : String(record.score);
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
