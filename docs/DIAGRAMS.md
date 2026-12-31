# Where files come from and where data goes

Five pictures of the ACT website, drawn from the code on December 31, 2026. `docs/diagrams.mjs` draws them.

**Your trained models are not on Hugging Face.** The website loads them from this GitHub repository. Hugging Face supplies only the public Whisper models that turn speech into words. Nothing on the website uses Perplexity's cloud.

## 1. Where every file comes from

![GitHub supplies the pages, tests, scoring rules, and trained models. jsDelivr supplies the software that runs models. Hugging Face supplies Whisper. Google supplies fonts. All go to the browser, which works out the scores.](diagrams/1-where-files-come-from.png)

Read from: `assets/config.js`, `assets/transcriber.js`, and each test's `index.html`.

## 2. From opening the website to the final score

![Eight steps: open the Tests page, enter an ID, open a test, do it, score it in the browser, save it, send it to the Google Sheet, and show it.](diagrams/2-start-to-final-score.png)

Read from: `tests/tests.js`, `assets/session.js`, and each test's own files.

## 3. Voice Sample in detail

![Speech goes to Whisper for words, to the voice measures and arousal model, and, if staff press a button, to the voice emotion models. The words go to the word emotion model. Results become one row in the Google Sheet.](diagrams/3-voice-sample-detail.png)

Read from: `voice-sample/voice-sample.js`, `assets/voice.js`, `assets/transcriber.js`, `assets/arousal.js`, and `assets/word-emotion.js`.

## 4. Where participant data goes

![Records are kept in the browser and sent to a private Google Sheet. Recordings stay in memory unless staff save them. Uploading recordings is turned off.](diagrams/4-where-data-goes.png)

Read from: `assets/session.js`, `storage/Code.gs`, and `tests/records.js`. More detail: [Privacy and security](PRIVACY_SECURITY.md).

## 5. How the trained models got onto the website

![Public data and starting models were used for training in a temporary cloud workspace. The results were put in this repository: small copies for the website, full copies in a release.](diagrams/5-how-your-models-got-here.png)

Read from: [`reproduce/PATHS.md`](../reproduce/PATHS.md) and the [release](https://github.com/ArianaAnderson/act-toolbox/releases/tag/model-checkpoints-v2).
