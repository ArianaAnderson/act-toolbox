/* ==========================================================================
   Questionnaires: build the form, check it, score it, and save it
   ==========================================================================
   The form comes from the web address (?form=pcl-5) and forms.js.
   Every item must be answered before finishing. Participants see a thank you,
   not a score. The score is in a closed section for study staff.
   ========================================================================== */

(function () {
  "use strict";

  const key = new URLSearchParams(location.search).get("form");
  const form = Object.hasOwn(ACT_FORMS.forms, key) ? ACT_FORMS.forms[key] : null;
  if (!form) { location.replace("../tests/"); return; }
  const participant = ACT.requireParticipant(key);
  if (!participant) return;

  const byId = (id) => document.getElementById(id);
  const make = (tag, details) => Object.assign(document.createElement(tag), details || {});
  const startedDate = new Date();
  let changed = false;   // true once something is answered and not yet saved
  let savedRow = null;   // the finished record, for "Save a copy"

  function showNotice(message) {
    byId("notice").textContent = message;
    byId("notice").hidden = !message;
  }

  /* ---- Build the form ------------------------------------------------------ */

  document.title = form.name + " | Auditory Core Test";
  byId("form-title").textContent = form.name;
  byId("form-lead").textContent = form.lead;
  byId("form-instructions").append(make("p", { textContent: form.instructions }));

  if (form.rater) {
    // Rating scales depend on who gave them, so the rater is recorded.
    showNotice("This form is completed by a trained rater, not by the participant.");
    const field = make("div", { className: "field" });
    const input = make("input", { id: "rater", maxLength: 20, autocomplete: "off", required: true });
    field.append(make("label", { htmlFor: "rater", textContent: "Rater ID" }), input,
      make("p", { className: "hint", textContent: "Letters, numbers, and underscores only." }));
    byId("questions").append(field);
  }

  form.items.forEach((item, i) => {
    const choices = item.choices || form.choices;
    const group = make("fieldset", { className: "question", id: "question-" + (i + 1), tabIndex: -1 });
    group.append(make("legend", { textContent: (i + 1) + ". " + item.text }));
    if (item.note) group.append(make("p", { className: "hint", textContent: item.note }));
    const list = make("div", { className: form.choices ? "choices" : "choices stacked" });
    choices.forEach((text, value) => {
      const label = make("label", { className: "choice" });
      // Show the number beside words, as on the printed forms.
      const words = String(value) === text ? text : text === ACT_FORMS.NOT_ASSESSED ? text : value + (item.choices ? ". " : "\n") + text;
      label.append(make("input", { type: "radio", name: "item-" + (i + 1), value: String(value) }), make("span", { textContent: words }));
      list.append(label);
    });
    group.append(list);
    byId("questions").append(group);
  });
  byId("form").addEventListener("change", (event) => {
    changed = true;
    const group = event.target.closest(".question");
    if (group) group.classList.remove("missing");
  });

  /* ---- Finish --------------------------------------------------------------- */

  byId("form").addEventListener("submit", (event) => {
    event.preventDefault();
    const answers = new FormData(byId("form"));

    const rater = form.rater ? byId("rater").value.trim() : "";
    if (form.rater && !ACT.ID_PATTERN.test(rater)) {
      showNotice("Enter a rater ID using only letters, numbers, and underscores.");
      byId("rater").focus();
      return;
    }
    const missing = form.items.map((item, i) => i + 1).filter((number) => answers.get("item-" + number) === null);
    document.querySelectorAll(".question").forEach((group, i) => group.classList.toggle("missing", missing.includes(i + 1)));
    if (missing.length) {
      showNotice("Please answer every question. Not answered yet: " + missing.join(", ") + ".");
      byId("question-" + missing[0]).focus();
      return;
    }

    // An answer is worth its position. "Not assessed" has no value.
    const values = form.items.map((item, i) => {
      const value = Number(answers.get("item-" + (i + 1)));
      return (item.choices || form.choices)[value] === ACT_FORMS.NOT_ASSESSED ? null : value;
    });
    const result = form.score(values);
    savedRow = Object.assign({
      participant: participant.id, visit: participant.visit, test: form.name,
      started: startedDate.toISOString(), status: "Complete",
      score: result.score, score_max: result.max,
      seconds: Math.round((Date.now() - startedDate) / 1000),
      rater: rater,
      item_answers: values.map((value, i) => (i + 1) + "=" + (value ?? "not assessed")).join("; ")
    }, result.details);
    const kept = ACT.addRecord(savedRow);
    changed = !kept;

    showNotice(kept ? "" : ACT.STORAGE_WARNING);
    byId("score-number").textContent = result.score;
    byId("score-details").textContent = "Out of " + result.max + ". " + result.text;
    byId("score-note").textContent = result.note;
    if (form.rater) {
      byId("done-lead").textContent = "The ratings have been recorded.";
      byId("staff").open = true;
    }
    byId("safety").textContent = result.safety || "";
    byId("safety").hidden = !result.safety;
    byId("step-form").hidden = true;
    byId("step-done").hidden = false;
    byId("done-title").focus();
    window.scrollTo(0, 0);
  });

  byId("btn-save").addEventListener("click", () => {
    changed = false;
    ACT.downloadText(ACT.fileName(participant, form.name.replace("-", ""), startedDate, "csv"), ACT.toCsv(Object.keys(savedRow), [savedRow]));
  });

  window.addEventListener("beforeunload", (event) => { if (changed) event.preventDefault(); });
  byId("btn-finish").disabled = false;
})();
