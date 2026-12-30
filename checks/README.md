# Automated checks

These open the website in a real browser, take each test like a participant, and compare the saved score with the right answer. The storage address is removed as files are served, so nothing reaches the study's Google Sheet.

## Run them

```bash
cd checks
npm install
pip install -r ../server/requirements.txt   # only server.mjs needs this
npm run browsers      # downloads Chromium, Firefox, and WebKit
node run-all.mjs      # every check in all three browsers
node pages.mjs webkit # one check in one browser
```

`speech.mjs` and `timing.mjs` also need a sound file of a computer voice. `node stroop.mjs voices chromium` takes the Stroop test with the real speech model and needs a folder of them, one for each color, such as `Samantha-red.wav`. Never use a participant's recording, and never add recordings to this public repository.

## Check the public website

`node live.mjs voice.wav chromium` takes every test on the public website as TEST01 and **saves about 45 rows in the study's Google Sheet**. Add `ACT_ONLY=spoken` for the spoken tests only. For Stroop, run `ACT_LIVE=1 node stroop.mjs voices chromium`. Leave TEST01 out of every analysis.

## What they cannot show

- WebKit is the engine inside Safari, but it is not Safari. The copy used here cannot record, so a stand-in is used. To check real Safari, run `python3 checks/serve-local.py` from the main folder and open the address it prints in Safari.
- They do not test a real phone, a real microphone, or a real person's speech. Open `checks/` on the live website to check a phone.

The purpose of each file is in the [main README](../README.md#every-file-and-its-purpose).
