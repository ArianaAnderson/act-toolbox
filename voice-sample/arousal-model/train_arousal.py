#!/usr/bin/env python3
# ==========================================================================
# VOICE AROUSAL: TRAIN AND CHECK THE MODEL
# ==========================================================================
# Purpose: learn, from public recordings, how voice measures differ between
#          speech acted with high arousal (angry, afraid, happy) and low
#          arousal (neutral, sad). Disgust is left out because it is neither.
#
# Input  : features.csv, made by extract_features.mjs with the same
#          assets/vocal.js that the website uses. Also the actor list
#          VideoDemographics.csv from CREMA-D.
# Output : ../../assets/arousal-model.js, used by the website, and results.json
# Usage  : python3 train_arousal.py features.csv VideoDemographics.csv
# Needs  : numpy, pandas, scikit-learn
#
# How it is checked: 20 percent of the actors are set aside before anything is
# fitted. Settings are chosen with the other actors only. No actor is ever in
# both the training and the test group, so the result is for new speakers.
#
# This is a screening of acted emotion. It is NOT a measure of PTSD, clinical
# anxiety, or real stress, and it has not been checked in patients.
# ==========================================================================

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegressionCV
from sklearn.metrics import balanced_accuracy_score, roc_auc_score
from sklearn.model_selection import GroupKFold, GroupShuffleSplit
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

HERE = Path(__file__).resolve().parent
WEBSITE_FILE = HERE.parent.parent / "assets" / "arousal-model.js"
SEED = 34030             # fixed, so a rerun gives the same split
HIGH = {"ANG", "FEA", "HAP"}
LOW = {"NEU", "SAD"}

# Absolute loudness is left out: it depends on the microphone and distance.
# Pause and timing measures are left out: the clips are about 2 seconds long.
FEATURES = ["voice_pitch_semitones", "voice_pitch_sd_semitones",
            "voice_pitch_change_pct", "voice_loudness_sd_db",
            "voice_loudness_change_db", "voice_hnr_db", "voice_brightness_db"]


# Goes at the top of the file made for the website.
HEADER = """/* ==========================================================================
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

"""


def load(features_path, actors_path):
    """Read the measures and add the actor, emotion, sex, and pitch in semitones."""
    data = pd.read_csv(features_path)
    # File names look like 1001_DFA_ANG_XX.wav: actor, sentence, emotion, level.
    parts = data["file"].str.split("_", expand=True)
    data["actor"] = parts[0].astype(int)
    data["emotion"] = parts[2]
    # Semitones above 100 Hz. Equal steps sound equal at any pitch.
    data["voice_pitch_semitones"] = 12 * np.log2(data["voice_pitch_hz"] / 100)
    sex = pd.read_csv(actors_path).set_index("ActorID")["Sex"]
    data["sex"] = data["actor"].map(sex)
    data = data[data["emotion"].isin(HIGH | LOW)].copy()
    data["high"] = data["emotion"].isin(HIGH).astype(int)
    total = len(data)
    data = data.dropna(subset=FEATURES)
    print(f"{len(data)} clips from {data.actor.nunique()} actors ({total - len(data)} had no measurable voice)")
    return data


def fit(train):
    """Logistic regression, with its penalty chosen by folds of whole actors."""
    folds = list(GroupKFold(5).split(train, groups=train["actor"]))
    model = make_pipeline(StandardScaler(), LogisticRegressionCV(
        Cs=10, cv=folds, scoring="roc_auc", class_weight="balanced", max_iter=2000,
        l1_ratios=(0,), use_legacy_attributes=False))
    return model.fit(train[FEATURES], train["high"])


def bootstrap(test, share, rounds=2000):
    """95 percent interval for the AUC, resampling whole actors."""
    rng = np.random.default_rng(SEED)
    rows = {actor: np.flatnonzero(test["actor"] == actor) for actor in test["actor"].unique()}
    actors = list(rows)
    truth = test["high"].to_numpy()
    values = []
    for _ in range(rounds):
        picked = np.concatenate([rows[a] for a in rng.choice(actors, len(actors))])
        values.append(roc_auc_score(truth[picked], share[picked]))
    return [round(float(v), 3) for v in np.percentile(values, [2.5, 97.5])]


def main():
    """Split by actor, fit, test, and write the two output files."""
    data = load(sys.argv[1], sys.argv[2])
    train_rows, test_rows = next(GroupShuffleSplit(1, test_size=0.2, random_state=SEED).split(data, groups=data["actor"]))
    train, test = data.iloc[train_rows], data.iloc[test_rows]
    model = fit(train)
    share = model.predict_proba(test[FEATURES])[:, 1]
    guess = share >= 0.5

    results = {
        "train_actors": int(train.actor.nunique()), "train_clips": len(train),
        "test_actors": int(test.actor.nunique()), "test_clips": len(test),
        "test_actor_ids": sorted(int(a) for a in test.actor.unique()),
        "test_auc": round(float(roc_auc_score(test.high, share)), 3),
        "test_auc_95ci": bootstrap(test, share),
        "test_balanced_accuracy": round(float(balanced_accuracy_score(test.high, guess)), 3),
        "test_sensitivity": round(float(guess[test.high == 1].mean()), 3),
        "test_specificity": round(float((~guess[test.high == 0]).mean()), 3),
        "test_auc_by_sex": {sex: round(float(roc_auc_score(test.high[test.sex == sex], share[test.sex == sex])), 3) for sex in ["Female", "Male"]},
        # Share of clips called high arousal, for each acted emotion
        "called_high_by_emotion": {e: round(float(guess[test.emotion == e].mean()), 3) for e in sorted(HIGH | LOW)},
        # A comparison within each person: how often a random high-arousal clip
        # scores above a random low-arousal clip from the same actor.
        "test_auc_within_actor": round(float(np.mean([roc_auc_score(g.high, share[test.actor == a]) for a, g in test.groupby("actor")])), 3),
    }
    print(json.dumps(results, indent=2))

    # The website gets the model that was tested, not a refit on all actors, so
    # the reported accuracy belongs to exactly these numbers.
    scaler, logistic = model[0], model[1]
    export = {
        "version": "1.0",
        "features": FEATURES,
        "mean": [round(float(v), 5) for v in scaler.mean_],
        "sd": [round(float(v), 5) for v in scaler.scale_],
        "weight": [round(float(v), 5) for v in logistic.coef_[0]],
        "intercept": round(float(logistic.intercept_[0]), 5),
    }
    (HERE / "results.json").write_text(json.dumps(results, indent=2) + "\n")
    WEBSITE_FILE.write_text(HEADER + "export const AROUSAL_MODEL = " + json.dumps(export, indent=2) + ";\n")


if __name__ == "__main__":
    main()
