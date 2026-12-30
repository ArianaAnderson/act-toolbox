/* ==========================================================================
   Word List Test: the words and the scoring rules
   ==========================================================================
   Lists A and B are the standard Rey Auditory Verbal Learning Test lists, as
   printed in the Look AHEAD study form from the U.S. National Institutes of
   Health:
   https://repository.niddk.nih.gov/media/studies/look-ahead/Forms/Look_AHEAD_Cognitive_Function/CF1_Rey%20Auditory%20Verbal%20Learning%20Test%20(AVLT).pdf

   NEW_WORDS were written for this website, for the yes or no part. They are NOT
   the published recognition words, so recognition scores cannot be compared
   with published norms.

   Rules: a list word counts once per trial, in any order. Singular or plural is
   correct. Other words are intrusions.
   ========================================================================== */

const WordList = (function () {
  "use strict";

  const LIST_A = ["drum", "curtain", "bell", "coffee", "school", "parent", "moon", "garden", "hat", "farmer", "nose", "turkey", "color", "house", "river"];
  const LIST_B = ["desk", "ranger", "bird", "shoe", "stove", "mountain", "glasses", "towel", "cloud", "boat", "lamb", "gun", "pencil", "church", "fish"];
  const NEW_WORDS = ["window", "ladder", "butter", "doctor", "forest", "pillow", "candle", "wagon", "soldier", "apple", "bridge", "jacket", "island", "teacher", "clock"];

  // Spellings the speech model may use for a list word that sounds the same.
  const SOUNDS_LIKE = { colour: "color", colours: "color", knows: "nose", belle: "bell", lam: "lamb", glass: "glasses", hats: "hat" };

  // Ordinary talk that is not an attempt at a list word, so not an intrusion.
  const TALK = new Set(("a ah all already an and any anything are as ask at be because blank but can can't cannot could did didn't do does don't done eh else er feel first for from get go going gone good got guess had have hear heard hm hmm i i'd i'll i'm i've if in is it it's just know last let let's like list maybe me mm more my next no not now of oh ok okay on one or other out over probably re really remember remembered right said same say saying second see so some something sorry still that that's the them then there these they think third this thank thanks to uh um uhh umm was we well were what what's where which will with word words would yeah yes you your").split(" "));

  // Plural to singular, for matching only.
  const single = (word) => word.replace(/(ch|sh)es$/, "$1").replace(/([^s])s$/, "$1");
  const matchIn = (list, word) => list.find((item) => item === word || single(item) === single(word));

  // Score one recall trial. Returns { score, recalled, repeats, intrusions,
  // otherList, words } where words marks each word for the review screen.
  function scoreRecall(transcript, listName, choices) {
    const target = listName === "B" ? LIST_B : LIST_A;
    const other = listName === "B" ? LIST_A : LIST_B;
    const spoken = transcript.toLowerCase().replace(/[\u2018\u2019]/g, "'").match(/[a-z]+(?:'[a-z]+)?/g) || [];
    const recalled = [];
    const words = [];
    let repeats = 0;
    const intrusions = [];
    const otherList = [];
    spoken.forEach((heard) => {
      const word = SOUNDS_LIKE[heard] || heard;
      const hit = matchIn(target, word);
      if (!hit && TALK.has(word)) return;
      let counted = Boolean(hit) && !recalled.includes(hit);
      let reason = "";
      if (hit && !counted) reason = "repeat";
      else if (!hit) reason = matchIn(other, word) ? "from the other list" : "not on the list";
      // Staff can count a word that the speech model misheard.
      const choice = choices && choices.get(words.length);
      if (choice !== undefined) { counted = choice; reason = choice ? "" : reason || "not counted"; }
      if (counted) recalled.push(hit || word);
      else if (reason === "repeat") repeats += 1;
      else if (reason === "from the other list") otherList.push(word);
      else if (reason === "not on the list") intrusions.push(word);
      words.push({ text: heard, counted: counted, reason: reason });
    });
    return { score: Math.min(recalled.length, target.length), recalled, repeats, intrusions, otherList, words };
  }

  return { LIST_A, LIST_B, NEW_WORDS, scoreRecall };
})();
