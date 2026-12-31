/* Shared behaviour: language, menu, info popover, ask bars, the full-page chat,
   voice input, rotating examples, card tilt, services and sources lists. */
(function () {
  "use strict";

  const root = document.documentElement;
  const ROOT = document.documentElement.dataset.root || "/"; // "./" or "../": pages and assets are relative
  const HOME = document.documentElement.dataset.home || ROOT; // the root of this language: "./" or "./en/" and so on
  const KB = window.NG_KB;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  // directory.js loads after this file; a question asked from the address waits for it.
  const scriptsReady = new Promise((resolve) => {
    if (document.readyState === "complete") resolve();
    else document.addEventListener("DOMContentLoaded", resolve, { once: true });
  });

  const lang = () => (root.dataset.lang === "ne" ? "ne" : "en");
  const tr = (obj) => (obj ? obj[lang()] ?? obj.en : "");
  const NE_DIGITS = "०१२३४५६७८९";
  const digits = (value) => (lang() === "ne" ? String(value).replace(/\d/g, (d) => NE_DIGITS[d]) : String(value));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const domain = (url) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

  const UI = {
    steps: { en: "Steps", ne: "चरणहरू" },
    bring: { en: "Bring these", ne: "यी कागजात लैजानुहोस्" },
    where: { en: "Where to go", ne: "कहाँ जाने" },
    source: { en: "Official source", ne: "आधिकारिक स्रोत" },
    open: { en: "Open", ne: "खोल्नुहोस्" },
    note: { en: "Rules and fees can change. Confirm with the office before you go.", ne: "नियम र शुल्क फेरिन सक्छन्। जानुअघि कार्यालयसँग पुष्टि गर्नुहोस्।" },
    related: { en: "Related", ne: "सम्बन्धित" },
    helpful: { en: "Helpful", ne: "काम लाग्यो" },
    notHelpful: { en: "Not helpful", ne: "काम लागेन" },
    thanks: { en: "Thanks. Nothing was sent; this preview doesn’t collect feedback yet.", ne: "धन्यवाद। केही पठाइएन; यो नमुनाले अहिले प्रतिक्रिया सङ्कलन गर्दैन।" },
    copyLink: { en: "Copy a link to this answer", ne: "यो जवाफको लिङ्क कपी गर्नुहोस्" },
    copied: { en: "Link copied", ne: "लिङ्क कपी भयो" },
    contact: { en: "Contact the office", ne: "कार्यालयमा सम्पर्क" },
    thinking: { en: "Thinking…", ne: "सोच्दै…" },
    searchOffices: { en: "Search the office directory for “{q}”", ne: "कार्यालय निर्देशिकामा “{q}” खोज्नुहोस्" },
    missTitle: { en: "I couldn’t match that to a service yet.", ne: "यो प्रश्न अहिलेसम्म कुनै सेवासँग मिलाउन सकिएन।" },
    missBody: { en: "Try asking another way, pick one of these, or call Hello Sarkar on 1111 for help finding the right office.", ne: "अर्को तरिकाले सोध्नुहोस्, तलबाट छान्नुहोस्, वा सही कार्यालय पत्ता लगाउन हेलो सरकार ११११ मा फोन गर्नुहोस्।" },
    officesTitle: { en: "These offices match", ne: "यी कार्यालय मिल्छन्" },
    officesBody: { en: "Here are the closest matches from the directory of {n} government offices, with their own phone numbers and websites.", ne: "{n} सरकारी कार्यालयको निर्देशिकाबाट सबैभन्दा मिल्दा कार्यालय, तिनकै फोन नम्बर र वेबसाइटसहित।" },
    helloTitle: { en: "Namaste. What do you need today?", ne: "नमस्ते। आज के सहयोग चाहियो?" },
    helloBody: { en: "Describe it in your own words, in English or Nepali. These are asked most:", ne: "आफ्नै शब्दमा, नेपाली वा अङ्ग्रेजीमा लेख्नुहोस्। धेरै सोधिएका प्रश्न:" },
    browse: { en: "Browse all services", ne: "सबै सेवा हेर्नुहोस्" },
    working: { en: "Finding the right office", ne: "सही कार्यालय खोज्दै" },
    seeSteps: { en: "See the steps", ne: "चरणहरू हेर्नुहोस्" },
    noServices: { en: "No services match that. Try another word, or ask your question below.", ne: "कुनै सेवा भेटिएन। अर्को शब्द प्रयोग गर्नुहोस् वा तल प्रश्न सोध्नुहोस्।" },
    listening: { en: "Listening…", ne: "सुन्दै…" },
    micBlocked: { en: "Allow the microphone to speak your question", ne: "प्रश्न बोल्न माइक्रोफोनलाई अनुमति दिनुहोस्" },
    micNoSpeech: { en: "Didn’t catch that. Tap the mic and try again", ne: "सुनिएन। माइक थिचेर फेरि बोल्नुहोस्" },
    micOffline: { en: "Voice needs an internet connection", ne: "बोलेर सोध्न इन्टरनेट चाहिन्छ" },
    micNoNepali: { en: "This browser can’t recognise this language. Try Chrome", ne: "यो ब्राउजरले नेपाली बोली चिन्दैन। Chrome मा प्रयास गर्नुहोस्" },
    micNone: { en: "No microphone found", ne: "माइक्रोफोन भेटिएन" },
    micStarting: { en: "Starting the microphone…", ne: "माइक्रोफोन खुल्दैछ…" },
    micNoAudio: { en: "The browser couldn’t open the microphone. On a Mac, turn on your browser in System Settings → Privacy & Security → Microphone, then try again.", ne: "ब्राउजरले माइक्रोफोन खोल्न सकेन। म्याकमा System Settings → Privacy & Security → Microphone मा आफ्नो ब्राउजर खोलेर फेरि प्रयास गर्नुहोस्।" },
    clarifyTitle: { en: "Which one do you mean?", ne: "तपाईंलाई कुन चाहिएको हो?" },
    clarifyWord: { en: "“{w}” can mean a few things here. Pick the one you need:", ne: "यहाँ “{w}” ले केही फरक कुरा जनाउन सक्छ। आफूलाई चाहिएको छान्नुहोस्:" },
    clarifyBody: { en: "A few things match your question. Pick the one you need:", ne: "तपाईंको प्रश्नसँग केही कुरा मिल्छन्। आफूलाई चाहिएको छान्नुहोस्:" },
    noneOfThese: { en: "None of these?", ne: "यीमध्ये कुनै होइन?" },
    gapTitle: { en: "There’s no step-by-step guide for that yet.", ne: "यसका लागि चरणबद्ध जानकारी अहिले छैन।" },
    gapBody: { en: "{office} handles this. Contact them directly, or see the guide we do have:", ne: "यो काम {office} ले हेर्छ। सिधै सम्पर्क गर्नुहोस्, वा उपलब्ध जानकारी हेर्नुहोस्:" },
    whoHandles: { en: "Who handles it", ne: "कसले हेर्छ" },
    topicNote: { en: "There’s no step-by-step guide for this yet, so confirm the details with the office before you go.", ne: "यसका लागि चरणबद्ध जानकारी अहिले छैन, त्यसैले जानुअघि विवरण कार्यालयसँग पुष्टि गर्नुहोस्।" },
    findNear: { en: "Find a {kind} near you", ne: "नजिकको {kind} खोज्नुहोस्" },
    findPalika: { en: "Find your palika", ne: "आफ्नो पालिका खोज्नुहोस्" },
    directory: { en: "Office directory", ne: "कार्यालय निर्देशिका" },
    guide: { en: "Guide", ne: "जानकारी" },
    otherGroup: { en: "Who handles what", ne: "कुन काम कसले हेर्छ" },
    holidaysTitle: { en: "Coming public holidays", ne: "आगामी सार्वजनिक बिदा" },
    holidaysFrom: { en: "From the Ministry of Home Affairs’ list for 2083", ne: "गृह मन्त्रालयको २०८३ सालको सूचीबाट" },
    dayFixed: { en: "fixed national day; next year’s list not yet published", ne: "निश्चित राष्ट्रिय दिवस; आगामी वर्षको सूची प्रकाशित भइसकेको छैन" },
    today: { en: "Today", ne: "आज" },
    tool: { en: "Nepal.gov.np tool", ne: "Nepal.gov.np सुविधा" },
    convTitle: { en: "Convert a date", ne: "मिति रूपान्तरण" },
    convAD: { en: "AD date", ne: "ई.सं. मिति" },
    convBS: { en: "BS date", ne: "वि.सं. मिति" },
    convYear: { en: "Year", ne: "साल" },
    convMonth: { en: "Month", ne: "महिना" },
    convDay: { en: "Day", ne: "गते" },
    convRange: { en: "Covers BS {from}–{to} ({adFrom} to {adTo}).", ne: "वि.सं. {from}–{to} ({adFrom} देखि {adTo} सम्म) समेटिन्छ।" },
    nextHoliday: { en: "Next public holiday: {name}, {date} ({days})", ne: "अर्को सार्वजनिक बिदा: {name}, {date} ({days})" },
    inDays: { en: "in {n} days", ne: "{n} दिनपछि" },
    tomorrow: { en: "tomorrow", ne: "भोलि" },
    adLabel: { en: "AD", ne: "ई.सं." },
  };

  const ICON = {
    up: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6.5 9v8H3.5V9h3Zm0 0 3.3-5.7c.5-.9 1.9-.5 1.9.5V8h3.7c1 0 1.7.9 1.5 1.9l-1.3 5.7c-.2.8-.9 1.4-1.7 1.4H6.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    link: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8.6 11.4a3 3 0 0 0 4.2 0l2.7-2.7a3 3 0 0 0-4.2-4.2l-.9.9M11.4 8.6a3 3 0 0 0-4.2 0l-2.7 2.7a3 3 0 0 0 4.2 4.2l.9-.9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    phone: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6.6 3.5 8.4 7 7 8.6a9.7 9.7 0 0 0 4.4 4.4L13 11.6l3.5 1.8-.6 2.5c-.2.8-1 1.3-1.8 1.2A12.7 12.7 0 0 1 2.9 5.9c-.1-.8.4-1.6 1.2-1.8Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    mail: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.8" y="4.5" width="14.4" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m3.5 5.5 6.5 5 6.5-5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  };

  // Example questions rotated through the hero placeholder.
  const EXAMPLES = {
    en: ["How do I renew my driving licence?", "How do I apply for an e-passport?", "I’m going abroad for work. What do I need?", "How do I register my baby’s birth?", "How do I get a PAN number?", "How do I apply for Lok Sewa?", "How do I get citizenship?", "How do I extend my tourist visa?"],
    ne: ["सवारी चालक अनुमतिपत्र कसरी नवीकरण गर्ने?", "ई-राहदानी कसरी बनाउने?", "वैदेशिक रोजगारीमा जान के चाहिन्छ?", "बच्चाको जन्मदर्ता कसरी गर्ने?", "प्यान नम्बर कसरी लिने?", "लोक सेवाको फारम कसरी भर्ने?", "नागरिकता कसरी लिने?", "पर्यटक भिसा कसरी थप्ने?"],
  };

  /* ---------- Seals ---------- */
  const sealTpl = $("#seal-templates");
  function sealFor(officeId) {
    const el = sealTpl && sealTpl.content.querySelector(`[data-seal="${officeId}"]`);
    // Every ministry and department without its own mark uses the national emblem.
    return el ? el.innerHTML : `<img class="logo-img logo-mark" src="${ROOT}assets/img/logos/emblem.png" alt="" loading="lazy" decoding="async">`;
  }

  /* ---------- Language ---------- */
  function applyLangAttributes() {
    const l = lang();
    $$("[data-ph-en]").forEach((el) => { el.placeholder = l === "ne" ? el.dataset.phNe : el.dataset.phEn; });
    $$("[data-aria-en]").forEach((el) => el.setAttribute("aria-label", l === "ne" ? el.dataset.ariaNe : el.dataset.ariaEn));
    const title = l === "ne" ? root.dataset.titleNe : root.dataset.titleEn;
    if (title) document.title = title;
  }
  // Each language has its own address (/…/ and /en/…/): the language button opens the other
  // one, carrying over the chat's question (#q=…) and anything else in the address.
  function switchLang() {
    const next = lang() === "ne" ? "en" : "ne";
    try { localStorage.setItem("ng-lang", next); } catch (e) { /* private mode */ }
    const u = new URL(root.dataset.alt || "./", location.href);
    if (location.protocol === "file:" && u.pathname.endsWith("/")) u.pathname += "index.html";
    const params = new URLSearchParams(location.search);
    params.delete("lang");
    u.search = params.toString();
    u.hash = location.hash;
    location.href = u.href;
  }

  /* ---------- Matching ---------- */
  function normalise(text) {
    return " " + text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim() + " ";
  }
  // Links from outside data go in an href only if they're web addresses.
  const safeUrl = (u) => (typeof u === "string" && /^https?:\/\//i.test(u.trim()) ? u.trim() : "");
  const serviceById = (id) => KB.services.find((s) => s.id === id);
  const topicById = (id) => (KB.topics || []).find((t) => t.id === id);
  // A guide or a topic: both have a title, an office and related guides.
  const entryById = (id) => serviceById(id) || topicById(id);

  /* ---------- Sheets (the menu) ---------- */
  let openSheet = null;
  let lastFocus = null;

  function showSheet(el) {
    if (!el || !el.hidden) return;
    if (openSheet && openSheet !== el) hideSheet(openSheet, true);
    lastFocus = document.activeElement;
    el.hidden = false;
    openSheet = el;
    document.body.classList.add("no-scroll");
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("is-open")));
    updateAskbar();
  }
  function hideSheet(el, instant) {
    if (!el || el.hidden) return;
    el.classList.remove("is-open");
    const done = () => {
      el.hidden = true;
      if (openSheet === el) openSheet = null;
      if (!openSheet && !chatOpen) document.body.classList.remove("no-scroll");
      updateAskbar();
      if (!instant && lastFocus && document.contains(lastFocus)) lastFocus.focus();
    };
    if (instant || reducedMotion.matches) done(); else setTimeout(done, 380);
  }
  function trapFocus(e) {
    const box = openSheet || (chatOpen ? chat : null);
    if (e.key !== "Tab" || !box) return;
    const focusable = $$('a[href], button:not([disabled]):not([hidden]), input, summary, [tabindex]:not([tabindex="-1"])', box).filter((el) => el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- Chat: a full page over the current one, as america.gov does ---------- */
  const chat = $("#chat");
  const menu = $("#menu");
  const log = chat && $(".chat-log", chat);
  const scroller = chat && $(".chat-scroll", chat);
  const composer = chat && $(".chat-composer", chat);
  const convo = [];
  let chatOpen = false;
  let chatPushed = false;
  let chatReturn = null;
  let pending = false;

  function chipsFor(ids) {
    return ids.map((id) => {
      const s = entryById(id);
      return s ? `<button class="chip" type="button" data-service="${s.id}">${esc(tr(s.title))}</button>` : "";
    }).join("");
  }
  // One row per option: the office's seal, what it is, and who runs it.
  function choiceRows(ids) {
    return `<ul class="choices">${ids.map((id) => {
      const s = entryById(id);
      if (!s) return "";
      const office = KB.offices[s.office];
      return `<li><button class="choice" type="button" data-service="${s.id}">
        <span class="rm-seal">${office ? sealFor(s.office) : CALENDAR_ICON}</span>
        <span class="choice-text"><b>${esc(tr(s.title))}</b><small>${esc(office ? tr(office) : tr(UI.tool))}</small></span>
        <svg class="choice-go" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10h10m-4-4 4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button></li>`;
    }).join("")}</ul>`;
  }

  function answerLink(q) {
    return new URL(`${HOME}#q=${encodeURIComponent(q)}`, location.href).href;
  }
  // The address of a guide's or topic's own page (see tools/seo.py).
  const pageFor = (id) => (id === "passport" ? "passport/" : `services/${id}/`);
  function actions(turn) {
    const r = turn.res || {};
    const link = (r.kind === "answer" || r.kind === "topic") && r.id
      ? new URL(`${HOME}${pageFor(r.id)}`, location.href).href
      : answerLink(turn.q);
    return `<div class="answer-actions" data-feedback>
      <span class="fb-group"><button type="button" data-fb aria-label="${esc(tr(UI.helpful))}">${ICON.up}</button><button type="button" data-fb aria-label="${esc(tr(UI.notHelpful))}"><span style="display:grid;transform:rotate(180deg)">${ICON.up}</span></button></span>
      <button class="fb-solo" type="button" data-copy="${esc(link)}" aria-label="${esc(tr(UI.copyLink))}">${ICON.link}</button>
      <span class="fb-status" role="status"></span></div>`;
  }

  // The responsible office's own contacts, from GovTech Nepal's directory (office-contacts.js).
  function contactBlock(officeId) {
    const c = window.NG_CONTACTS && window.NG_CONTACTS.offices[officeId];
    if (!c) return "";
    const lines = (c.ph || []).concat(c.tf || []).filter((line) => line[1]).slice(0, 2);
    const mails = (c.em || []).slice(0, 1);
    if (!lines.length && !mails.length) return "";
    const D = window.NG_DIR;
    const shown = (tel) => (D ? D.prettyTel(tel) : tel);
    return `<div class="answer-contact"><h4>${esc(tr(UI.contact))}</h4>
      <div class="contact-row">${lines.map(([text, tel]) => `<a class="btn btn-soft" href="tel:${esc(tel)}" title="${esc(text)}">${ICON.phone}<span>${esc(shown(tel))}</span></a>`).join("")}${mails.map((m) => `<a class="btn btn-soft" href="mailto:${esc(m)}">${ICON.mail}<span>${esc(m)}</span></a>`).join("")}</div>
      ${D ? D.creditLine(c.r, c.src) : ""}</div>`;
  }

  // The office's website, or for a palika, the directory of all 753.
  function sourceCard(officeId, label) {
    const office = KB.offices[officeId];
    const seal = sealFor(officeId);
    if (office.local) {
      return `<a class="source-card" href="${HOME}offices/#level=local">
        <span class="rm-seal">${seal}</span>
        <span class="source-meta"><span class="source-label">${esc(tr(UI.directory))}</span><span class="source-name">${esc(tr(UI.findPalika))}</span><span class="source-url">Nepal.gov.np/offices</span></span>
        <span class="source-go btn btn-navy">${esc(tr(UI.open))}</span></a>`;
    }
    return `<a class="source-card" href="${office.url}" rel="noopener">
        <span class="rm-seal">${seal}</span>
        <span class="source-meta"><span class="source-label">${esc(tr(label || UI.source))}</span><span class="source-name">${esc(tr(office))}</span><span class="source-url">${esc(domain(office.url))}</span></span>
        <span class="source-go btn btn-navy">${esc(tr(UI.open))}</span></a>`;
  }
  const searchLinks = (q) => `<p class="answer-note"><a href="${HOME}offices/#find=${encodeURIComponent(q)}">${esc(tr(UI.searchOffices).replace("{q}", q))}</a> · <a href="${HOME}services/">${esc(tr(UI.browse))}</a></p>`;

  function renderAnswer(turn) {
    const r = turn.res;
    if (r.kind === "hello") {
      return `<div class="chat-empty"><h3>${esc(tr(UI.helloTitle))}</h3><p>${esc(tr(UI.helloBody))}</p><div class="answer-related">${chipsFor(KB.popular)}</div></div>`;
    }
    const D = window.NG_DIR;
    const offices = turn.offices && D ? D.chatBlock(turn.offices) : "";

    if (r.kind === "clarify") {
      const lead = r.word ? tr(UI.clarifyWord).replace("{w}", r.word) : tr(UI.clarifyBody);
      return `<article class="answer answer--clarify"><h3 class="answer-title">${esc(tr(UI.clarifyTitle))}</h3>
        <p class="answer-summary">${esc(lead)}</p>${choiceRows(r.choices)}
        <p class="answer-note answer-none">${esc(tr(UI.noneOfThese))} <a href="${HOME}offices/#find=${encodeURIComponent(turn.q)}">${esc(tr(UI.searchOffices).replace("{q}", turn.q))}</a> · <a href="${HOME}services/">${esc(tr(UI.browse))}</a></p>
        ${actions(turn)}</article>`;
    }

    if (r.kind === "topic") {
      const t = topicById(r.id);
      const office = t.office ? KB.offices[t.office] : null;
      const find = t.level === "local"
        ? `<a href="${HOME}offices/#level=local">${esc(tr(UI.findPalika))}</a>`
        : t.find ? `<a href="${HOME}offices/#find=${encodeURIComponent(t.find.en)}">${esc(tr(UI.findNear).replace("{kind}", tr(t.find)))}</a>` : "";
      return `<article class="answer">
        ${office ? `<p class="answer-office"><span class="rm-seal">${sealFor(t.office)}</span>${esc(tr(office))}</p>` : ""}
        <h3 class="answer-title">${esc(tr(t.title))}</h3>
        <p class="answer-summary">${esc(tr(t.about))}</p>
        ${t.widget === "holidays" ? holidayList(5) : t.widget === "date" ? dateWidget() : ""}
        ${offices || (find ? `<p class="answer-find">${find}</p>` : "")}
        ${office ? sourceCard(t.office) : ""}
        ${office ? contactBlock(t.office) : ""}
        ${office ? `<p class="answer-note">${esc(tr(UI.topicNote))}</p>` : ""}
        ${t.related && t.related.length ? `<div class="answer-related"><p>${esc(tr(UI.related))}</p>${chipsFor(t.related)}</div>` : ""}
        ${actions(turn)}
      </article>`;
    }

    if (r.kind === "office") {
      const s = serviceById(r.id);
      const office = KB.offices[s.office];
      return `<article class="answer">
        <p class="answer-office"><span class="rm-seal">${sealFor(s.office)}</span>${esc(tr(office))}</p>
        <h3 class="answer-title">${esc(tr(UI.gapTitle))}</h3>
        <p class="answer-summary">${esc(tr(UI.gapBody).replace("{office}", tr(office)))}</p>
        ${choiceRows([s.id])}
        ${offices}
        ${sourceCard(s.office)}
        ${contactBlock(s.office)}
        ${actions(turn)}
      </article>`;
    }

    const s = r.kind === "answer" && serviceById(r.id);
    if (!s && offices) {
      return `<article class="answer"><h3 class="answer-title">${esc(tr(UI.officesTitle))}</h3>
        <p class="answer-summary">${esc(tr(UI.officesBody).replace("{n}", digits(D.total().toLocaleString("en-IN"))))}</p>${offices}${actions(turn)}</article>`;
    }
    if (!s) {
      return `<div class="chat-empty"><h3>${esc(tr(UI.missTitle))}</h3><p>${esc(tr(UI.missBody))}</p>
        <div class="answer-related">${chipsFor(KB.popular)}</div>
        ${searchLinks(turn.q)}</div>`;
    }
    const office = KB.offices[s.office];
    const seal = sealFor(s.office);
    return `<article class="answer">
      <p class="answer-office"><span class="rm-seal">${seal}</span>${esc(tr(office))}</p>
      <h3 class="answer-title">${esc(tr(s.title))}</h3>
      <p class="answer-summary">${esc(tr(s.summary))}</p>
      <h4>${esc(tr(UI.steps))}</h4><ol class="answer-steps">${tr(s.steps).map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
      <h4>${esc(tr(UI.bring))}</h4><ul class="answer-bring">${tr(s.bring).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <h4>${esc(tr(UI.where))}</h4><p class="answer-where">${esc(tr(s.where))}</p>
      ${offices}
      ${sourceCard(s.office)}
      ${contactBlock(s.office)}
      <p class="answer-note">${esc(tr(UI.note))}</p>
      ${s.related.length ? `<div class="answer-related"><p>${esc(tr(UI.related))}</p>${chipsFor(s.related)}</div>` : ""}
      ${actions(turn)}
    </article>`;
  }

  // `fresh` names what just arrived in the newest turn ("is-asked" or "is-answered"), so only it animates in.
  function renderLog(fresh) {
    if (!log) return;
    if (!convo.length) { log.innerHTML = renderAnswer({ res: { kind: "hello" } }); return; }
    log.innerHTML = convo.map((turn, i) => {
      const last = i === convo.length - 1;
      const body = last && pending
        ? `<p class="thinking" role="status">${SUN}<span class="thinking-text">${esc(tr(UI.thinking))}</span></p>`
        : renderAnswer(turn);
      return `<section class="turn${last && fresh ? ` ${fresh}` : ""}"><p class="q-bubble">${esc(turn.q)}</p>${body}</section>`;
    }).join("");
    $$("select.select", log).forEach(enhanceSelect);
  }
  function scrollToLastTurn() {
    const turns = $$(".turn", log);
    const last = turns[turns.length - 1];
    if (last && scroller) scroller.scrollTop = last.offsetTop - 12;
  }

  // The chat has its own address, so Back closes it and a link reopens it. The question
  // goes after "#" (#q=…), which browsers never send to a server or to the next site.
  function chatURL(q) {
    const u = new URL(location.href);
    u.searchParams.delete("service");
    u.searchParams.delete("q");
    u.hash = q ? `q=${encodeURIComponent(q)}` : "";
    return u;
  }
  function questionInHash() {
    if (!location.hash.startsWith("#q=")) return "";
    try { return decodeURIComponent(location.hash.slice(3)); } catch (e) { return ""; }
  }
  function setHistory(q, push) {
    try { history[push ? "pushState" : "replaceState"]({ ngChat: true }, "", chatURL(q)); } catch (e) { /* opened from a file */ }
  }

  function openChat(fromForm) {
    if (!chat || chatOpen) return;
    chatReturn = document.activeElement;
    chatOpen = true;
    chat.hidden = false;
    document.body.classList.add("no-scroll");
    togglePop(false);
    updateAskbar();
    const from = fromForm && !reducedMotion.matches ? fromForm.getBoundingClientRect() : null;
    if (from && from.width && composer && composer.animate) {
      // The ask box the person used glides from where it was into the dock.
      chat.classList.add("is-entering");
      const to = composer.getBoundingClientRect();
      const dx = from.left + from.width / 2 - (to.left + to.width / 2);
      const dy = from.top + from.height / 2 - (to.top + to.height / 2);
      composer.animate(
        [{ transform: `translate(${dx}px, ${dy}px)`, width: `${from.width}px`, height: `${from.height}px` },
         { transform: "none", width: `${to.width}px`, height: `${to.height}px` }],
        { duration: 560, easing: "cubic-bezier(.2, .8, .2, 1)" });
      requestAnimationFrame(() => requestAnimationFrame(() => chat.classList.remove("is-entering")));
    }
    setTimeout(() => { const input = $("#chat-q"); if (input) input.focus({ preventScroll: true }); }, from ? 420 : 30);
  }
  function hideChat() {
    if (!chatOpen) return;
    chatOpen = false;
    chat.hidden = true;
    if (!openSheet) document.body.classList.remove("no-scroll");
    updateAskbar();
    if (chatReturn && document.contains(chatReturn) && chatReturn !== document.body) chatReturn.focus({ preventScroll: true });
  }
  function closeChat() {
    if (chatPushed && history.state && history.state.ngChat) { history.back(); return; }
    try { history.replaceState(null, "", chatURL("")); } catch (e) { /* opened from a file */ }
    hideChat();
  }
  window.addEventListener("popstate", (e) => {
    const inChat = !!(e.state && e.state.ngChat);
    chatPushed = inChat;
    if (inChat && !chatOpen) { renderLog(); openChat(); }
    else if (!inChat) hideChat();
  });

  function ask(question, serviceId, fromForm, fromURL) {
    question = (question || "").trim();
    if (!question || !chat) return;
    const res = window.NG_ANSWER ? window.NG_ANSWER.decide(question, serviceId) : { kind: "none", choices: [] };
    const turn = { q: question, res, offices: null };
    convo.push(turn);
    pending = true;
    if (!chatOpen) {
      openChat(fromForm);
      setHistory(question, !fromURL);
      chatPushed = !fromURL;
    } else {
      setHistory(question, false);
    }
    renderLog("is-asked");
    scrollToLastTurn();
    // Guides, topics and offices look for offices of their kind near a named place; a miss searches the whole directory.
    const dirId = ["answer", "topic", "office"].includes(res.kind) ? res.id : res.kind === "none" ? null : "__hello";
    const lookup = scriptsReady.then(() => (window.NG_DIR ? window.NG_DIR.forChat(question, dirId) : null)).catch(() => null);
    const pause = new Promise((resolve) => setTimeout(resolve, reducedMotion.matches ? 50 : 900));
    Promise.all([lookup, pause]).then(([offices]) => {
      turn.offices = offices;
      const newest = convo[convo.length - 1] === turn;
      if (newest) pending = false;
      renderLog(newest ? "is-answered" : "");
      scrollToLastTurn();
    });
  }
  function askService(id, fromURL) {
    const s = entryById(id);
    if (s) ask(tr(s.title), id, null, fromURL);
  }
  function openEmptyChat() {
    if (chatOpen) return;
    renderLog();
    openChat();
    try { history.pushState({ ngChat: true }, "", location.href); chatPushed = true; } catch (e) { /* opened from a file */ }
  }

  /* ---------- Floating ask bar ---------- */
  const askbar = $("[data-askbar]");
  const heroAsk = $("#hero-ask");
  let heroVisible = !!heroAsk;
  function updateAskbar() {
    if (!askbar) return;
    const scrolled = window.scrollY > 320;
    const nearEnd = window.innerHeight + window.scrollY > document.body.scrollHeight - 40;
    const show = !openSheet && !chatOpen && !nearEnd && (heroAsk ? !heroVisible && scrolled : scrolled);
    askbar.dataset.hidden = show ? "false" : "true";
    $$("input, button", askbar).forEach((el) => { el.tabIndex = show ? 0 : -1; });
  }
  if (heroAsk && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; updateAskbar(); }, { threshold: 0 }).observe(heroAsk);
  }
  window.addEventListener("scroll", updateAskbar, { passive: true });

  /* ---------- Rotating examples in the hero box ---------- */
  // The flag's sun: twelve rays around a disc.
  const SUN = (() => {
    const pts = [];
    for (let i = 0; i < 24; i++) {
      const r = i % 2 ? 6.1 : 11, a = (Math.PI / 12) * i - Math.PI / 2;
      pts.push(`${(12 + r * Math.cos(a)).toFixed(2)},${(12 + r * Math.sin(a)).toFixed(2)}`);
    }
    return `<svg class="thinking-sun" viewBox="0 0 24 24" aria-hidden="true"><polygon points="${pts.join(" ")}" fill="currentColor"/><circle cx="12" cy="12" r="5.4" fill="currentColor"/></svg>`;
  })();

  /* ---------- Romanised Nepali typing (roman.js) ---------- */
  function setRoman(on) {
    root.classList.toggle("roman-typing", on);
    $$("[data-roman]").forEach((b) => b.setAttribute("aria-pressed", String(on)));
    try { localStorage.setItem("ng-roman", on ? "1" : ""); } catch (e) { /* private mode */ }
  }
  function initRoman() {
    if (!window.NG_ROMAN) { $$("[data-roman]").forEach((b) => { b.hidden = true; }); return; }
    $$(".omnibox input").forEach(window.NG_ROMAN.attach);
    let saved = "";
    try { saved = localStorage.getItem("ng-roman") || ""; } catch (e) { /* private mode */ }
    setRoman(saved === "1");
  }

  /* ---------- Today, in Bikram Sambat and Nepal time ---------- */
  function renderToday(at) {
    const B = window.NG_BS;
    if (!B) return;
    const now = at || new Date();
    const bs = B.toBS(now);
    const l = lang();
    const day = new Date(now.getTime() + 345 * 60000).toISOString().slice(0, 10);
    const occasion = window.NG_DAYS ? window.NG_DAYS.on(bs)[0] : null;
    $$("[data-today-date]").forEach((el) => {
      el.hidden = !bs;
      if (!bs) return;
      el.classList.toggle("is-occasion", !!occasion);
      el.textContent = occasion
        ? `${tr(occasion.greet || occasion)} · ${B.format(bs, l)}`
        : B.format(bs, l, { weekday: true });
    });
    $$("[data-today]").forEach((el) => {
      el.hidden = !bs;
      if (!bs) return;
      const clock = l === "ne" ? `नेपाल समय ${B.time(now, l)}` : `${B.time(now, l)} in Nepal`;
      el.innerHTML = `<time datetime="${day}">${esc(B.format(bs, l, { weekday: true }))}</time><span class="sep" aria-hidden="true">·</span><span>${esc(clock)}</span>`
        + (occasion ? `<span class="sep" aria-hidden="true">·</span><span class="today-occasion">${esc(tr(occasion))}</span>` : "");
    });
    renderHolidays(now);
  }

  // The coming public holidays, each on a small calendar leaf: the BS day and month,
  // then the name, the AD date and who it's for.
  function holidayList(limit, at) {
    const B = window.NG_BS, D = window.NG_DAYS;
    if (!B || !D) return "";
    const l = lang();
    const today = B.toBS(at || new Date());
    const items = D.upcoming(today, limit);
    if (!items.length) return "";
    const rows = items.map((d) => {
      const ad = B.toAD(d.bs.year, d.bs.month, d.bs.day);
      const isToday = today && d.bs.year === today.year && d.bs.month === today.month && d.bs.day === today.day;
      const adText = ad ? ad.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }) : "";
      const weekday = ad ? B.WEEKDAYS[l][ad.getUTCDay()] : "";
      const meta = [l === "ne" ? weekday : adText, d.scope ? tr(d.scope) : "", !d.official ? tr(UI.dayFixed) : ""].filter(Boolean).join(" · ");
      return `<li class="holiday${isToday ? " is-today" : ""}">
        <span class="leaf" aria-hidden="true"><b>${digits(d.bs.day)}</b><small>${esc(B.MONTHS[l][d.bs.month - 1])}</small></span>
        <span class="holiday-text"><b>${esc(tr(d))}${isToday ? ` <em>${esc(tr(UI.today))}</em>` : ""}</b><small>${esc(meta)}</small></span></li>`;
    }).join("");
    const src = D.SOURCE;
    return `<ul class="holiday-list">${rows}</ul><p class="holiday-source"><a class="ext" href="${src.url}" rel="noopener">${esc(tr(src))}</a></p>`;
  }
  const CALENDAR_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:56%;height:56%;color:var(--crimson)"><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
  // An AD date in the page's language: "Thursday, 31 December 2026" or "बिहीबार, डिसेम्बर ३१, २०२६".
  const AD_MONTHS_NE = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"];
  const adText = (date) => (lang() === "ne" && window.NG_BS
    ? `${window.NG_BS.WEEKDAYS.ne[date.getUTCDay()]}, ${AD_MONTHS_NE[date.getUTCMonth()]} ${digits(date.getUTCDate())}, ${digits(date.getUTCFullYear())}`
    : date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }));

  // Today in BS and AD, the time in Nepal, any festival today and the next public holiday,
  // then a converter both ways. Used in the chat and on /services/date/.
  function dateWidget(at) {
    const B = window.NG_BS, D = window.NG_DAYS;
    if (!B) return "";
    const now = at || new Date();
    const l = lang();
    const bs = B.toBS(now);
    if (!bs) return "";
    const adToday = B.toAD(bs.year, bs.month, bs.day);
    const occasion = D ? D.on(bs)[0] : null;
    const next = D ? D.upcoming({ ...bs, day: bs.day + 1 }, 1)[0] : null;
    let nextLine = "";
    if (next) {
      const nextAD = B.toAD(next.bs.year, next.bs.month, next.bs.day);
      const n = nextAD ? Math.round((nextAD - adToday) / 86400000) : 0;
      const days = n === 1 ? tr(UI.tomorrow) : tr(UI.inDays).replace("{n}", digits(n));
      nextLine = tr(UI.nextHoliday).replace("{name}", tr(next)).replace("{date}", B.format(next.bs, l, { year: false })).replace("{days}", days);
    }
    const iso = adToday.toISOString().slice(0, 10);
    const opt = (v, label, sel) => `<option value="${v}"${sel ? " selected" : ""}>${esc(label)}</option>`;
    const years = B.YEARS.map((y) => opt(y, digits(y), y === bs.year)).join("");
    const months = B.MONTHS[l].map((m, i) => opt(i + 1, m, i + 1 === bs.month)).join("");
    const daysOpt = Array.from({ length: B.daysIn(bs.year, bs.month) }, (_, i) => opt(i + 1, digits(i + 1), i + 1 === bs.day)).join("");
    const range = tr(UI.convRange).replace("{from}", digits(B.YEARS[0])).replace("{to}", digits(B.YEARS[B.YEARS.length - 1]))
      .replace("{adFrom}", digits(B.AD_RANGE[0].slice(0, 4))).replace("{adTo}", digits(B.AD_RANGE[1].slice(0, 4)));
    return `<div class="date-card">
      <p class="date-bs">${esc(B.format(bs, l, { weekday: true }))}</p>
      <p class="date-ad">${esc(adText(adToday))} · ${esc(l === "ne" ? `नेपाल समय ${B.time(now, l)}` : `${B.time(now, l)} in Nepal`)}</p>
      ${occasion ? `<p class="date-occasion">${esc(tr(occasion.greet || occasion))}</p>` : ""}
      ${nextLine ? `<p class="date-next">${esc(nextLine)}</p>` : ""}
    </div>
    <div class="converter" data-converter>
      <h4>${esc(tr(UI.convTitle))}</h4>
      <div class="conv-row">
        <label class="conv-label" for="conv-ad-${iso}">${esc(tr(UI.convAD))}</label>
        <input class="conv-date" type="date" id="conv-ad-${iso}" data-conv-ad value="${iso}" min="${B.AD_RANGE[0]}" max="${B.AD_RANGE[1]}">
        <output class="conv-out" data-conv-ad-out>${esc(B.format(bs, l, { weekday: true }))}</output>
      </div>
      <div class="conv-row">
        <span class="conv-label">${esc(tr(UI.convBS))}</span>
        <span class="conv-selects">
          <select class="select" data-conv-y aria-label="${esc(tr(UI.convYear))}">${years}</select>
          <select class="select" data-conv-m aria-label="${esc(tr(UI.convMonth))}">${months}</select>
          <select class="select" data-conv-d aria-label="${esc(tr(UI.convDay))}">${daysOpt}</select>
        </span>
        <output class="conv-out" data-conv-bs-out>${esc(adText(adToday))}</output>
      </div>
      <p class="conv-note">${esc(range)}</p>
    </div>`;
  }
  // Keeps a converter's two halves answering as the dates change.
  function onConvert(e) {
    const box = e.target.closest && e.target.closest("[data-converter]");
    const B = window.NG_BS;
    if (!box || !B) return;
    const l = lang();
    if (e.target.matches("[data-conv-ad]")) {
      const v = e.target.value;
      const bs = v ? B.toBS(new Date(`${v}T12:00:00+05:45`)) : null;
      $("[data-conv-ad-out]", box).textContent = bs ? B.format(bs, l, { weekday: true }) : "—";
      return;
    }
    if (e.target.matches("[data-conv-y], [data-conv-m], [data-conv-d]")) {
      const y = Number($("[data-conv-y]", box).value), m = Number($("[data-conv-m]", box).value);
      const daySel = $("[data-conv-d]", box);
      const max = B.daysIn(y, m);
      // Months have 29 to 32 days: keep the day list to the month's length.
      if (daySel.options.length !== max) {
        const keep = Math.min(Number(daySel.value), max);
        daySel.innerHTML = Array.from({ length: max }, (_, i) => `<option value="${i + 1}"${i + 1 === keep ? " selected" : ""}>${digits(i + 1)}</option>`).join("");
      }
      const ad = B.toAD(y, m, Number(daySel.value));
      $("[data-conv-bs-out]", box).textContent = ad ? adText(ad) : "—";
    }
  }
  function renderDateWidgets() {
    $$("[data-date-widget]").forEach((box) => {
      box.innerHTML = dateWidget();
      $$("select.select", box).forEach(enhanceSelect);
    });
  }

  function renderHolidays(at) {
    $$("[data-holidays]").forEach((box) => {
      const list = holidayList(Number(box.dataset.limit) || 5, at);
      box.hidden = !list;
      box.innerHTML = `<div class="live-head"><div><h3><span class="leaf-dot" aria-hidden="true"></span>${esc(tr(UI.holidaysTitle))}</h3><p>${esc(tr(UI.holidaysFrom))}</p></div></div>${list}`;
    });
  }

  function initRotate() {
    const input = $("[data-rotate]");
    if (!input) return;
    let i = 0;
    setInterval(() => {
      if (document.activeElement === input || input.value) return;
      i = (i + 1) % EXAMPLES.en.length;
      const q = EXAMPLES[lang()][i];
      input.placeholder = lang() === "ne" ? `जस्तै ‘${q}’` : `Try ‘${q}’`;
    }, 3600);
  }

  /* ---------- Voice input (browser speech service) ---------- */
  // Voice: the browser's own speech recognition (Chrome and Edge send the audio to their
  // speech service; Safari uses Apple's; Firefox has none, so the button stays hidden).
  // Nepali is recognised as ne-NP, English as en-IN. A second tap stops listening.
  // When something goes wrong, a note under the ask box says what, and how to fix it.
  function micNote(form, text) {
    let note = form.querySelector(".mic-note");
    if (!note) {
      note = document.createElement("p");
      note.className = "mic-note";
      note.setAttribute("role", "status");
      form.appendChild(note);
    }
    note.textContent = text;
    note.hidden = !text;
    clearTimeout(note._t);
    if (text) note._t = setTimeout(() => { note.hidden = true; }, 7000);
  }
  function initMic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const buttons = $$("[data-mic]");
    if (!SR) return;
    let active = null;
    buttons.forEach((btn) => {
      btn.hidden = false;
      btn.addEventListener("click", () => {
        if (active) { active.stop(); return; }
        const form = btn.closest("form");
        const input = form.querySelector("input[name='q']");
        const rec = new SR();
        rec.lang = lang() === "ne" ? "ne-NP" : "en-IN";
        rec.interimResults = true;
        const before = input.placeholder;
        let problem = null;
        let heard = false;
        active = rec;
        micNote(form, "");
        btn.setAttribute("aria-pressed", "true");
        input.placeholder = tr(UI.micStarting);
        // "Listening" only once the microphone is really open.
        rec.onaudiostart = () => { heard = true; input.placeholder = tr(UI.listening); };
        rec.onresult = (ev) => {
          input.value = Array.from(ev.results).map((r) => r[0].transcript).join(" ");
          if (ev.results[ev.results.length - 1].isFinal) form.requestSubmit();
        };
        rec.onerror = (ev) => {
          problem = { "not-allowed": UI.micBlocked, "service-not-allowed": UI.micBlocked, "no-speech": UI.micNoSpeech,
            "network": UI.micOffline, "language-not-supported": UI.micNoNepali, "audio-capture": UI.micNone }[ev.error] || null;
        };
        rec.onend = () => {
          active = null;
          btn.setAttribute("aria-pressed", "false");
          input.placeholder = before;
          // Ended without ever opening the microphone, and without saying why: usually the
          // operating system hasn't let the browser use it.
          if (!problem && !heard) problem = UI.micNoAudio;
          if (problem) micNote(form, tr(problem));
        };
        try { rec.start(); } catch (e) { rec.onend(); }
      });
    });
  }

  /* ---------- Tilt (follows the pointer over a stage) ---------- */
  function initTilt() {
    if (reducedMotion.matches) return;
    $$("[data-tilt-stage]").forEach((stage) => {
      const card = $("[data-tilt]", stage);
      if (!card) return;
      stage.addEventListener("pointermove", (e) => {
        const r = stage.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty("--tx", `${(-y * 14).toFixed(2)}deg`);
        card.style.setProperty("--ty", `${(x * 18).toFixed(2)}deg`);
        card.style.setProperty("--mx", `${(50 + x * 70).toFixed(1)}%`);
      });
      stage.addEventListener("pointerleave", () => {
        card.style.removeProperty("--tx"); card.style.removeProperty("--ty"); card.style.removeProperty("--mx");
      });
    });
  }

  /* ---------- Services directory ---------- */
  function renderServices() {
    const host = $("[data-services]");
    if (!host) return;
    const filter = $("[data-service-filter]");
    const q = filter ? normalise(filter.value).trim() : "";
    const hits = (s) => {
      if (!q) return true;
      const text = s.summary || s.about;
      const office = KB.offices[s.office] || { en: "", ne: "" };
      const hay = normalise([s.title.en, s.title.ne, text.en, text.ne, office.en, office.ne, s.keywords.join(" ")].join(" "));
      return q.split(" ").every((w) => hay.includes(w));
    };
    const groups = KB.groups.concat([{ id: "other", title: UI.otherGroup, services: (KB.topics || []).map((t) => t.id) }]);
    const html = groups.map((g) => {
      const items = g.services.map(entryById).filter((s) => s && hits(s));
      if (!items.length) return "";
      const rows = items.map((s) => {
        const office = KB.offices[s.office] || {};
        const text = s.summary ? tr(s.summary) : tr(s.about);
        return `<li class="svc" id="${s.id}">
          <span class="rm-seal">${s.office ? sealFor(s.office) : CALENDAR_ICON}</span>
          <div><h3><a href="${HOME}${pageFor(s.id)}">${esc(tr(s.title))}</a></h3><p>${esc(text)}</p></div>
          <div class="svc-actions">
            <button class="btn btn-navy" type="button" data-service="${s.id}">${esc(tr(UI.seeSteps))}</button>
            ${office.url ? `<a class="btn btn-soft ext" href="${office.url}" rel="noopener">${esc(domain(office.url))}</a>` : ""}
          </div></li>`;
      }).join("");
      return `<section class="svc-group" aria-labelledby="g-${g.id}"><h2 id="g-${g.id}">${esc(tr(g.title))}</h2><ul class="svc-list">${rows}</ul></section>`;
    }).join("");
    host.innerHTML = html || `<p class="svc-none">${esc(tr(UI.noServices))}</p>`;
  }

  /* ---------- Sources table ---------- */
  function renderSources() {
    const body = $("[data-sources]");
    if (!body) return;
    // Every office the guides and topics name; palikas have no single website, so they link to the directory.
    const entries = KB.services.concat(KB.topics || []);
    body.innerHTML = Object.keys(KB.offices).map((key) => {
      const o = KB.offices[key];
      const used = entries.filter((s) => s.office === key).map((s) => tr(s.title)).join("; ");
      const site = o.url
        ? `<a class="ext" href="${o.url}" rel="noopener">${esc(domain(o.url))}</a>`
        : `<a href="${HOME}offices/#level=local">${esc(tr(UI.findPalika))}</a>`;
      return `<tr><td><span class="rm-seal">${sealFor(key)}</span></td><td>${esc(tr(o))}</td><td>${site}</td><td>${esc(used)}</td></tr>`;
    }).join("");
  }

  /* ---------- Passport: who is it for ---------- */
  function initWho() {
    const form = $("[data-who]");
    if (!form) return;
    const sync = () => {
      const v = (form.querySelector("input:checked") || {}).value;
      $$("[data-who-panel]").forEach((p) => { p.hidden = p.dataset.whoPanel !== v; });
    };
    form.addEventListener("change", sync);
    sync();
  }

  /* ---------- Dropdowns: our own list in place of the system menu ---------- */
  // The real <select> stays (hidden) and holds the value: choosing here sets it and fires
  // "change", so page scripts work unchanged; when they rewrite its options, this follows.
  const CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4 6.6 11.4 12.5 4.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  let ddCount = 0;
  function enhanceSelect(sel) {
    if (sel.dataset.enhanced) return;
    sel.dataset.enhanced = "1";
    const id = `dd-${++ddCount}`;
    const wrap = document.createElement("div");
    wrap.className = "dd";
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.hidden = true;
    sel.tabIndex = -1;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "select dd-btn";
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    const list = document.createElement("ul");
    list.className = "dd-list";
    list.id = `${id}-list`;
    list.setAttribute("role", "listbox");
    list.tabIndex = -1;
    list.hidden = true;
    btn.setAttribute("aria-controls", list.id);
    wrap.append(btn, list);
    let active = 0;

    const labelText = () => {
      const label = sel.labels && sel.labels[0];
      const span = label && label.querySelector(`[lang="${lang()}"]`);
      return (span || label || { textContent: "" }).textContent.trim();
    };
    function sync() {
      const opt = sel.options[sel.selectedIndex];
      const text = opt ? opt.textContent : "";
      btn.innerHTML = `<span class="dd-value">${esc(text)}</span>`;
      btn.setAttribute("aria-label", [labelText(), text].filter(Boolean).join(": "));
      if (!list.hidden) build();
    }
    function build() {
      list.innerHTML = Array.from(sel.options).map((o, i) =>
        `<li role="option" id="${list.id}-${i}" data-i="${i}" aria-selected="${o.selected}"${i === active ? ' class="is-active"' : ""}><span>${esc(o.textContent)}</span>${CHECK}</li>`).join("");
      list.setAttribute("aria-activedescendant", `${list.id}-${active}`);
    }
    function move(to) {
      active = Math.max(0, Math.min(sel.options.length - 1, to));
      Array.from(list.children).forEach((li, i) => li.classList.toggle("is-active", i === active));
      list.setAttribute("aria-activedescendant", `${list.id}-${active}`);
      const li = list.children[active];
      if (li) li.scrollIntoView({ block: "nearest" });
    }
    function open() {
      active = Math.max(0, sel.selectedIndex);
      build();
      // Measure the screen before the list shows: an overflowing list would stretch it on phones.
      const vw = document.documentElement.clientWidth;
      const wrapLeft = wrap.getBoundingClientRect().left;
      list.style.left = "";
      list.style.maxWidth = `${Math.min(440, vw - 24)}px`;
      list.hidden = false;
      wrap.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
      // Keep the whole list on screen: shift it left if it would run past the right edge.
      const over = wrapLeft + list.offsetWidth - (vw - 12);
      if (over > 0) list.style.left = `${Math.max(-over, 12 - wrapLeft)}px`;
      list.focus({ preventScroll: true });
      move(active);
    }
    function close(focusButton) {
      if (list.hidden) return;
      list.hidden = true;
      wrap.classList.remove("is-open");
      btn.setAttribute("aria-expanded", "false");
      if (focusButton) btn.focus({ preventScroll: true });
    }
    function choose(i) {
      if (sel.selectedIndex !== i) {
        sel.selectedIndex = i;
        sel.dispatchEvent(new Event("change", { bubbles: true }));
      }
      sync();
      close(true);
    }

    btn.addEventListener("click", () => (list.hidden ? open() : close(false)));
    btn.addEventListener("keydown", (e) => {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); open(); }
    });
    list.addEventListener("click", (e) => {
      const li = e.target instanceof Element && e.target.closest("[data-i]");
      if (li) choose(Number(li.dataset.i));
    });
    list.addEventListener("mousemove", (e) => {
      const li = e.target instanceof Element && e.target.closest("[data-i]");
      if (li && Number(li.dataset.i) !== active) move(Number(li.dataset.i));
    });
    list.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); move(active + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(active - 1); }
      else if (e.key === "Home") { e.preventDefault(); move(0); }
      else if (e.key === "End") { e.preventDefault(); move(sel.options.length - 1); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(active); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); }
      else if (e.key === "Tab") { close(false); }
      else if (e.key.length === 1) {
        // Type a letter to jump to the next option that starts with it.
        const k = e.key.toLowerCase();
        const n = sel.options.length;
        for (let step = 1; step <= n; step++) {
          const i = (active + step) % n;
          if (sel.options[i].textContent.trim().toLowerCase().startsWith(k)) { move(i); break; }
        }
      }
    });
    document.addEventListener("click", (e) => { if (!wrap.contains(e.target)) close(false); });
    list.addEventListener("focusout", (e) => { if (!wrap.contains(e.relatedTarget)) close(false); });
    sel.addEventListener("change", sync);
    new MutationObserver(sync).observe(sel, { childList: true, subtree: true, characterData: true });
    document.addEventListener("ng:lang", sync);
    sync();
  }

  /* ---------- Events ---------- */
  // Links that leave the site (office websites, sources, credits) open in a new tab, wherever they
  // were rendered: set on the way in, before the browser follows the link.
  function externalInNewTab(e) {
    const a = e.target instanceof Element && e.target.closest("a[href]");
    if (a && /^https?:$/.test(a.protocol) && a.origin !== location.origin) {
      a.target = "_blank";
      a.rel = "noopener";
    }
    // Opened as files there is no server to turn a folder into its page: point at index.html.
    if (a && location.protocol === "file:" && a.protocol === "file:") {
      const u = new URL(a.href);
      if (u.pathname.endsWith("/")) { u.pathname += "index.html"; a.href = u.href; }
    }
  }
  document.addEventListener("click", externalInNewTab, true);
  document.addEventListener("auxclick", externalInNewTab, true);

  document.addEventListener("click", (e) => {
    if (e.target.matches(".sheet-scrim")) { hideSheet(e.target.parentElement); return; }
    const t = e.target.closest("button, a");
    if (!t) {
      const pop = $("#info-pop");
      if (pop && !pop.hidden && !e.target.closest(".info-pop")) togglePop(false);
      return;
    }
    if (t.matches("[data-action='lang']")) { e.preventDefault(); switchLang(); return; }
    if (t.matches("[data-roman]")) {
      setRoman(!root.classList.contains("roman-typing"));
      const input = t.closest(".omnibox") && t.closest(".omnibox").querySelector("input");
      if (input) input.focus();
      return;
    }
    if (t.matches(".info-btn")) { togglePop(t.getAttribute("aria-expanded") !== "true"); return; }
    if (t.matches("[data-menu-open]")) { showSheet(menu); setTimeout(() => $(".close-btn", menu).focus(), 60); return; }
    if (t.matches("[data-menu-close]")) { hideSheet(menu); return; }
    if (t.matches("[data-chat-close]")) { closeChat(); return; }
    if (t.matches("[data-ask-open]")) { openEmptyChat(); return; }
    if (t.matches("[data-service]")) { e.preventDefault(); askService(t.dataset.service); return; }
    if (t.matches("[data-q]")) {
      const visible = t.querySelector(`[lang="${lang()}"]`);
      ask(t.dataset.q || (visible || t).textContent);
      return;
    }
    if (t.matches("[data-fb]")) { t.closest("[data-feedback]").innerHTML = `<span>${esc(tr(UI.thanks))}</span>`; return; }
    if (t.matches("[data-copy]")) {
      const status = t.parentElement.querySelector(".fb-status");
      const done = () => { if (status) status.textContent = tr(UI.copied); };
      if (navigator.clipboard) navigator.clipboard.writeText(t.dataset.copy).then(done, () => {}); else done();
      return;
    }
    // The brand inside the chat returns to the page underneath when that page is the home page.
    if (chatOpen && t.closest("#chat") && t.matches(".brand") && root.dataset.page === "index") { e.preventDefault(); closeChat(); return; }
    // Following a link inside the menu closes it (same-page anchors included).
    if (menu && !menu.hidden && t.closest("#menu") && t.matches("a[href]")) hideSheet(menu, true);
  });

  function togglePop(open) {
    const btn = $(".info-btn");
    const pop = $("#info-pop");
    if (!btn || !pop) return;
    btn.setAttribute("aria-expanded", String(open));
    pop.hidden = !open;
  }

  document.addEventListener("submit", (e) => {
    const form = e.target.closest(".js-ask");
    if (!form) return;
    e.preventDefault();
    const input = form.querySelector("input[name='q']");
    const value = input.value;
    input.value = "";
    ask(value, null, form === composer ? null : form);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (openSheet) hideSheet(openSheet);
      else if (chatOpen) closeChat();
      else togglePop(false);
    }
    trapFocus(e);
  });

  document.addEventListener("input", (e) => {
    if (e.target instanceof Element && e.target.matches("[data-service-filter]")) renderServices();
  });

  document.addEventListener("ng:lang", () => { renderLog(); renderServices(); renderSources(); });

  /* ---------- Start ---------- */
  applyLangAttributes();
  renderServices();
  renderSources();
  initWho();
  initRotate();
  initMic();
  initTilt();
  initRoman();
  renderToday();
  renderDateWidgets();
  document.addEventListener("input", onConvert);
  document.addEventListener("change", onConvert);
  setInterval(renderToday, 30000);
  document.querySelectorAll("select.select").forEach(enhanceSelect);
  updateAskbar();

  const params = new URLSearchParams(location.search);
  // ?q= still works for old links and for the ask form without JavaScript; it's moved to #q= at once.
  const asked = questionInHash() || params.get("q");
  if (params.get("service")) askService(params.get("service"), true);
  else if (asked) ask(asked, null, null, true);
  // A #q= link opened while already on the page.
  window.addEventListener("hashchange", () => { const q = questionInHash(); if (q && !chatOpen) ask(q, null, null, true); });
  if (location.hash && $("[data-services]")) {
    const row = document.getElementById(location.hash.slice(1));
    if (row) row.scrollIntoView();
  }

  window.NG = { ask, askService, lang, tr, digits, esc, normalise, domain, safeUrl, sealFor, reducedMotion, showSheet, hideSheet, renderToday, examples: () => EXAMPLES[lang()] };
})();
