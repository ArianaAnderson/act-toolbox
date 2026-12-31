/* ==========================================================================
   Emotion in the words: what a person talks about, not how they sound
   ==========================================================================
   Used by transcriber.js for the Voice Sample. ACT's own language model reads
   the transcript in short passages and shares 100% among seven emotions. This
   file cuts the transcript into passages and averages the results.

     cutPassages(text)              transcript to passages of whole sentences
     toShares(scores)               the model's answer to { emotion: share }
     averageShares(passages)        passages to one result; longer ones count more

   Model, accuracy, and limits: voice-sample/word-emotion/README.md
   If the rules here change, change cut() in word-emotion/compare_words.py to
   match, and test again.
   ========================================================================== */

const EMOTIONS = ["anger", "disgust", "fear", "happiness", "sadness", "surprise", "neutral"];

const MIN_WORDS = 5;      // with fewer words in all, there is no result
const MAX_WORDS = 80;     // most words read at once. Neighboring sentences are
                          // read together, because each helps explain the next

// The words in some text
const wordsIn = (text) => text.split(/\s+/).filter((word) => /[A-Za-z0-9]/.test(word));

// Joins whole sentences until a passage would pass MAX_WORDS. A sentence longer
// than that, which can happen in speech, is cut. Notes the speech model adds,
// such as [BLANK_AUDIO] or (coughs), are removed.
export function cutPassages(text) {
  const spoken = text.replace(/\[[^\]]*\]|\([^)]*\)/g, " ");
  if (wordsIn(spoken).length < MIN_WORDS) return [];
  const passages = [];
  spoken.trim().split(/(?<=[.?!])\s+/).forEach((sentence) => {
    const words = sentence.split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length; i += MAX_WORDS) {
      const part = words.slice(i, i + MAX_WORDS);
      const last = passages[passages.length - 1];
      if (last && last.length + part.length <= MAX_WORDS) last.push(...part);
      else passages.push(part);
    }
  });
  return passages.map((words) => words.join(" ")).filter((passage) => wordsIn(passage).length);
}

// scores is [{ label, score }] from the model. The scores already add to 1.
export function toShares(scores) {
  const found = Object.fromEntries(scores.map(({ label, score }) => [label, score]));
  return Object.fromEntries(EMOTIONS.map((emotion) => [emotion, found[emotion] || 0]));
}

// passages is [{ text, shares }]. Each counts by its number of words.
export function averageShares(passages) {
  const total = passages.reduce((sum, { text }) => sum + wordsIn(text).length, 0);
  return Object.fromEntries(EMOTIONS.map((emotion) =>
    [emotion, passages.reduce((sum, { text, shares }) => sum + shares[emotion] * wordsIn(text).length, 0) / total]));
}
