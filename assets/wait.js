/* ==========================================================================
   ACT "please wait" message, shared by the spoken tests
   ==========================================================================
   Speech becomes words on the person's own device, so the page must stay open.
   This tells them about how long. It starts from a typical time, then learns
   how fast this device is and remembers that for the next test.

     const waiting = ACTWait.create(status, bar)
     waiting.start(audioSeconds, most)  show the message for this much recording.
                                    most is optional: how many times longer it
                                    may take if parts must be heard again
     waiting.downloading(fraction)  the speech model is still arriving
     waiting.stop(message)          finished, or failed
     ACTWait.learn(work, audio)     seconds of work that some audio needed

     status   element that receives the text
     bar      the progress bar, with one element inside that fills it

   Load before review.js and animal-naming/recorder.js.
   ========================================================================== */

const ACTWait = (function () {
  "use strict";

  const SPEED_KEY = "act-speech-speed";  // seconds of work for each second of recording
  // Until a device has been timed. A MacBook Pro M1 Max took 36 seconds for a
  // 60-second Animal Naming recording. The phone value is a guess.
  const isHandheld = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
  const TYPICAL_SPEED = isHandheld ? 1 : 0.7;
  const KEEP_OPEN = " Keep this page open.";

  // How fast this device is, as far as we know
  function speed() {
    try { return Number(localStorage.getItem(SPEED_KEY)) || TYPICAL_SPEED; } catch (error) { return TYPICAL_SPEED; }
  }

  // Remember how long some work took. Very short recordings are not typical.
  function learn(work, audio) {
    if (audio < 5) return;
    try { localStorage.setItem(SPEED_KEY, (work / audio).toFixed(3)); } catch (error) { /* the typical time still works */ }
  }

  // "about 40 seconds" or "about 3 minutes", rounded up so it is rarely too short
  function inWords(seconds) {
    if (seconds <= 90) return "about " + Math.max(10, Math.ceil(seconds / 10) * 10) + " seconds";
    return "about " + Math.ceil(seconds / 60) + " minutes";
  }

  // One waiting message. Each test page makes one.
  function create(status, bar) {
    let ticker = 0;
    const fill = (fraction) => { bar.firstElementChild.style.transform = "scaleX(" + fraction + ")"; };
    // Change the text only when it differs, so screen readers do not repeat it
    const say = (text) => { if (status.textContent !== text) status.textContent = text; };

    // Show the time expected, and move the bar with the clock
    function start(audioSeconds, most = 1) {
      const expected = audioSeconds * speed() + 3;
      const began = Date.now();
      const message = "Please wait while we analyze and score your data. This takes " + inWords(expected) + (most > 1 ? ", or up to " + Math.ceil(expected * most / 60) + " minutes if some answers are hard to hear" : "") + "." + KEEP_OPEN;
      clearInterval(ticker);
      document.body.dataset.scoring = "yes";  // act.css hides "saved" until the score is ready
      bar.hidden = false;
      fill(0);
      say(message);
      ticker = setInterval(() => {
        const part = (Date.now() - began) / 1000 / expected;
        fill(Math.min(0.95, part));
        if (part > 1.3 * most) say("Please wait while we analyze and score your data. This is taking longer than usual, but it is still working." + KEEP_OPEN);
      }, 500);
    }

    // The first test in each browser also waits for the speech model
    function downloading(fraction) {
      clearInterval(ticker);
      document.body.dataset.scoring = "yes";
      bar.hidden = false;
      fill(fraction);
      say("Please wait while we get ready to score your data. The first test in each browser takes a few minutes longer." + KEEP_OPEN);
    }

    // Hide the bar and show the outcome
    function stop(message) {
      clearInterval(ticker);
      delete document.body.dataset.scoring;
      bar.hidden = true;
      say(message);
    }

    return { start, downloading, stop };
  }

  return { create, learn, speed, inWords };
})();
