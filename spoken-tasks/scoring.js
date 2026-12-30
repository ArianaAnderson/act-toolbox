/* ==========================================================================
   Spoken tasks: scoring rules
   ==========================================================================
   Pure rules with no page code, so they can be checked on their own.
     sequence(said, expected)      words said in a known order
     colors(text), counting(text)  turn a transcript into items for sequence()
     story(text, units, choices)   ideas recalled from a story
     fluency(text, choices)        different words said
   ========================================================================== */

const SpokenScoring = (function () {
  "use strict";

  // Lower case, with straight apostrophes
  const clean = (text) => text.toLowerCase().replace(/[\u2018\u2019]/g, "'");
  // The separate words in some text
  const words = (text) => clean(text).match(/[a-z0-9]+(?:'[a-z]+)?/g) || [];

  /* ---- Items said in a known order ---------------------------------------- */

  // Compares what was said with what should have been said, keeping the order.
  // Uses the longest common subsequence: the most expected items that can be
  // found in order. One missed or extra word does not spoil the ones after it.
  // Returns { correct, errors, reached }.
  //   errors   items said that do not fit, or items skipped before the last
  //            correct one, whichever is larger. A swap is one error, not two.
  //   reached  how far through the expected list the last correct item was
  function sequence(said, expected) {
    const rows = said.length;
    const columns = expected.length;
    const table = Array.from({ length: rows + 1 }, () => new Uint16Array(columns + 1));
    for (let i = 1; i <= rows; i += 1) {
      for (let j = 1; j <= columns; j += 1) {
        table[i][j] = said[i - 1] === expected[j - 1] ? table[i - 1][j - 1] + 1 : Math.max(table[i - 1][j], table[i][j - 1]);
      }
    }
    const correct = table[rows][columns];
    // The earliest place in the list by which every correct item was found.
    let reached = columns;
    while (reached > 0 && table[rows][reached - 1] === correct) reached -= 1;
    return { correct: correct, errors: Math.max(rows, reached) - correct, reached: reached };
  }

  /* ---- Color and Word: color names ----------------------------------------- */

  // Spellings the speech model may use for a color word.
  const COLOR_SOUNDS = { read: "red", reed: "red", reds: "red", blew: "blue", blues: "blue", greene: "green", greens: "green" };
  // Only the color names, in the order said
  const colors = (text) => words(text).map((word) => COLOR_SOUNDS[word] || word).filter((word) => ["red", "blue", "green"].includes(word));

  /* ---- Oral Trail Making: numbers and letters ------------------------------ */

  const NUMBER_WORDS = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
  // Words that sound like a number or the name of a letter.
  const SPOKEN_SOUNDS = { won: "1", to: "2", too: "2", for: "4", ate: "8", an: "a", ay: "a", hey: "a", be: "b", bee: "b", see: "c", sea: "c", dee: "d", ee: "e", eff: "f", gee: "g", aitch: "h", eye: "i", jay: "j", kay: "k", okay: "k", ok: "k", el: "l", ell: "l" };

  // "1A, two, B" becomes ["1", "a", "2", "b"]. Digits that ran together, such
  // as "123", are separated by following the count.
  function counting(text) {
    const found = [];
    let last = 0;  // last number heard
    // Add a number, and remember it to separate digits that ran together
    const add = (number) => { found.push(String(number)); last = number; };
    const joined = clean(text).replace(/twenty[\s-]+(one|two|three|four|five)\b/g, (all, unit) => String(20 + NUMBER_WORDS.indexOf(unit)));
    (joined.match(/\d+|[a-z]+/g) || []).forEach((piece) => {
      if (/^\d+$/.test(piece)) {
        let rest = piece;
        while (Number(rest) > 25) {
          const next = String(last + 1);
          const size = rest.startsWith(next) ? next.length : 1;
          add(Number(rest.slice(0, size)));
          rest = rest.slice(size);
        }
        if (rest) add(Number(rest));
      } else if (NUMBER_WORDS.includes(piece)) {
        add(NUMBER_WORDS.indexOf(piece));
      } else {
        const item = SPOKEN_SOUNDS[piece] || piece;
        if (/^\d$/.test(item)) add(Number(item));
        else if (/^[a-m]$/.test(item)) found.push(item);
      }
    });
    return found;
  }

  /* ---- Story Recall -------------------------------------------------------- */

  // units: [name, pattern]. Each idea counts once, in any order. Staff can
  // count or uncount an idea by choosing it on the review screen.
  function story(text, units, choices) {
    const said = clean(text);
    const list = units.map(([name, pattern], position) => {
      const choice = choices && choices.get(position);
      return { text: name, counted: choice === undefined ? pattern.test(said) : choice, reason: "" };
    });
    return { score: list.filter((item) => item.counted).length, words: list };
  }

  /* ---- Action Fluency ------------------------------------------------------- */

  // Ordinary talk that is not an attempt at an answer.
  const TALK = new Set("a ah all also an and are at can do for i i'm in is it like my now of oh ok okay on or people so some something that the them then there things to uh um you your".split(" "));

  // Shared form of a word, so that "running" and "runs" both match "run". An
  // ending is only removed if a vowel is left, which protects "sing" and "bed".
  // Irregular forms such as "went" are not matched to "go".
  function root(word) {
    // Remove an ending, unless what is left has no vowel
    const trim = (text, ending) => { const rest = text.replace(ending, ""); return /[aeiouy]/.test(rest) ? rest : text; };
    let base = word.replace(/([^aeiou])(ies|ied)$/, "$1y").replace(/(sh|ch|ss|x)es$/, "$1");
    if (!/eed$/.test(base)) base = trim(base, /(ing|ed)$/);  // keep "need" and "feed"
    base = base.replace(/([^su])s$/, "$1").replace(/([bdgmnprt])\1$/, "$1");
    return trim(base, /e$/);
  }

  // Counts different words. It cannot tell whether a word is an action, so
  // staff check that part.
  function fluency(text, choices) {
    const used = new Set();
    const list = [];
    let repeats = 0;
    words(text).forEach((word) => {
      if (TALK.has(word)) return;
      const base = root(word);
      const repeated = used.has(base);
      if (repeated) repeats += 1;
      const choice = choices && choices.get(list.length);
      const counted = choice === undefined ? !repeated : choice;
      if (counted) used.add(base);
      list.push({ text: word, counted: counted, reason: counted ? "" : repeated ? "repeat" : "not counted" });
    });
    return { score: list.filter((item) => item.counted).length, words: list, repeats: repeats };
  }

  return { words, sequence, colors, counting, story, fluency };
})();
