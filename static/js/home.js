/* Homepage only: the statement whose words sharpen in one after another (its icons
   are buttons), the slowly scrolling wall of office logos, and the example questions
   drifting under the hero's ask box. */
(function () {
  "use strict";

  const NG = window.NG;
  const { reducedMotion, esc, tr, lang } = NG;

  /* ---------- Hero photos: round the country, one every few seconds ---------- */
  // Today's photo comes with the page; the next one loads only when it's due, then fades in
  // over the last. Moves only while the hero is on screen, the tab is visible and nobody has
  // paused it. Stays still for reduced motion and data saver. The credit changes with it.
  (function initHeroPhotos() {
    const card = document.querySelector(".hero-card");
    const listEl = document.getElementById("hero-photos");
    const btn = card && card.querySelector("[data-hero-pause]");
    let photos = [];
    try { photos = JSON.parse(listEl ? listEl.textContent : "[]"); } catch (e) { photos = []; }
    const saveData = navigator.connection && navigator.connection.saveData;
    if (!card || photos.length < 2 || reducedMotion.matches || saveData) return;
    const ROOT = document.documentElement.dataset.root || "./";
    const credit = card.querySelector(".photo-credit");
    const EVERY = 8000;
    let index = 0, timer = null, inView = true, paused = false, busy = false;

    btn.hidden = false;
    const label = () => {
      const l = document.documentElement.dataset.lang;
      const text = paused ? (l === "ne" ? "तस्बिर चलाउनुहोस्" : "Play the photos") : (l === "ne" ? "तस्बिर रोक्नुहोस्" : "Pause the photos");
      btn.setAttribute("aria-label", text);
      btn.setAttribute("aria-pressed", String(paused));
    };
    label();

    function creditFor(p) {
      return `<span lang="en">${esc(p.place.en)}, ${esc(p.province.en)}.</span><span lang="ne">${esc(p.place.ne)}, ${esc(p.province.ne)}।</span> Photo: ${esc(p.author)}, <a href="${esc(p.page)}" rel="noopener">${esc(p.license)}</a>`;
    }
    function next() {
      if (busy) return;
      busy = true;
      const p = photos[(index + 1) % photos.length];
      const img = new Image();
      img.className = "hero-photo";
      img.alt = "";
      img.decoding = "async";
      img.sizes = "100vw";
      img.style.objectPosition = p.position;
      img.style.filter = `brightness(${p.brightness || 1})`;
      img.srcset = `${ROOT}assets/img/photos/${p.slug}-1280.jpg 1280w, ${ROOT}assets/img/photos/${p.slug}-1920.jpg 1920w`;
      img.src = `${ROOT}assets/img/photos/${p.slug}-1920.jpg`;
      // A short dip, never a double exposure: the old photo fades to the card's deep blue,
      // then the new one fades in and settles.
      img.decode().then(() => new Promise((done) => {
        const current = [...card.querySelectorAll(".hero-photo")];
        card.classList.add("is-changing");
        current.forEach((old) => old.classList.add("is-leaving"));
        if (credit) credit.classList.add("is-changing");
        setTimeout(() => {
          current[current.length - 1].after(img);
          current.forEach((old) => old.remove());
          requestAnimationFrame(() => requestAnimationFrame(() => img.classList.add("is-loaded")));
          if (credit) { credit.innerHTML = creditFor(p); credit.classList.remove("is-changing"); }
          index = (index + 1) % photos.length;
          setTimeout(() => { card.classList.remove("is-changing"); done(); }, 1200);
        }, 460);
      })).catch(() => {}).finally(() => { busy = false; });
    }
    function sync() {
      const run = inView && !paused && !document.hidden;
      if (run && !timer) timer = setInterval(next, EVERY);
      if (!run && timer) { clearInterval(timer); timer = null; }
    }
    btn.addEventListener("click", () => { paused = !paused; label(); sync(); });
    document.addEventListener("visibilitychange", sync);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync(); }, { threshold: 0.25 }).observe(card);
    }
    sync();
  })();

  /* ---------- Statement reveal ---------- */
  const paras = Array.from(document.querySelectorAll(".reveal"));

  // Wrap each word of the text (not the image tokens) in a span.
  paras.forEach((p) => {
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (!walker.currentNode.parentElement.closest(".tok")) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        const span = document.createElement("span");
        span.className = "w";
        span.textContent = part;
        frag.appendChild(span);
      });
      node.replaceWith(frag);
    });
  });

  // Words and icons sharpen in one after another, in reading order, when the statement comes
  // into view (as on america.gov); the fingerprint then scans once. CSS holds them back only
  // while html.motion is set, so with reduced motion everything is simply there.
  paras.forEach((p) => p.querySelectorAll(".w, .tok").forEach((el, i) => el.style.setProperty("--d", String(i))));
  const statement = document.querySelector(".statement");
  if (statement && "IntersectionObserver" in window) {
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      statement.classList.add("is-revealed");
      const p = paras.find((x) => x.offsetParent) || paras[0];
      const last = p ? p.querySelectorAll(".w, .tok").length : 0;
      if (!reducedMotion.matches) setTimeout(() => document.querySelectorAll(".tok-fp").forEach(scan), last * 42 + 700);
    }, { threshold: 0.35 });
    seen.observe(statement);
  }

  /* ---------- Seal wall ---------- */
  const media = document.querySelector("[data-seal-media]");
  if (media) {
    const wall = media.querySelector(".seal-wall");
    // Duplicate the seals so the wall can loop without a seam; copies are hidden from assistive tech.
    Array.from(wall.children).forEach((li) => {
      const copy = li.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      copy.querySelectorAll("a").forEach((a) => a.setAttribute("tabindex", "-1"));
      wall.appendChild(copy);
    });
    wall.classList.add("is-looping");
    const btn = media.querySelector("[data-seal-pause]");
    btn.addEventListener("click", () => {
      const paused = !media.classList.contains("is-paused");
      media.classList.toggle("is-paused", paused);
      btn.setAttribute("aria-pressed", String(paused));
    });
    if (reducedMotion.matches) btn.hidden = true;
  }

  /* ---------- Example questions drifting under the hero's ask box ---------- */
  const prompts = document.querySelector("[data-prompts] .hero-prompt-track");
  function renderPrompts() {
    if (!prompts) return;
    const chip = (q, copy) => `<button class="prompt-chip" type="button" data-q="${esc(q)}"${copy ? ' aria-hidden="true" tabindex="-1"' : ""}>${esc(q)}</button>`;
    const list = NG.examples();
    // A second, hidden copy lets the strip loop without a seam.
    prompts.innerHTML = list.map((q) => chip(q, false)).join("") + (reducedMotion.matches ? "" : list.map((q) => chip(q, true)).join(""));
  }
  renderPrompts();
  document.addEventListener("ng:lang", renderPrompts);

  /* ---------- The statement's icons are buttons, as on america.gov ---------- */
  const KB = window.NG_KB;
  const SETS = [["dop", "police", "nea"], ["police", "nea", "psc"], ["nea", "moha", "police"], ["donidcr", "police", "nea"]];
  let set = 0;
  const and = (names) => (lang() === "ne" ? names.join(", ").replace(/, ([^,]*)$/, " र $1") : names.join(", ").replace(/, ([^,]*)$/, " and $1"));
  function tipForLogos() {
    const names = SETS[set].map((id) => tr(KB.offices[id]));
    document.querySelectorAll("[data-tok-tip]").forEach((tip) => { tip.textContent = and(names); });
  }
  tipForLogos();
  document.addEventListener("ng:lang", tipForLogos);

  function scan(btn) {
    btn.classList.remove("is-scanning", "is-verified");
    void btn.offsetWidth; // restart the animation
    btn.classList.add("is-scanning");
    setTimeout(() => btn.classList.add("is-verified"), reducedMotion.matches ? 0 : 750);
    setTimeout(() => btn.classList.remove("is-scanning", "is-verified"), reducedMotion.matches ? 1600 : 2600);
  }

  document.addEventListener("click", (e) => {
    const btn = e.target instanceof Element && e.target.closest("[data-tok]");
    if (!btn) return;
    const kind = btn.dataset.tok;
    if (kind === "ask") {
      // Press the arrow: it points you to the ask box.
      btn.classList.remove("is-pressed"); void btn.offsetWidth; btn.classList.add("is-pressed");
      const bar = document.querySelector("[data-askbar]");
      const input = bar && bar.dataset.hidden === "false" ? bar.querySelector("input") : document.getElementById("hero-q");
      setTimeout(() => {
        if (input === document.getElementById("hero-q")) input.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "center" });
        input.focus({ preventScroll: true });
        if (bar && bar.dataset.hidden === "false") { bar.classList.remove("is-called"); void bar.offsetWidth; bar.classList.add("is-called"); }
      }, reducedMotion.matches ? 0 : 260);
    } else if (kind === "logos") {
      // Cycle the offices shown: each logo flips over to the next office's.
      set = (set + 1) % SETS.length;
      document.querySelectorAll(".tok-seals .tok-seal").forEach((disc) => {
        const n = Number(disc.style.getPropertyValue("--n")) || 0;
        const swap = () => { disc.innerHTML = NG.sealFor(SETS[set][n]); };
        if (reducedMotion.matches) { swap(); return; }
        setTimeout(() => {
          disc.classList.remove("is-flipping"); void disc.offsetWidth; disc.classList.add("is-flipping");
          setTimeout(swap, 220);
        }, n * 70);
      });
      tipForLogos();
    } else if (kind === "fp") {
      document.querySelectorAll(".tok-fp").forEach(scan);
    }
  });

})();
