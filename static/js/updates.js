/* The updates feed: real posts, notices and Public Service Commission notices from the
   Nepal Government Updates Portal (nepal.gov.np), fetched when the site is built
   (tools/fetch_updates.py → assets/data/updates.json). Each update opens in a reading panel
   with a link to its original, and has its own address (/updates/#u-…). */
(function () {
  "use strict";

  const NG = window.NG;
  const { lang, tr, digits, esc, sealFor } = NG;
  const ROOT = document.documentElement.dataset.root || "/"; // "./" or "../": pages and assets are relative
  const HOME = document.documentElement.dataset.home || ROOT; // the root of this language: "./" or "./en/" and so on

  const TYPES = {
    news: { en: "Update", ne: "अद्यावधिक" },
    notice: { en: "Notice", ne: "सूचना" },
    loksewa: { en: "Lok Sewa", ne: "लोक सेवा" },
  };
  const T = {
    all: { en: "All", ne: "सबै" },
    allOffices: { en: "All offices", ne: "सबै कार्यालय" },
    share: { en: "Share", ne: "सेयर गर्नुहोस्" },
    copied: { en: "Link copied", ne: "लिङ्क कपी भयो" },
    source: { en: "Issued by", ne: "जारी गर्ने" },
    open: { en: "Open", ne: "खोल्नुहोस्" },
    original: { en: "Read the original", ne: "मूल सूचना पढ्नुहोस्" },
    close: { en: "Close", ne: "बन्द गर्नुहोस्" },
    files: { en: "Attachments", ne: "संलग्न फाइल" },
    empty: { en: "Nothing here right now. Pick another type or office.", ne: "यो छनोटमा अहिले कुनै सूचना छैन। अर्को प्रकार वा कार्यालय छान्नुहोस्।" },
    failed: { en: "Updates couldn’t load. You can read them on the {link}.", ne: "सूचना खुलेनन्। तिनलाई {link} मा पढ्न सकिन्छ।" },
    portal: { en: "Nepal Government Updates Portal", ne: "नेपाल सरकार अद्यावधिक पोर्टल" },
    from: { en: "From the {link}, gathered {when}.", ne: "{link} बाट, {when} सङ्कलन गरिएको।" },
    rss: { en: "RSS feed", ne: "RSS फिड" },
    loksewaText: { en: "An advertisement or notice from the Public Service Commission. The full notice is a PDF on psc.gov.np.", ne: "लोक सेवा आयोगको विज्ञापन वा सूचना। पूरा सूचना psc.gov.np मा PDF रूपमा छ।" },
  };

  let DATA = null;
  let failed = false;

  /* ---------- Time ---------- */
  function when(iso) {
    const ne = lang() === "ne";
    const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
    if (mins < 60) return ne ? `${digits(Math.max(1, mins))} मिनेट अगाडि` : `${Math.max(1, mins)} minute${mins === 1 ? "" : "s"} ago`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return ne ? `${digits(hours)} घण्टा अगाडि` : `${hours} hour${hours === 1 ? "" : "s"} ago`;
    const days = Math.round(hours / 24);
    if (days === 1) return ne ? "हिजो" : "Yesterday";
    if (days < 30) return ne ? `${digits(days)} दिन अगाडि` : `${days} days ago`;
    const d = new Date(iso);
    const bs = ne && window.NG_BS ? window.NG_BS.toBS(d) : null;
    if (bs) return window.NG_BS.format(bs, "ne");
    return ne ? digits(d.toISOString().slice(0, 10)) : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  /* ---------- Text in the language it was written in ---------- */
  // Officials' posts exist only in Nepali (or only in English): mark them so they show, and read right, in either mode.
  function text(it, field) {
    const value = it[field][lang()] || "";
    const marked = it.orig && it.orig !== lang();
    return marked ? `<span lang="${it.orig}" class="keep">${esc(value)}</span>` : esc(value);
  }
  function body(it) {
    if (it.kind === "loksewa" && !it.text.en) return esc(tr(T.loksewaText));
    return text(it, "text");
  }
  const officeName = (it) => (lang() === "ne" ? it.office.ne : it.office.en) || it.office.en;
  const officeKey = (it) => it.office.en;

  /* ---------- Feed ---------- */
  function render(list) {
    if (failed) {
      const link = `<a href="https://nepal.gov.np/updates" rel="noopener">${esc(tr(T.portal))}</a>`;
      list.innerHTML = `<li class="feed-empty">${tr(T.failed).replace("{link}", link)}</li>`;
      return;
    }
    if (!DATA) return;
    const limit = Number(list.dataset.limit) || Infinity;
    const type = list.dataset.type || "all";
    const office = list.dataset.office || "all";
    const items = DATA.items.filter((it) => (type === "all" || it.kind === type) && (office === "all" || officeKey(it) === office)).slice(0, limit);
    if (!items.length) {
      list.innerHTML = `<li class="feed-empty">${esc(tr(T.empty))}</li>`;
      return;
    }
    if (list.dataset.layout === "editorial") { renderEditorial(list, items); return; }
    list.innerHTML = items.map((it) => card(it)).join("");
  }

  // A card: the whole card opens the update (the title's link stretches over it); Share sits above.
  function card(it, lead) {
    return `<li class="feed-item${lead ? " is-lead" : ""}">
      <div class="feed-meta"><span class="feed-avatar">${sealFor(it.logo)}</span>
        <div><p class="feed-office">${esc(officeName(it))}</p><p class="feed-when"><time datetime="${esc(it.at)}">${esc(when(it.at))}</time></p></div></div>
      <h3 class="feed-title"><a href="${HOME}updates/#u-${esc(it.id)}" data-update="${esc(it.id)}">${text(it, "title")}</a></h3>
      <p class="feed-excerpt">${body(it)}</p>
      <div class="feed-foot"><span class="feed-type" data-type="${it.kind}">${esc(tr(TYPES[it.kind]))}</span>
        <button type="button" data-share="${esc(it.id)}">${esc(tr(T.share))}</button></div>
    </li>`;
  }

  // A calm row for everything after the lead stories.
  function row(it) {
    return `<li class="feed-row"><a href="${HOME}updates/#u-${esc(it.id)}" data-update="${esc(it.id)}">
      <span class="feed-avatar">${sealFor(it.logo)}</span>
      <span class="feed-row-main"><span class="feed-row-title">${text(it, "title")}</span>
        <span class="feed-row-meta">${esc(officeName(it))}, <time datetime="${esc(it.at)}">${esc(when(it.at))}</time></span></span>
      <span class="feed-type" data-type="${it.kind}">${esc(tr(TYPES[it.kind]))}</span>
    </a></li>`;
  }

  // Which day an update belongs to, in Nepal: today, yesterday, this week, or earlier.
  const DAYS = {
    today: { en: "Today", ne: "आज" },
    yesterday: { en: "Yesterday", ne: "हिजो" },
    week: { en: "Earlier this week", ne: "यो हप्ता" },
    older: { en: "Earlier", ne: "पहिले" },
  };
  function dayOf(iso) {
    const np = (t) => new Date(t + (5 * 60 + 45) * 60000).toISOString().slice(0, 10);
    const diff = Math.round((Date.parse(np(Date.now())) - Date.parse(np(Date.parse(iso)))) / 86400000);
    return diff <= 0 ? "today" : diff === 1 ? "yesterday" : diff < 7 ? "week" : "older";
  }

  // The Updates page: the newest as a lead story with one beside it, then rows grouped by day.
  const PAGE_ROWS = 12;
  function renderEditorial(list, items) {
    const shown = Number(list.dataset.shown) || PAGE_ROWS;
    const top = items.slice(0, 2);
    const rest = items.slice(2);
    let html = card(top[0], true) + (top[1] ? card(top[1]) : "");
    let lastDay = "";
    rest.slice(0, shown).forEach((it) => {
      const day = dayOf(it.at);
      if (day !== lastDay) { html += `<li class="feed-group"><h3>${esc(tr(DAYS[day]))}</h3></li>`; lastDay = day; }
      html += row(it);
    });
    list.innerHTML = html;
    const more = document.querySelector(`[data-feed-more="${list.id}"]`);
    if (more) more.hidden = rest.length <= shown;
  }

  const RSS_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="3.5" cy="12.5" r="1.6" fill="currentColor"/><path d="M2 7.5a6.5 6.5 0 0 1 6.5 6.5M2 2.5A11.5 11.5 0 0 1 13.5 14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';

  function renderSource() {
    document.querySelectorAll("[data-feed-source]").forEach((p) => {
      if (!DATA) { p.textContent = ""; return; }
      const link = `<a href="https://nepal.gov.np/updates" rel="noopener">${esc(tr(T.portal))}</a>`;
      const time = new Date(DATA.fetched_at).toLocaleString("en-GB", { timeZone: "Asia/Kathmandu", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
      p.innerHTML = `${tr(T.from).replace("{link}", link).replace("{when}", esc(lang() === "ne" ? digits(time) : time))} <a class="rss-link" href="${ROOT}updates/feed.xml">${RSS_ICON}${esc(tr(T.rss))}</a>`;
    });
  }

  function renderOfficeSelect(select) {
    const current = select.value || "all";
    const offices = DATA ? [...new Map(DATA.items.map((it) => [officeKey(it), it])).values()] : [];
    select.innerHTML = `<option value="all">${esc(tr(T.allOffices))}</option>` +
      offices.map((it) => `<option value="${esc(officeKey(it))}">${esc(officeName(it))}</option>`).join("");
    select.value = offices.some((it) => officeKey(it) === current) ? current : "all";
  }

  function renderTabs(tabs) {
    const current = tabs.dataset.current || "all";
    const entries = [["all", T.all], ...Object.entries(TYPES)];
    tabs.innerHTML = entries.map(([k, label]) =>
      `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === current}" tabindex="${k === current ? 0 : -1}">${esc(tr(label))}</button>`).join("");
  }

  function renderAll() {
    document.querySelectorAll("[data-feed-tabs]").forEach(renderTabs);
    document.querySelectorAll("[data-feed-office]").forEach(renderOfficeSelect);
    document.querySelectorAll("[data-feed]").forEach(render);
    renderSource();
  }

  function selectTab(tabs, key, focus) {
    tabs.dataset.current = key;
    const list = document.getElementById(tabs.getAttribute("aria-controls"));
    list.dataset.type = key;
    list.dataset.shown = "";
    renderTabs(tabs);
    render(list);
    if (focus) tabs.querySelector(`[data-tab="${key}"]`).focus();
  }

  /* ---------- Reading an update ---------- */
  const linkFor = (id) => new URL(`${HOME}updates/#u-${id}`, location.href).href;
  const find = (id) => DATA && DATA.items.find((x) => x.id === id);
  let reader = null;
  let readerId = null;

  function readerHTML(it) {
    const officeUrl = window.NG.safeUrl(it.office.url);
    const host = officeUrl ? officeUrl.replace(/^https?:\/\//, "").replace(/\/$/, "") : "";
    const safe = window.NG.safeUrl;
    const files = it.attachments.filter((a) => safe(a.url) && a.url !== it.link);
    return `<div class="reader-head">
        <span class="feed-avatar">${sealFor(it.logo)}</span>
        <div><p class="feed-office">${esc(officeName(it))}</p><p class="feed-when"><time datetime="${esc(it.at)}">${esc(when(it.at))}</time></p></div>
        <button class="close-btn" type="button" data-reader-close aria-label="${esc(tr(T.close))}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
      </div>
      <span class="feed-type" data-type="${it.kind}">${esc(tr(TYPES[it.kind]))}</span>
      <h2 class="reader-title" id="reader-title">${text(it, "title")}</h2>
      <p class="reader-body">${body(it)}</p>
      ${files.length ? `<h3 class="reader-files-title">${esc(tr(T.files))}</h3><ul class="reader-files">${files.map((a) => `<li><a class="ext" href="${esc(a.url)}" rel="noopener">${esc(a.name)}</a></li>`).join("")}</ul>` : ""}
      ${host ? `<a class="source-card" href="${esc(officeUrl)}" rel="noopener">
        <span class="rm-seal">${sealFor(it.logo)}</span>
        <span class="source-meta"><span class="source-label">${esc(tr(T.source))}</span><span class="source-name">${esc(officeName(it))}</span><span class="source-url">${esc(host)}</span></span>
        <span class="source-go btn btn-navy">${esc(tr(T.open))}</span>
      </a>` : ""}
      <div class="reader-foot"><p data-feed-source></p>
        ${safe(it.link) ? `<a class="btn btn-navy ext" href="${esc(safe(it.link))}" rel="noopener">${esc(tr(T.original))}</a>` : ""}
        <button class="btn btn-soft" type="button" data-share="${esc(it.id)}">${esc(tr(T.share))}</button></div>`;
  }

  function fillReader(it) {
    reader.querySelector(".reader-sheet").innerHTML = readerHTML(it);
    renderSource();
  }

  function openUpdate(id, viaLink) {
    const it = find(id);
    if (!it) return;
    if (!reader) {
      reader = document.createElement("div");
      reader.className = "reader";
      reader.id = "reader";
      reader.hidden = true;
      reader.setAttribute("role", "dialog");
      reader.setAttribute("aria-modal", "true");
      reader.setAttribute("aria-labelledby", "reader-title");
      reader.innerHTML = `<div class="sheet-scrim"></div><article class="sheet reader-sheet"></article>`;
      document.body.appendChild(reader);
      // However it closes (button, Escape, a click outside), the address drops the update.
      new MutationObserver(() => {
        if (!reader.hidden) return;
        readerId = null;
        if (location.hash.startsWith("#u-")) {
          try { history.replaceState(history.state, "", location.pathname + location.search); } catch (e) { /* opened from a file */ }
        }
      }).observe(reader, { attributes: true, attributeFilter: ["hidden"] });
    }
    readerId = id;
    fillReader(it);
    NG.showSheet(reader);
    setTimeout(() => { const c = reader.querySelector("[data-reader-close]"); if (c) c.focus({ preventScroll: true }); }, 60);
    if (!viaLink && document.documentElement.dataset.page === "updates") {
      try { history.replaceState(history.state, "", `#u-${id}`); } catch (e) { /* opened from a file */ }
    }
  }

  /* ---------- Events ---------- */
  document.addEventListener("click", (e) => {
    if (!(e.target instanceof Element)) return;
    const tab = e.target.closest("[data-feed-tabs] [data-tab]");
    if (tab) { selectTab(tab.closest("[data-feed-tabs]"), tab.dataset.tab, false); return; }
    const open = e.target.closest("[data-update]");
    if (open) { e.preventDefault(); openUpdate(open.dataset.update); return; }
    if (e.target.closest("[data-reader-close]")) { if (reader && !reader.hidden) NG.hideSheet(reader); return; }
    const more = e.target.closest("[data-feed-more]");
    if (more) {
      const list = document.getElementById(more.dataset.feedMore);
      list.dataset.shown = String((Number(list.dataset.shown) || PAGE_ROWS) + PAGE_ROWS);
      render(list);
      return;
    }

    const share = e.target.closest("[data-share]");
    if (share) {
      const it = find(share.dataset.share);
      const data = { title: it ? it.title[lang()] : document.title, url: linkFor(share.dataset.share) };
      if (navigator.share) navigator.share(data).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(data.url).then(() => { share.textContent = tr(T.copied); });
    }
  });

  // Arrow keys move between tabs.
  document.addEventListener("keydown", (e) => {
    if (!(e.target instanceof Element)) return;
    const tab = e.target.closest("[data-feed-tabs] [data-tab]");
    if (!tab || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
    const tabs = tab.closest("[data-feed-tabs]");
    const all = Array.from(tabs.querySelectorAll("[data-tab]"));
    const next = all[(all.indexOf(tab) + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length];
    selectTab(tabs, next.dataset.tab, true);
  });

  document.addEventListener("change", (e) => {
    if (!(e.target instanceof Element) || !e.target.matches("[data-feed-office]")) return;
    const list = document.getElementById(e.target.getAttribute("aria-controls"));
    list.dataset.office = e.target.value;
    list.dataset.shown = "";
    render(list);
  });

  // A shared link (/updates/#u-…) opens that update.
  function fromHash() {
    const m = location.hash.match(/^#u-([\w-]+)$/);
    if (m) openUpdate(m[1], true);
  }
  window.addEventListener("hashchange", fromHash);
  document.addEventListener("ng:lang", () => {
    renderAll();
    if (reader && !reader.hidden && readerId) fillReader(find(readerId));
  });

  renderAll();
  fetch(`${ROOT}assets/data/updates.json`)
    .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then((d) => { DATA = d; renderAll(); fromHash(); })
    .catch(() => { failed = true; renderAll(); });
})();
