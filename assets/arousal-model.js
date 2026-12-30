/* ==========================================================================
   Voice arousal model: the numbers
   ==========================================================================
   MADE BY voice-sample/arousal-model/train_arousal.py. Do not edit by hand.
   Used by arousal.js.

     features   voice measures from vocal.js, in this order.
                voice_pitch_semitones is semitones above 100 Hz
     mean, sd   used to put every measure on the same scale
     weight     how much each measure adds to the result
     intercept  the starting value

   Trained on CREMA-D (Cao and colleagues, 2014), Open Database License:
   https://github.com/CheyneyComputerScience/CREMA-D
   ========================================================================== */

export const AROUSAL_MODEL = {
  "version": "1.0",
  "features": [
    "voice_pitch_semitones",
    "voice_pitch_sd_semitones",
    "voice_pitch_change_pct",
    "voice_loudness_sd_db",
    "voice_loudness_change_db",
    "voice_hnr_db",
    "voice_brightness_db"
  ],
  "mean": [
    9.85223,
    3.29431,
    5.53667,
    4.45972,
    1.00861,
    6.60219,
    -15.27146
  ],
  "sd": [
    6.01346,
    1.21008,
    4.77003,
    1.37881,
    0.26643,
    2.03059,
    4.57048
  ],
  "weight": [
    0.37552,
    0.18911,
    -0.08697,
    0.77714,
    0.35114,
    0.14735,
    0.30498
  ],
  "intercept": 0.32431
};
