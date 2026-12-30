/* ==========================================================================
   Rey Auditory Verbal Learning Test: the words and the scoring rules
   ==========================================================================
   There are two versions, so a repeat visit does not reuse the same words.

   VERSION 1  The standard Rey Auditory Verbal Learning Test lists, as printed
              in the Look AHEAD study form from the U.S. National Institutes of
              Health:
              https://repository.niddk.nih.gov/media/studies/look-ahead/Forms/Look_AHEAD_Cognitive_Function/CF1_Rey%20Auditory%20Verbal%20Learning%20Test%20(AVLT).pdf
   VERSION 2  The alternate lists by Geffen and colleagues (1994), as printed
              in "Form 7" of the review by Hawkins and colleagues (2004):
              https://pmc.ncbi.nlm.nih.gov/articles/PMC5488610/
              In 51 healthy adults, scores did not differ from version 1:
              https://pubmed.ncbi.nlm.nih.gov/14589623/

   newWords in both versions were written for this website, for the yes or no
   part. They are NOT the published recognition words, so recognition scores
   cannot be compared with published norms.

   Rules: a list word counts once per trial, in any order. Singular or plural is
   correct. Other words are intrusions.
   ========================================================================== */

const WordList = (function () {
  "use strict";

  // a = the list heard five times. b = the list heard once.
  // newWords = words on neither list, for the yes or no questions.
  // Each list has 15 words, and no word is used twice in a version.
  const VERSIONS = {
    1: {
      a: ["drum", "curtain", "bell", "coffee", "school", "parent", "moon", "garden", "hat", "farmer", "nose", "turkey", "color", "house", "river"],
      b: ["desk", "ranger", "bird", "shoe", "stove", "mountain", "glasses", "towel", "cloud", "boat", "lamb", "gun", "pencil", "church", "fish"],
      newWords: ["window", "ladder", "butter", "doctor", "forest", "pillow", "candle", "wagon", "soldier", "apple", "bridge", "jacket", "island", "teacher", "clock"]
    },
    2: {
      a: ["pipe", "wall", "alarm", "sugar", "student", "mother", "star", "painting", "bag", "wheat", "mouth", "chicken", "sound", "door", "stream"],
      b: ["bench", "officer", "cage", "sock", "fridge", "cliff", "bottle", "soap", "sky", "ship", "goat", "bullet", "paper", "chapel", "crab"],
      newWords: ["basket", "engine", "lemon", "nurse", "valley", "blanket", "hammer", "feather", "sailor", "carrot", "tunnel", "button", "harbor", "lawyer", "mirror"]
    }
  };

  // Odd visits use version 1 and even visits use version 2, so two visits in a
  // row never share words. Staff can choose the other one on the first screen.
  const versionForVisit = (visit) => (Number(visit) % 2 === 0 ? 2 : 1);

  // Spellings the speech model may use for a list word that sounds the same.
  const SOUNDS_LIKE = {
    // Version 1
    colour: "color", colours: "color", knows: "nose", belle: "bell", lam: "lamb", glass: "glasses", hats: "hat",
    // Version 2
    socks: "sock", sox: "sock", skies: "sky"
  };

  // Ordinary talk that is not an attempt at a list word, so not an intrusion.
  const TALK = new Set(("a ah all already an and any anything are as ask at be because blank but can can't cannot could did didn't do does don't done eh else er feel first for from get go going gone good got guess had have hear heard hm hmm i i'd i'll i'm i've if in is it it's just know last let let's like list maybe me mm more my next no not now of oh ok okay on one or other out over probably re really remember remembered right said same say saying second see so some something sorry still that that's the them then there these they think third this thank thanks to uh um uhh umm was we well were what what's where which will with word words would yeah yes you your").split(" "));

  // Plural to singular, for matching only: "churches" to "church".
  const single = (word) => word.replace(/(ch|sh)es$/, "$1").replace(/([^s])s$/, "$1");
  // The list word that matches a spoken word, or undefined.
  const matchIn = (list, word) => list.find((item) => item === word || single(item) === single(word));

  // Score one recall trial.
  //   transcript  the words said
  //   listName    "A" or "B", the list the person was asked for
  //   version     1 or 2
  //   choices     Map of word position to true or false, chosen by staff
  // Returns { score, recalled, repeats, intrusions, otherList, words } where
  // words marks each word for the review screen.
  function scoreRecall(transcript, listName, version, choices) {
    const lists = VERSIONS[version];
    const target = listName === "B" ? lists.b : lists.a;
    const other = listName === "B" ? lists.a : lists.b;
    // Lower case, straight apostrophes, then split into words.
    const spoken = transcript.toLowerCase().replace(/[\u2018\u2019]/g, "'").match(/[a-z]+(?:'[a-z]+)?/g) || [];
    const recalled = [];    // list words that earned a point
    const words = [];       // every attempt, in the order said
    let repeats = 0;
    const intrusions = [];  // words on neither list
    const otherList = [];   // words from the list not asked for
    spoken.forEach((heard) => {
      const word = SOUNDS_LIKE[heard] || heard;
      const hit = matchIn(target, word);
      if (!hit && TALK.has(word)) return;  // not an attempt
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

  return { VERSIONS, versionForVisit, scoreRecall };
})();
