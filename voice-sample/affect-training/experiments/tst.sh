#!/bin/bash
# Test the new, first, and phone models.
# Exploratory: kept as a record of how the final models were chosen, not needed
# to use or retrain them. See README.md in this folder.

T=../test_affect.py
python3 $T tc_all.csv > r_new.json 2> new.log
python3 $T tc_out.csv FIRST_MODEL_FOLDER > r_old.json 2> old.log
python3 $T tc_all.csv ../../affect-models/whisper-v1 > r_phone.json 2> phone.log
touch tstdone
