#!/bin/sh
# Retrain every ACT speech model from public data.
#
#     sh retrain.sh WORK_FOLDER [stage ...]
#
# Stages, in order. With none named, all are run:
#     data      downloads, then checks that the lists match the originals
#     arousal   voice arousal
#     first     first version of both voice parts, which the next stage needs
#     voice     the retrained voice parts now on the website
#     words     emotion in words
#     check     compare the results with the originals
#     youtube   the YouTube ratings test. Only run when named: ACT does not use its models
#
# The published models are never changed. The training code is copied to
# WORK_FOLDER/code and everything is written there. Run get_models.py first if
# you want to skip "first": see README.md.
set -e
[ -n "$1" ] || { sed -n '2,21p' "$0"; exit 1; }
HERE=$(cd "$(dirname "$0")" && pwd)          # this folder
mkdir -p "$1"; WORK=$(cd "$1" && pwd); shift # full path of the work folder
STAGES=${*:-data arousal first voice words check}
CODE=$WORK/code/voice-sample
CREMA=$WORK/crema/wav; MELD=$WORK/affect/meldtr/train; DEV=$WORK/affect/dev_clips.csv
OLD=$WORK/affect/final; NEW=$WORK/v2
export HF_HOME="$WORK/huggingface"           # starting models at fixed versions

# Work on a copy, so the published models stay as they are.
if [ ! -d "$WORK/code" ]; then
  mkdir -p "$WORK/code"
  cp -R "$HERE/../voice-sample" "$HERE/../assets" "$WORK/code/"
fi

for STAGE in $STAGES; do
  echo "=== $STAGE, $(date), in $WORK"
  case $STAGE in
  data)
    python3 "$HERE/get_data.py" "$WORK"
    cd "$CODE/affect-training"
    python3 get_natural_speech.py "$NEW" "$NEW/tested.txt"   # CMU-MOSEI and EARS
    python3 get_final_tests.py "$NEW"                        # Emo-Emilia, VocalAffectBench
    cd "$CODE/word-emotion"
    python3 word_data.py "$NEW"                              # all text
    python3 "$HERE/verify.py" "$WORK" data ;;
  arousal)
    cd "$CODE/arousal-model"
    node extract_features.mjs "$CREMA" "$WORK/crema/features.csv"
    python3 train_arousal.py "$WORK/crema/features.csv" "$WORK/crema/demo.csv" ;;
  first)
    # About 1 hour, then 2 hours, on the original 2-core computer
    export HF_HUB_OFFLINE=1; mkdir -p "$OLD"
    cd "$CODE/affect-training"
    python3 train_second.py "$CREMA" "$MELD" "$OLD"
    python3 train_affect.py "$CREMA" "$MELD" "$OLD" ;;
  voice)
    # About 3.6 hours for retrain_affect.py, 2.7 for second_features.py
    export HF_HUB_OFFLINE=1; cd "$CODE/affect-training"
    python3 retrain_affect.py "$CREMA" "$MELD" "$NEW" "$DEV" "$OLD/affect.pt" v1 --steps 3000
    python3 blend_affect.py "$CREMA" "$MELD" "$NEW" "$DEV" "$OLD/affect.pt" "$NEW/v1.pt" 1
    python3 list_clips.py "$CREMA" "$MELD" "$NEW" "$DEV"
    python3 second_features.py "$NEW/second_list.csv" "$NEW/second_new"
    python3 choose_second.py "$NEW" "$OLD" 1 b
    python3 export_v2.py "$NEW/v1.pt" "$NEW/second_b.pt" "$NEW" ;;
  words)
    # About 51 minutes
    export HF_HUB_OFFLINE=1; cd "$CODE/word-emotion"
    python3 train_words.py "$NEW" w1 --frozen 6
    python3 export_words.py "$NEW/w1" "$CODE/word-models/words-v2" ;;
  youtube)
    # About 2.5 hours. Needs "data" and "words" first, and: pip install py3langid
    cd "$CODE/word-emotion"
    python3 get_youtube.py "$NEW"
    [ -d "$NEW/words-w1" ] || python3 export_words.py "$NEW/w1" "$NEW/words-w1"
    for KIND in comments spoken; do
      python3 train_words_youtube.py "$NEW" yt-$KIND $KIND
      python3 export_words.py "$NEW/yt-$KIND" "$NEW/words-yt-$KIND"
    done
    python3 compare_youtube.py "$NEW" ;;
  check)
    python3 "$HERE/verify.py" "$WORK" models ;;
  *) echo "Unknown stage: $STAGE"; exit 1 ;;
  esac
done
