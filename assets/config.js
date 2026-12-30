/* ==========================================================================
   ACT settings: the one file a study team edits
   ==========================================================================
   Load this before session.js on every page that uses session.js.
   This file is public. Never put a password or key in it.
   ========================================================================== */

const ACT_CONFIG = {
  // Web address of the private score storage (Google Sheet). Steps to create
  // it are in docs/STORAGE_SETUP.md. Empty means scores stay in the browser.
  storageUrl: "https://script.google.com/macros/s/AKfycbyUROvNAUqwjRl06ql1XLHP_zEu-hZe6JQgh5tYTlvsHEN4mR0Wu0oWx3rRVPCmYYCBuQ/exec",

  // true also sends voice recordings to the study's private Google Drive
  // folder. Turn on only if the approved protocol covers storing voices there.
  uploadRecordings: false,

  // true asks each participant for an access code as well as an ID. First fill
  // in the Participants tab and publish the current storage/Code.gs, or nobody
  // can start. Steps: docs/STORAGE_SETUP.md
  requireAccessCode: false,

  // Speech models, from most to least accurate. Any Whisper model from Hugging
  // Face in ONNX format works, so newer ones can be tried here.
  largeSpeechModel: "onnx-community/whisper-small.en",  // about 250 MB, for computers
  smallSpeechModel: "onnx-community/whisper-base.en",   // about 80 MB, for phones and Digit Span

  // ACT's own models that estimate emotion from the voice, in voice-sample/.
  // Computers average both, about 200 MB. Phones and tablets use only the first,
  // about 70 MB, to save memory. Trained on acted and TV speech and not
  // validated for PTSD, so results are exploratory. If a model is retrained,
  // give it a new folder, so browsers do not keep using the old one.
  affectModels: ["affect-models/whisper-v1", "affect-models/wavlm-v1"],

  // The language model that finds emotion in the words of the Voice Sample, about
  // 125 MB. The version is fixed, so an update cannot change the results.
  // Accuracy: voice-sample/word-emotion/README.md
  wordEmotionModel: "SamLowe/roberta-base-go_emotions-onnx",
  wordEmotionVersion: "90ee0c1c4796d370e68968687b8ba51fc11224f4",

  // true shows each score to whoever took the test, on its last page. false
  // hides them there; they are still sent to the study database. The forms that
  // a rater fills in always show their scores.
  showScores: true,

  // Minutes between the Rey word list and its delayed recall.
  wordListDelayMinutes: 20,

  // Minutes between Story Recall and its later part.
  storyDelayMinutes: 20
};
