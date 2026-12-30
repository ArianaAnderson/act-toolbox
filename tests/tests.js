/* ==========================================================================
   Tests page: collect the participant ID, then show the list of tests
   ========================================================================== */

(function () {
  "use strict";

  // Pages this page may send people to after they enter an ID. A link such as
  // tests/?next=digit-span opens that test directly. Add new tests here.
  const TEST_PAGES = {
    "animal-naming": "animal-naming/",
    "digit-span": "digit-span/",
    "word-list": "word-list/",
    "fas": "verbal-fluency/",
    "voice-sample": "voice-sample/",
    "hearing-check": "spoken-tasks/?task=hearing-check",
    "story-recall": "spoken-tasks/?task=story-recall",
    "story-later": "spoken-tasks/?task=story-later",
    "oral-trails": "spoken-tasks/?task=oral-trails",
    "stroop": "stroop/",
    "action-fluency": "spoken-tasks/?task=action-fluency",
    "reading": "spoken-tasks/?task=reading",
    "art-talk": "spoken-tasks/?task=art-talk",
    "go-no-go": "attention/?task=go-no-go",
    "n-back": "attention/?task=n-back",
    "reaction-time": "reaction-time/",
    "phq-9": "questionnaires/?form=phq-9",
    "gad-7": "questionnaires/?form=gad-7",
    "lec-5": "questionnaires/?form=lec-5",
    "pss-10": "questionnaires/?form=pss-10",
    "pcl-5": "questionnaires/?form=pcl-5",
    "erq": "questionnaires/?form=erq",
    "peg": "questionnaires/?form=peg",
    "ucla-3": "questionnaires/?form=ucla-3",
    "audit-c": "questionnaires/?form=audit-c",
    "taps": "questionnaires/?form=taps",
    "cudit-r": "questionnaires/?form=cudit-r",
    "bbgs": "questionnaires/?form=bbgs",
    "bam": "questionnaires/?form=bam",
    "pc-ptsd-5": "questionnaires/?form=pc-ptsd-5",
    "pcl-m": "questionnaires/?form=pcl-m",
    "m-ptsd": "questionnaires/?form=m-ptsd",
    "mids": "questionnaires/?form=mids",
    "ces": "questionnaires/?form=ces",
    "drri-2-we-sf": "questionnaires/?form=drri-2-we-sf",
    "nsi": "questionnaires/?form=nsi",
    "session-before": "questionnaires/?form=session-before",
    "session-after": "questionnaires/?form=session-after",
    "promis-29": "questionnaires/?form=promis-29",
    "panas": "questionnaires/?form=panas",
    "panas-now": "questionnaires/?form=panas-now",
    "swls": "questionnaires/?form=swls",
    "creative-forces": "questionnaires/?form=creative-forces",
    "ham-a": "questionnaires/?form=ham-a",
    "ham-d": "questionnaires/?form=ham-d",
    "caps-5": "caps-5/"
  };

  // The test named in the web address, if any.
  const next = new URLSearchParams(location.search).get("next");
  const nextPage = next && Object.hasOwn(TEST_PAGES, next) ? TEST_PAGES[next] : "";

  // Shortcut to find an element on the page by its id
  const byId = (id) => document.getElementById(id);
  const notice = byId("notice");
  const idInput = byId("participant-id");
  const visitInput = byId("visit");

  const codeInput = byId("access-code");
  // Access codes need storage, because storage holds the list of codes.
  const needCode = ACT_CONFIG.requireAccessCode && ACT.storageOn();

  // Show an error at the top. Empty text hides it.
  function showNotice(message) {
    notice.textContent = message;
    notice.hidden = !message;
  }

  // Show the ID form when nobody is signed in, otherwise the list of tests.
  function showCurrentStep() {
    const participant = ACT.getParticipant();
    byId("step-id").hidden = Boolean(participant);
    byId("step-tests").hidden = !participant;
    if (participant) {
      byId("show-id").textContent = participant.id;
      byId("show-visit").textContent = participant.visit;
    }
  }

  // Check the form. Store the ID only when both answers are valid.
  byId("id-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const id = idInput.value.trim();
    const visit = Number(visitInput.value);

    if (!ACT.ID_PATTERN.test(id)) {
      showNotice("Enter a participant ID using only letters, numbers, and underscores, up to 20 characters.");
      idInput.focus();
      return;
    }
    if (!Number.isInteger(visit) || visit < 1 || visit > 99) {
      showNotice("Enter a visit number from 1 to 99.");
      visitInput.focus();
      return;
    }

    const code = needCode ? codeInput.value.trim() : "";
    if (needCode) {
      // Checking takes a moment, so stop a second click from starting another.
      byId("btn-continue").disabled = true;
      const answer = code ? await ACT.checkAccess(id, code) : "no";
      byId("btn-continue").disabled = false;
      if (answer === "no") {
        showNotice("This ID and access code do not match. Check both, or ask your study team.");
        codeInput.focus();
        return;
      }
    }

    try {
      ACT.setParticipant(id, visit, code);
    } catch (error) {
      showNotice("This browser is blocking storage, so the ID cannot be kept. Turn off private browsing or try another browser.");
      return;
    }
    showNotice("");

    // Go straight to a test if the visitor came from one.
    if (nextPage) {
      location.href = "../" + nextPage;
      return;
    }
    showCurrentStep();
    byId("tests-title").focus();
  });

  // Forget the current ID and start over.
  byId("btn-change").addEventListener("click", () => {
    ACT.clearParticipant();
    byId("id-form").reset();
    showCurrentStep();
    idInput.focus();
  });

  // An ID was already entered in this tab, so a link to a test can open it now.
  if (nextPage && ACT.getParticipant()) {
    location.replace("../" + nextPage);
    return;
  }

  // Everything is connected, so the form can now be used.
  byId("code-field").hidden = !needCode;
  showCurrentStep();
  byId("btn-continue").disabled = false;
})();
