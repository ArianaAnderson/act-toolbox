"""
Checks the website in a browser on this computer, such as real Safari
======================================================================
Run from the repository folder, then open the address it prints:

    python3 checks/serve-local.py [voice.wav]

It serves the website to this computer only, with score storage turned off, so
nothing can reach the study's Google Sheet. checks/self-check.js opens every
page, answers forms, shows the Stroop practice, and sends its results here. They
are printed, saved in results.json in the computer's temporary folder, and the
program ends.

voice.wav is optional: a computer voice naming animals, to check speech to
text. Never use a participant's recording.
"""

import http.server
import json
import pathlib
import re
import sys
import tempfile
import threading

SITE = pathlib.Path(__file__).resolve().parent.parent  # the repository
VOICE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
RESULTS = pathlib.Path(tempfile.gettempdir()) / "results.json"
PORT = 8123


class Handler(http.server.SimpleHTTPRequestHandler):
    """Serves the website's files, with two changes and one extra address."""

    def __init__(self, *details):
        super().__init__(*details, directory=str(SITE))

    def do_GET(self):
        """Send one file."""
        name = self.path.split("?")[0]
        if name == "/assets/config.js":
            # Remove the storage address as the file is sent. The file itself
            # does not change.
            text = (SITE / "assets/config.js").read_text()
            self.reply(re.sub(r'storageUrl: ".*"', 'storageUrl: ""', text).encode(), "text/javascript")
        elif name == "/voice.wav" and VOICE:
            self.reply(VOICE.read_bytes(), "audio/wav")
        else:
            super().do_GET()

    def do_POST(self):
        """Receive the results, print them, and stop."""
        body = self.rfile.read(int(self.headers["Content-Length"]))
        self.reply(b"", "text/plain")
        RESULTS.write_bytes(body)
        for item in json.loads(body):
            print("ok   " if item["passed"] else "FAIL ", item["name"], "-", item["detail"])
        threading.Thread(target=self.server.shutdown).start()

    def reply(self, body, kind):
        """Send a finished response."""
        self.send_response(200)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *details):
        """Stay quiet about each file."""


if __name__ == "__main__":
    # 127.0.0.1 cannot be reached from other computers
    server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"Open http://localhost:{PORT}/checks/?report=1", flush=True)
    server.serve_forever()
