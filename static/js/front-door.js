/* "753 palikas into one."
   One dot per palika, coloured by province and placed roughly west to east.
   The dots gather into the twelve-rayed sun from the national flag, hold,
   then return to their provinces, on a loop. Hover a dot to see its province. */
(function () {
  "use strict";

  const canvas = document.getElementById("fd-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const wrap = canvas.parentElement;
  const tip = wrap.querySelector(".fd-tip");
  const caption = wrap.querySelector("[data-fd-caption]");
  const pauseBtn = wrap.querySelector("[data-fd='pause']");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const { lang, tr, digits } = window.NG;

  // West to east; x/y are cluster centres, a loose sketch of the map.
  const PROVINCES = [
    { n: 88, color: "#F7C548", x: 0.12, y: 0.36, name: { en: "Sudurpashchim", ne: "सुदूरपश्चिम" } },
    { n: 79, color: "#FF9F43", x: 0.27, y: 0.29, name: { en: "Karnali", ne: "कर्णाली" } },
    { n: 109, color: "#FF5A6E", x: 0.33, y: 0.58, name: { en: "Lumbini", ne: "लुम्बिनी" } },
    { n: 85, color: "#4CC38A", x: 0.49, y: 0.37, name: { en: "Gandaki", ne: "गण्डकी" } },
    { n: 119, color: "#E9EEF8", x: 0.63, y: 0.50, name: { en: "Bagmati", ne: "बागमती" } },
    { n: 136, color: "#A78BFA", x: 0.69, y: 0.74, name: { en: "Madhesh", ne: "मधेश" } },
    { n: 137, color: "#5AA9F5", x: 0.87, y: 0.58, name: { en: "Koshi", ne: "कोशी" } },
  ];
  const SPREAD = 0.0068; // cluster radius per sqrt(palikas), in widths

  // Seeded random so the layout is the same on every visit.
  let seed = 7531;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));

  const particles = [];
  PROVINCES.forEach((p, pi) => {
    const spread = SPREAD * Math.sqrt(p.n);
    for (let i = 0; i < p.n; i++) {
      const r = spread * Math.sqrt((i + 0.5) / p.n);
      const a = i * GOLDEN;
      particles.push({
        p: pi,
        ox: r * Math.cos(a) + (rand() - 0.5) * 0.004,
        oy: r * Math.sin(a) + (rand() - 0.5) * 0.004,
        phase: rand() * Math.PI * 2,
        delay: p.x * 0.55 + rand() * 0.12,
        arc: (rand() - 0.5) * 0.2,
      });
    }
  });

  // Sun targets: a sunflower disk plus twelve rays of 21 dots each (in heights).
  const RAYS = 12, PER_RAY = 21, R0 = 0.2;
  const DISK = particles.length - RAYS * PER_RAY;
  const targets = [];
  for (let i = 0; i < DISK; i++) {
    const r = R0 * Math.sqrt((i + 0.5) / DISK);
    targets.push([r * Math.cos(i * GOLDEN), r * Math.sin(i * GOLDEN)]);
  }
  for (let k = 0; k < RAYS; k++) {
    const theta = (k / RAYS) * Math.PI * 2 - Math.PI / 2;
    const half = (Math.PI / RAYS) * 0.62;
    for (let row = 0; row < 6; row++) {
      const count = 6 - row;
      const rr = R0 * 1.13 + R0 * 0.8 * (row / 5.2);
      const w = half * (1 - row / 6.2);
      for (let c = 0; c < count; c++) {
        const t = count === 1 ? 0 : (c / (count - 1)) * 2 - 1;
        targets.push([rr * Math.cos(theta + t * w), rr * Math.sin(theta + t * w)]);
      }
    }
  }
  const order = particles.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.forEach((pi, ti) => { particles[pi].bx = targets[ti][0]; particles[pi].by = targets[ti][1]; });

  // Loop: hold provinces, gather, hold sun, scatter.
  const HOLD_A = 2600, MOVE = 2800, HOLD_B = 4200;
  const CYCLE = HOLD_A + MOVE + HOLD_B + MOVE;
  let W = 0, H = 0;
  let progress = 0, clock = 0, cycleT = 0, lastT = 0, rafId = 0;
  let paused = false, visible = false, hover = -1;

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  function progressAt(t) {
    if (t < HOLD_A) return 0;
    if (t < HOLD_A + MOVE) return (t - HOLD_A) / MOVE;
    if (t < HOLD_A + MOVE + HOLD_B) return 1;
    return 1 - (t - HOLD_A - MOVE - HOLD_B) / MOVE;
  }

  function resize() {
    const rect = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function position(pt) {
    const local = ease(clamp01((progress - pt.delay * 0.42) / 0.58));
    const prov = PROVINCES[pt.p];
    const ax = prov.x * W + pt.ox * W, ay = prov.y * H + pt.oy * W;
    const bx = W / 2 + pt.bx * H, by = H * 0.47 + pt.by * H;
    const dx = bx - ax, dy = by - ay;
    const bend = Math.sin(local * Math.PI) * pt.arc;
    let x = ax + dx * local - dy * bend;
    let y = ay + dy * local + dx * bend;
    if (!paused && !reduced.matches) {
      x += Math.sin(clock * 0.0007 + pt.phase) * 1;
      y += Math.cos(clock * 0.0009 + pt.phase) * 1;
    }
    pt.x = x; pt.y = y;
  }

  function draw() {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    const radius = Math.max(1.5, Math.min(2.7, W / 200)) * (1 - 0.1 * progress);
    for (let pi = 0; pi < PROVINCES.length; pi++) {
      ctx.globalAlpha = hover >= 0 && hover !== pi ? 0.18 : 1;
      ctx.fillStyle = PROVINCES[pi].color;
      ctx.beginPath();
      const r = hover === pi ? radius * 1.35 : radius;
      for (const pt of particles) {
        if (pt.p !== pi) continue;
        position(pt);
        ctx.moveTo(pt.x + r, pt.y);
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    const labelAlpha = clamp01(1 - progress * 2.4);
    if (labelAlpha > 0) {
      ctx.globalAlpha = labelAlpha * 0.8;
      ctx.fillStyle = "#C9D4EC";
      ctx.font = `500 ${Math.max(10, Math.min(13, W / 38))}px Inter, "Noto Sans Devanagari", system-ui, sans-serif`;
      ctx.textAlign = "center";
      PROVINCES.forEach((p) => ctx.fillText(tr(p.name), p.x * W, p.y * H - SPREAD * Math.sqrt(p.n) * W - 9));
    }
    ctx.globalAlpha = 1;
    updateCaption();
  }

  let lastCaption = "";
  function updateCaption() {
    if (!caption) return;
    const text = progress > 0.5
      ? (lang() === "ne" ? "एउटै ढोका" : "One front door")
      : (lang() === "ne" ? `${digits(7)} प्रदेश, ${digits(753)} पालिका` : "7 provinces, 753 palikas");
    if (text !== lastCaption) { caption.textContent = text; lastCaption = text; }
  }

  function tick(t) {
    rafId = 0;
    const dt = lastT ? Math.min(64, t - lastT) : 16;
    lastT = t;
    if (!paused) {
      clock += dt;
      cycleT = (cycleT + dt) % CYCLE;
      progress = progressAt(cycleT);
    }
    draw();
    if (visible && !paused) rafId = requestAnimationFrame(tick);
  }
  function kick() {
    if (!rafId && visible && !paused && !reduced.matches) { lastT = 0; rafId = requestAnimationFrame(tick); }
  }

  function setPaused(p) {
    paused = p;
    if (pauseBtn) {
      pauseBtn.setAttribute("aria-pressed", String(p));
      const ne = lang() === "ne";
      pauseBtn.setAttribute("aria-label", p ? (ne ? "एनिमेसन चलाउनुहोस्" : "Play animation") : (ne ? "एनिमेसन रोक्नुहोस्" : "Pause animation"));
    }
    if (p) draw(); else kick();
  }

  function provinceAt(mx, my) {
    let best = -1, bestD = 12 * 12;
    for (const pt of particles) {
      const d = (pt.x - mx) ** 2 + (pt.y - my) ** 2;
      if (d < bestD) { bestD = d; best = pt.p; }
    }
    return best;
  }

  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    const mx = e.clientX - r.left, my = e.clientY - r.top;
    hover = provinceAt(mx, my);
    if (tip) {
      if (hover < 0) tip.hidden = true;
      else {
        const p = PROVINCES[hover];
        tip.textContent = lang() === "ne" ? `${tr(p.name)}: ${digits(p.n)} पालिका` : `${tr(p.name)}: ${p.n} palikas`;
        tip.style.left = `${mx}px`;
        tip.style.top = `${my}px`;
        tip.hidden = false;
      }
    }
    if (!rafId) draw();
  });
  canvas.addEventListener("pointerleave", () => { hover = -1; if (tip) tip.hidden = true; if (!rafId) draw(); });

  if (pauseBtn) pauseBtn.addEventListener("click", () => setPaused(!paused));

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) kick();
  }, { threshold: 0.2 }).observe(canvas);

  function applyMotionPreference() {
    if (reduced.matches) {
      progress = 1;
      if (pauseBtn) pauseBtn.hidden = true;
      draw();
    } else {
      if (pauseBtn) pauseBtn.hidden = false;
      kick();
    }
  }

  new ResizeObserver(resize).observe(wrap);
  document.addEventListener("ng:lang", () => { setPaused(paused); lastCaption = ""; draw(); });
  reduced.addEventListener("change", applyMotionPreference);
  resize();
  applyMotionPreference();
  if (document.fonts) document.fonts.ready.then(draw);
})();
