/* ==========================================================================
   FAS (verbal fluency) scoring rules
   ==========================================================================
   Counts different words that begin with the letter. By the usual rules for
   this test, these do not count:
     - a word already said
     - the same word with a different ending, such as "eat" and "eating"
     - names of people and places
     - numbers
     - words that begin with another letter

   The lists below cannot hold every name. Small words such as "and" may be
   answers or hesitation. The page therefore shows every word with that letter,
   and staff can count or uncount any of them.
   ========================================================================== */

const FASScorer = (function () {
  "use strict";

  // Turns a list of words into a set, which is quick to search
  const set = (text) => new Set(text.split(" "));

  // Usually filler or joining words rather than answers.
  const HESITATIONS = set("a ah an and am so");
  const NUMBERS = set("four five fourteen fifteen forty fifty fourth fifth fortieth fiftieth six seven sixteen seventeen sixty seventy sixth seventh sixteenth seventeenth eight");
  // Names that are not also everyday words. "Frank" and "august" are left out.
  const NAMES = set("aaron abigail adam adrian afghanistan africa african alabama alaska albert alex alexander alexandra alice alicia allison amanda amazon amelia america american amsterdam amy ana andrea andrew andy angela angelina anna anne annie anthony antonio april argentina ariana arizona arkansas arthur asia asian ashley athens atlanta atlantic austin australia austria ava " +
    "facebook february felicia felix fernando fiji finland finnish fiona florence florida ford france frances francesca francis francisco fred frederick french friday " +
    "sahara sally salvador sam samantha samuel san sandra santa sara sarah saturday scotland scott scottish sean sebastian seattle september serbia seth shakespeare shannon sharon shawn sheila shirley siberia sicily simon singapore sofia sophia sophie spain spaniard spanish spencer stacy stanley stella stephanie stephen steve steven stockholm stuart sudan sue sunday susan sweden swedish switzerland sydney sylvia syria");
  // Words that only look like another word with an ending added.
  const NOT_ENDINGS = set("adder after auger fees feed fencer finger flier flower fodder folder founder sewer shower sings slaver sober summer super supper seeing sing sting string spring sling swing seed speed shed sled alas always as asses species series");

  // The form of a word with common endings removed, to spot repeats such as
  // "fry, fries, fried, frying".
  function root(word) {
    let base = word.replace(/'s?$/, "").replace(/'/g, "");
    if (/^ag(e|es|ed|eing|ing)$/.test(base)) return "age";  // too short for the rules below
    if (NOT_ENDINGS.has(base) || base.length < 4) return base;
    const before = base;
    base = base.replace(/(ies|ied)$/, "y");
    if (base === before) base = base.replace(/(ing|est|ed|er|es)$/, "");
    if (base === before && !/(ss|us|is)$/.test(base)) base = base.replace(/s$/, "");
    if (base.length < 2) return before;
    if (base !== before) base = base.replace(/([bdgmnprt])\1$/, "$1");  // "stopp" becomes "stop"
    return base.replace(/e$/, "");  // "fake" and "faking" match
  }

  // transcript: the words said. letter: "F", "A", or "S".
  // choices: Map of word position to true or false, chosen by staff.
  // Returns { score, words: [{ text, counted, reason }], repeats, otherWords }.
  function score(transcript, letter, choices) {
    const spoken = transcript.toLowerCase().replace(/[\u2018\u2019]/g, "'").match(/[a-z0-9]+(?:'[a-z]+)*/g) || [];
    const first = letter.toLowerCase();
    const used = new Map();  // root of each word counted so far -> the word
    const words = [];
    let otherWords = 0;
    let repeats = 0;
    spoken.forEach((word) => {
      if (word[0] !== first) { otherWords += 1; return; }
      if (word.length === 1 && first !== "a") return;  // the letter itself
      const base = root(word);
      let reason = "";
      if (HESITATIONS.has(word)) reason = "may be filler";
      else if (NUMBERS.has(word)) reason = "number";
      else if (NAMES.has(word.replace(/'s$/, ""))) reason = "name";
      else if (used.has(base)) {
        reason = used.get(base) === word ? "repeat" : "same as " + used.get(base);
        repeats += 1;
      }
      const choice = choices && choices.get(words.length);
      const counted = choice === undefined ? !reason : choice;
      if (counted && !used.has(base)) used.set(base, word);
      words.push({ text: word, counted: counted, reason: counted ? "" : reason || "not counted" });
    });
    return { score: words.filter((word) => word.counted).length, words, repeats, otherWords };
  }

  return { score };
})();
