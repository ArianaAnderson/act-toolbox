"""Text used by more than one of the model papers. See build_papers.py."""

REPO = "https://github.com/ArianaAnderson/act-toolbox/blob/main/"
FIGURES = "https://arianaanderson.github.io/act-toolbox/docs/papers/figures/"
WS = "/home/user/workspace"

HEAD = """ACT Toolbox, Laboratory of Computational Neuropsychology, UCLA. Draft of December 31, 2026. **Not peer reviewed.**

One of five papers. Four describe the models ACT uses: [Whisper voice emotion](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/WHISPER_VOICE_EMOTION.md), [WavLM voice emotion](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/WAVLM_VOICE_EMOTION.md), [voice arousal](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/VOICE_AROUSAL.md), and [emotion in the words](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/EMOTION_IN_WORDS.md). The fifth tests [training on YouTube ratings](https://github.com/ArianaAnderson/act-toolbox/blob/main/docs/papers/YOUTUBE_RATINGS.md), which was not adopted."""

INTRO_VOICE = """### 3.1 Scientific background

Emotion changes breathing, muscle tension, and the control of the vocal folds, and so can change the voice. A review of [104 studies of vocal expression and 41 of music](https://doi.org/10.1037/0033-2909.129.5.770) found that listeners recognize emotion well above chance from cues such as pitch, loudness, rate, and voice quality (Juslin and Laukka, 2003). Anger and joy tend to be loud, high, and bright, and sadness quiet, low, and dark. These are tendencies, not rules.

Three things must be kept apart: the emotion a person **shows**, the emotion a listener **hears**, and the emotion the person **feels**. The link between expression and feeling [varies between people and settings](https://doi.org/10.1177/1529100619832930) (Barrett et al., 2019, writing about faces).

### 3.2 Existing approaches

- **People.** Hearing the sound alone, people named the intended emotion in CREMA-D [40.9% of the time](https://pmc.ncbi.nlm.nih.gov/articles/PMC4313618/) (Cao et al., 2014).
- **Named measures.** Many studies compute pitch, loudness, and voice quality and give them to a classifier. [GeMAPS](https://ieeexplore.ieee.org/document/7160715/) is a standard set of such measures (Eyben et al., 2016).
- **Large speech models.** Networks trained on many hours of speech can be reused. [EMO-SUPERB](https://arxiv.org/abs/2402.13018) compared 15 of them on six data sets, and reported that 80.77% of published results in this field could not be reproduced (Wu et al., 2024).
- **Several channels.** Words, faces, and body signals can be added. ACT reports voice and words separately and does not use video.

### 3.3 Gaps

Much of the field uses acted speech and tests on the collection used for training. Accuracy usually [falls on other collections](https://doi.org/10.1109/T-AFFC.2010.8) (Schuller et al., 2010). A review of work on one popular data set found [wide differences in assumptions and testing](https://sail.usc.edu/publications/files/Antoniou-ICASSP2023.pdf) that make results hard to compare or repeat (Antoniou et al., 2023). We therefore report tests on other collections, every setting, and code that repeats the work."""

DATA_VOICE = """No recordings were made for this study. All are public, in English, and from people with no reported diagnosis. **No participant in an ACT study and no patient was included.**

#### Data used for training

**CREMA-D** ([paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC4313618/), [files](https://github.com/CheyneyComputerScience/CREMA-D), version `1658cd34`). 7,442 clips of 91 actors, 48 men and 43 women aged 20 to 74, saying 12 sentences in six emotions under theatre directors. Actors were recorded in a sound-attenuated room with a Panasonic AG-HPX170 video camera and a far-field microphone. The sound was stored as AAC at 48,000 Hz. By race: Caucasian 61, African American 22, Asian 7, unspecified 1. By ethnicity: Hispanic 10. All clips were used: 5,891 from 72 actors to train and 1,551 from 19 to test. Collection dates, distance to the microphone, and number of sessions: not found in the source.

**MELD** ([paper](https://aclanthology.org/P19-1050.pdf), [our copy](https://huggingface.co/datasets/ajyy/MELD_audio), version `90175e52`). About 13,000 lines from 1,433 conversations in the television show Friends, with several speakers, studio sound, and an audience. Three people labeled each line while watching the video. We used 2,550 lines from its training part: all that fit six emotions, up to a limit for common ones. Speaker age, sex, and microphones are not reported with the clips.

**CMU-MOSEI** ([paper](https://aclanthology.org/P18-1208.pdf), [our copy](https://audeering.github.io/audbcards/audb-public/cmu-mosei.html), version 1.2.4). 23,453 sentences, 65.9 hours, from 3,228 YouTube videos of about 1,000 people (57% men, 43% women) talking to a camera on 250 topics. Equipment and rooms vary and are unknown. This is the only **natural** speech in training. We used 5,800 clips from 1,382 videos. Age, race, and accent are not reported.

**EARS** ([paper](https://arxiv.org/pdf/2406.06185), [files](https://github.com/facebookresearch/ears_dataset)). 100 hours from 107 speakers aged 18 to 75 (44% men, 53% women, 3% non-binary), in an anechoic chamber with GRAS 40HH and 48BL microphones about 1 meter away, at 48,000 Hz and 32 bits. We used only the improvised recordings, about 30 seconds for each emotion, cut into pieces of up to 8 seconds: 1,230 pieces from 92 speakers.

#### Data used only for choices or tests

- **RAVDESS** ([paper](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0196391), [files](https://zenodo.org/records/1188976)): 24 Toronto actors, 12 men and 12 women, mean age 26.0 (SD 3.75, range 21 to 33), two sentences, professional studio, Rode NTK microphone at 20 cm, 48,000 Hz, 16 bits. Caucasian 20, East Asian 2, mixed 2. We used 1,056 speech clips in six emotions.
- **JL Corpus** ([paper](https://www.isca-archive.org/interspeech_2018/james18_interspeech.pdf)): 4 New Zealand actors, 2 men and 2 women, soundproofed room, AKG C460B microphone at 15 cm, 44,100 Hz, 16 bits. We used 960 clips in four emotions.
- **ESD** ([paper](https://arxiv.org/pdf/2105.14762), [our copy](https://huggingface.co/datasets/AbstractTTS/ESD_english)): 10 English speakers, ordinary indoor room, noise more than 20 dB below speech, 16,000 Hz. We used a random 12%: 1,715 clips in four emotions.
- **Emo-Emilia** ([page](https://huggingface.co/datasets/ASLP-lab/Emo-Emilia)): 1,400 real-world clips in Chinese and English. We used the 600 English clips in six emotions. Speakers are not described.
- **VocalAffectBench** ([page](https://huggingface.co/datasets/besimple-ai/vocal-affect-bench)): 280 longer performed clips, 16.6 to 85.9 seconds. We used 240 in six emotions, up to 60 seconds of each. Speakers are not described.

#### Included, left out, and missing

Included: English speech of at least 1 second with one of the six emotions. Left out: surprise and other emotions, tied labels, and every CMU-MOSEI video used in our earlier tests (817). We found no unreadable files in the clips used. One MELD test file of 235 seconds is probably a fault in the source; it served only as a development clip."""

DATA_TEXT = """No text was written for this study. All of it is public and in English.

#### Data used for training

| Source | What it is | Who wrote or labeled it | Texts used in training |
|---|---|---|---|
| [crowd-enVENT](https://aclanthology.org/2023.cl-1.1/) | 6,600 descriptions of an event that caused a given emotion | The writers themselves, online workers. **The closest to what was felt** | 3,756 from 1,508 writers |
| [EmpatheticDialogues](https://arxiv.org/html/1811.00207v5) | Descriptions of a situation that opened 24,850 conversations, 32 emotions | 810 US online workers, given the emotion to write about | 12,047 |
| [CMU-MOSEI](https://aclanthology.org/P18-1208.pdf), version 1.2.4 | What people said in YouTube videos, transcribed | 3 online workers with Mechanical Turk Master status, who saw and heard the video | 9,979 from 1,651 videos |
| [GoEmotions](https://arxiv.org/html/2005.00547v1), version `add49224` | 58,009 Reddit comments, 27 emotions and neutral | 82 readers; agreement (kappa) 0.24 to 0.39 | 36,147 with a single label |
| [MELD](https://aclanthology.org/P19-1050.pdf) | Lines from the TV show Friends | 3 viewers, majority vote, kappa 0.43 | 8,902 |

#### Data used only for tests

- **crowd-enVENT:** 1,042 texts from 416 writers in no other part.
- **CMU-MOSEI:** 1,602 transcripts from 368 videos in its own test part.
- **BRIGHTER** ([paper](https://openreview.net/pdf?id=iB5FbXmqUw), version `419566ac`): 1,382 English texts, mostly from Reddit, labeled by readers. It has no disgust label in English.
- **ISEAR** ([page](https://www.unige.ch/cisa/research/materials-and-online-research), [our copy](https://huggingface.co/datasets/gsri-18/ISEAR-dataset-complete), version `0434a780`): close to 3,000 students in 37 countries described a time they felt an emotion. We used 5,182 texts.
- **MELD:** 2,610 lines from its own test part.

**Sampling rate:** not applicable. The model reads text, never sound. For CMU-MOSEI and MELD the text is a transcript of speech.

**People.** Age, sex, race, and region of the writers were not carried into our files, so we cannot report results by group. No writer is known to have a diagnosis, and none took part in an ACT study.

**Included:** English texts whose label matches one of seven emotions. **Left out:** unlisted or tied labels, comments with several labels, texts found in both a test and the training data, and the 817 videos used in our earlier tests. In crowd-enVENT, texts about shame and guilt were used to train sadness but not to test it."""

ACOUSTIC_NOT_USED = """**Not used:** MFCCs, jitter, shimmer, cepstral peak prominence, formants, spectral centroid, roll-off, flux, zero-crossing rate, speech rate, and the GeMAPS, eGeMAPS, and ComParE sets."""

ETHICS = """- **Approval.** Only public data were used, with no contact with the people in it. **Whether UCLA requires an Institutional Review Board determination is to be confirmed by the authors.** Consent was handled by those who made each data set; MELD and CMU-MOSEI come from broadcast or posted video.
- **Terms.** Several sources allow noncommercial use only, and MELD comes from a copyrighted show. See the [license table](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/affect-training/README.md#licenses).
- **Privacy.** On the website, analysis happens on the participant's own device. Voices can identify people even without a name, so recordings are not uploaded. We publish totals only for the CMU-MOSEI videos.
- **Intended use.** Research description of a voice sample. **Not for** diagnosis, screening, lie detection, surveillance, hiring, or decisions about care or benefits."""

GUIDELINES = """This paper follows the headings of the outline supplied by Dr. Anderson, and draws on [TRIPOD+AI](https://www.bmj.com/content/385/bmj-2023-078378) (Collins et al., 2024) and on advice for speech emotion work by [Antoniou et al. (2023)](https://sail.usc.edu/publications/files/Antoniou-ICASSP2023.pdf) and [Wu et al. (2024)](https://arxiv.org/abs/2402.13018). A full TRIPOD+AI checklist has not been completed. This is not a clinical prediction model. The [MSP-Podcast corpus](https://lab-msp.com/MSP/MSP-Podcast.html), a large set of natural speech, needs an agreement with its owners and was not available to us directly."""

PACKAGES = """**Supplementary Table 1. Software used across ACT's speech models.** Section 4.15 says which this paper used.

| Package | Version | Used for |
|---|---|---|
| Python | 3.14.8 | Everything except the arousal measures |
| Node.js | 20.20.2 | Arousal measures, with the website's own code |
| torch | 2.16.0+cpu | Neural networks and training loops |
| transformers | 5.27.1 | Starting models, preparing their input, learning-rate schedule |
| tokenizers | 0.23.3 | Word pieces |
| scikit-learn | 1.10.0 | Logistic regression, comparison models, scoring |
| numpy | 2.5.5 | Arithmetic |
| scipy | 1.18.1 | Resampling, correlations |
| pandas | 3.1.2 | Tables |
| pyarrow | 27.0.0 | Reading data files |
| soundfile | 0.14.0 | Reading and writing sound |
| audb | 1.15.0 | CMU-MOSEI |
| onnx, onnxruntime | 1.24.0, 1.32.0 | Packaging and running the small versions |
| safetensors, huggingface_hub, requests | 0.8.0, 2.8.0, 2.34.2 | Saving and downloading |
| matplotlib | 3.11.2 | Figures |

Not used: librosa, openSMILE, Praat, webrtcvad, noisereduce, audiomentations, imbalanced-learn, XGBoost, torchaudio, Optuna, SHAP, statsmodels, seaborn.

**Computer:** a temporary cloud computer with Ubuntu 26.04.1, an Intel Xeon processor at 2.90 GHz (2 cores), and 7 GB of memory. **No graphics card, so no CUDA.** Random seed 0 unless stated."""


REFERENCES = {
    "antoniou": "Antoniou N, Katsamanis A, Giannakopoulos T, Narayanan S. Designing and evaluating speech emotion recognition systems: a reality check case study with IEMOCAP. ICASSP 2023. <https://sail.usc.edu/publications/files/Antoniou-ICASSP2023.pdf>",
    "barrett": "Barrett LF, Adolphs R, Marsella S, Martinez AM, Pollak SD. Emotional expressions reconsidered. Psychological Science in the Public Interest. 2019;20(1):1-68. <https://doi.org/10.1177/1529100619832930>",
    "boersma": "Boersma P. Accurate short-term analysis of the fundamental frequency and the harmonics-to-noise ratio of a sampled sound. Proceedings of the Institute of Phonetic Sciences. 1993;17:97-110. <https://www.fon.hum.uva.nl/paul/papers/Proceedings_1993.pdf>",
    "bone": "Bone D, Lee CC, Narayanan S. Robust unsupervised arousal rating. IEEE Transactions on Affective Computing. 2014;5(2):201-213. <https://doi.org/10.1109/TAFFC.2014.2326393>",
    "brighter": "BRIGHTER: human-annotated textual emotion recognition datasets. 2025. <https://openreview.net/pdf?id=iB5FbXmqUw>",
    "cao": "Cao H, Cooper DG, Keutmann MK, Gur RC, Nenkova A, Verma R. CREMA-D: Crowd-sourced Emotional Multimodal Actors Dataset. IEEE Transactions on Affective Computing. 2014;5(4):377-390. <https://doi.org/10.1109/TAFFC.2014.2336244>",
    "chen": "Chen S, Wang C, Chen Z, and others. WavLM: large-scale self-supervised pre-training for full stack speech processing. IEEE Journal of Selected Topics in Signal Processing. 2022;16(6):1505-1518. <https://arxiv.org/abs/2110.13900>",
    "collins": "Collins GS, Moons KGM, Dhiman P, and others. TRIPOD+AI statement. BMJ. 2024;385:e078378. <https://doi.org/10.1136/bmj-2023-078378>",
    "demszky": "GoEmotions: a dataset of fine-grained emotions. 2020. <https://arxiv.org/abs/2005.00547>",
    "envent": "crowd-enVENT: event descriptions and appraisals. Computational Linguistics. 2023. <https://aclanthology.org/2023.cl-1.1/>",
    "eyben": "Eyben F, and others. The Geneva Minimalistic Acoustic Parameter Set (GeMAPS) for voice research and affective computing. IEEE Transactions on Affective Computing. 2016. <https://ieeexplore.ieee.org/document/7160715/>",
    "goncalves": "Goncalves L, Salman AN, Naini AR, and others. Odyssey 2024 speech emotion recognition challenge: dataset, baseline framework, and results. Odyssey 2024. 2024:247-254. <https://doi.org/10.21437/odyssey.2024-35>",
    "guo": "Guo C, Pleiss G, Sun Y, Weinberger KQ. On calibration of modern neural networks. 2017. <https://arxiv.org/abs/1706.04599>",
    "james": "James J, Tian L, Watson CI. An open source emotional speech corpus for human robot interaction applications. Interspeech 2018. 2018:2768-2772. <https://doi.org/10.21437/Interspeech.2018-1349>",
    "juslin": "Juslin PN, Laukka P. Communication of emotions in vocal expression and music performance: different channels, same code? Psychological Bulletin. 2003;129(5):770-814. <https://doi.org/10.1037/0033-2909.129.5.770>",
    "kumar": "Emotion helps sentiment: a multi-task model for sentiment and emotion analysis. 2019. <https://arxiv.org/abs/1911.12569>",
    "livingstone": "Livingstone SR, Russo FA. The Ryerson Audio-Visual Database of Emotional Speech and Song (RAVDESS). PLOS ONE. 2018;13(5):e0196391. <https://doi.org/10.1371/journal.pone.0196391>",
    "mosi": "Zadeh A, Zellers R, Pincus E, Morency LP. MOSI: multimodal corpus of sentiment intensity and subjectivity analysis in online opinion videos. 2016. <https://arxiv.org/abs/1606.06259>",
    "poonawala": "Poonawala A. YouTube comment sentiment dataset. Hugging Face. 2025. <https://huggingface.co/datasets/AmaanP314/youtube-comment-sentiment>",
    "poria": "Poria S, Hazarika D, Majumder N, Naik G, Cambria E, Mihalcea R. MELD: a multimodal multi-party dataset for emotion recognition in conversations. ACL 2019. 2019:527-536. <https://doi.org/10.18653/v1/P19-1050>",
    "pruksachatkun": "Pruksachatkun Y, Phang J, Liu H, and others. Intermediate-task transfer learning with pretrained language models: when and why does it work? ACL 2020. 2020:5231-5247. <https://aclanthology.org/2020.acl-main.467/>",
    "radford": "Radford A, Kim JW, Xu T, Brockman G, McLeavey C, Sutskever I. Robust speech recognition via large-scale weak supervision. 2022. <https://arxiv.org/abs/2212.04356>",
    "rashkin": "Towards empathetic open-domain conversation models: a new benchmark and dataset (EmpatheticDialogues). 2019. <https://arxiv.org/abs/1811.00207>",
    "richter": "Richter J, Wu YC, Krenn S, and others. EARS: an anechoic fullband speech dataset benchmarked for speech enhancement and dereverberation. 2024. <https://arxiv.org/abs/2406.06185>",
    "russell": "Russell JA. A circumplex model of affect. Journal of Personality and Social Psychology. 1980;39(6):1161-1178. <https://doi.org/10.1037/h0077714>",
    "schuller": "Schuller B, Vlasenko B, Eyben F, and others. Cross-corpus acoustic emotion recognition: variances and strategies. IEEE Transactions on Affective Computing. 2010;1(2):119-131. <https://doi.org/10.1109/T-AFFC.2010.8>",
    "wu": "Wu H, Chou HC, Chang KW, and others. EMO-SUPERB: an in-depth look at speech emotion recognition. 2024. <https://arxiv.org/abs/2402.13018>",
    "zadeh": "Zadeh A, Liang PP, Poria S, Cambria E, Morency LP. Multimodal language analysis in the wild: CMU-MOSEI dataset and interpretable dynamic fusion graph. ACL 2018. 2018:2236-2246. <https://doi.org/10.18653/v1/P18-1208>",
    "zhao": "Zhao Z, Zhu X, Wang X, and others. Steering language model to stable speech emotion recognition via contextual perception and chain of thought. 2025. <https://arxiv.org/abs/2502.18186>",
    "zhou": "Zhou K, Sisman B, Liu R, Li H. Emotional voice conversion: theory, databases and ESD. Speech Communication. 2022;137:1-18. <https://arxiv.org/abs/2105.14762>",
}


# ---------- locations ----------
# One list of steps, used by the papers and by reproduce/PATHS.md.
T, WE, AR = (f"{WS}/act/voice-sample/{n}" for n in ("affect-training", "word-emotion", "arousal-model"))
STEPS = {   # model: (what, pwd, command, writes)
    "whisper": [
        ("Collect natural speech", T, f"python3 get_natural_speech.py {WS}/v2 {WS}/v2/tested.txt", "v2/clips.csv, v2/audio/"),
        ("Collect final tests", T, f"python3 get_final_tests.py {WS}/v2", "v2/final_tests.csv, v2/final_audio/"),
        ("Train the first version", f"{WS}/affect", "sh fin.sh (runs train_affect.py)", "affect/final/affect.pt"),
        ("Retrain", T, f"python3 retrain_affect.py {WS}/crema/wav {WS}/affect/meldtr/train {WS}/v2 {WS}/affect/testclips_path.csv {WS}/affect/final/affect.pt v1 --steps 3000", "v2/v1.pt, v2/v1.log"),
        ("Compare blends with the first version", T, f"python3 blend_affect.py {WS}/crema/wav {WS}/affect/meldtr/train {WS}/v2 {WS}/affect/testclips_path.csv {WS}/affect/final/affect.pt {WS}/v2/v1.pt 0 .5 .75 1", "v2/blend.log"),
        ("Package for the website", T, f"python3 export_v2.py {WS}/v2/v1.pt {WS}/v2/second_b.pt {WS}/v2", "act/voice-sample/affect-models/whisper-v2/"),
        ("Score the final tests", T, f"python3 final_voice.py {WS}/v2 {WS}/v2/checks.csv", "act/voice-sample/affect-training/final_voice.json")],
    "wavlm": [
        ("Collect natural speech", T, f"python3 get_natural_speech.py {WS}/v2 {WS}/v2/tested.txt", "v2/clips.csv, v2/audio/"),
        ("Collect final tests", T, f"python3 get_final_tests.py {WS}/v2", "v2/final_tests.csv, v2/final_audio/"),
        ("Fit the first version", f"{WS}/affect", "sh fin.sh (runs train_second.py)", "affect/final/second.pt, affect/final/second_features.npy"),
        ("List the clips", T, f"python3 list_clips.py {WS}/crema/wav {WS}/affect/meldtr/train {WS}/v2 {WS}/affect/testclips_path.csv", "v2/second_list.csv"),
        ("Measure the clips with WavLM", T, f"python3 second_features.py {WS}/v2/second_list.csv {WS}/v2/second_new", "v2/second_new/"),
        ("Fit seven settings and choose", T, f"python3 choose_second.py {WS}/v2 {WS}/affect/final 1", "v2/second_a.pt to second_g.pt, v2/cs2.log, v2/cs3.log"),
        ("Package for the website", T, f"python3 export_v2.py {WS}/v2/v1.pt {WS}/v2/second_b.pt {WS}/v2", "act/voice-sample/affect-models/wavlm-v2/"),
        ("Score the final tests", T, f"python3 final_voice.py {WS}/v2 {WS}/v2/checks.csv", "act/voice-sample/affect-training/final_voice.json")],
    "arousal": [
        ("Measure the clips", AR + " (*)", f"node extract_features.mjs {WS}/crema/wav {WS}/crema/features.csv", "crema/features.csv"),
        ("Train and test", AR + " (*)", f"python3 train_arousal.py {WS}/crema/features.csv {WS}/crema/demo.csv", "act/assets/arousal-model.js, act/voice-sample/arousal-model/results.json"),
        ("Test on other speech", AR + " (*)", f"python3 check_other_speech.py {WS}/affect/testclips_path.csv", "act/voice-sample/arousal-model/other_speech.json")],
    "words": [
        ("Collect the text", WE, f"python3 word_data.py {WS}/v2", "v2/texts.csv"),
        ("Train", WE, f"python3 train_words.py {WS}/v2 w1 --frozen 6", "v2/w1/, v2/q1.log"),
        ("Train the alternative (not used)", WE, f"python3 train_words.py {WS}/v2 w2 --frozen 6 --steps 2500 --shares envent=.25,empathetic=.15,mosei=.35,goemotions=.1,meld=.15", "v2/w2/, v2/w2.log"),
        ("Package for the website", WE, f"python3 export_words.py {WS}/v2/w1 {WS}/v2/words-w1", "act/voice-sample/word-models/words-v2/ (copied there)"),
        ("Score the final tests", WE, f"python3 compare_words.py {WS}/v2 test {WS}/v2/words-w1 80", "act/voice-sample/word-emotion/final_words.json"),
        ("Later test: collect YouTube text", WE, f"python3 get_youtube.py {WS}/v2", "v2/youtube.csv"),
        ("Later test: add comments", WE, f"python3 train_words_youtube.py {WS}/v2 yt-comments comments", "v2/yt-comments/"),
        ("Later test: add spoken opinions", WE, f"python3 train_words_youtube.py {WS}/v2 yt-spoken spoken", "v2/yt-spoken/"),
        ("Later test: package both", WE, f"python3 export_words.py {WS}/v2/yt-comments {WS}/v2/words-yt-comments (and the same for yt-spoken)", "v2/words-yt-comments/, v2/words-yt-spoken/"),
        ("Later test: score", WE, f"python3 compare_youtube.py {WS}/v2", "act/voice-sample/word-emotion/youtube_final.json")]}
# The YouTube paper: the text and the present model first, then its own steps
STEPS["youtube"] = STEPS["words"][:2] + STEPS["words"][3:4] + [(a.replace("Later test: ", "").capitalize(), b, c, d) for a, b, c, d in STEPS["words"][5:]] + [
    ("Count the texts", f"{WS}/act", f"python3 docs/papers/youtube_numbers.py {WS}/v2", "act/docs/papers/youtube_numbers.json")]
FOLDERS = {   # path under the workspace: (what is there, models that use it, where to get it now)
    "crema/wav": ("CREMA-D, 7,442 WAV files, 16,000 Hz", "whisper wavlm arousal", "[CREMA-D](https://github.com/CheyneyComputerScience/CREMA-D)"),
    "crema/demo.csv": ("CREMA-D actor age, sex, race, ethnicity", "arousal whisper wavlm", "Same"),
    "crema/features.csv": ("Voice measures of each CREMA-D clip", "arousal", "Remade by `extract_features.mjs`"),
    "affect/meldtr/train": ("MELD training sound, 2,550 FLAC files", "whisper wavlm", "[Copy on Hugging Face](https://huggingface.co/datasets/ajyy/MELD_audio)"),
    "affect/meld": ("MELD test sound, 2,610 files", "whisper wavlm", "[Copy on Hugging Face](https://huggingface.co/datasets/AudioLLMs/meld_emotion_test)"),
    "affect/jl, affect/esd, affect/ravdess": ("Acted speech for choices and tests", "whisper wavlm arousal", "Links in Section 4.2"),
    "affect/testclips_path.csv": ("List of acted development and test clips", "whisper wavlm arousal", "[`reproduce/dev_clips.csv`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/dev_clips.csv)"),
    "v2/audio": ("CMU-MOSEI and EARS clips", "whisper wavlm", "Remade by `get_natural_speech.py`"),
    "v2/clips.csv": ("List and labels of those 9,881 clips", "whisper wavlm", "Remade by `get_natural_speech.py`; not published, because it names real people's videos"),
    "v2/final_audio": ("Emo-Emilia and VocalAffectBench", "whisper wavlm", "Remade by `get_final_tests.py`"),
    "v2/texts.csv": ("All 91,656 texts with labels and parts", "words youtube", "Remade by `word_data.py`"),
    "v2/youtube.csv": ("Rated comments, spoken opinions, and movie reviews", "youtube", "Remade by `get_youtube.py`"),
    "~/audb/cmu-mosi": ("CMU-MOSI ratings and transcripts, version 1.1.1", "youtube", "[audEERING](https://audeering.github.io/audbcards/audb-public/cmu-mosi.html)"),
    "~/audb/cmu-mosei": ("CMU-MOSEI labels and transcripts, version 1.2.4", "whisper wavlm words youtube", "[audEERING](https://audeering.github.io/audbcards/audb-public/cmu-mosei.html)"),
    "~/.cache/huggingface/hub": ("Starting models", "whisper wavlm words youtube", "Versions in [`settings.json`](https://github.com/ArianaAnderson/act-toolbox/blob/main/reproduce/settings.json)")}
RELEASE = "https://github.com/ArianaAnderson/act-toolbox/releases/download/model-checkpoints-v2/"
MODELS = {   # model: (what, original path, permanent address)
    "whisper": [("Retrained, full precision", "v2/v1.pt", f"[voice_first_part.pt]({RELEASE}voice_first_part.pt), 114 MB"), ("First version, the starting point", "affect/final/affect.pt", f"[affect.pt]({RELEASE}affect.pt), 114 MB"),
                ("As used on the website, 8-bit", "act/voice-sample/affect-models/whisper-v2/", f"[whisper-v2]({REPO.replace('/blob/', '/tree/')}voice-sample/affect-models/whisper-v2), 65 MB")],
    "wavlm": [("Retrained classifiers, full precision", "v2/second_b.pt", f"[voice_second_part.pt]({RELEASE}voice_second_part.pt), 51 KB"), ("First version", "affect/final/second.pt", f"[second.pt]({RELEASE}second.pt), 51 KB"),
              ("As used on the website, 8-bit, with WavLM layers", "act/voice-sample/affect-models/wavlm-v2/", f"[wavlm-v2]({REPO.replace('/blob/', '/tree/')}voice-sample/affect-models/wavlm-v2), 141 MB")],
    "arousal": [("The whole model, 22 numbers", "act/assets/arousal-model.js", f"[arousal-model.js]({REPO}assets/arousal-model.js)")],
    "words": [("Retrained, full precision", "v2/w1/model.safetensors", f"[words.safetensors]({RELEASE}words.safetensors), 499 MB"),
              ("As used on the website, 8-bit", "act/voice-sample/word-models/words-v2/", f"[words-v2]({REPO.replace('/blob/', '/tree/')}voice-sample/word-models/words-v2), 126 MB")]}
MODELS["youtube"] = [("Present model, for comparison", "v2/w1/model.safetensors", MODELS["words"][0][2]),
    ("Comments added, full precision", "v2/yt-comments/", "None. Not used by ACT; can be retrained"), ("Spoken added, full precision", "v2/yt-spoken/", "None. Not used by ACT; can be retrained")]


def full(path):
    """The full path of a file or folder under the workspace."""
    return ", ".join(p.replace("~", "/home/user") if p.startswith("~") else f"{WS}/{p}" for p in path.split(", "))


def locations(which):
    """Where the data, the training, and the models were, with every pwd."""
    where = "It was trained" if which == "arousal" else "All training was done"
    out = [f"## Where everything is\n\n{where} in a **temporary cloud workspace** on December 30 and 31, 2026, not on a UCLA server or Dr. Anderson's computer. `pwd` for the workspace was `{WS}`. **That workspace will not last,** so the last column gives the permanent place.",
           "**Working folder (`pwd`) and command of each step**\n\n| Step | `pwd` | Command | Writes (inside the workspace) |\n|---|---|---|---|\n" + "\n".join(f"| {a} | `{b}` | `{c}` | `{d}` |" for a, b, c, d in STEPS[which])]
    if which == "arousal":
        out.append("(*) The folder of these scripts. The `pwd` from which they were first run was not recorded. Repeating them from this folder gives the identical model.")
    out.append("**Data folders**\n\n| Folder on the training computer | Contents | Where to get it now |\n|---|---|---|\n" + "\n".join(f"| `{full(p)}` | {a} | {c} |" for p, (a, b, c) in FOLDERS.items() if which in b.split()))
    out.append("**Model files**\n\n| Model | Path on the training computer | Permanent copy |\n|---|---|---|\n" + "\n".join(f"| {a} | `{full(b)}` | {c} |" for a, b, c in MODELS[which]))
    out.append(f"The repository was at `{WS}/act`, a copy of [ArianaAnderson/act-toolbox](https://github.com/ArianaAnderson/act-toolbox). The paths of all models are together in [`reproduce/PATHS.md`]({REPO}reproduce/PATHS.md).")
    return "\n\n".join(out)


STAGE = {"whisper": "data first voice check", "wavlm": "data first voice check", "arousal": "data arousal check", "words": "data words check"}
TESTED = {
    "whisper": "Packaging the saved weights again gave **files identical to the website's**. Starting the training again gave the same five development scores before any training, and the same loss after the first 100 of 3,000 steps (1.556). The remaining steps were not repeated, so the full training has not been reproduced from start to finish.",
    "wavlm": "Fitting the classifiers again on the saved WavLM averages gave a **file identical to the original**, and packaging it gave the website's files exactly. Measuring all clips again from the sound was not repeated. The averages of the 8,441 older clips were first computed by an earlier script ([`ext13.py`](https://github.com/ArianaAnderson/act-toolbox/blob/main/voice-sample/affect-training/experiments/ext13.py)) and saved in 16-bit precision. The present code keeps 32 bits, so a start from the sound can differ slightly.",
    "arousal": "Measuring was not needed again: training on the saved measures gave a **file identical to the one on the website**.",
    "words": "The first 200 of 1,500 steps were repeated, and the training loss was the same as the original at both points checked (2.369 and 1.475). The full training has not been repeated."}


def reproduce(which):
    """How to get the exact model, and how to retrain it."""
    if which == "youtube":   # these two models were not adopted, so they are not published
        return f"""## Retraining the models

The two new models were not adopted and are not published as files. The code and settings to train them again are public:

```bash
git clone https://github.com/ArianaAnderson/act-toolbox
cd act-toolbox/reproduce
pip install -r requirements.txt py3langid
sh retrain.sh ../../act-work data words youtube
```

The last stage collects the rated text, trains both models, and scores them against a retrained copy of the present one. **We have not run these commands from start to finish on an empty computer, and the training has not been repeated.** A retrained model may differ slightly, because rounding differs between computers. The comments file has no fixed version, so it could change.

Use beyond reading needs the lab's permission: see [the terms]({REPO}LICENSE.md)."""
    return f"""## Getting the exact model, and retraining it

**To have exactly this model, download it.** This checks each file's SHA-256 fingerprint. We ran it on December 31, 2026, and all 28 files were exact. No password is needed.

```bash
git clone https://github.com/ArianaAnderson/act-toolbox
cd act-toolbox/reproduce
python3 get_models.py ../../act-models --checkpoints
```

**To retrain it from public data:**

```bash
pip install -r requirements.txt
sh retrain.sh ../../act-work {STAGE[which]}
```

The [`reproduce/`]({REPO}reproduce/README.md) folder is separate from the website and explains every stage. Results are written to a new folder, so the published models are not changed.

**What we checked.** {TESTED[which]} Retraining on another processor or another version of PyTorch may give a slightly different model, because the order of rounding changes. The commands above that download the data have not been run from start to finish on an empty computer.

Access needs the lab's permission for use beyond reading: see [the terms]({REPO}LICENSE.md)."""
