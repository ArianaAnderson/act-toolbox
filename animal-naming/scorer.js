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
     2. Find names that need a size word ("great dane"), remove other size
        words, then find animals, longest names first (countAnimals).
     3. Count each animal once (removeOverlaps).
     4. Work out the subscales. They do not change the score.

   Used by recorder.js as: await ACTScorer.load(); ACTScorer.score(text)
   ========================================================================== */

const ACTScorer = (function () {
  "use strict";

  const LIST_FOLDER = "scoring/";

  // Category words, and the list that holds the members of each category.
  const CATEGORIES = [
    { key: "dogs", words: ["dog", "dogs"], file: "Doglist.csv" },
    { key: "birds", words: ["bird", "birds"], file: "BirdList2.csv" },
    { key: "horses", words: ["horse", "horses"], file: "HorseList.csv" },
    { key: "snakes", words: ["snake", "snakes"], file: "SnakeList2.csv" },
    { key: "fish", words: ["fish", "fishes"], file: "FishList.csv" }
  ];

  // Plurals that do not follow a spelling rule.
  const IRREGULAR_PLURALS = { mouse: "mice", goose: "geese", ox: "oxen" };

  let lists = null;     // filled by load(): { sizeWords, sizeNames, animals, members }
  let loading = null;   // the load in progress, so the files are read only once

  /* ---- Reading the word lists -------------------------------------------- */

  // Keep only letters, digits, and spaces, in lower case.
  const clean = (text) => text.replace(/[^A-Za-z0-9 ]+/g, "").toLowerCase();

  // One entry per line. Blank lines are skipped. The files have one column,
  // so commas and quotation marks can be removed with the other punctuation.
  // trim() removes stray spaces, so "moth " and "moth" are the same.
  function readList(text) {
    return text.split(/\r\n|\r|\n/).map((line) => clean(line).trim()).filter((line) => line !== "");
  }

  // Download one word list from scoring/.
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
      lists = { sizeWords, animals, sizeNames: findSizeNames(animals, sizeWords), members: members.map((list) => new Set(list.slice(1))) };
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

  // The ways a name can end when there is more than one. Most plurals are
  // already in the list; this covers the rest, such as "octopi".
  function forms(name) {
    const all = [name];
    // "Does" is nearly always the everyday word, not more than one doe.
    if (!name.endsWith("s") && name !== "doe") all.push(name + "s");
    if (/(s|x|z|ch|sh|o)$/.test(name)) all.push(name + "es");
    if (name.endsWith("y")) all.push(name.slice(0, -1) + "ies");
    if (name.endsWith("f")) all.push(name.slice(0, -1) + "ves");
    if (name.endsWith("us")) all.push(name.slice(0, -2) + "i");
    return all;
  }

  // Remove a name, as whole words. Returns the new text, or the same text if
  // it was not there. Extra spaces are left, so the words on each side cannot
  // join into another animal.
  function removeWhole(text, name) {
    let result = text;
    forms(name).forEach((form) => {
      if (result.includes(" " + form + " ")) result = result.replace(new RegExp(" " + form + "(?= )", "g"), " ");
    });
    return result;
  }

  // Names that need their size word, such as "great dane". Without it, nothing
  // left in the name is an animal. "Giant panda" is not one, because "panda"
  // is an animal, so "giant panda, panda" is still one animal.
  function findSizeNames(animals, sizeWords) {
    const isAnimal = new Set(animals);
    const isSize = new Set(sizeWords);
    return animals.filter((name) => {
      const words = name.split(" ");
      const rest = words.filter((word) => !isSize.has(word));
      if (rest.length === words.length) return false;
      for (let start = 0; start < rest.length; start += 1) {
        for (let end = start + 1; end <= rest.length; end += 1) {
          if (isAnimal.has(rest.slice(start, end).join(" "))) return false;
        }
      }
      return true;
    });
  }

  // Returns { found, times, rest }: the animals found, each listed once however
  // often it was said; how many times each was said; and the words left over.
  // Each animal is removed once found, so "tree frog" is not counted again as
  // "frog". Only whole words match, so "crowded" is not "crow".
  function countAnimals(text) {
    let remaining = " " + text + " ";
    const found = [];
    const times = {};
    // How many words are in some text
    const size = (words) => words.trim().split(/ +/).filter(Boolean).length;
    // If this animal was said, note it and remove it from the words left
    const find = (animal) => {
      const shorter = removeWhole(remaining, animal);
      if (shorter === remaining) return;
      found.push(animal);
      times[animal] = (size(remaining) - size(shorter)) / size(animal);
      remaining = shorter;
    };
    lists.sizeNames.forEach(find);
    lists.sizeWords.forEach((word) => {
      remaining = remaining.replace(new RegExp(" " + word + "(?= )", "g"), " ");
    });
    lists.animals.forEach(find);
    return { found: found, times: times, rest: remaining.trim().split(/ +/).filter(Boolean) };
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

  // Is this animal in the list for one category?
  function isMember(name, index) {
    return Array.from(lists.members[index]).some((member) => name === member || isPlural(member, name) || isPlural(name, member));
  }

  // Returns the names that count.
  function removeOverlaps(names) {
    // Rule 1: drop a plural when its singular was also said, and a name that
    // differs only in its spaces. "Blue jay, bluejay, bluejays" is one animal.
    const joined = (name) => name.replaceAll(" ", "");
    let kept = names.filter((name, index) => !names.some((other, otherIndex) =>
      isPlural(joined(other), joined(name)) || (otherIndex < index && joined(other) === joined(name))));

    // Rule 2: keep only the first poodle.
    const extraPoodles = kept.filter((name) =>
      name.split(" ").some((word) => word === "poodle" || word === "poodles")).slice(1);
    kept = kept.filter((name) => !extraPoodles.includes(name));

    // Rule 3: drop the category word when one of its members was named.
    CATEGORIES.forEach((category, index) => {
      if (!kept.some((name) => category.words.includes(name))) return;
      const memberNamed = kept.some((name) => !category.words.includes(name) && isMember(name, index));
      if (memberNamed) kept = kept.filter((name) => !category.words.includes(name));
    });
    return kept;
  }

  /* ---- Subscales ------------------------------------------------------------ */

  // The extra counts that Animals_11_28_22.py reports, and how many of the
  // animals that earned a point belong to each category. None of these change
  // the Animals Score. Meanings: docs/DATA_DICTIONARY.md
  function subscales(text, spoken, kept) {
    const said = text.split(" ").filter(Boolean);
    const isSize = new Set(lists.sizeWords);
    const result = {};
    let grouped = 0;
    CATEGORIES.forEach((category, index) => {
      // The category word counts too, if it earned the point: "fish"
      const count = kept.filter((name) => category.words.includes(name) || isMember(name, index)).length;
      result["animals_" + category.key] = count;
      grouped += count;
    });
    result.animals_other = kept.length - grouped;  // the category lists do not overlap
    // Did they stay with one kind the whole time, such as only dogs? Needs at
    // least two animals. "No" also covers animals outside the five categories.
    const only = CATEGORIES.find((category) => kept.length > 1 && result["animals_" + category.key] === kept.length);
    result.animals_one_kind = only ? only.key : "No";
    // 1 if both the category and a member were said: "dog, beagle"
    CATEGORIES.forEach((category, index) => {
      const both = spoken.found.some((name) => category.words.includes(name)) && spoken.found.some((name) => !category.words.includes(name) && isMember(name, index));
      result["overlap_" + category.key] = both ? 1 : 0;
    });
    const total = Object.values(spoken.times).reduce((sum, times) => sum + times, 0);
    result.animals_said = total;
    // An animal in both forms, such as "cat, cats"
    result.plural_overlaps = spoken.found.filter((name) => spoken.found.some((other) => isPlural(other, name))).length;
    // An animal said again with a new size word, such as "big dog, little dog",
    // is a set-loss error, not a plain repeat.
    const phrases = new Set(said.map((word, i) => (i > 0 && spoken.times[word] > 1 && isSize.has(said[i - 1]) ? said[i - 1] + " " + word : "")).filter(Boolean));
    result.animal_repeats = Math.max(0, total - spoken.found.length - phrases.size);
    result.animal_set_loss = total - spoken.found.length + result.plural_overlaps;
    const others = spoken.rest.filter((word) => word !== "s" && word !== "es");
    result.other_words = others.length;
    result.other_word_repeats = others.length - new Set(others).size;
    result.total_set_loss = result.animal_set_loss + result.other_words;
    result.total_repeats = result.animal_repeats + result.other_word_repeats;
    result.other_words_said = others.join(" ");
    return result;
  }

  /* ---- Everything together ------------------------------------------------ */

  // Returns the score, the animals in the order they were said, the names
  // removed as overlaps, the subscales, and the tidied transcript.
  function score(transcript) {
    const text = tidyTranscript(transcript);
    const spoken = countAnimals(text);
    const found = spoken.found;
    const kept = removeOverlaps(found);
    // Where a name first appears in what was said
    const position = (name) => (" " + text).indexOf(" " + name);
    // Sorts names into the order they were said
    const bySpokenOrder = (a, b) => position(a) - position(b);
    return {
      score: kept.length,
      counted: kept.slice().sort(bySpokenOrder),
      removed: found.filter((name) => !kept.includes(name)).sort(bySpokenOrder),
      subscales: subscales(text, spoken, kept),
      transcript: text
    };
  }

  return { load, score, tidyTranscript };
})();
