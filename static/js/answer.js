/* How the chat decides what to say.

   Questions are matched against two kinds of entries in kb.js:
   - guides (services): step-by-step answers for one task, such as getting a PAN;
   - topics: subjects with no guide yet, each naming the office that handles it.

   A term counts for less the more entries share it, so a word like "tax", which
   four entries use, can't settle an answer on its own. What the person wants to
   do (apply, renew, pay, replace, correct, check status, complain) is read
   separately, and a guide is only given when it covers that task.

   decide() returns one of:
     answer   a guide fits the subject and the task
     topic    no guide, but we know who handles it
     office   a guide fits the subject but not the task, so point to its office
     clarify  several entries fit about equally well: ask which one
     hello    a greeting and nothing else
     none     nothing fits

   It runs in the browser (window.NG_ANSWER) and in Node, where
   tools/test_chat.mjs checks it against tools/chat_cases.json on every build. */
(function (root) {
  "use strict";

  // What the person wants to do, in English, romanised Nepali and Devanagari.
  // "apply" is the default task, so it only counts when no other task is named.
  const TASKS = {
    apply: ["apply", "application", "get", "make", "new", "obtain", "register", "registration", "enrol", "enroll", "issue", "connection", "jadan",
      "banaune", "banauna", "banaunu", "line", "lina", "linu", "nikalne", "nikalna", "darta",
      "बनाउने", "बनाउन", "बनाउनु", "लिने", "लिन", "लिनु", "निकाल्ने", "निकाल्न", "नयाँ", "दर्ता", "आवेदन", "जडान"],
    renew: ["renew", "renewal", "extend", "extension", "expired", "expire", "expiry", "nabikaran", "nawikaran", "thapne",
      "म्याद", "नवीकरण", "नविकरण", "थप्ने", "थप्न"],
    pay: ["pay", "paying", "payment", "paid", "tirne", "tirna", "tirnu", "bujhaune", "bhuktani",
      "तिर्ने", "तिर्न", "तिर्नु", "बुझाउने", "भुक्तानी"],
    replace: ["lost", "lose", "missing", "stolen", "damaged", "torn", "duplicate", "replacement", "replace",
      "harayo", "haraye", "harayeko", "harayema", "pratilipi", "हरायो", "हराएमा", "हराएको", "हराए", "प्रतिलिपि", "च्यातियो"],
    correct: ["correct", "correction", "change", "update", "wrong", "mistake", "sansodhan", "sachyaune",
      "सच्याउने", "संशोधन", "परिवर्तन", "फेर्ने", "गलत"],
    status: ["status", "track", "ready", "progress", "kaha pugyo", "स्थिति", "कहाँ पुग्यो"],
    complain: ["complain", "complaint", "gunaso", "ujuri", "गुनासो", "उजुरी"],
  };
  const GREETING = ["hi", "hello", "hey", "namaste", "namaskar", "नमस्ते", "नमस्कार"];

  const WEIGHT = { title: 5, phrase: 4, term: 3, weak: 1 };
  const SURE = 1.5;   // the least score that answers without asking
  const CLOSE = 0.7;  // entries within this share of the best are offered together

  /* ---------- Words ---------- */
  const isLatin = (t) => /^[a-z0-9]+$/.test(t);
  // Endings romanised Nepali joins to a word: "passportko", "licensema".
  const ROMAN_TAILS = ["haruko", "harulai", "haru", "lai", "bata", "sanga", "ko", "ka", "ki", "ma", "le"];
  // Postpositions joined to Nepali nouns: "घरको", "जग्गामा".
  const NEPALI_TAILS = ["हरूलाई", "हरूको", "हरूमा", "हरू", "लाई", "बाट", "सँग", "देखि", "सम्म", "को", "का", "की", "मा", "ले"];

  function normalise(text) {
    return String(text || "").toLowerCase()
      .replace(/[\u200b-\u200d\ufeff]/g, "")
      .replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)))
      .replace(/[’']/g, "")
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
      .trim();
  }
  // The plain form of a word: plural and joined endings taken off.
  function stem(t) {
    if (isLatin(t)) {
      if (t.length > 4 && /ies$/.test(t)) return t.slice(0, -3) + "y";
      if (t.length > 4 && /(xes|ses|ches|shes)$/.test(t)) return t.slice(0, -2);
      if (t.length > 3 && /s$/.test(t) && !/(ss|us|is)$/.test(t)) return t.slice(0, -1);
      return t;
    }
    for (const tail of NEPALI_TAILS) if (t.length - tail.length >= 2 && t.endsWith(tail)) return t.slice(0, -tail.length);
    return t;
  }
  const words = (text) => normalise(text).split(" ").filter(Boolean).map(stem);

  // Typing mistakes: the optimal string alignment distance.
  function distance(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }

  // How well one word of the question matches one word of a term: 1, 0.8 for a near miss, or 0.
  function wordMatch(q, t) {
    if (q === t) return 1;
    if (isLatin(t)) {
      if (!isLatin(q)) return 0;
      for (const tail of ROMAN_TAILS) if (q === t + tail) return 1;
      if (t.length >= 5) {
        const allowed = t.length >= 9 ? 2 : 1;
        if (distance(q, t) <= allowed) return 0.8;
        for (const tail of ROMAN_TAILS) if (q.endsWith(tail) && distance(q.slice(0, -tail.length), t) <= allowed) return 0.8;
      }
      return 0;
    }
    // Nepali compounds start with the word: "जन्मदर्ता" holds "जन्म".
    return t.length >= 3 && q.startsWith(t) ? 1 : 0;
  }

  // Where a term occurs in the question, as { start, end, fit }, or null.
  function findTerm(qw, tw) {
    const n = tw.length;
    for (let i = 0; i + n <= qw.length; i++) {
      let fit = 1;
      for (let j = 0; j < n && fit; j++) fit = Math.min(fit, wordMatch(qw[i + j], tw[j]));
      if (fit) return { start: i, end: i + n, fit };
    }
    // Written together or apart: "lok sewa" and "loksewa", "जन्म दर्ता" and "जन्मदर्ता".
    // Only exact: a near miss of two joined words is chance ("to pay" is one letter from "today").
    const joined = tw.join("");
    if (joined.length >= 5) {
      for (let i = 0; i < qw.length; i++) {
        if (n > 1 && wordMatch(qw[i], joined) === 1) return { start: i, end: i + 1, fit: 1 };
        if (i + 1 < qw.length && wordMatch(qw[i] + qw[i + 1], joined) === 1) return { start: i, end: i + 2, fit: 1 };
      }
    }
    return null;
  }

  /* ---------- The index, built once from kb.js ---------- */
  let INDEX = null;
  function index() {
    if (INDEX) return INDEX;
    const KB = root.NG_KB;
    const entries = [
      ...KB.services.map((s) => ({ id: s.id, kind: "guide", item: s })),
      ...(KB.topics || []).map((t) => ({ id: t.id, kind: "topic", item: t })),
    ];
    const shared = new Map(); // term -> how many entries use it
    for (const e of entries) {
      e.terms = [];
      const add = (text, weight) => {
        const tw = words(text);
        if (!tw.length) return;
        const key = tw.join(" ");
        if (e.terms.some((x) => x.key === key)) return;
        e.terms.push({ key, tw, weight, text });
      };
      for (const t of [e.item.title.en, e.item.title.ne]) add(t, WEIGHT.title);
      for (const k of e.item.keywords || []) add(k, words(k).length > 1 ? WEIGHT.phrase : WEIGHT.term);
      for (const k of e.item.weak || []) add(k, WEIGHT.weak);
      e.unless = (e.item.unless || []).map(words).filter((tw) => tw.length);
      for (const x of e.terms) if (x.weight !== WEIGHT.title) shared.set(x.key, (shared.get(x.key) || 0) + 1);
    }
    for (const e of entries) for (const x of e.terms) x.share = x.weight === WEIGHT.title ? 1 : shared.get(x.key);
    const tasks = Object.entries(TASKS).map(([task, list]) => ({ task, terms: list.map(words) }));
    INDEX = { entries, byId: new Map(entries.map((e) => [e.id, e])), tasks, greet: GREETING.map(words) };
    return INDEX;
  }

  // The tasks a question names. Without any, apply is assumed only if it was named.
  function tasksIn(qw) {
    const found = index().tasks.filter(({ terms }) => terms.some((tw) => tw.length && qw.length && findExact(qw, tw))).map((t) => t.task);
    const specific = found.filter((t) => t !== "apply");
    return specific.length ? specific : found;
  }
  // Task words match exactly: a near miss of "pay" shouldn't change the answer.
  function findExact(qw, tw) {
    for (let i = 0; i + tw.length <= qw.length; i++) if (tw.every((w, j) => qw[i + j] === w)) return true;
    return false;
  }

  function scoreEntry(e, qw) {
    const hits = [];
    // Words inside a phrase the entry lists under `unless` don't count for it:
    // "date of birth" says nothing about registering a birth.
    const used = new Set();
    for (const tw of e.unless) {
      const at = findTerm(qw, tw);
      if (at) for (let i = at.start; i < at.end; i++) used.add(i);
    }
    for (const x of e.terms) {
      const at = findTerm(qw, x.tw);
      if (at) hits.push({ ...at, term: x, value: (x.weight / x.share) * at.fit });
    }
    // Each word of the question counts once, for the strongest term that uses it.
    hits.sort((a, b) => b.value - a.value || (b.end - b.start) - (a.end - a.start));
    let score = 0;
    const matched = [];
    for (const h of hits) {
      let free = true;
      for (let i = h.start; i < h.end; i++) if (used.has(i)) free = false;
      if (!free) continue;
      for (let i = h.start; i < h.end; i++) used.add(i);
      score += h.value;
      matched.push(h.term);
    }
    return { score, matched };
  }

  function covers(e, tasks) {
    if (e.kind !== "guide" || !tasks.length) return true;
    return tasks.some((t) => (e.item.does || ["apply"]).includes(t));
  }

  /* ---------- Deciding ---------- */
  function decide(question, forcedId) {
    const I = index();
    const qw = words(question);
    const tasks = tasksIn(qw);
    if (forcedId && I.byId.has(forcedId)) {
      const e = I.byId.get(forcedId);
      return { kind: e.kind === "guide" ? "answer" : "topic", id: e.id, tasks, choices: [], why: "chosen" };
    }
    const ranked = I.entries
      .map((e) => ({ e, ...scoreEntry(e, qw) }))
      .filter((r) => r.score > 0)
      .map((r) => ({ ...r, fits: covers(r.e, tasks) }))
      // A guide that covers the task outranks one that doesn't, at the same score.
      .sort((a, b) => b.score * (b.fits ? 1.15 : 1) - a.score * (a.fits ? 1.15 : 1));
    const scores = ranked.map((r) => [r.e.id, Math.round(r.score * 100) / 100]);

    if (!ranked.length) {
      const greeting = I.greet.some((tw) => findExact(qw, tw));
      return { kind: greeting ? "hello" : "none", id: null, tasks, choices: [], scores, why: greeting ? "greeting" : "no terms matched" };
    }

    const best = ranked[0];
    const close = ranked.filter((r) => r.score >= best.score * CLOSE);
    // Offer the entries that do what was asked; fall back to all of them if none do.
    const fitting = close.filter((r) => r.fits);
    const offer = (fitting.length ? fitting : close).slice(0, 4);

    if (best.score < SURE || offer.length > 1) {
      if (offer.length === 1 && best.score >= SURE) return resolve(offer[0], tasks, scores);
      // The word they share, to say what was unclear: "“tax” can mean a few things".
      const counts = new Map();
      for (const r of offer) for (const t of r.matched) counts.set(t.key, (counts.get(t.key) || 0) + 1);
      const sharedTerm = [...counts.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1])[0];
      const word = sharedTerm ? offer.flatMap((r) => r.matched).find((t) => t.key === sharedTerm[0]).text : null;
      return { kind: "clarify", id: null, tasks, choices: offer.map((r) => r.e.id), word, scores, why: best.score < SURE ? "weak match" : "close matches" };
    }
    return resolve(best, tasks, scores);
  }

  function resolve(r, tasks, scores) {
    const e = r.e;
    if (e.kind === "topic") return { kind: "topic", id: e.id, tasks, choices: [], scores, why: "topic" };
    if (!r.fits) return { kind: "office", id: e.id, tasks, choices: [e.id], scores, why: `guide doesn't cover: ${tasks.join(", ")}` };
    return { kind: "answer", id: e.id, tasks, choices: [], scores, why: "guide" };
  }

  const api = { decide, normalise, words, entry: (id) => { const e = index().byId.get(id); return e ? { kind: e.kind, item: e.item } : null; } };
  root.NG_ANSWER = api;
})(typeof window !== "undefined" ? window : globalThis);
