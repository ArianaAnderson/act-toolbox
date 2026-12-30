/* ==========================================================================
   Vocal measures: acoustic features of a recording
   ==========================================================================
   Measures the sound of a voice, not the words. Used by transcriber.js.

   The proposal calls for vocal parameters, such as pitch and tone, that change
   under emotional stress. These are measurements, not a diagnosis or a mood
   score. They depend on the microphone and room, so compare a participant with
   their own earlier visits on the same device.

   Method: the recording is cut into 40 ms frames, one every 10 ms. Pitch comes
   from the autocorrelation of each frame, which finds how often the sound wave
   repeats, corrected for the shape of the window (Boersma, 1993).

   Results (see docs/DATA_DICTIONARY.md):
     voice_pitch_hz            typical pitch (median)
     voice_pitch_sd_semitones  how much pitch varies; low means monotone
     voice_pitch_change_pct    average pitch change between neighboring frames
     voice_loudness_db         average speech loudness, relative to the maximum
     voice_loudness_sd_db      how much loudness varies
     voice_loudness_change_db  average loudness change between neighboring frames
     voice_hnr_db              harmonics to noise; low means breathy or hoarse
     voice_speech_pct          share of the recording with speech
     voice_pauses              number of silences of at least 0.5 seconds
     voice_longest_pause_s     longest silence, in seconds
     voice_first_response_s    seconds before the first speech
   ========================================================================== */

const SAMPLE_RATE = 16000;
const FRAME = 640;              // 40 ms
const STEP = 160;               // 10 ms
const LOWEST_PITCH = 75;        // Hz
const HIGHEST_PITCH = 400;      // Hz
const VOICED_LEVEL = 0.5;       // how regular a frame must be to count as voiced
const PAUSE_SECONDS = 0.5;

const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
const median = (values) => values.slice().sort((a, b) => a - b)[Math.floor(values.length / 2)];
const spread = (values) => { const m = mean(values); return Math.sqrt(mean(values.map((v) => (v - m) ** 2))); };
const round = (value, places) => Number(value.toFixed(places));

// Smooth window, and how much of it overlaps itself at each delay. Dividing by
// this removes the window's own effect on the autocorrelation.
const WINDOW = Float32Array.from({ length: FRAME }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * (i + 0.5) / FRAME));
const SHORTEST = Math.floor(SAMPLE_RATE / HIGHEST_PITCH);
const LONGEST = Math.ceil(SAMPLE_RATE / LOWEST_PITCH);
function correlate(frame, lag) {
  let sum = 0;
  for (let i = 0; i + lag < FRAME; i += 1) sum += frame[i] * frame[i + lag];
  return sum;
}
const WINDOW_SHAPE = Float32Array.from({ length: LONGEST + 2 }, (_, lag) => correlate(WINDOW, lag) / correlate(WINDOW, 0));

// Pitch of one frame. Returns { hz, strength }, where strength is 0 to 1.
function findPitch(audio, start) {
  const frame = new Float32Array(FRAME);
  let average = 0;
  for (let i = 0; i < FRAME; i += 1) average += audio[start + i] / FRAME;
  for (let i = 0; i < FRAME; i += 1) frame[i] = (audio[start + i] - average) * WINDOW[i];
  const energy = correlate(frame, 0);
  if (!energy) return { hz: 0, strength: 0 };

  const values = new Float32Array(LONGEST + 2);
  for (let lag = SHORTEST - 1; lag <= LONGEST + 1; lag += 1) values[lag] = correlate(frame, lag) / energy / WINDOW_SHAPE[lag];

  let best = 0;
  let bestScore = 0;
  for (let lag = SHORTEST; lag <= LONGEST; lag += 1) {
    if (values[lag] < values[lag - 1] || values[lag] < values[lag + 1]) continue;
    // A small preference for shorter periods avoids answers an octave too low.
    const score = values[lag] - 0.02 * Math.log2(lag / SHORTEST);
    if (score > bestScore) { bestScore = score; best = lag; }
  }
  if (!best) return { hz: 0, strength: 0 };
  // Fit a curve through the peak for a more exact period than whole samples.
  const [a, b, c] = [values[best - 1], values[best], values[best + 1]];
  const shift = (a - c) / (2 * (a - 2 * b + c)) || 0;
  return { hz: SAMPLE_RATE / (best + shift), strength: Math.min(b, 0.9999) };
}

// audio: Float32Array at 16,000 samples per second. Returns {} if no speech.
export function measureVoice(audio) {
  const frames = [];
  for (let start = 0; start + FRAME <= audio.length; start += STEP) {
    let sum = 0;
    for (let i = start; i < start + FRAME; i += 1) sum += audio[i] * audio[i];
    frames.push({ start: start, db: 10 * Math.log10(sum / FRAME + 1e-10) });
  }
  if (!frames.length) return {};

  // Speech is anything clearly above the background. The background is the
  // quietest tenth of the recording; the top is the loudest twentieth.
  const sorted = frames.map((frame) => frame.db).sort((a, b) => a - b);
  const background = sorted[Math.floor(sorted.length * 0.1)];
  const top = sorted[Math.floor(sorted.length * 0.95)];
  if (top < -55) return {};
  const threshold = Math.max(top - 25, Math.min(background + 10, top - 10));
  const speech = frames.filter((frame) => { frame.speech = frame.db > threshold; return frame.speech; });
  if (!speech.length) return {};

  speech.forEach((frame) => {
    const pitch = findPitch(audio, frame.start);
    frame.voiced = pitch.strength > VOICED_LEVEL;
    frame.hz = pitch.hz;
    frame.strength = pitch.strength;
  });
  let voiced = speech.filter((frame) => frame.voiced);
  if (voiced.length) {
    // Drop frames more than an octave from the median. These are tracking errors.
    const middle = median(voiced.map((frame) => frame.hz));
    voiced.forEach((frame) => { frame.voiced = frame.hz > middle / 2 && frame.hz < middle * 2; });
    voiced = voiced.filter((frame) => frame.voiced);
  }

  // Silences between the first and last speech.
  const longestAllowed = PAUSE_SECONDS * SAMPLE_RATE;
  let pauses = 0;
  let longestPause = 0;
  speech.forEach((frame, i) => {
    if (!i) return;
    const gap = frame.start - speech[i - 1].start - STEP;
    if (gap >= longestAllowed) pauses += 1;
    longestPause = Math.max(longestPause, gap / SAMPLE_RATE);
  });

  const loudness = speech.map((frame) => frame.db);
  const result = {
    voice_loudness_db: round(mean(loudness), 1),
    voice_loudness_sd_db: round(spread(loudness), 1),
    voice_speech_pct: round(100 * speech.length / frames.length, 1),
    voice_pauses: pauses,
    voice_longest_pause_s: round(longestPause, 1),
    voice_first_response_s: round(speech[0].start / SAMPLE_RATE, 1)
  };
  if (voiced.length < 20) return result;  // too little voiced sound to measure pitch

  const pitch = voiced.map((frame) => frame.hz);
  const middle = median(pitch);
  // Neighbors are frames directly after one another, both voiced.
  const neighbors = voiced.slice(1).map((frame, i) => [voiced[i], frame]).filter(([a, b]) => b.start - a.start === STEP);
  return Object.assign(result, {
    voice_pitch_hz: round(middle, 1),
    voice_pitch_sd_semitones: round(spread(pitch.map((hz) => 12 * Math.log2(hz / middle))), 2),
    voice_pitch_change_pct: round(100 * mean(neighbors.map(([a, b]) => Math.abs(a.hz - b.hz) / ((a.hz + b.hz) / 2))), 2),
    voice_loudness_change_db: round(mean(neighbors.map(([a, b]) => Math.abs(a.db - b.db))), 2),
    voice_hnr_db: round(mean(voiced.map((frame) => 10 * Math.log10(frame.strength / (1 - frame.strength)))), 1)
  });
}
