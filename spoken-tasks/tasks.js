/* ==========================================================================
   Spoken tasks: the tests
   ==========================================================================
   Each test has:
     name        shown on the page and stored as the test name
     lead, text  instructions on the first screen
     tip         optional extra line in the list of tips
     follows     optional name of the test that must come first
     next        optional line on the last screen
     connected   optional. true for ordinary speech, which adds voice arousal
     parts       [{ key, title, text, prompt, seconds, say, show, score }]
                   seconds  longest recording
                   say      words spoken by the browser just before recording
                   show     function (box) that puts items to read on the screen
                   score    function (item) for ../assets/review.js. Returns
                            { summary, words } and numbers used by finish()
     finish(results, info) returns { score, max, text, note, details }
                   results  scored parts by key, each with its recording seconds
                   details  extra columns, explained in docs/DATA_DICTIONARY.md

   WHERE THE TESTS COME FROM
     Oral Trail Making  Count to 25, then switch between numbers and letters.
                        Based on Ricker and Axelrod 1994, described in
                        https://pmc.ncbi.nlm.nih.gov/articles/PMC2858599/
                        Difference: nobody corrects mistakes during the test.
     Color and Word     Original items using the Stroop method. This is NOT the
                        published Golden form, so its norms do not apply.
     Story Recall       Original story written for this website. No norms.
     Action Fluency     Name things people do, for one minute.
     Reading Aloud      Aesop, "The North Wind & the Sun", Library of Congress:
                        https://read.gov/aesop/143.html
     Hearing Check      Original words. A check of sound and microphone, not a
                        medical hearing test.
   ========================================================================== */

const SPOKEN_TASKS = (function () {
  "use strict";

  const S = SpokenScoring;
  // Shortcut for a new page element with its details filled in
  const make = (tag, details) => Object.assign(document.createElement(tag), details || {});
  // Whole percent, or 0 if there is nothing to divide by
  const percent = (part, whole) => (whole ? Math.round(100 * part / whole) : 0);
  // "1 error" or "2 errors"
  const errorText = (count) => count + (count === 1 ? " error" : " errors");
  // Names of the words or ideas that earned a point
  const listCounted = (result) => result.words.filter((word) => word.counted).map((word) => word.text).join(", ");

  /* ---- Oral Trail Making --------------------------------------------------- */

  // Part A: "1" to "25". Part B: 1, a, 2, b, and so on, ending at 13.
  const COUNT = Array.from({ length: 25 }, (_, i) => String(i + 1));
  const SWITCH = COUNT.slice(0, 13).flatMap((number, i) => (i < 12 ? [number, "abcdefghijkl"[i]] : [number]));

  // Scores a part against the order it should be said in
  const scoreCounting = (expected) => (item) => {
    const result = S.sequence(S.counting(item.transcript), expected);
    return Object.assign(result, { summary: result.correct + " of 25 in order, " + errorText(result.errors) });
  };

  const oralTrails = {
    name: "Oral Trail Making",
    lead: "Count out loud as quickly as you can, in two different ways.",
    text: "There are two short parts. When you reach the end of each one, press the button right away. The time counts.",
    parts: [
      { key: "A", title: "Count from 1 to 25", text: "Count from 1 to 25 as quickly as you can: 1, 2, 3, and so on. Press \u201cI am finished\u201d as soon as you say 25.", prompt: "Count from 1 to 25", seconds: 100, score: scoreCounting(COUNT) },
      { key: "B", title: "Switch between numbers and letters", text: "Now count again, but switch between numbers and letters: 1, A, 2, B, 3, C, and so on. Stop when you reach the number 13. Then press \u201cI am finished\u201d right away. If you lose your place, keep going from where you think you were.", prompt: "Switch between numbers and letters, up to 13", seconds: 300, score: scoreCounting(SWITCH) }
    ],
    finish: ({ A, B }) => ({
      score: B.seconds, text: "Seconds for part B. Part A took " + A.seconds + " seconds.",
      note: "A lower time is better. The time runs until the button is pressed. Mistakes were not corrected during the test, so published norms may not apply.",
      details: {
        trails_a_seconds: A.seconds, trails_a_correct: A.correct, trails_a_errors: A.errors,
        trails_b_seconds: B.seconds, trails_b_correct: B.correct, trails_b_errors: B.errors,
        trails_b_minus_a: Number((B.seconds - A.seconds).toFixed(1))
      }
    })
  };

  /* ---- Color and Word (Stroop method) -------------------------------------- */

  // The three colors, and how many items each part shows
  const COLORS = ["red", "blue", "green"];
  const ITEMS = 100;

  // A fixed order that looks random, the same for everyone. No color appears
  // twice in a row, so a missed item can be noticed.
  function colorOrder(seed) {
    let state = seed;
    const order = [];
    while (order.length < ITEMS) {
      state = (state * 48271) % 2147483647;
      const color = COLORS[state % 3];
      if (color !== order[order.length - 1]) order.push(color);
    }
    return order;
  }
  const WORD_ORDER = colorOrder(11);
  const PATCH_ORDER = colorOrder(29);
  const INK_ORDER = colorOrder(47);
  // Each word is one of the two colors that do not match its ink.
  const INK_WORDS = INK_ORDER.map((ink, i) => COLORS.filter((color) => color !== ink)[WORD_ORDER[i] === "red" || (WORD_ORDER[i] === "blue" && i % 2) ? 0 : 1]);

  // Fills the grid. label and ink are functions of the position.
  const colorGrid = (label, ink) => (box) => {
    const grid = make("div", { className: "color-grid" });
    for (let i = 0; i < ITEMS; i += 1) grid.append(make("span", { textContent: label(i), className: "ink-" + ink(i) }));
    box.append(grid);
  };
  // Anyone who reaches the end starts again at the top.
  const scoreColors = (order) => (item) => {
    const result = S.sequence(S.colors(item.transcript), order.concat(order));
    return Object.assign(result, { summary: result.correct + " correct, " + errorText(result.errors) });
  };

  const stroop = {
    name: "Color and Word",
    lead: "Read words and name colors as quickly as you can. Three parts, 45 seconds each.",
    text: "Go across each row, from left to right. If you make a mistake, say the right answer and keep going. If you reach the end, start again at the top.",
    tip: "This test needs color vision. Tell the study team if you have trouble telling red, green, and blue apart.",
    parts: [
      { key: "words", title: "Read the words", text: "Read the words out loud as quickly as you can.", prompt: "Read the words", seconds: 45, show: colorGrid((i) => WORD_ORDER[i], () => "black"), score: scoreColors(WORD_ORDER) },
      { key: "colors", title: "Name the colors", text: "Say the color of each set of marks as quickly as you can.", prompt: "Name the colors", seconds: 45, show: colorGrid(() => "XXXX", (i) => PATCH_ORDER[i]), score: scoreColors(PATCH_ORDER) },
      { key: "ink", title: "Name the ink color", text: "Each word is printed in a color that does not match it. Say the color of the ink. Do not read the word.", prompt: "Name the ink color, not the word", seconds: 45, show: colorGrid((i) => INK_WORDS[i], (i) => INK_ORDER[i]), score: scoreColors(INK_ORDER) }
    ],
    finish: ({ words, colors, ink }) => ({
      score: ink.correct, text: "Ink colors named correctly. Words read: " + words.correct + ". Colors named: " + colors.correct + ".",
      note: "The speech model can drop or repeat words when someone speaks quickly. Check these transcripts against the recording. These are not the published items, so published norms do not apply.",
      details: {
        stroop_words: words.correct, stroop_words_errors: words.errors,
        stroop_colors: colors.correct, stroop_colors_errors: colors.errors,
        stroop_ink: ink.correct, stroop_ink_errors: ink.errors,
        stroop_ink_minus_colors: ink.correct - colors.correct
      }
    })
  };

  /* ---- Story Recall --------------------------------------------------------- */

  // Read aloud by the browser. If this changes, change IDEAS to match.
  const STORY = "Maria drove a bakery truck in the town of Ashford. On a rainy Tuesday morning, she stopped near a bridge, because a small brown dog was sitting in the road. It wore a blue collar, but it had no name tag. She gave it half of her cheese sandwich, and took it to the school across the street. A boy named Daniel ran outside. The dog was his, and it had been missing for three weeks. The next day, his grandmother sent Maria a basket of peaches.";

  // The 25 ideas that earn a point, with the wordings that count.
  const IDEAS = [
    ["Maria", /\bmar(ia|iah|ie|y)\b/], ["drove", /\b(driv\w*|drove|deliver\w*)\b/], ["bakery", /\b(bak\w+|bread)\b/],
    ["truck", /\b(truck|van)\b/], ["Ashford", /\bash\s?f[oe]rd\b/], ["rainy", /\brain\w*\b/], ["Tuesday", /\btuesday\b/],
    ["morning", /\bmorning\b/], ["bridge", /\bbridge\b/], ["small", /\b(small|little|tiny)\b/], ["brown", /\bbrown\b/],
    ["dog", /\b(dog|puppy|pup)\b/], ["blue", /\bblue\b/], ["collar", /\bcoll?[ae]r\b/],
    ["no tag", /\b(no|without|didn't|wasn't)\b[^.]{0,25}\b(tags?|identification|id)\b/], ["cheese", /\bcheese\b/],
    ["sandwich", /\bsandwich\b/], ["school", /\bschool\b/], ["boy", /\b(boy|kid|child)\b/], ["Daniel", /\bdan(iel|ny)?\b/],
    ["missing", /\b(missing|lost|gone|disappeared)\b/], ["three weeks", /\b(three|3) weeks\b/],
    ["grandmother", /\bgrand(mother|ma|mom)\b/], ["basket", /\bbasket\b/], ["peaches", /\bpeach(es)?\b/]
  ];
  // Counts the ideas in the words said, or as changed by staff
  const scoreStory = (item) => {
    const result = S.story(item.transcript, IDEAS, item.choices);
    return Object.assign(result, { summary: result.score + " of " + IDEAS.length + " ideas" });
  };
  const STORY_NOTE = "Choose an idea to count it or stop counting it. The story was written for this website and has no published norms.";

  const storyRecall = {
    name: "Story Recall",
    lead: "Hear a short story once, then tell it back.",
    text: "Listen carefully. When the story ends, say everything you can remember, using the same words if you can. Tell as much as you can, even if you are not sure.",
    tip: "Turn up your sound. The story plays only once.",
    next: "There is a second part after a wait. Please do not write the story down. Study staff should keep the section below closed until then.",
    parts: [{ key: "now", title: "Listen to the story", text: "Press Start when you are ready to listen.", prompt: "Tell me everything you remember", seconds: 120, say: STORY, score: scoreStory }],
    finish: ({ now }) => ({ score: now.score, max: IDEAS.length, text: "Ideas recalled right away, out of " + IDEAS.length + ".", note: STORY_NOTE, details: { ideas_recalled: listCounted(now) } })
  };

  const storyLater = {
    name: "Story Recall, later",
    lead: "Tell the story you heard earlier.",
    text: "Earlier you heard a short story. Say everything you can remember about it. It will not be played again.",
    follows: "Story Recall",
    parts: [{ key: "later", title: "Tell the story again", text: "Press Start, then say everything you remember.", prompt: "Tell me everything you remember", seconds: 120, score: scoreStory }],
    finish: ({ later }, { first, minutes }) => {
      // Blank if the first score is not ready or was 0.
      const kept = first.score ? percent(later.score, first.score) : "";
      return {
        score: later.score, max: IDEAS.length,
        text: "Ideas recalled after " + minutes + " minutes, out of " + IDEAS.length + "." + (kept === "" ? "" : " That is " + kept + "% of the first recall."),
        note: STORY_NOTE,
        details: { ideas_recalled: listCounted(later), delay_minutes: minutes, retention_pct: kept, first_record_id: first.record_id }
      };
    }
  };

  /* ---- Action Fluency -------------------------------------------------------- */

  const actionFluency = {
    name: "Action Fluency",
    lead: "Say as many things as you can that people do, for one minute.",
    text: "Say one word for each action, such as \u201ceat\u201d or \u201csmell.\u201d Do not say the same word with a different ending, such as \u201ceat\u201d and \u201ceating.\u201d",
    parts: [{
      key: "actions", title: "Things people do", text: "Take a breath. The minute begins after a 3-second countdown.", prompt: "Say things people do", seconds: 60,
      score: (item) => {
        const result = S.fluency(item.transcript, item.choices);
        return Object.assign(result, { summary: result.score + (result.score === 1 ? " word" : " words") + " counted" });
      }
    }],
    finish: ({ actions }) => ({
      score: actions.score, text: "Different words in one minute.",
      note: "The website cannot tell whether a word is an action. Listen, and choose any word that is not an action to stop counting it.",
      details: { repeats: actions.repeats, words_counted: listCounted(actions) }
    })
  };

  /* ---- Reading Aloud ---------------------------------------------------------- */

  const PASSAGE = [
    "The North Wind and the Sun had a quarrel about which of them was the stronger. While they were disputing with much heat and bluster, a Traveler passed along the road wrapped in a cloak.",
    "\u201cLet us agree,\u201d said the Sun, \u201cthat he is the stronger who can strip that Traveler of his cloak.\u201d",
    "\u201cVery well,\u201d growled the North Wind, and at once sent a cold, howling blast against the Traveler.",
    "With the first gust of wind the ends of the cloak whipped about the Traveler\u2019s body. But he immediately wrapped it closely around him, and the harder the Wind blew, the tighter he held it to him. The North Wind tore angrily at the cloak, but all his efforts were in vain."
  ];
  const PASSAGE_WORDS = S.words(PASSAGE.join(" "));

  const reading = {
    name: "Reading Aloud",
    connected: true,
    lead: "Read a short passage out loud in your normal voice.",
    text: "Read at your usual speed. If you make a mistake, keep going. Everyone reads the same words, so voices can be compared fairly.",
    parts: [{
      key: "passage", title: "Read the passage", text: "The passage appears after a 3-second countdown. Press \u201cI am finished\u201d when you reach the end.", prompt: "Read this out loud", seconds: 120,
      show: (box) => {
        const text = make("div", { className: "passage" });
        PASSAGE.forEach((line) => text.append(make("p", { textContent: line })));
        box.append(text);
      },
      score: (item) => {
        const result = S.sequence(S.words(item.transcript), PASSAGE_WORDS);
        return Object.assign(result, { summary: result.correct + " of " + PASSAGE_WORDS.length + " words matched" });
      }
    }],
    finish: ({ passage }) => ({
      score: percent(passage.correct, PASSAGE_WORDS.length), max: 100, text: "Percent of the passage matched. Reading time: " + passage.seconds + " seconds.",
      note: "The main use is comparing voice measures, which are in the session record. A low match can come from the speech model, not only the reader.",
      details: { reading_seconds: passage.seconds, words_per_minute: passage.seconds ? Math.round(passage.correct * 60 / passage.seconds) : "" }
    })
  };

  /* ---- Hearing Check ------------------------------------------------------------ */

  const PAIRS = [["garden", "seven"], ["paper", "window"], ["yellow", "chicken"], ["table", "music"]];

  const hearing = {
    name: "Hearing Check",
    lead: "Repeat a few words. This checks your sound and microphone before other tests.",
    text: "You will hear two words. Repeat them out loud when the voice stops. There are four turns.",
    tip: "Set your sound to a comfortable level first.",
    parts: PAIRS.map((pair, i) => ({
      key: "turn" + (i + 1), title: "Listen and repeat", text: "Press Start, listen to two words, then repeat them.", prompt: "Repeat the two words", seconds: 7, say: pair.join(". ") + ".",
      score: (item) => {
        const said = S.words(item.transcript).map((word) => (word === "7" ? "seven" : word));
        const correct = pair.filter((word) => said.includes(word)).length;
        return { correct: correct, summary: correct + " of 2 words. Played: " + pair.join(", ") };
      }
    })),
    finish: (results) => ({
      score: Object.values(results).reduce((sum, result) => sum + result.correct, 0), max: 8,
      text: "Words repeated correctly, out of 8.",
      note: "If words were missed, check the volume, microphone, and room, then repeat this check before the memory tests. This is not a medical hearing test.",
      details: {}
    })
  };

  return {
    "hearing-check": hearing, "story-recall": storyRecall, "story-later": storyLater,
    "oral-trails": oralTrails, "stroop": stroop, "action-fluency": actionFluency, "reading": reading
  };
})();
