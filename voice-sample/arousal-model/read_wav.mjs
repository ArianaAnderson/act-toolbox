/* ==========================================================================
   Read a WAV file into the form vocal.js needs
   ==========================================================================
   Used by extract_features.mjs and check_long_speech.mjs. Accepts only 16-bit,
   one-channel audio at 16,000 samples per second, which is what CREMA-D has.
   Returns a Float32Array from -1 to 1, or null if the file is not usable.
   ========================================================================== */
import fs from "node:fs";

// path is the file to read.
export function readWav(path) {
  const file = fs.readFileSync(path);
  if (file.length < 44 || file.toString("ascii", 0, 4) !== "RIFF") return null;
  let good = false;
  // A WAV file is a list of sections: a 4-letter name, a length, then contents.
  for (let at = 12; at + 8 <= file.length;) {
    const name = file.toString("ascii", at, at + 4);
    const length = file.readUInt32LE(at + 4);
    const start = at + 8;
    if (name === "fmt ") good = file.readUInt16LE(start + 2) === 1 && file.readUInt32LE(start + 4) === 16000 && file.readUInt16LE(start + 14) === 16;
    if (name === "data") {
      if (!good) return null;
      const count = Math.floor(Math.min(length, file.length - start) / 2);
      return Float32Array.from({ length: count }, (_, i) => file.readInt16LE(start + i * 2) / 32768);
    }
    at = start + length + (length % 2);  // sections start on even positions
  }
  return null;
}
