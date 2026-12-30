/* ==========================================================================
   Stroop scoring: which color was said for each word, and how soon
   ==========================================================================
   One recording runs through the whole test, and the page notes when each word
   appeared in it. Two questions are answered for every word:

     WHEN  The first moment of voice after the word appeared, found from how
           loud the recording is. This is what a "voice key" does in a lab.
     WHAT  The color, found by the speech model.

   An answer belongs to the word before it, until the next word appears. This
   rule, and the timing in stroop.js, follow Holmlund and others (2023), who
   scored spoken Stroop answers automatically:
   https://doi.org/10.3390/brainsci13030442
   They used 32 words, average times, and their own speech software. ACT uses
   64 words, middle times, and Whisper, so results are similar, not the same.

   No page elements are used here, so checks/stroop.mjs can test it directly.
   ========================================================================== */

const StroopScoring = (function () {
  "use strict";

  const SAMPLE_RATE = 16000;     // samples per second in the recording
  const FRAME = 160;             // 10 milliseconds, the smallest time step
  const LONGEST_PART = 28;       // seconds the speech model can hear at once
  const VOICE_MS = 60;           // sound must last this long, so a click is not an answer
  const TOO_FAST_MS = 200;       // too quick to be a real answer, so left out of times
  const COLORS = ["red", "green", "blue", "purple"];

  // Words the speech model writes when it hears a color said alone
  const SOUNDS_LIKE = { read: "red", reds: "red", greene: "green", greens: "green", blew: "blue", blues: "blue", purples: "purple" };

  // The middle value, which a few very slow answers do not pull upward
  function median(numbers) {
    if (!numbers.length) return "";
    const sorted = numbers.slice().sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return Math.round(sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2);
  }

  /* ---- When: the start of the voice ----------------------------------------- */

  // shown is the time each word appeared, in seconds from the start of the
  // recording. pace is the seconds from one word to the next. Returns the
  // milliseconds from each word to the first voice, or null if there was none.
  function findOnsets(audio, shown, pace) {
    // Loudness of every 10 milliseconds, in decibels
    const loudness = Array.from({ length: Math.floor(audio.length / FRAME) }, (_, i) => {
      let sum = 0;
      for (let k = i * FRAME; k < (i + 1) * FRAME; k += 1) sum += audio[k] * audio[k];
      return 10 * Math.log10(sum / FRAME + 1e-10);
    });
    const frames = shown.map((time) => {
      const start = Math.round(time * SAMPLE_RATE / FRAME);
      return loudness.slice(start, start + Math.round(pace * SAMPLE_RATE / FRAME));
    });
    // The room's own noise, and this person's usual loudness. Voice must be well
    // above the noise, so the level suits quiet and loud rooms and people.
    const noise = loudness.slice().sort((a, b) => a - b)[Math.floor(loudness.length * 0.2)];
    const peaks = frames.filter((part) => part.length).map((part) => Math.max(...part)).sort((a, b) => a - b);
    const voice = peaks[Math.floor(peaks.length / 2)];
    const level = Math.max(-60, noise + Math.max(10, (voice - noise) * 0.4));
    const steps = VOICE_MS / 10;
    return frames.map((part) => {
      // Skip the end of an answer to the word before
      let i = 0;
      while (i < part.length && part[i] > level) i += 1;
      for (; i < part.length - steps; i += 1) {
        // Most of the next 60 milliseconds must be voice
        if (part[i] > level && part.slice(i, i + steps).filter((value) => value > level).length >= steps - 1) return i * 10;
      }
      return null;
    });
  }

  /* ---- What: the color that was said ----------------------------------------- */

  // The colors in some words, in order
  const colorsIn = (text) => (text.toLowerCase().match(/[a-z]+/g) || []).map((word) => SOUNDS_LIKE[word] || word).filter((word) => COLORS.includes(word));

  // Finds the color said for each word. transcribe(audio) returns a promise of
  // { text, voice }. Listening to nine words at once is quick, and usually
  // gives one color for each answer. If the number of colors and answers
  // differ, that part is heard again one word at a time.
  // onPart(fraction) reports progress. Returns { colors, heard, voices }.
  async function findColors(audio, shown, pace, onsets, transcribe, onPart) {
    const perPart = Math.floor(LONGEST_PART / pace);
    const colors = shown.map(() => null);
    const heard = [];   // exactly what the speech model wrote
    const voices = [];  // voice measures of each part
    // The recording from one word until just before another
    const cut = (from, to) => audio.subarray(Math.round(shown[from] * SAMPLE_RATE), Math.round((shown[to - 1] + pace) * SAMPLE_RATE));
    for (let start = 0; start < shown.length; start += perPart) {
      const end = Math.min(shown.length, start + perPart);
      const answered = [];
      for (let i = start; i < end; i += 1) if (onsets[i] !== null) answered.push(i);
      onPart(start / shown.length);
      if (!answered.length) continue;
      const result = await transcribe(cut(start, end));
      const found = colorsIn(result.text);
      heard.push(result.text);
      if (result.voice) voices.push(result.voice);
      if (found.length === answered.length) {
        answered.forEach((word, i) => { colors[word] = found[i]; });
        continue;
      }
      for (const word of answered) {
        const again = (await transcribe(cut(word, word + 1))).text;
        heard.push("[" + (word + 1) + ": " + again + "]");
        colors[word] = colorsIn(again)[0] || "other";  // only the first answer counts
      }
    }
    return { colors: colors, heard: heard.join(" "), voices: voices };
  }

  /* ---- The score -------------------------------------------------------------- */

  // items is [{ word, ink, kind }], in the order shown. kind is "match",
  // "neutral", or "differ". answers is a color, "other", or null for each.
  // onsets is milliseconds for each. Returns the columns that are stored.
  function score(items, answers, onsets) {
    const all = items.map((item, i) => ({ ...item, said: answers[i], time: onsets[i], right: answers[i] === item.ink }));
    const timed = (item) => item.time !== null && item.time >= TOO_FAST_MS;
    const result = { score: Math.round(100 * all.filter((item) => item.right).length / all.length), score_max: 100 };
    ["match", "neutral", "differ"].forEach((kind) => {
      const right = all.filter((item) => item.kind === kind && item.right);
      result["stroop_" + kind + "_correct"] = right.length;
      result["stroop_" + kind + "_ms"] = median(right.filter(timed).map((item) => item.time));
    });
    // One time minus another. Blank if either is missing.
    const difference = (a, b) => (result[a] === "" || result[b] === "" ? "" : result[a] - result[b]);
    return Object.assign(result, {
      stroop_effect_ms: difference("stroop_differ_ms", "stroop_match_ms"),
      stroop_interference_ms: difference("stroop_differ_ms", "stroop_neutral_ms"),
      stroop_facilitation_ms: difference("stroop_neutral_ms", "stroop_match_ms"),
      // Mistakes where the person read the word instead of naming its ink
      stroop_read_word: all.filter((item) => item.kind === "differ" && item.said === item.word).length,
      no_answer: all.filter((item) => !item.said).length,
      too_fast: all.filter((item) => item.said && !timed(item)).length,
      // Each word, its ink, the answer, and the time
      trials: all.map((item) => item.word + "/" + item.ink + "=" + (item.said ? item.said + " " + (item.time === null ? "?" : item.time) : "none")).join("; ")
    });
  }

  return { COLORS, findOnsets, findColors, colorsIn, score };
})();
