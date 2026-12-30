/* ==========================================================================
   Voice arousal, step 3: check longer speech
   ==========================================================================
   The model learned from clips of about 2 seconds, but ACT recordings last up
   to a minute. This joins each held-out actor's clips for one emotion into one
   long recording, then runs assets/arousal.js, exactly as the website does.

   Usage   node check_long_speech.mjs path/to/AudioWAV
   Output  adds "long_speech" to results.json
             auc                 how often a high-arousal recording scores above
                                 a low-arousal one, over all held-out actors
             auc_within_actor    the same, comparing each actor with themselves
             mean_by_emotion     average result, 0 to 100
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findArousal } from "../../assets/arousal.js";
import { readWav } from "./read_wav.mjs";

const folder = process.argv[2];
if (!folder) { console.error("Usage: node check_long_speech.mjs AudioWAV"); process.exit(1); }
const RESULTS = path.join(path.dirname(fileURLToPath(import.meta.url)), "results.json");
const results = JSON.parse(fs.readFileSync(RESULTS, "utf8"));
const HIGH = ["ANG", "FEA", "HAP"];
const LOW = ["NEU", "SAD"];
const files = fs.readdirSync(folder).sort();

// One long recording for each held-out actor and emotion
const recordings = [];
for (const actor of results.test_actor_ids) {
  for (const emotion of [...HIGH, ...LOW]) {
    const clips = files.filter((name) => name.startsWith(actor + "_") && name.split("_")[2] === emotion)
      .map((name) => readWav(path.join(folder, name))).filter(Boolean);
    const joined = new Float32Array(clips.reduce((sum, clip) => sum + clip.length, 0));
    let at = 0;
    clips.forEach((clip) => { joined.set(clip, at); at += clip.length; });
    recordings.push({ actor, emotion, seconds: joined.length / 16000, value: findArousal(joined) });
  }
}

// Share of high and low pairs in the right order. Ties count as half.
function auc(rows) {
  const high = rows.filter((row) => HIGH.includes(row.emotion));
  const low = rows.filter((row) => LOW.includes(row.emotion));
  let right = 0;
  high.forEach((h) => low.forEach((l) => { right += h.value > l.value ? 1 : h.value === l.value ? 0.5 : 0; }));
  return right / (high.length * low.length);
}
// Average
const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
const usable = recordings.filter((row) => row.value !== undefined);

results.long_speech = {
  recordings: usable.length,
  mean_seconds: Number(mean(usable.map((row) => row.seconds)).toFixed(1)),
  auc: Number(auc(usable).toFixed(3)),
  auc_within_actor: Number(mean(results.test_actor_ids.map((actor) => auc(usable.filter((row) => row.actor === actor)))).toFixed(3)),
  mean_by_emotion: Object.fromEntries([...HIGH, ...LOW].map((emotion) => [emotion, Number(mean(usable.filter((row) => row.emotion === emotion).map((row) => row.value)).toFixed(1))]))
};
fs.writeFileSync(RESULTS, JSON.stringify(results, null, 2) + "\n");
console.log(results.long_speech);
