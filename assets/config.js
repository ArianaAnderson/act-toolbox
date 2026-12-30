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

  // Model that estimates emotion from the voice. About 95 MB. Trained on acted
  // speech and not validated for PTSD, so its results are exploratory.
  affectModel: "onnx-community/Speech-Emotion-Classification-ONNX",

  // Minutes between the Word List test and its delayed recall.
  wordListDelayMinutes: 20,

  // Minutes between Story Recall and its later part.
  storyDelayMinutes: 20
};
