// Draws the share images (Open Graph, 1200×630) for every page, guide and topic, and the
// apple-touch-icon, with a local Chrome. Run it when titles change, then commit the images:
//
//   node tools/og_images.mjs          # writes static/img/og/<slug>.png and static/img/apple-touch-icon.png
//   CHROME=/path/to/chrome node tools/og_images.mjs
//
// What to draw comes from `python3 build.py --og-specs`. Needs a network connection for the fonts.
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "static/img/og");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const fixed = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  ];
  for (const f of fixed) if (fs.existsSync(f)) return f;
  // Browsers that Playwright downloaded.
  for (const dir of [path.join(os.homedir(), "Library/Caches/ms-playwright"), path.join(os.homedir(), ".cache/ms-playwright")]) {
    if (!fs.existsSync(dir)) continue;
    for (const sub of fs.readdirSync(dir).filter((d) => d.startsWith("chromium")).sort().reverse()) {
      for (const inner of fs.readdirSync(path.join(dir, sub))) {
        for (const name of ["chrome-headless-shell", "chrome", "Chromium.app/Contents/MacOS/Chromium"]) {
          const f = path.join(dir, sub, inner, name);
          if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
        }
      }
    }
  }
  throw new Error("No Chrome found. Set CHROME to a Chrome or Chromium binary.");
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const flag = fs.readFileSync(path.join(ROOT, "static/img/flag.svg"), "utf8");
// A pale Himalayan ridge along the bottom, the same on every image (seeded).
function ridge() {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const layer = (base, amp, step, fill) => {
    let d = `M0 160 L0 ${base}`;
    for (let x = 0; x <= 1200; x += step) d += ` L${x} ${(base - rand() * amp).toFixed(1)}`;
    return `<path d="${d} L1200 160 Z" fill="${fill}"/>`;
  };
  return `<svg viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true">${layer(70, 62, 46, "#EEF2F8")}${layer(110, 46, 34, "#E1E7F1")}${layer(140, 26, 26, "#D3DCEA")}</svg>`;
}
const range = ridge();
const FONTS = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600&family=Newsreader:opsz,wght@6..72,400;6..72,500&family=Noto+Sans+Devanagari:wght@500;600&family=Noto+Serif+Devanagari:wght@400&display=block">';
// The woven hem from the site's footer.
const hem = fs.readFileSync(path.join(ROOT, "src/partials/dhaka.html"), "utf8");

function card(s) {
  const kicker = s.kicker_ne || s.kicker_en
    ? `<p class="kicker"><span>${esc(s.kicker_ne)}</span><span class="dot">·</span><span>${esc(s.kicker_en)}</span></p>` : "";
  // lang="ne" gives the Nepali forms of झ and ९.
  return `<!DOCTYPE html><html lang="ne"><head><meta charset="utf-8">${FONTS}<style>
  * { box-sizing: border-box; margin: 0; }
  html, body { width: 1200px; height: 630px; overflow: hidden; background: #fff; }
  body { position: relative; padding: 64px 80px 0; color: #06122B; font-family: Inter, "Noto Sans Devanagari", sans-serif; }
  .top { display: flex; align-items: center; justify-content: space-between; }
  /* As in the site header: the flag is 1.21 times the text size, its bottom level with the bottom of the "p" and "g". */
  .brand { display: flex; align-items: flex-end; gap: 14px; font-family: Newsreader, serif; font-size: 38px; letter-spacing: -0.02em; color: #071D4A; }
  .brand span { display: block; line-height: normal; }
  .brand svg { height: 46px; width: auto; flex: none; filter: drop-shadow(0 3px 6px rgba(8, 24, 60, .16)); }
  .pill { font-size: 21px; font-weight: 500; color: #4A5468; background: #F2F4F7; padding: 10px 20px; border-radius: 999px; font-family: "Noto Sans Devanagari", Inter, sans-serif; }
  .titles { position: absolute; left: 80px; right: 80px; top: 160px; height: 270px; display: flex; flex-direction: column; justify-content: center; }
  .ne { font-family: "Noto Serif Devanagari", serif; font-size: 76px; line-height: 1.3; letter-spacing: 0; color: #06122B; }
  .en { font-family: Newsreader, serif; font-size: 46px; line-height: 1.15; letter-spacing: -0.025em; color: #4A5468; margin-top: 14px; }
  .kicker { position: absolute; left: 80px; right: 80px; bottom: 176px; display: flex; gap: 12px; font-size: 22px; font-weight: 500; color: #7A8396; font-family: "Noto Sans Devanagari", Inter, sans-serif; }
  .kicker .dot { color: #CDD3DD; }
  .range { position: absolute; left: 0; right: 0; bottom: 34px; height: 150px; }
  .range svg { width: 100%; height: 100%; }
  .hem { position: absolute; left: 0; right: 0; bottom: 0; height: 34px; line-height: 0; }
  .hem svg { display: block; width: 100%; }
</style></head><body>
  <div class="top"><div class="brand">${flag}<span>Nepal.gov.np</span></div><span class="pill">अवधारणा · Concept</span></div>
  <div class="titles"><p class="ne" id="ne">${esc(s.ne)}</p><p class="en" id="en" lang="en">${esc(s.en)}</p></div>
  ${kicker}
  <div class="range">${range}</div>
  <div class="hem">${hem}</div>
  <script>
    // Shrink the titles until both fit their box.
    window.fit = () => {
      const box = document.querySelector(".titles"), ne = document.getElementById("ne"), en = document.getElementById("en");
      let a = 78, b = 46;
      while ((ne.scrollHeight + en.scrollHeight + 14 > box.clientHeight || ne.scrollWidth > box.clientWidth) && a > 40) {
        a -= 2; b = Math.max(30, b - 1); ne.style.fontSize = a + "px"; en.style.fontSize = b + "px";
      }
    };
  </script>
</body></html>`;
}

function icon() {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 180px; height: 180px; background: #fff; display: grid; place-items: center; }
  svg { height: 120px; width: auto; margin-left: 8px; }
</style></head><body>${flag}<script>window.fit = () => {};</script></body></html>`;
}

async function main() {
  const specs = JSON.parse(execFileSync("python3", [path.join(ROOT, "build.py"), "--og-specs"], { encoding: "utf8" }));
  fs.mkdirSync(OUT, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "og-"));
  const chrome = spawn(findChrome(), ["--headless=new", "--hide-scrollbars", "--remote-debugging-port=0", `--user-data-dir=${tmp}`,
    "--no-first-run", "--no-default-browser-check", "--force-color-profile=srgb", "about:blank"], { stdio: "ignore" });
  try {
    let port;
    for (let i = 0; i < 100 && !port; i++) {
      try { port = fs.readFileSync(path.join(tmp, "DevToolsActivePort"), "utf8").split("\n")[0]; } catch { await sleep(100); }
    }
    let target;
    for (let i = 0; i < 50 && !target; i++) {
      try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page"); } catch { await sleep(100); }
    }
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener("open", r));
    let id = 0;
    const waiting = new Map();
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.id && waiting.has(msg.id)) { waiting.get(msg.id)(msg); waiting.delete(msg.id); }
    });
    const send = (method, params = {}) => new Promise((r) => { const n = ++id; waiting.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });

    async function shot(htmlText, file, width, height) {
      const page = path.join(tmp, "page.html");
      fs.writeFileSync(page, htmlText);
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      await send("Page.navigate", { url: `file://${page}` });
      for (let i = 0; i < 100; i++) {
        const r = await send("Runtime.evaluate", { expression: "document.readyState", returnByValue: true });
        if (r.result && r.result.result.value === "complete") break;
        await sleep(50);
      }
      await send("Runtime.evaluate", { expression: "document.fonts.ready.then(() => { window.fit(); return true; })", awaitPromise: true });
      await sleep(80);
      const r = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width, height, scale: 1 } });
      fs.writeFileSync(file, Buffer.from(r.result.data, "base64"));
    }

    for (const s of specs) {
      await shot(card(s), path.join(OUT, `${s.slug}.png`), 1200, 630);
      console.log(`og/${s.slug}.png`);
    }
    await shot(icon(), path.join(ROOT, "static/img/apple-touch-icon.png"), 180, 180);
    console.log("apple-touch-icon.png");
    ws.close();
  } finally {
    // Wait for Chrome to close before removing its profile folder.
    const exited = new Promise((r) => chrome.once("exit", r));
    chrome.kill();
    await Promise.race([exited, sleep(3000)]);
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* the OS cleans its temp folder */ }
  }
}

main().catch((e) => { console.error(e.message); process.exit(1); });
