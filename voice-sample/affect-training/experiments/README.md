# Experiments behind the emotion models

These are the working scripts used to choose the two emotion models. They are a record of what was tried. **They are not needed to use or retrain the models**: use the scripts in [the folder above](../README.md) for that.

They are written in shorthand and expect files that are not in this repository: the speech recordings, whose licenses do not allow copies here, lists of clips such as `sel.txt`, and saved results of earlier steps. They will not run as they are. The short scripts that only waited for one job before starting the next were left out.

## Get the speech

| File | Purpose |
|---|---|
| `getdata.py` | Download JL Corpus and the MELD test clips, and list each clip's emotion. |
| `getmore.py` | Download part of the ESD English speech and the MELD training clips. |

## Prepare it

| File | Purpose |
|---|---|
| `bench.py` | Time two WavLM models on this computer to see which is practical. |
| `extract.py` | Save the average and spread of every layer of a speech model for a list of clips. |
| `ext13.py` | The same as extract.py, but stops at layer 13 of the large model to save time. |
| `cache4.py` | Save Whisper's sound after layer 4, so fine-tuning in ft.py need not repeat it. |

## Shared tools

| File | Purpose |
|---|---|
| `ana.py` | Shared tools: read emotion labels, choose test sets, fit simple models, and report accuracy. |
| `dev.py` | Shared tools for choosing a model with cross-validation that never mixes speakers. |

## Compare ideas

| File | Purpose |
|---|---|
| `layers.py` | Compare the layers of one speech model. |
| `xfer.py` | Train on one dataset and test on another, to see which layer carries over. |
| `xn.py` | Test whether scaling each dataset separately improves carrying over. |
| `meldw.py` | Test whether adding RAVDESS to the training clips helps. |
| `comb.py` | Test whether adding conversational speech from MELD helps. |
| `base_cal.py` | Test whether subtracting each speaker's own neutral voice helps. |
| `probe.py` | Test a published emotion model as it is, without new training. |
| `old.py` | Run the emotion model this website used first, for comparison. |
| `oldrep.py` | Report the accuracy of that first model. |
| `ens.py` | Compare averages of several Whisper layers. |
| `catana.py` | Compare the large WavLM model with Whisper, alone and together. |
| `cat2.py` | The same comparison with all of the training speech. It led to ../train_second.py. |

## Fine-tune

| File | Purpose |
|---|---|
| `ft.py` | Fine-tune Whisper layers 5 to 8. The final version of this is ../train_affect.py. |
| `ftrep.py` | Report the accuracy of a fine-tuned model. |
| `fin.sh` | Train both final models, one after the other. |

## Export and check

| File | Purpose |
|---|---|
| `net_export.py` | Describe the whole model, from sound to emotion, as one file for the browser. |
| `exp_run.py` | Write that file, then make it smaller. |
| `chk.py` | Check that the smaller file gives the same answers. |
| `ex1.py` | Export the first of the two final models. |
| `ex2.py` | Export the second final model and check it. |
| `brcmp.py` | Check that the browser and Python give the same answers. Uses br.mjs. |
| `br.mjs` | Run the website's own emotion estimate in Chromium on saved sound. |
| `pair.py` | Compare the new and first models on ESD, with a confidence interval. |
| `piece.py` | Compare listening in 3-second and 8-second pieces. |
| `tst.sh` | Test the new, first, and phone models. |
