/* ==========================================================================
   Animal Naming Test: scoring rules, for the browser
   ==========================================================================
   Takes the words that were said and returns the Animals Score. This is the
   same method as countAnimals() and removeOverlaps() in
   ./scoring/Animals_11_28_22.py, and it reads the same word lists.

   DO NOT CHANGE THE SCORING RULES without Dr. Anderson's approval. If a rule
   changes in one of the two files, change it in the other. Editing a word
   list in ./scoring/ updates both.

   Order of work:
     1. Tidy the transcript (tidyTranscript).
     2. Remove size words, then find animals, longest names first (countAnimals).
     3. Count each animal once (removeOverlaps).

   Used by recorder.js as: await ACTScorer.load(); ACTScorer.score(text)
   ========================================================================== */

const ACTScorer = (function () {
  "use strict";

  const LIST_FOLDER = "scoring/";

  // Category words, and the list that holds the members of each category.
  const CATEGORIES = [
    { words: ["dog", "dogs"], file: "Doglist.csv" },
    { words: ["bird", "birds"], file: "BirdList2.csv" },
    { words: ["horse", "horses"], file: "HorseList.csv" },
    { words: ["snake", "snakes"], file: "SnakeList2.csv" },
    { words: ["fish", "fishes"], file: "FishList.csv" }
  ];

  // Plurals that do not follow a spelling rule.
  const IRREGULAR_PLURALS = { mouse: "mice", goose: "geese", ox: "oxen" };

  let lists = null;     // filled by load(): { sizeWords, animals, members }
  let loading = null;   // the load in progress, so the files are read only once

  /* ---- Reading the word lists -------------------------------------------- */

  // Keep only letters, digits, and spaces, in lower case.
  const clean = (text) => text.replace(/[^A-Za-z0-9 ]+/g, "").toLowerCase();

  // One entry per line. Blank lines are skipped. The files have one column,
  // so commas and quotation marks can be removed with the other punctuation.
  function readList(text) {
    return text.split(/\r\n|\r|\n/).filter((line) => line !== "").map(clean);
  }

  async function fetchList(name) {
    const response = await fetch(LIST_FOLDER + name);
    if (!response.ok) throw new Error("Word list not found: " + name);
    return readList(await response.text());
  }

  // Read all seven lists. If this fails, the next call tries again.
  function load() {
    loading = loading || (async () => {
      const [sizeWords, animals, ...members] = await Promise.all(
        ["SizeAdjectives.csv", "animals_Sorted.csv"]
          .concat(CATEGORIES.map((category) => category.file)).map(fetchList));
      // The category lists start with a heading, "Breed", which is not a member.
      lists = { sizeWords, animals, members: members.map((list) => new Set(list.slice(1).map((name) => name.trim()))) };
    })().catch((error) => { loading = null; throw error; });
    return loading;
  }

  /* ---- Step 1: tidy the transcript --------------------------------------- */

  // The scoring rules expect plain words with single spaces and no punctuation.
  // Hyphens become spaces ("blue-jay"), apostrophes are dropped ("zebra's"),
  // and notes such as [BLANK_AUDIO] or (music) are removed.
  function tidyTranscript(text) {
    return text.toLowerCase()
      .replace(/\[[^\]]*\]|\([^)]*\)/g, " ")
      .replace(/['\u2018\u2019]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  /* ---- Step 2: find the animals ------------------------------------------ */

  // Returns the animals found, each listed once however often it was said. Each animal is removed once found, so "tree frog" is
  // not counted again as "frog".
  function countAnimals(text) {
    let remaining = text.toLowerCase();
    lists.sizeWords.forEach((word) => { remaining = remaining.replaceAll(word, ""); });
    remaining = " " + remaining + " ";

    const found = [];
    lists.animals.forEach((animal) => {
      // Only the space before the name is required, as in the Python script.
      if (!remaining.includes(" " + animal)) return;
      found.push(animal);
      remaining = remaining.replaceAll(animal.trim(), "");
    });
    return found;
  }

  /* ---- Step 3: count each animal once ------------------------------------ */

  // Is the second word the plural of the first?
  function isPlural(one, many) {
    if (Object.hasOwn(IRREGULAR_PLURALS, one) && IRREGULAR_PLURALS[one] === many) return true;
    if (many === one + "s" || many === one + "es") return true;
    if (one.endsWith("y") && many === one.slice(0, -1) + "ies") return true;  // pony, ponies
    if (one.endsWith("f") && many === one.slice(0, -1) + "ves") return true;  // wolf, wolves
    if (one.endsWith("us") && many === one.slice(0, -2) + "i") return true;   // hippopotamus, hippopotami
    return false;
  }

  // Returns the names that count.
  function removeOverlaps(names) {
    // Rule 1: drop a plural when its singular was also said.
    let kept = names.filter((name) => !names.some((other) => isPlural(other, name)));

    // Rule 2: keep only the first poodle.
    const extraPoodles = kept.filter((name) =>
      name.split(" ").some((word) => word === "poodle" || word === "poodles")).slice(1);
    kept = kept.filter((name) => !extraPoodles.includes(name));

    // Rule 3: drop the category word when one of its members was named.
    CATEGORIES.forEach((category, index) => {
      if (!kept.some((name) => category.words.includes(name))) return;
      const members = Array.from(lists.members[index]);
      const memberNamed = kept.some((name) => !category.words.includes(name) &&
        members.some((member) => name === member || isPlural(member, name) || isPlural(name, member)));
      if (memberNamed) kept = kept.filter((name) => !category.words.includes(name));
    });
    return kept;
  }

  /* ---- Everything together ------------------------------------------------ */

  // Returns the score, the animals in the order they were said, the names
  // removed as overlaps, and the tidied transcript.
  function score(transcript) {
    const text = tidyTranscript(transcript);
    // trim() removes stray spaces in the word lists, so "moth " and "moths" match.
    const found = countAnimals(text).map((name) => name.trim());
    const kept = removeOverlaps(found);
    const position = (name) => (" " + text).indexOf(" " + name);
    const bySpokenOrder = (a, b) => position(a) - position(b);
    return {
      score: kept.length,
      counted: kept.slice().sort(bySpokenOrder),
      removed: found.filter((name) => !kept.includes(name)).sort(bySpokenOrder),
      transcript: text
    };
  }

  return { load, score, tidyTranscript };
})();
