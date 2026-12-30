/* ==========================================================================
   Questionnaires: build the form, check it, score it, and save it
   ==========================================================================
   The form comes from the web address (?form=pcl-5), and from forms.js,
   military-forms.js, or addiction-forms.js. Every item must be answered before finishing. The last page shows
   the score, unless showScores in config.js is false.
   ========================================================================== */

(function () {
  "use strict";

  // Which form: the web address ends in, for example, ?form=pcl-5
  const key = new URLSearchParams(location.search).get("form");
  const form = Object.hasOwn(ACT_FORMS.forms, key) ? ACT_FORMS.forms[key] : null;
  if (!form) { location.replace("../tests/"); return; }
  const participant = ACT.requireParticipant(key);
  if (!participant) return;

  // Shortcut to find an element on the page by its id
  const byId = (id) => document.getElementById(id);
  // Shortcut for a new page element with its details filled in
  const make = (tag, details) => Object.assign(document.createElement(tag), details || {});
  const startedDate = new Date();
  let changed = false;   // true once something is answered and not yet saved
  let savedRow = null;   // the finished record, for "Save a copy"

  // Show a message at the top. Empty text hides it.
  function showNotice(message) {
    byId("notice").textContent = message;
    byId("notice").hidden = !message;
  }

  /* ---- Build the form ------------------------------------------------------ */

  document.title = form.name + " | Auditory Core Test";
  byId("form-title").textContent = form.name;
  byId("form-lead").textContent = form.lead;
  // A blank line in the instructions starts a new paragraph
  form.instructions.split("\n\n").forEach((text) => byId("form-instructions").append(make("p", { textContent: text })));
  // What the answer in one position is worth. Answers usually count up from
  // `first`. With `descending`, the last answer on the list is worth `first`.
  // With `worth`, each answer has its own value.
  const valueAt = (item, position) => {
    if (item.worth) return item.worth[position];
    const lowest = item.first ?? form.first ?? 0;
    return lowest + (item.descending ? (item.choices || form.choices).length - 1 - position : position);
  };
  // What an item is called on the page and in the record: its label or its place
  const labelOf = (i) => form.items[i].label || String(i + 1);

  if (form.rater) {
    // Rating scales depend on who gave them, so the rater is recorded.
    showNotice("This form is completed by a trained rater, not by the participant.");
    const field = make("div", { className: "field" });
    const input = make("input", { id: "rater", maxLength: 20, autocomplete: "off", required: true });
    field.append(make("label", { htmlFor: "rater", textContent: "Rater ID" }), input,
      make("p", { className: "hint", textContent: "Letters, numbers, and underscores only." }));
    byId("questions").append(field);
  }

  // One group of answers for each question
  form.items.forEach((item, i) => {
    const choices = item.choices || form.choices;
    const name = "item-" + (i + 1);
    const block = make("div", { id: "block-" + (i + 1) });  // the item with its heading, hidden together
    if (item.heading) block.append(make("h2", { className: "part", textContent: item.heading }));
    const group = make("fieldset", { className: "question", id: "question-" + (i + 1), tabIndex: -1 });
    group.append(make("legend", { textContent: labelOf(i) + ". " + item.text }));
    if (item.note) group.append(make("p", { className: "hint", textContent: item.note }));
    if (item.number) {
      // A box for a whole number
      const field = make("div", { className: "field" });
      const input = make("input", { type: "number", name: name, min: 0, max: item.number, step: 1, inputMode: "numeric" });
      input.setAttribute("aria-label", labelOf(i));
      field.append(input);
      group.append(field);
    } else {
      const stacked = item.stacked ?? form.stacked ?? !form.choices;
      const list = make("div", { className: "choices" + (stacked ? " stacked" : "") + (form.scale || item.scale ? " scale" : "") });
      // Up to five answers fit in a row. Six or seven are shown in two rows.
      list.style.setProperty("--columns", form.scale || item.scale || choices.length <= 5 ? choices.length : Math.ceil(choices.length / 2));
      choices.forEach((text, position) => {
        const label = make("label", { className: "choice" });
        const value = valueAt(item, position);
        // Show the number beside words, as on the printed forms.
        const wordsOnly = form.multiple || form.plain || item.plain || text === ACT_FORMS.NOT_ASSESSED || String(value) === text;
        label.append(make("input", { type: form.multiple ? "checkbox" : "radio", name: name, value: String(value) }),
          make("span", { textContent: wordsOnly ? text : value + (stacked ? ". " : "\n") + text }));
        list.append(label);
      });
      group.append(list);
    }
    block.append(group);
    byId("questions").append(block);
  });

  // The answer to each item, or null if there is none. Hidden items have none.
  // Not used when several answers may be chosen.
  function readAnswers() {
    const answers = new FormData(byId("form"));
    const values = form.items.map((item, i) => {
      const text = answers.get("item-" + (i + 1));
      return text === null || text === "" ? null : Number(text);
    });
    form.items.forEach((item, i) => { if (item.show && !item.show(values)) values[i] = null; });
    return values;
  }

  // Show only the questions that apply after the answers so far
  function updateShown() {
    if (!form.items.some((item) => item.show)) return;
    const values = readAnswers();
    form.items.forEach((item, i) => { if (item.show) byId("block-" + (i + 1)).hidden = !item.show(values); });
  }
  updateShown();
  // Also while a number is typed. "change" waits until the person leaves the box,
  // so questions would appear in the middle of the next click and it would be lost.
  byId("form").addEventListener("input", updateShown);

  // Runs each time an answer is chosen
  byId("form").addEventListener("change", (event) => {
    changed = true;
    updateShown();
    const group = event.target.closest(".question");
    if (group) group.classList.remove("missing");
    // The last answer means "none of these", so it cannot be combined.
    if (form.multiple && group && event.target.checked) {
      const boxes = Array.from(group.querySelectorAll("input"));
      const none = boxes[boxes.length - 1];
      boxes.forEach((box) => { if (box !== event.target && (event.target === none || box === none)) box.checked = false; });
    }
  });

  // One answer as stored in item_answers.
  function describe(value, item, values) {
    if (item.show && !item.show(values)) return "not asked";
    if (form.multiple) return value.map((position) => form.choices[position]).join(" + ");
    return value ?? (item.optional ? "not answered" : "not assessed");
  }

  /* ---- Finish --------------------------------------------------------------- */

  // Runs when Finish is pressed: check, score, store, and show the last screen
  byId("form").addEventListener("submit", (event) => {
    event.preventDefault();
    const answers = new FormData(byId("form"));

    const rater = form.rater ? byId("rater").value.trim() : "";
    if (form.rater && !ACT.ID_PATTERN.test(rater)) {
      showNotice("Enter a rater ID using only letters, numbers, and underscores.");
      byId("rater").focus();
      return;
    }
    const chosen = readAnswers();
    // The place in the list of each item still to answer
    const missing = form.items.map((item, i) => i).filter((i) => {
      const item = form.items[i];
      if (item.show && !item.show(chosen)) return false;
      // A number must be whole and within its limit
      if (item.number && chosen[i] !== null) return !Number.isInteger(chosen[i]) || chosen[i] < 0 || chosen[i] > item.number;
      return chosen[i] === null && !(item.optional && item.optional(chosen));
    });
    document.querySelectorAll(".question").forEach((group, i) => group.classList.toggle("missing", missing.includes(i)));
    if (missing.length) {
      showNotice("Please answer every question. Not answered yet, or not valid: " + missing.map(labelOf).join("; ") + ".");
      byId("question-" + (missing[0] + 1)).focus();
      return;
    }

    // "Not assessed" has no value.
    const values = form.items.map((item, i) => {
      if (form.multiple) return answers.getAll("item-" + (i + 1)).map(Number);
      if (item.number || chosen[i] === null) return chosen[i];
      // Is the chosen answer the one that means "Not assessed"?
      const blank = (item.choices || form.choices).indexOf(ACT_FORMS.NOT_ASSESSED);
      return blank >= 0 && chosen[i] === valueAt(item, blank) ? null : chosen[i];
    });
    const result = form.score(values);
    savedRow = Object.assign({
      participant: participant.id, visit: participant.visit, test: form.name,
      started: startedDate.toISOString(), status: "Complete",
      score: result.score, score_max: result.max,
      seconds: Math.round((Date.now() - startedDate) / 1000),
      rater: rater,
      item_answers: values.map((value, i) => labelOf(i) + "=" + describe(value, form.items[i], values)).join("; ")
    }, result.details);
    const kept = ACT.addRecord(savedRow);
    changed = !kept;

    showNotice(kept ? "" : ACT.STORAGE_WARNING);
    byId("score-number").textContent = result.score;
    byId("score-number").hidden = result.score === "";  // some forms have no total
    byId("score-details").textContent = (result.max ? "Out of " + result.max + ". " : "") + result.text;
    byId("score-note").textContent = result.note;
    if (form.rater) {
      byId("done-lead").textContent = "The ratings have been recorded.";
      byId("staff").hidden = false;
    }
    byId("safety").textContent = result.safety || "";
    byId("safety").hidden = !result.safety;
    byId("step-form").hidden = true;
    byId("step-done").hidden = false;
    byId("done-title").focus();
    window.scrollTo(0, 0);
  });

  // Save one spreadsheet row with every answer
  byId("btn-save").addEventListener("click", () => {
    changed = false;
    ACT.downloadText(ACT.fileName(participant, form.name.replace(/[^A-Za-z0-9]/g, ""), startedDate, "csv"), ACT.toCsv(Object.keys(savedRow), [savedRow]));
  });

  // Ask before leaving with answers that are not stored
  window.addEventListener("beforeunload", (event) => { if (changed) event.preventDefault(); });
  byId("btn-finish").disabled = false;
})();
