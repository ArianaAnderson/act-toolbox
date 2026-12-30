/* ==========================================================================
   Draws docs/workflow-map.png from the workflow map in README.md
   Run from the checks/ folder, after "npm install" there:
        node ../docs/workflow-map.mjs

   Run it again whenever the map in README.md changes, so the two agree. It
   needs the internet, because the drawing tool, Mermaid, is downloaded.
   ========================================================================== */

import fs from "node:fs";
import { createRequire } from "node:module";

// Playwright is installed in checks/, where this is run
const playwright = createRequire(process.cwd() + "/")("playwright");
const read = (name) => new URL(name, import.meta.url);

// The first Mermaid block in the README is the workflow map
const map = fs.readFileSync(read("../README.md"), "utf8").match(/```mermaid\n([\s\S]*?)```/)[1];

const browser = await playwright.chromium.launch();
// Twice the usual detail, so the picture stays sharp when printed
const page = await browser.newPage({ viewport: { width: 1300, height: 900 }, deviceScaleFactor: 2 });
await page.setContent(`
  <body style="margin: 0; font-family: Arial">
    <div id="picture" style="padding: 28px; width: fit-content; background: #fff">
      <h1 style="color: #073363; margin: 0 0 18px; font-size: 28px">How an ACT visit works</h1>
      <div id="map"></div>
      <p style="color: #456; font-size: 15px; margin: 16px 0 0">Dashed lines happen only when they apply. The participant can start alone from a link.</p>
    </div>
    <script type="module">
      import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";
      mermaid.initialize({
        startOnLoad: false, theme: "base", flowchart: { useMaxWidth: true },
        themeVariables: { primaryColor: "#e8f3fc", primaryBorderColor: "#073363", primaryTextColor: "#0b2239", lineColor: "#456", fontSize: "17px", fontFamily: "Arial" }
      });
      const drawing = await mermaid.render("drawing", ${JSON.stringify(map)});
      document.getElementById("map").innerHTML = drawing.svg;
      document.body.dataset.ready = "yes";
    </script>`);
await page.waitForSelector("body[data-ready]", { timeout: 30000 });
await page.locator("#picture").screenshot({ path: read("workflow-map.png").pathname });
await browser.close();
