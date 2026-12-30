/* ==========================================================================
   CAPS-5: build the rating page, check it, score it, and save it
   ==========================================================================
   Labels are short topic names, not the interview questions. An interview takes
   45 to 60 minutes, so unfinished ratings are kept in this tab and come back if
   the page is reloaded. They are deleted when the interview is finished, when
   another participant opens this page, or when the tab is closed.
   Scoring rules are in scoring.js.
   ========================================================================== */

(function () {
  "use strict";

  const participant = ACT.requireParticipant("caps-5");
  if (!participant) return;

  const DRAFT_KEY = "act-caps5-draft";  // unfinished ratings, in sessionStorage
  const who = participant.id + "_" + participant.visit;  // whose ratings they are

  /* ---- Items --------------------------------------------------------------- */

  const SEVERITY = ["Absent", "Mild", "Moderate", "Severe", "Extreme"];
  const IMPACT = ["None", "Mild", "Moderate", "Severe", "Extreme"];
  const RELATED = ["Definite", "Probable", "Unlikely"];

  // Each heading, then its items: [number, label, answers, optional].
  // answers is SEVERITY unless given. "yes-no" items are 21 and 22.
  const SECTIONS = [
    ["B. Intrusion", [[1, "B1. Memories"], [2, "B2. Dreams"], [3, "B3. Flashbacks"], [4, "B4. Distress at reminders"], [5, "B5. Physical reactions to reminders"]]],
    ["C. Avoidance", [[6, "C1. Avoiding thoughts"], [7, "C2. Avoiding reminders"]]],
    ["D. Thoughts and mood", [[8, "D1. Memory gaps"], [9, "D2. Negative beliefs"], [10, "D3. Blame"], [11, "D4. Negative emotions"], [12, "D5. Lost interest"], [13, "D6. Detachment"], [14, "D7. Few positive emotions"]]],
    ["E. Arousal and reactivity", [[15, "E1. Irritability"], [16, "E2. Recklessness"], [17, "E3. Hypervigilance"], [18, "E4. Startle"], [19, "E5. Concentration"], [20, "E6. Sleep"]]],
    ["F. Onset and duration", [[21, "Symptoms began more than 6 months after the event", "yes-no"], [22, "Symptoms have lasted more than 1 month", "yes-no"]]],
    ["G. Distress and impairment", [[23, "Distress", IMPACT], [24, "Social functioning", IMPACT], [25, "Work or other important functioning", IMPACT]]],
    ["Overall ratings", [
      [26, "Validity of the answers", ["Excellent", "Good", "Fair", "Poor", "Invalid"]],
      [27, "Overall severity", IMPACT],
      [28, "Improvement since the last interview", ["No symptoms", "Considerable", "Moderate", "Slight", "None", "Not enough information"], "optional"]]],
    ["Dissociative symptoms", [[29, "Depersonalization"], [30, "Derealization"]]]
  ];
  // Extra boxes under items 21 and 22: name, label, and the limit in months
  const MONTHS = { 21: ["onset-months", "Months from event to first symptoms, if known", 6], 22: ["duration-months", "Months with symptoms, if known", 1] };
  const ITEMS = SECTIONS.flatMap(([, items]) => items).map(([number, label, answers, optional]) => ({ number, label, answers: answers || SEVERITY, optional: Boolean(optional) }));

  /* ---- Small helpers -------------------------------------------------------- */

  // Shortcut to find an element on the page by its id
  const byId = (id) => document.getElementById(id);
  // Shortcut for a new page element with its details filled in
  const make = (tag, details) => Object.assign(document.createElement(tag), details || {});
  const yesNo = (value) => (value ? "yes" : "no");
  const form = byId("form");
  // The chosen answer for a set of buttons, or the text in a box. "" if empty
  const answer = (name) => (form.elements[name] ? form.elements[name].value : "");
  const startedDate = new Date();
  let changed = false;   // true while there are ratings not yet saved
  let savedRow = null;   // the finished record, for "Save a copy"

  // Show a message at the top. Empty text hides it.
  function showNotice(message) {
    byId("notice").textContent = message;
    byId("notice").hidden = !message;
  }

  /* ---- Build the page ------------------------------------------------------- */

  // A row of answers. values are what is stored; words are what is shown.
  function makeChoices(name, values, words) {
    const list = make("div", { className: "choices" });
    list.style.setProperty("--columns", values.length > 5 ? 3 : values.length);
    values.forEach((value, i) => {
      const label = make("label", { className: "choice" });
      label.append(make("input", { type: "radio", name: name, value: String(value) }), make("span", { textContent: words[i] }));
      list.append(label);
    });
    return list;
  }

  // One item, with the trauma-relatedness question if it needs one
  function makeItem({ number, label, answers, optional }) {
    const group = make("fieldset", { className: "question", id: "question-" + number, tabIndex: -1 });
    group.append(make("legend", { textContent: number + ". " + label }));
    if (optional) group.append(make("p", { className: "hint", textContent: "Leave blank at a first interview." }));
    if (answers === "yes-no") {
      group.append(makeChoices("item-" + number, ["yes", "no"], ["Yes", "No"]));
      const [name, text] = MONTHS[number];
      const field = make("div", { className: "field" });
      field.append(make("label", { htmlFor: name, textContent: text }), make("input", { id: name, name: name, type: "number", min: 0, max: 1200, step: "any", inputMode: "decimal" }));
      group.append(field);
      return group;
    }
    group.append(makeChoices("item-" + number, answers.map((_, i) => i), answers.map((words, i) => i + "\n" + words)));
    if (CAPS5_SCORING.needsRelated(number)) {
      const related = make("div", { id: "related-box-" + number, hidden: true });
      related.setAttribute("role", "radiogroup");
      related.setAttribute("aria-labelledby", "related-label-" + number);
      related.append(make("p", { className: "sub-question", id: "related-label-" + number, textContent: "Related to the trauma?" }),
        makeChoices("related-" + number, RELATED.map((word) => word.toLowerCase()), RELATED));
      group.append(related);
    }
    return group;
  }

  SECTIONS.forEach(([heading, items]) => {
    byId("questions").append(make("h2", { className: "group", textContent: heading }),
      ...items.map(([number]) => makeItem(ITEMS.find((item) => item.number === number))));
  });

  // The LEC-5 is recommended with the CAPS-5. This checks only this browser.
  const done = (test) => ACT.getRecords().some((record) => record.participant === participant.id && record.visit === participant.visit && record.test === test);
  byId("earlier-forms").textContent = "On this device, at this visit: LEC-5 " + (done("LEC-5") ? "done" : "not done") + ", PCL-5 " + (done("PCL-5") ? "done" : "not done") + ". The LEC-5 is recommended before this interview.";

  /* ---- Keep the page up to date ---------------------------------------------- */

  // Was any symptom rated above 0? If not, onset and duration do not apply.
  const anySymptom = () => ITEMS.some(({ number }) => number <= 20 && Number(answer("item-" + number)) > 0);

  // Numbers of the items still to be answered
  function findMissing() {
    if (answer("item-a") !== "yes") return [];
    return ITEMS.filter(({ number, answers, optional }) => {
      const value = answer("item-" + number);
      if (value === "") return !optional && !(answers === "yes-no" && !anySymptom());
      return CAPS5_SCORING.needsRelated(number) && Number(value) > 0 && !answer("related-" + number);
    }).map(({ number }) => number);
  }

  // Show or hide the parts that depend on earlier answers.
  function refresh() {
    byId("questions").hidden = answer("item-a") === "no";
    ITEMS.forEach(({ number }) => {
      if (CAPS5_SCORING.needsRelated(number)) byId("related-box-" + number).hidden = !(Number(answer("item-" + number)) > 0);
    });
    const left = findMissing().length;
    byId("progress").textContent = answer("item-a") === "no" ? "No qualifying event. You can finish now."
      : answer("item-a") !== "yes" ? "" : left ? left + (left === 1 ? " item" : " items") + " left to rate." : "All items are rated.";
  }

  // Unfinished ratings stay in this tab only.
  function saveDraft() {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ who: who, started: startedDate, answers: Array.from(new FormData(form)) })); } catch (error) { /* the page still works without it */ }
  }

  // Put back ratings from before a reload. Another person's are deleted.
  function restoreDraft() {
    let draft = null;
    try { draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY)); } catch (error) { /* start empty */ }
    if (!draft || draft.who !== who) { sessionStorage.removeItem(DRAFT_KEY); return; }
    startedDate.setTime(new Date(draft.started));
    draft.answers.forEach(([name, value]) => { if (form.elements[name]) form.elements[name].value = value; });
    changed = true;
    showNotice("Your unfinished ratings for this participant are back.");
  }

  // Runs each time something is chosen or typed
  form.addEventListener("input", (event) => {
    changed = true;
    const group = event.target.closest(".question");
    if (group) group.classList.remove("missing");
    refresh();
    saveDraft();
  });

  /* ---- Finish ----------------------------------------------------------------- */

  // Shows a problem and moves to it. Returns false so checks can stop there.
  function stopAt(message, element) {
    showNotice(message);
    element.focus();
    return false;
  }

  // Everything that must be right before scoring
  function check() {
    if (!ACT.ID_PATTERN.test(answer("rater").trim())) return stopAt("Enter an interviewer ID using only letters, numbers, and underscores.", byId("rater"));
    if (!answer("interview-date")) return stopAt("Enter the interview date.", byId("interview-date"));
    if (!answer("item-a")) return stopAt("Answer whether an event meets Criterion A.", byId("question-a"));
    if (answer("item-a") === "no") return true;
    const missing = findMissing();
    ITEMS.forEach(({ number }) => byId("question-" + number).classList.toggle("missing", missing.includes(number)));
    if (missing.length) return stopAt("Not finished yet: " + missing.join(", ") + ". Symptoms rated 1 or more may also need \"Related to the trauma?\"", byId("question-" + missing[0]));
    // The months and the yes or no answer must agree.
    for (const [number, [name, , limit]] of Object.entries(MONTHS)) {
      const box = byId(name);
      if (!box.validity.valid) return stopAt("Enter months as a number, or leave the box empty.", box);
      if (box.value !== "" && answer("item-" + number) && (Number(box.value) > limit) !== (answer("item-" + number) === "yes")) {
        return stopAt("Item " + number + ": the number of months does not match the yes or no answer.", box);
      }
    }
    return true;
  }

  // One item as stored, for example 9=3 (probable)
  function describe({ number }) {
    const value = answer("item-" + number);
    const related = CAPS5_SCORING.needsRelated(number) && Number(value) > 0 ? " (" + answer("related-" + number) + ")" : "";
    return number + "=" + (value === "" ? "not answered" : value) + related;
  }

  // Details stored for every interview, then those for a complete one
  function makeRow(result) {
    const row = {
      participant: participant.id, visit: participant.visit, test: "CAPS-5",
      started: startedDate.toISOString(), status: "Complete",
      rater: answer("rater").trim(), interview_date: answer("interview-date"), caps_version: "Past month",
      criterion_a: answer("item-a")
    };
    // Without a qualifying event there are no ratings, so there is no score.
    if (!result) return Object.assign(row, { status: "No qualifying event", ptsd_criteria_met: "no" });
    const { b, c, d, e, g } = result.groups;
    return Object.assign(row, {
      score: result.total, score_max: 80,
      seconds: Math.round((Date.now() - startedDate) / 1000),
      item_answers: ITEMS.map(describe).join("; "),
      cluster_b: b.severity, cluster_c: c.severity, cluster_d: d.severity, cluster_e: e.severity,
      symptoms_b: b.symptoms, symptoms_c: c.symptoms, symptoms_d: d.symptoms, symptoms_e: e.symptoms,
      symptom_count: result.symptoms, symptom_pattern_met: yesNo(result.pattern),
      criterion_f: yesNo(answer("item-22") === "yes"), criterion_g: yesNo(g.met),
      ptsd_criteria_met: yesNo(result.diagnosis),
      dissociative_subtype: yesNo(result.dissociative), delayed_onset: yesNo(result.delayed),
      dissociation_score: result.dissociation.severity,
      onset_months: answer("onset-months"), duration_months: answer("duration-months"),
      global_validity: answer("item-26"), global_severity: answer("item-27"), global_improvement: answer("item-28")
    });
  }

  // Fill in the last screen
  function showResult(result) {
    const line = (...cells) => {
      const row = make("tr");
      row.append(...cells.map((text) => make("td", { textContent: text })));
      return row;
    };
    const met = (value) => (value ? "Yes" : "No");
    if (!result) {
      byId("score-details").textContent = "No qualifying event, so there is no score.";
      byId("criteria").replaceChildren(line("A. Event", "", "", "No"));
      byId("diagnosis").textContent = "PTSD criteria met: no.";
      return;
    }
    byId("score-number").textContent = result.total;
    byId("score-details").textContent = "Total severity, out of 80. Symptoms present: " + result.symptoms + " of 20.";
    byId("criteria").replaceChildren(
      line("A. Event", "", "", "Yes"),
      ...Object.entries(CAPS5_SCORING.GROUPS).map(([key, { name, needed }]) => {
        const group = result.groups[key];
        return line(name, group.severity, group.symptoms + " (needs " + needed + ")", met(group.met));
      }),
      line("F. Longer than 1 month", "", "", met(answer("item-22") === "yes")),
      line("G. Distress or impairment", result.groups.g.severity, result.groups.g.symptoms + " (needs 1)", met(result.groups.g.met)));
    byId("diagnosis").textContent = "All PTSD criteria met, A to G: " + yesNo(result.diagnosis) + "." +
      (result.diagnosis ? " With dissociative symptoms: " + yesNo(result.dissociative) + ". Delayed onset: " + yesNo(result.delayed) + "." : "");
    byId("validity").hidden = answer("item-26") !== "4";
    byId("validity").textContent = "You rated this interview invalid. Do not use these scores without review.";
  }

  // Runs when Finish is pressed: check, score, store, and show the last screen
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!check()) return;
    let result = null;
    if (answer("item-a") === "yes") {
      const ratings = {};
      const related = {};
      ITEMS.forEach(({ number }) => {
        ratings[number] = Number(answer("item-" + number)) || 0;  // "yes" and "no" become 0 and are not used
        related[number] = answer("related-" + number);
      });
      result = CAPS5_SCORING.score({ ratings, related, eventMet: true, delayed: answer("item-21") === "yes", overOneMonth: answer("item-22") === "yes" });
    }
    savedRow = makeRow(result);
    const kept = ACT.addRecord(savedRow);
    changed = !kept;
    if (kept) sessionStorage.removeItem(DRAFT_KEY);
    showNotice(kept ? "" : ACT.STORAGE_WARNING);
    showResult(result);
    byId("step-form").hidden = true;
    byId("step-done").hidden = false;
    byId("done-title").focus();
    window.scrollTo(0, 0);
  });

  // Save one spreadsheet row with every rating
  byId("btn-save").addEventListener("click", () => {
    changed = false;
    ACT.downloadText(ACT.fileName(participant, "CAPS5", startedDate, "csv"), ACT.toCsv(Object.keys(savedRow), [savedRow]));
  });

  // Ask before leaving with ratings that are not stored
  window.addEventListener("beforeunload", (event) => { if (changed) event.preventDefault(); });

  /* ---- Start ------------------------------------------------------------------- */
  // Today, in local time, as 2026-12-30
  const two = (number) => String(number).padStart(2, "0");
  byId("interview-date").value = startedDate.getFullYear() + "-" + two(startedDate.getMonth() + 1) + "-" + two(startedDate.getDate());
  restoreDraft();
  refresh();
  byId("btn-finish").disabled = false;
})();
