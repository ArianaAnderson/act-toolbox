# Automated checks

These open the website in a real browser, take each test like a participant, and compare the saved score with the right answer. The storage address is removed as files are served, so nothing reaches the study's Google Sheet.

## Run them

```bash
cd checks
npm install
npm run browsers      # downloads Chromium, Firefox, and WebKit
node run-all.mjs      # every check in all three browsers
node pages.mjs webkit # one check in one browser
```

`speech.mjs` and `timing.mjs` also need a sound file of a computer voice. Never use a participant's recording, and never add recordings to this public repository.

## What they cannot show

- WebKit is the engine inside Safari, but it is not Safari. The copy used here cannot record, so a stand-in is used. To check real Safari, run `python3 checks/serve-local.py` from the main folder and open the address it prints in Safari.
- They do not test a real phone, a real microphone, or a real person's speech. Open `checks/` on the live website to check a phone.

The purpose of each file is in the [main README](../README.md#every-file-and-its-purpose).
