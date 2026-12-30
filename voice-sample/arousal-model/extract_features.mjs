/* ==========================================================================
   Voice arousal, step 1: measure every public recording
   ==========================================================================
   Uses the website's own assets/vocal.js, so training and use match exactly.

   Input   folder of CREMA-D WAV files (AudioWAV)
   Output  features.csv, one row for each clip. Blank means not measurable
   Usage   node extract_features.mjs path/to/AudioWAV features.csv
   Time    about 6 to 12 minutes for all 7,442 clips
   ========================================================================== */
import fs from "node:fs";
import path from "node:path";
import { measureVoice } from "../../assets/vocal.js";
import { readWav } from "./read_wav.mjs";

const [folder, output] = process.argv.slice(2);
if (!output) { console.error("Usage: node extract_features.mjs AudioWAV features.csv"); process.exit(1); }

const COLUMNS = ["voice_loudness_db", "voice_loudness_sd_db", "voice_pitch_hz", "voice_pitch_sd_semitones",
  "voice_pitch_change_pct", "voice_loudness_change_db", "voice_brightness_db", "voice_hnr_db"];

const rows = [["file", ...COLUMNS].join(",")];
for (const name of fs.readdirSync(folder).filter((file) => file.endsWith(".wav")).sort()) {
  const audio = readWav(path.join(folder, name));
  if (!audio) { console.error("Skipped, not usable: " + name); continue; }
  const measures = measureVoice(audio);
  rows.push([name, ...COLUMNS.map((column) => measures[column] ?? "")].join(","));
}
fs.writeFileSync(output, rows.join("\n") + "\n");
console.log(rows.length - 1 + " clips written to " + output);
