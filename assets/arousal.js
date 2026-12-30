/* ==========================================================================
   Voice arousal: how activated a voice sounds
   ==========================================================================
   Gives a number from 0 to 100. Higher means the voice sounds more like actors
   who were angry, afraid, or happy. Lower means more like neutral or sad.
   Used by transcriber.js for connected speech: Voice Sample and Reading Aloud.

   EXPLORATORY. Trained on acted speech. It does not say which emotion is
   present, misses much acted fear, and has not been tested in PTSD or against
   real stress. THE LEVEL DEPENDS ON THE RECORDING: in three clean outside data
   sets, nearly all speech scored high, even sad speech. Compare a person only
   with their own other visits, in the same room, on the same device.
   Training and accuracy: voice-sample/arousal-model/README.md
   ========================================================================== */

import { AROUSAL_MODEL as MODEL } from "./arousal-model.js";
import { measureVoice } from "./vocal.js";

const SAMPLE_RATE = 16000;   // samples per second
const PIECE_SECONDS = 2.5;   // same length as the clips the model learned from

// One piece of speech. Returns 0 to 1, or undefined if it has too little voice.
function scorePiece(audio) {
  const voice = measureVoice(audio);
  if (!voice.voice_pitch_hz) return undefined;
  // Semitones above 100 Hz, the pitch scale used in training
  voice.voice_pitch_semitones = 12 * Math.log2(voice.voice_pitch_hz / 100);
  // Logistic regression: put each measure on the training scale, weight it, and add.
  const total = MODEL.features.reduce((sum, name, i) =>
    sum + MODEL.weight[i] * (voice[name] - MODEL.mean[i]) / MODEL.sd[i], MODEL.intercept);
  return 1 / (1 + Math.exp(-total));  // turns any number into 0 to 1
}

// audio: Float32Array at 16,000 samples per second. Scores the recording in
// short pieces and returns their average, 0 to 100, or undefined if no speech.
export function findArousal(audio) {
  const size = PIECE_SECONDS * SAMPLE_RATE;
  const scores = [];
  // A last piece shorter than the others is left out.
  for (let start = 0; start + size <= audio.length; start += size) {
    const score = scorePiece(audio.subarray(start, start + size));
    if (score !== undefined) scores.push(score);
  }
  if (!scores.length) return undefined;
  return Math.round(100 * scores.reduce((sum, score) => sum + score, 0) / scores.length);
}
