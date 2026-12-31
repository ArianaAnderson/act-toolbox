"""Every new number in the four model papers, from saved answers and data.

    python3 paper_numbers.py WORKSPACE [part ...]

WORKSPACE is the folder that holds act/, v2/, affect/, crema/ (see PATHS.md).
Parts: data voice arousal words speed layers. With none named, all are run.
Results go to paper_numbers.json beside this file: totals only, no recordings
and no clip-by-clip results.

No model is trained for the website here and none is changed. The finished
models are only read. The "arousal" part fits comparison models, to show what
each voice measure adds; none of them is used by ACT.
"""
import json
import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd
import soundfile as sf
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (average_precision_score, balanced_accuracy_score, brier_score_loss, confusion_matrix,
                             f1_score, precision_score, recall_score, roc_auc_score)
from sklearn.model_selection import GroupKFold, GroupShuffleSplit, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

HERE = Path(__file__).resolve().parent
ACT = HERE.parent.parent
VOICE, WORDS, AROUSAL = (ACT / "voice-sample" / n for n in ("affect-training", "word-emotion", "arousal-model"))
sys.path[:0] = [str(VOICE), str(WORDS), str(AROUSAL)]
HOME = Path(sys.argv[1]).resolve()
OUT = HERE / "paper_numbers.json"
SIX = ["ANG", "DIS", "FEA", "HAP", "NEU", "SAD"]
REPEATS = 2000
r3 = lambda x: round(float(x), 3)


def limits(values):
    """The middle 95% of resampled values."""
    return [r3(v) for v in np.nanpercentile(values, [2.5, 97.5])]


def multi(truth, shares, names, groups, seed=1):
    """All accuracy measures for one set, choosing among the emotions it has."""
    keep = [i for i, n in enumerate(names) if n in set(truth)]
    labels = [names[i] for i in keep]
    p = shares[:, keep] / shares[:, keep].sum(1, keepdims=True)
    guess, truth, groups = np.array(labels)[p.argmax(1)], np.asarray(truth), np.asarray(groups)
    y = np.stack([truth == n for n in labels], 1).astype(float)
    found = recall_score(truth, guess, labels=labels, average=None, zero_division=0)
    right, sure = guess == truth, p.max(1)
    bins = np.minimum((sure * 10).astype(int), 9)
    members = [np.flatnonzero(groups == g) for g in np.unique(groups)]
    random, ba, f1 = np.random.default_rng(seed), [], []
    code = {n: i for i, n in enumerate(labels)}
    t, g, k = np.array([code[x] for x in truth]), np.array([code[x] for x in guess]), len(labels)
    for _ in range(REPEATS):
        pick = np.concatenate([members[i] for i in random.integers(0, len(members), len(members))])
        m = np.bincount(t[pick] * k + g[pick], minlength=k * k).reshape(k, k)
        with np.errstate(all="ignore"):
            ba.append(np.nanmean(np.diag(m) / m.sum(1)))
            f1.append(np.nanmean(2 * np.diag(m) / (m.sum(0) + m.sum(1))))
    # Labels shuffled 2,000 times: how often would chance do this well?
    count = np.bincount(t, minlength=k)
    chance = [np.mean(np.bincount(s[s == g], minlength=k) / count) for s in (random.permutation(t) for _ in range(REPEATS))]
    order = np.argsort(-sure)
    half = len(order) // 2
    big = np.bincount(t).argmax()
    return {
        "clips": len(truth), "groups": len(members), "guessing": r3(1 / k),
        "accuracy": r3(right.mean()), "balanced_accuracy": r3(found.mean()), "balanced_accuracy_95": limits(ba),
        "macro_f1": r3(f1_score(truth, guess, labels=labels, average="macro", zero_division=0)), "macro_f1_95": limits(f1),
        "weighted_f1": r3(f1_score(truth, guess, labels=labels, average="weighted", zero_division=0)),
        "auroc_one_vs_rest": r3(np.mean([roc_auc_score(y[:, i], p[:, i]) for i in range(k)])),
        "auprc_one_vs_rest": r3(np.mean([average_precision_score(y[:, i], p[:, i]) for i in range(k)])),
        "brier": r3(((p - y) ** 2).sum(1).mean()), "brier_equal_shares": r3(1 - 1 / k),
        "calibration_error": r3(sum(abs(right[bins == b].mean() - sure[bins == b].mean()) * (bins == b).mean() for b in set(bins))),
        "mean_confidence": r3(sure.mean()), "surer_half_correct": r3(right[order[:half]].mean()),
        "less_sure_half_correct": r3(right[order[half:]].mean()),
        "permutation_p": r3(max(1, sum(c >= found.mean() for c in chance)) / REPEATS),
        "always_commonest": {"accuracy": r3((t == big).mean()), "macro_f1": r3(f1_score(t, np.full(len(t), big), average="macro", zero_division=0))},
        "by_emotion": {n: {"clips": int(count[i]), "precision": r3(precision_score(truth == n, guess == n, zero_division=0)), "recall": r3(found[i]),
                           "specificity": r3((guess[truth != n] != n).mean()), "f1": r3(f1_score(truth == n, guess == n, zero_division=0)),
                           "auroc": r3(roc_auc_score(y[:, i], p[:, i]))} for i, n in enumerate(labels)},
        "labels": labels, "confusion_rows_truth": confusion_matrix(truth, guess, labels=labels).tolist(),
    }


def spread(seconds):
    """Length of clips, in seconds."""
    s = np.asarray(seconds)
    return {"clips": len(s), "hours": r3(s.sum() / 3600), "mean": r3(s.mean()), "sd": r3(s.std()), "median": r3(np.median(s)), "shortest": r3(s.min()), "longest": r3(s.max())}


def actors(ids, table):
    """Age, sex, and race of CREMA-D actors, as that data set lists them."""
    t = table[table.ActorID.isin(ids)]
    return {"actors": len(t), "age_mean": r3(t.Age.mean()), "age_sd": r3(t.Age.std()), "age_range": [int(t.Age.min()), int(t.Age.max())],
            "sex": t.Sex.value_counts().to_dict(), "race": t.Race.value_counts().to_dict(), "ethnicity": t.Ethnicity.value_counts().to_dict()}


def data(_):
    """Who and what is in each data set, as used."""
    out = {}
    people = pd.read_csv(HOME / "crema/demo.csv")
    old = pd.read_csv(VOICE / "training_clips.csv")
    crema = old[old.source == "crema"]["clip"]
    checks = pd.read_csv(HOME / "v2/checks.csv")
    held = sorted(set(checks[checks.set == "crema"].speaker.astype(int)))
    train = sorted({int(c[:4]) for c in crema})
    out["crema_train_actors"], out["crema_test_actors"], out["crema_all_actors"] = actors(train, people), actors(held, people), actors(people.ActorID, people)
    length = lambda paths: [sf.info(str(p)).duration for p in paths]
    lengths = {("crema", "train"): length(HOME / f"crema/wav/{c}.wav" for c in crema),
               ("meld", "train"): length(HOME / f"affect/meldtr/train/{c}.flac" for c in old[old.source == "meld"]["clip"])}
    new = pd.read_csv(HOME / "v2/clips.csv", dtype={"group": str})
    lst = pd.read_csv(HOME / "v2/second_list.csv")
    trained = new[new["clip"].isin(lst[lst.k == "train"]["clip"])]
    for s in ("mosei", "ears"):
        rows = trained[trained.source == s]
        lengths[(s, "train")] = rows.seconds
        out[f"{s}_train_groups"] = int(rows.group.nunique())
        out[f"{s}_train_emotions"] = rows.emotion.value_counts().to_dict()
    final = pd.read_csv(HOME / "v2/final_tests.csv")
    for s, rows in pd.concat([final, checks]).groupby("set"):
        lengths[(s, "test")] = length(rows.path)
        rates = {sf.info(p).samplerate for p in rows.path}
        out[f"{s}_test"] = {"rates_as_stored_here": sorted(rates), "emotions": rows.emotion.value_counts().to_dict()}
    out["lengths"] = {" ".join(k): spread(v) for k, v in lengths.items()}
    # What the files themselves say
    def formats(folder, pattern):
        """Distinct formats in up to 300 files."""
        found = {(i.samplerate, i.channels, i.subtype, i.format) for i in (sf.info(str(f)) for f in sorted(folder.glob(pattern))[:300])}
        return sorted(map(list, found))
    out["file_formats"] = {n: formats(HOME / f, p) for n, f, p in (("crema", "crema/wav", "*.wav"), ("meld_train", "affect/meldtr/train", "*.flac"),
                           ("meld_test", "affect/meld", "*.*"), ("esd", "affect/esd", "*.wav"), ("jl", "affect/jl", "*.wav"), ("ravdess", "affect/ravdess", "**/*.wav"))}
    texts = pd.read_csv(HOME / "v2/texts.csv", dtype={"group": str})
    texts["words"] = texts.text.str.split().str.len()
    out["texts"] = {f"{s} {p}": {"texts": len(t), "groups": int(t.group.nunique()), "words_mean": r3(t.words.mean()), "words_median": r3(t.words.median()),
                                 "words_max": int(t.words.max()), "emotions": t.emotion.value_counts().to_dict()} for (s, p), t in texts.groupby(["source", "split"])}
    return out


def voice(_):
    """The two voice models alone and together, on the seven test sets."""
    from final_voice import MODELS, heads, log_share
    final = pd.read_csv(HOME / "v2/final_tests.csv", dtype={"group": str})
    checks = pd.read_csv(HOME / "v2/checks.csv")
    checks["group"] = checks.speaker.astype(str)
    table = pd.concat([final, checks], ignore_index=True)
    table["seconds"] = [sf.info(p).duration for p in table.path]
    saved = [np.load(HOME / f"v2/final_{n}.npz") for n in ("tests", "checks")]
    shares = {"whisper": np.concatenate([s["phone_v2"] for s in saved]), "together": np.concatenate([s["computer_v2"] for s in saved])}
    weights, parts = heads(MODELS / "wavlm-v2"), {"wavlm": [], "layer7": [], "layer10": []}
    for folder, count in (("final_second", len(final)), ("check_second", len(checks))):
        values, clip = np.load(HOME / f"v2/{folder}/features.npy"), np.load(HOME / f"v2/{folder}/pieces.npy")[:, 0].astype(int)
        logs = [log_share(values[:, k] @ w + b) for k, (w, b) in enumerate(weights)]
        for name, value in (("wavlm", log_share(np.mean(logs, 0))), ("layer7", logs[0]), ("layer10", logs[1])):
            each = np.exp(value)
            parts[name].append(np.stack([np.bincount(clip, each[:, i], count) for i in range(6)], 1) / np.bincount(clip, minlength=count)[:, None])
    shares |= {k: np.concatenate(v) for k, v in parts.items()}
    out = {"accuracy": {m: {} for m in shares}, "subgroups": {}, "length": {}}
    people = pd.read_csv(HOME / "crema/demo.csv").set_index("ActorID")
    for m, p in shares.items():
        for s in ("mosei", "emilia", "bench", "esd", "jl", "crema", "rav"):
            rows = np.flatnonzero(table.set == s)
            full = multi(table.emotion.to_numpy()[rows], p[rows], SIX, table.group.to_numpy()[rows])
            out["accuracy"][m][s] = full if m in ("whisper", "wavlm", "together") else {k: full[k] for k in ("balanced_accuracy", "balanced_accuracy_95", "macro_f1")}

    def gap(m, rows, first):
        """Balanced accuracy in two groups of speakers, and the difference."""
        t, g = table.emotion.to_numpy(), table.group.to_numpy()
        keep = [i for i, n in enumerate(SIX) if n in set(t[rows])]
        guess = np.array(SIX)[keep][shares[m][:, keep].argmax(1)]
        def ba(members, random=None):
            """Balanced accuracy, with whole speakers drawn again if asked."""
            who = members if random is None else [members[i] for i in random.integers(0, len(members), len(members))]
            pick = np.concatenate(who)
            return np.mean([(guess[pick][t[pick] == e] == e).mean() for e in set(t[pick])])
        a, b = ([rows[g[rows] == x] for x in np.unique(g[rows][mask])] for mask in (first, ~first))
        random = np.random.default_rng(2)
        return {"speakers": [len(a), len(b)], "balanced_accuracy": [r3(ba(a)), r3(ba(b))], "difference": r3(ba(a) - ba(b)),
                "difference_95": limits([ba(a, random) - ba(b, random) for _ in range(1000)])}

    for m in ("whisper", "wavlm", "together"):
        out["subgroups"][m] = {}
        for s in ("esd", "jl", "crema", "rav"):
            rows = np.flatnonzero(table.set == s)
            out["subgroups"][m][f"{s} women minus men"] = gap(m, rows, (table.sex[rows] == "Female").to_numpy())
        rows = np.flatnonzero(table.set == "crema")
        who = people.loc[table.group[rows].astype(int)]
        out["subgroups"][m]["crema under 40 minus 40 and over"] = gap(m, rows, (who.Age < 40).to_numpy())
        out["subgroups"][m]["crema Caucasian minus all others"] = gap(m, rows, (who.Race == "Caucasian").to_numpy())
        out["length"][m] = {}
        for s in ("mosei", "emilia", "bench", "esd"):
            rows = np.flatnonzero(table.set == s)
            third = pd.qcut(table.seconds[rows].rank(method="first"), 3, labels=False).to_numpy()
            out["length"][m][s] = []
            for k in range(3):
                x = multi(table.emotion.to_numpy()[rows[third == k]], shares[m][rows[third == k]], SIX, table.group.to_numpy()[rows[third == k]])
                out["length"][m][s].append({"median_seconds": r3(np.median(table.seconds[rows[third == k]])), "balanced_accuracy": x["balanced_accuracy"], "interval": x["balanced_accuracy_95"]})
    # How each share moves with the named voice measures, on the 19 unseen actors
    f = features()
    rows = np.flatnonzero(table.set == "crema")
    f = f.set_index(f.file.str[:-4]).reindex(table["clip"][rows])
    out["share_and_voice_measure_spearman"] = {m: {n: {e: r3(f[n].reset_index(drop=True).corr(pd.Series(shares[m][rows][:, i]), method="spearman"))
                                               for i, e in enumerate(SIX)} for n in SEVEN + ["voice_loudness_db"]} for m in ("whisper", "wavlm")}
    # A conventional comparison: named voice measures, same actors, same six emotions
    held = set(table.group[rows].astype(int))
    all_f = features().dropna(subset=SEVEN)
    train, test = all_f[~all_f.actor.isin(held)], all_f[all_f.actor.isin(held)]
    out["conventional_on_crema"] = {}
    for name, model in classic().items():
        for label, cols in (("7 measures", SEVEN), ("8 measures, with loudness", SEVEN + ["voice_loudness_db"])):
            fit = model.fit(train[cols], train.emotion)
            x = multi(test.emotion.to_numpy(), fit.predict_proba(test[cols])[:, [list(fit.classes_).index(e) for e in SIX]], SIX, test.actor.to_numpy())
            out["conventional_on_crema"][f"{name}, {label}"] = {k: x[k] for k in ("clips", "accuracy", "balanced_accuracy", "balanced_accuracy_95", "macro_f1", "auroc_one_vs_rest")}
    return out


SEVEN = ["voice_pitch_semitones", "voice_pitch_sd_semitones", "voice_pitch_change_pct", "voice_loudness_sd_db", "voice_loudness_change_db", "voice_hnr_db", "voice_brightness_db"]


def features():
    """Voice measures of every CREMA-D clip, with actor and emotion."""
    f = pd.read_csv(HOME / "crema/features.csv")
    parts = f.file.str.split("_", expand=True)
    f["actor"], f["emotion"] = parts[0].astype(int), parts[2]
    f["voice_pitch_semitones"] = 12 * np.log2(f.voice_pitch_hz / 100)
    return f


def classic():
    """Conventional methods, with ordinary settings that were not tuned."""
    return {"Logistic regression": make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000, class_weight="balanced")),
            "Support vector machine": make_pipeline(StandardScaler(), SVC(class_weight="balanced", probability=True, random_state=0)),
            "Random forest": RandomForestClassifier(500, min_samples_leaf=5, class_weight="balanced", n_jobs=2, random_state=0),
            "Gradient boosting": HistGradientBoostingClassifier(class_weight="balanced", random_state=0)}


def arousal(_):
    """The arousal model: what it measures, and what each measure adds."""
    import train_arousal as ta
    f = ta.load(HOME / "crema/features.csv", HOME / "crema/demo.csv")
    a, b = next(GroupShuffleSplit(1, test_size=0.2, random_state=ta.SEED).split(f, groups=f.actor))
    train, test = f.iloc[a], f.iloc[b]
    model = ta.fit(train)
    p = model.predict_proba(test[SEVEN])[:, 1]
    published = json.loads((ACT / "assets/arousal-model.js").read_text().split("AROUSAL_MODEL = ")[1].rstrip().rstrip(";"))
    out = {"refit_matches_website": bool(np.allclose(model[1].coef_[0], published["weight"], atol=1e-4)),
           "penalty_C_chosen": r3(np.ravel(model[1].C_)[0]) if hasattr(model[1], "C_") else None,
           "train_emotions": train.emotion.value_counts().to_dict(), "test_emotions": test.emotion.value_counts().to_dict()}
    guess, y = p >= .5, test.high.to_numpy()
    bins = np.minimum((p * 10).astype(int), 9)
    out["test"] = {"auc": r3(roc_auc_score(y, p)), "auprc": r3(average_precision_score(y, p)), "share_high": r3(y.mean()), "accuracy": r3((guess == y).mean()),
                   "balanced_accuracy": r3(balanced_accuracy_score(y, guess)), "precision": r3(precision_score(y, guess)), "f1": r3(f1_score(y, guess)),
                   "macro_f1": r3(f1_score(y, guess, average="macro")), "brier": r3(brier_score_loss(y, p)), "brier_base_rate": r3(y.mean() * (1 - y.mean())),
                   "calibration_error": r3(sum(abs(y[bins == k].mean() - p[bins == k].mean()) * (bins == k).mean() for k in set(bins))),
                   "confusion_rows_low_high": confusion_matrix(y, guess).tolist()}
    random = np.random.default_rng(3)
    rows = {k: np.flatnonzero(test.actor == k) for k in test.actor.unique()}
    names = list(rows)
    picks = [np.concatenate([rows[k] for k in random.choice(names, len(names))]) for _ in range(REPEATS)]
    draws = {n: [] for n in ("balanced_accuracy", "macro_f1", "auc")}
    for q in picks:
        draws["balanced_accuracy"].append(balanced_accuracy_score(y[q], guess[q]))
        draws["macro_f1"].append(f1_score(y[q], guess[q], average="macro"))
        draws["auc"].append(roc_auc_score(y[q], p[q]))
    out["test"] |= {k + "_95": limits(v) for k, v in draws.items()}
    # Each measure: averages by emotion, and the size of the high-low difference
    out["measures"] = {}
    who = {k: g for k, g in train.groupby("actor")}
    for n in SEVEN:
        def d(t):
            """Difference between the groups, in standard deviations."""
            h, l = t[n][t.high == 1], t[n][t.high == 0]
            return (h.mean() - l.mean()) / np.sqrt(((len(h) - 1) * h.var() + (len(l) - 1) * l.var()) / (len(h) + len(l) - 2))
        boot = [d(pd.concat([who[k] for k in random.choice(list(who), len(who))])) for _ in range(500)]
        shuffled = []
        for _ in range(100):
            x = test[SEVEN].copy()
            x[n] = random.permutation(x[n].to_numpy())
            shuffled.append(roc_auc_score(y, model.predict_proba(x)[:, 1]))
        fewer = [c for c in SEVEN if c != n]
        refit = make_pipeline(StandardScaler(), LogisticRegression(C=float(np.ravel(model[1].C_)[0]) if hasattr(model[1], "C_") else 1, class_weight="balanced", max_iter=2000))
        out["measures"][n] = {"by_emotion": {e: [r3(t[n].mean()), r3(t[n].std())] for e, t in train.groupby("emotion")}, "effect_size_d": r3(d(train)), "effect_size_95": limits(boot),
                              "auc_drop_when_shuffled": r3(out["test"]["auc"] - np.mean(shuffled)), "auc_without_it": r3(roc_auc_score(y, refit.fit(train[fewer], train.high).predict_proba(test[fewer])[:, 1])),
                              "auc_alone": r3(roc_auc_score(y, refit.fit(train[[n]], train.high).predict_proba(test[[n]])[:, 1]))}
    out["correlations"] = train[SEVEN].corr().round(2).to_numpy().tolist()
    # Other methods on the 72 training actors only, never mixing an actor
    folds = list(GroupKFold(5).split(train, groups=train.actor))
    out["methods_cross_validated_auc"] = {}
    for name, m in classic().items():
        s = cross_val_score(m, train[SEVEN], train.high, cv=folds, scoring="roc_auc")
        out["methods_cross_validated_auc"][name] = {"mean": r3(s.mean()), "lowest": r3(s.min()), "highest": r3(s.max())}
    people = pd.read_csv(HOME / "crema/demo.csv").set_index("ActorID")
    age, race = test.actor.map(people.Age).to_numpy(), test.actor.map(people.Race).to_numpy()
    out["subgroups_auc"] = {k: {"actors": int(test.actor[m].nunique()), "auc": r3(roc_auc_score(y[m], p[m]))} for k, m in {
        "women": (test.sex == "Female").to_numpy(), "men": (test.sex == "Male").to_numpy(), "under 40": age < 40, "40 and over": age >= 40, "Caucasian": race == "Caucasian", "all others": race != "Caucasian"}.items()}
    lengths = lambda t: spread([sf.info(str(HOME / "crema/wav" / n)).duration for n in t.file])
    out["lengths"] = {"train": lengths(train), "test": lengths(test)}
    return out


def words(_):
    """The words model and the one it replaced, on the five final text sets."""
    from compare_words import EMOTIONS, Reader
    t = pd.read_csv(HOME / "v2/texts.csv", dtype={"group": str})
    t = t[t.split.isin(["test", "check"])].reset_index(drop=True)
    text = t.text.tolist()
    shares = {"new": Reader(ACT / "voice-sample/word-models/words-v2").shares(text, "80"), "old": Reader(HOME / "v2/baseonnx").shares(text, "sentence")}
    out = {m: {s: multi(t.emotion.to_numpy()[r], p[r], EMOTIONS, t.group.to_numpy()[r]) for s in dict.fromkeys(t.source) for r in [np.flatnonzero(t.source == s)]} for m, p in shares.items()}
    # Here all seven answers are allowed, as in the published test
    out["note"] = "Choosing only among the emotions each set has. The published test allowed all seven."
    n = t.text.str.split().str.len().to_numpy()
    out["by_length"] = {}
    for s in ("mosei", "envent"):
        r = np.flatnonzero(t.source == s)
        third = pd.qcut(pd.Series(n[r]).rank(method="first"), 3, labels=False).to_numpy()
        out["by_length"][s] = [{"median_words": int(np.median(n[r[third == k]])), "balanced_accuracy": multi(t.emotion.to_numpy()[r[third == k]], shares["new"][r[third == k]], EMOTIONS, t.group.to_numpy()[r[third == k]])["balanced_accuracy"]} for k in range(3)]
    return out


def speed(_):
    """Size, adjustable numbers, and time for one piece, on this computer."""
    import onnx
    import onnxruntime
    from affect_data import WHISPER
    from train_affect import AffectNet
    out, sound = {}, np.random.default_rng(0).normal(0, .05, (1, 128000)).astype("float32")
    models = ACT / "voice-sample"
    for name, folder in (("whisper", "affect-models/whisper-v2"), ("wavlm", "affect-models/wavlm-v2"), ("words", "word-models/words-v2")):
        files = list((models / folder / "onnx").glob("*"))
        m = onnx.load(str(models / folder / "onnx/model_quantized.onnx"))
        began = time.perf_counter()
        s = onnxruntime.InferenceSession(str(models / folder / "onnx/model_quantized.onnx"))
        load = time.perf_counter() - began
        feed = {"input_ids": np.full((1, 110), 100), "attention_mask": np.ones((1, 110), dtype="int64")} if name == "words" else {"input_values": sound}
        s.run(None, feed)
        times = []
        for _ in range(20):
            began = time.perf_counter()
            s.run(None, feed)
            times.append(time.perf_counter() - began)
        out[name] = {"megabytes": round(sum(f.stat().st_size for f in files) / 1e6, 1), "stored_numbers": int(sum(np.prod(t.dims) for t in m.graph.initializer)),
                     "load_seconds": r3(load), "seconds_for_one_piece_median": r3(np.median(times)), "piece": "110 word pieces" if name == "words" else "8 seconds of sound"}
    net = AffectNet()
    out["whisper"]["trained_numbers"] = {"layers": sum(p.numel() for p in net.layers.parameters()), "classifiers": sum(p.numel() for p in net.heads.parameters())}
    from transformers import AutoModelForSequenceClassification
    w = AutoModelForSequenceClassification.from_pretrained(HOME / "v2/w1")
    out["words"]["all_numbers"] = sum(p.numel() for p in w.parameters())
    out["words"]["trained_numbers"] = sum(p.numel() for p in w.classifier.parameters()) + sum(p.numel() for l in w.roberta.encoder.layer[6:] for p in l.parameters())
    return out


def layers(_):
    """Each of the first model's five classifiers alone, on development clips."""
    import torch
    import torch.nn.functional as F
    from affect_data import SAMPLE_RATE, read_audio
    from retrain_affect import Early, PIECE, all_clips, dev_table, summary
    from train_affect import AffectNet
    dev = dev_table(HOME / "affect/testclips_path.csv", all_clips(HOME / "crema/wav", HOME / "affect/meldtr/train", HOME / "v2")[1])
    early, net = Early(), AffectNet()
    net.load_state_dict(torch.load(HOME / "v2/v1.pt", map_location="cpu"))
    net.eval()
    pieces, size = [], PIECE * SAMPLE_RATE
    for row, path in enumerate(dev.path):
        sound = read_audio(path, 60)
        parts = [sound[i:i + size] for i in range(0, len(sound), size)]
        pieces += [(row, p) for p in parts if len(p) >= 2 * SAMPLE_RATE] or [(row, parts[0])]
    pieces.sort(key=lambda item: len(item[1]))
    total, count = np.zeros((6, len(dev), 6)), np.zeros(len(dev))
    with torch.no_grad():
        for i in range(0, len(pieces), 16):
            logs = torch.stack([F.log_softmax(g, -1) for g in net(*early([p for _, p in pieces[i:i + 16]]))])
            value = torch.cat([logs, logs.mean(0, keepdim=True)]).softmax(-1).numpy()
            for k, (row, _) in enumerate(pieces[i:i + 16]):
                total[:, row] += value[:, k]
                count[row] += 1
    names = [f"after layer {n}" for n in range(4, 9)] + ["average of five"]
    out = {n: summary(dev, total[i] / count[:, None]) for i, n in enumerate(names)}
    return {n: v | {"average": r3(np.mean(list(v.values())))} for n, v in out.items()} | {"development_clips": dev.set.value_counts().to_dict()}


def main():
    """Run the parts asked for, keeping earlier results of the others."""
    done = json.loads(OUT.read_text()) if OUT.exists() else {}
    for part in sys.argv[2:] or ["data", "voice", "arousal", "words", "speed", "layers"]:
        done[part] = globals()[part](None)
        OUT.write_text(json.dumps(done, indent=1) + "\n")
        print("finished", part, flush=True)


if __name__ == "__main__":
    main()
