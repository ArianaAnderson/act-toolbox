/* ==========================================================================
   Checks the Animal Naming score and its subscales on typed answers
   Run: node animals.mjs chromium      (or firefox, or webkit)
   ========================================================================== */

import { check, serveSite, openBrowser } from "./tools.mjs";

const site = await serveSite();
const browser = await openBrowser(site);
const page = await browser.newPage();
await browser.signIn(page);
await page.goto(site.url + "animal-naming/");

// Score some words with the page's own scoring rules
const score = (words) => page.evaluate(async (text) => { await ACTScorer.load(); return ACTScorer.score(text); }, words);

for (const [name, words, expected] of [
  ["only dogs", "collie husky dachshund", { score: 3, animals_dogs: 3, animals_other: 0, animals_one_kind: "dogs" }],
  ["several kinds", "poodle robin snake cat", { score: 4, animals_dogs: 1, animals_birds: 1, animals_snakes: 1, animals_other: 1, animals_one_kind: "No" }],
  ["dog and a breed is one point", "dog poodle", { score: 1, overlap_dogs: 1 }],
  ["dog and collies is one point", "dog collies", { score: 1, animals_dogs: 1 }],
  ["bird and birds is one point", "bird birds", { score: 1, plural_overlaps: 1 }],
  ["repeats", "cat cat cow", { score: 2, animals_said: 3, animal_repeats: 1 }],
  ["starfish and jellyfish are not fish", "starfish jellyfish", { score: 2, animals_fish: 0 }],
  ["nothing said", "", { score: 0, animals_one_kind: "No" }]
]) {
  const result = await score(words);
  const all = { score: result.score, ...result.subscales };
  check(name, Object.keys(expected).every((key) => all[key] === expected[key]), all);
}
await browser.finish();
