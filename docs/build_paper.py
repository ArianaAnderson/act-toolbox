#!/usr/bin/env python3
"""Make the web page of the research paper from its text.

    python3 docs/build_paper.py

Reads docs/AFFECT_PAPER.md and writes affect-paper/index.html. Change the text
in the .md file and run this again; never edit the page by hand. The header,
fonts, icon, and footer are copied from materials/index.html, so the pages
match. Needs pandoc.
"""
import re
import subprocess
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
GITHUB = "https://github.com/ArianaAnderson/act-toolbox/blob/main/"

NOTE = """<!--
  Research paper on ACT's emotion and voice arousal models
  ========================================================
  MADE BY docs/build_paper.py from docs/AFFECT_PAPER.md. Do not edit by hand.
-->"""


def main():
    """Convert the text, fix its links, and put it inside the site's page."""
    body = subprocess.run(["pandoc", "--from", "gfm", "--to", "html", "--wrap", "none", str(SITE / "docs" / "AFFECT_PAPER.md")], check=True, capture_output=True, text=True).stdout
    # Figures sit in docs/figures. Links to other files open them on GitHub
    body = body.replace('src="figures/', 'src="../docs/figures/')
    body = body.replace('href="../', 'href="' + GITHUB)
    # Wide tables scroll sideways on phones instead of stretching the page
    body = body.replace("<table>", '<div class="table-scroll wraps" tabindex="0" role="group" aria-label="Table"><table>').replace("</table>", "</table></div>")
    page = (SITE / "materials" / "index.html").read_text()
    page = re.sub(r"<!--.*?-->", lambda _: NOTE, page, count=1, flags=re.S)
    page = page.replace("<title>Project materials", "<title>Emotion from the voice: research paper")
    page = re.sub(r'(<meta name="description" content=")[^"]*', r"\1How ACT's emotion and voice arousal models were trained and tested.", page)
    page = re.sub(r'(<main class="wrap article)(">).*?(</main>)', lambda m: m[1] + " paper" + m[2] + "\n" + body + "  " + m[3], page, flags=re.S)
    (SITE / "affect-paper" / "index.html").write_text(page)


if __name__ == "__main__":
    main()
