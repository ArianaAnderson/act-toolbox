/* ==========================================================================
   Emotion in the words: what a person talks about, not how they sound
   ==========================================================================
   Used by transcriber.js for the Voice Sample. A public language model reads
   the transcript one sentence at a time and gives a score from 0 to 1 for each
   of 28 feelings. This file joins those into seven emotions and averages them.

     splitSentences(text)            transcript to sentences
     addUp(scores)                   28 scores to 7 shares that add to 1
     averageShares(sentences)        sentences to one result; longer ones count more

   Model, accuracy, and limits: voice-sample/word-emotion/README.md
   If the rules here change, change word-emotion/test_word_emotion.py to match,
   and test again.
   ========================================================================== */

// Which of the model's feelings belong to each emotion. This is the grouping
// published with the model's training data (GoEmotions, Google Research).
export const GROUPS = {
  anger: ["anger", "annoyance", "disapproval"],
  disgust: ["disgust"],
  fear: ["fear", "nervousness"],
  happiness: ["joy", "amusement", "approval", "excitement", "gratitude", "love", "optimism", "relief", "pride", "admiration", "desire", "caring"],
  sadness: ["sadness", "disappointment", "embarrassment", "grief", "remorse"],
  surprise: ["surprise", "realization", "confusion", "curiosity"],
  neutral: ["neutral"]
};

const MIN_WORDS = 5;            // with fewer words in all, there is no result
const MAX_SENTENCE_WORDS = 40;  // speech can run on without a full stop

// The words in some text
const wordsIn = (text) => text.split(/\s+/).filter((word) => /[A-Za-z0-9]/.test(word));

// Cuts a transcript after each . ? or !, and cuts very long sentences again.
// Notes the speech model adds, such as [BLANK_AUDIO] or (coughs), are removed.
export function splitSentences(text) {
  const spoken = text.replace(/\[[^\]]*\]|\([^)]*\)/g, " ");
  if (wordsIn(spoken).length < MIN_WORDS) return [];
  return spoken.split(/(?<=[.?!])\s+/).flatMap((sentence) => {
    const words = sentence.split(/\s+/).filter(Boolean);
    const pieces = [];
    for (let i = 0; i < words.length; i += MAX_SENTENCE_WORDS) pieces.push(words.slice(i, i + MAX_SENTENCE_WORDS).join(" "));
    return pieces;
  }).filter((sentence) => wordsIn(sentence).length);
}

// scores is [{ label, score }] from the model. Adds the feelings in each
// emotion, then scales the seven so they add to 1.
export function addUp(scores) {
  const found = Object.fromEntries(scores.map(({ label, score }) => [label, score]));
  const sums = Object.entries(GROUPS).map(([emotion, names]) => [emotion, names.reduce((sum, name) => sum + (found[name] || 0), 0)]);
  const total = sums.reduce((sum, [, value]) => sum + value, 0) || 1;
  return Object.fromEntries(sums.map(([emotion, value]) => [emotion, value / total]));
}

// sentences is [{ text, shares }]. Each counts by its number of words.
export function averageShares(sentences) {
  const total = sentences.reduce((sum, { text }) => sum + wordsIn(text).length, 0);
  return Object.fromEntries(Object.keys(GROUPS).map((emotion) =>
    [emotion, sentences.reduce((sum, { text, shares }) => sum + shares[emotion] * wordsIn(text).length, 0) / total]));
}
