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
    "pcl-5": "questionnaires/?form=pcl-5",
    "ham-a": "questionnaires/?form=ham-a",
    "ham-d": "questionnaires/?form=ham-d",
    "caps-5": "questionnaires/?form=caps-5"
  };

  const byId = (id) => document.getElementById(id);
  const notice = byId("notice");
  const idInput = byId("participant-id");
  const visitInput = byId("visit");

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
  byId("id-form").addEventListener("submit", (event) => {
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

    try {
      ACT.setParticipant(id, visit);
    } catch (error) {
      showNotice("This browser is blocking storage, so the ID cannot be kept. Turn off private browsing or try another browser.");
      return;
    }
    showNotice("");

    // Go straight to a test if the visitor came from one.
    const next = new URLSearchParams(location.search).get("next");
    if (next && Object.hasOwn(TEST_PAGES, next)) {
      location.href = "../" + TEST_PAGES[next];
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

  // Everything is connected, so the form can now be used.
  showCurrentStep();
  byId("btn-continue").disabled = false;
})();
