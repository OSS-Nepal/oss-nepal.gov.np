/* The office directory: GovTech Nepal's Nepal Government Directory, built into
   assets/data/offices.json by tools/build_offices.py. Loads it on first use, searches it,
   and renders office cards for the Offices page and the chat. Every contact is shown as
   the office writes it, with the page and the date it was read. */
(function () {
  "use strict";

  const NG = window.NG;
  if (!NG) return;
  const { esc, tr, lang, digits } = NG;
  const ROOT = document.documentElement.dataset.root || "/"; // "./" or "../": pages and assets are relative
  const HOME = document.documentElement.dataset.home || ROOT; // the root of this language: "./" or "./en/" and so on

  const PROVINCE_NE = { Koshi: "कोशी", Madhesh: "मधेश", Bagmati: "बागमती", Gandaki: "गण्डकी", Lumbini: "लुम्बिनी", Karnali: "कर्णाली", Sudurpashchim: "सुदूरपश्चिम" };
  const CATEGORY = {
    federal: { en: "Federal government", ne: "संघीय सरकार" },
    office: { en: "Departments and offices", ne: "विभाग र कार्यालय" },
    authority: { en: "Authorities and services", ne: "प्राधिकरण र सेवा" },
    commission: { en: "Commissions", ne: "आयोग" },
    province: { en: "Provincial governments", ne: "प्रदेश सरकार" },
    district: { en: "Offices in the districts", ne: "जिल्लास्थित कार्यालय" },
    local: { en: "Local governments", ne: "स्थानीय तह" },
  };
  const STATUS = {
    live: { en: "Read on the office’s own website", ne: "कार्यालयकै वेबसाइटमा पढिएको" },
    listed: { en: "From an official list", ne: "आधिकारिक सूचीबाट" },
    unconfirmed: { en: "Not confirmed: the office’s site did not open", ne: "पुष्टि भएन: कार्यालयको वेबसाइट खुलेन" },
  };
  const ROLE = {
    office_head: { en: "Head of office", ne: "कार्यालय प्रमुख" },
    spokesperson: { en: "Spokesperson", ne: "प्रवक्ता" },
    information_officer: { en: "Information officer", ne: "सूचना अधिकारी" },
  };
  const T = {
    call: { en: "Call", ne: "फोन" },
    email: { en: "Email", ne: "इमेल" },
    all: { en: "All contacts and source", ne: "सबै सम्पर्क र स्रोत" },
    address: { en: "Address", ne: "ठेगाना" },
    phone: { en: "Phone", ne: "फोन" },
    tollFree: { en: "Toll-free", ne: "निःशुल्क" },
    whatsapp: { en: "WhatsApp", ne: "ह्वाट्सएप" },
    website: { en: "Website", ne: "वेबसाइट" },
    complaints: { en: "Complaints", ne: "गुनासो" },
    readOn: { en: "{status} on {date}.", ne: "{status}, {date}।" },
    translated: { en: "The English name is a translation.", ne: "अङ्ग्रेजी नाम अनुवाद हो।" },
    near: { en: "Offices for this in {place}", ne: "{place}मा यस कामका कार्यालय" },
    matching: { en: "Offices", ne: "कार्यालयहरू" },
    seeAll: { en: "See all {n} in the office directory", ne: "कार्यालय निर्देशिकामा सबै {n} हेर्नुहोस्" },
    credit: { en: "Contacts from the {link} by GovTech Nepal, read on {date}.", ne: "सम्पर्क विवरण {link} बाट, {date} मा पढिएको।" },
    creditNoDate: { en: "Contacts from the {link} by GovTech Nepal.", ne: "सम्पर्क विवरण {link} बाट।" },
    dirName: { en: "Nepal Government Directory", ne: "GovTech Nepal को नेपाल सरकार निर्देशिका" },
  };

  // Words that say what kind of help is wanted rather than which office.
  const STOP = new Set(("a an the of in on at for to from and or is are what where which who how do does i my me we our you your can get "
    + "find need want please tell about phone number numbers contact contacts email address call office offices government govt nepal "
    + "near nearest number no ko ka ki ma le lai ra cha ho ke kaha kasari phone ko kun "
    + "को का की मा ले लाई र छ हो के कहाँ कसरी कुन फोन नम्बर नं सम्पर्क इमेल ठेगाना कार्यालय कार्यालयको चाहियो बताउनुहोस्").split(" "));
  // Names people use for offices that the directory writes another way.
  const SYNONYMS = {
    malpot: "land administration", "मालपोत": "भूमि प्रशासन", napi: "survey", "नापी": "नापी",
    cdo: "district administration", dao: "district administration", "प्रजिअ": "जिल्ला प्रशासन",
    nagarpalika: "municipality", gaupalika: "rural municipality", palika: "", karyalaya: "",
    yatayat: "transport management", "यातायात": "यातायात", license: "transport", licence: "transport",
    passport: "passport", rahadani: "passport", "राहदानी": "राहदानी", prahari: "police", "प्रहरी": "प्रहरी",
    bijuli: "electricity", "बिजुली": "विद्युत", hulak: "post", "हुलाक": "हुलाक", aspatal: "hospital", "अस्पताल": "अस्पताल",
  };
  // Which local offices handle each service, for "… in <place>" questions.
  const LOCAL_KINDS = ["Metropolitan city", "Sub-metropolitan city", "Municipality", "Rural municipality"];
  const SERVICE_KINDS = {
    passport: ["District Administration Office", "Area Administration Office"],
    citizenship: ["District Administration Office", "Area Administration Office"],
    "national-id": ["District Administration Office"],
    "driving-licence": ["Transport Management Office"],
    birth: ["Metropolitan city", "Sub-metropolitan city", "Municipality", "Rural municipality"],
    marriage: ["Metropolitan city", "Sub-metropolitan city", "Municipality", "Rural municipality"],
    pan: ["Inland Revenue Office"],
    "police-clearance": ["Police Office"],
    complaint: ["District Administration Office"],
    "visa-extension": ["Immigration Office"],
    land: ["Land Administration Office", "Survey Office"],
    electricity: ["Electricity Office"],
  };

  let loading = null;
  let DATA = null;
  let PLACES = [];

  const norm = (s) => " " + String(s).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim() + " ";
  const safeUrl = (u) => window.NG.safeUrl(u);
  const host = (u) => u.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  // In English, the official district name where the directory uses an older one ("Nawalpur").
  const districtName = (d) => (lang() === "ne" ? DATA && DATA.districts[d] : DATA && DATA.districts_en && DATA.districts_en[d]) || d;
  const provinceName = (p) => (lang() === "ne" && PROVINCE_NE[p]) || p;

  function load() {
    if (!loading) {
      loading = fetch(`${ROOT}assets/data/offices.json`)
        .then((r) => { if (!r.ok) throw new Error(`offices.json: ${r.status}`); return r.json(); })
        .then(prepare)
        .catch((err) => { loading = null; throw err; });
    }
    return loading;
  }

  function prepare(d) {
    for (const o of d.offices) {
      o._name = norm(`${o.n} ${o.e}`);
      o._starts = [norm(o.n), norm(o.e)];
      o._hay = norm([o.n, o.e, ...(o.al || []), o.k, o.d || "", d.districts[o.d] || "", o.p || "", PROVINCE_NE[o.p] || "",
        o.l || "", o.w ? host(o.w) : "", CATEGORY[o.c] ? CATEGORY[o.c].en : ""].join(" "));
    }
    // Places people name: districts, their headquarters and local levels, in both scripts and
    // every spelling, each with its district (from nepal-locations; built from the offices if absent).
    const places = (d.places || []).map(([name, district]) => [norm(name).trim(), district]);
    for (const [en, ne] of Object.entries(d.districts)) places.push([norm(en).trim(), en], [norm(ne).trim(), en]);
    for (const o of d.offices) {
      if (o.c !== "local" || !o.d) continue;
      // "Pokhara Metropolitan", "Annapurna Rural Municipality, Kaski": keep the place name only.
      const en = o.e.split(",")[0].replace(/(Sub-)?Metropolitan( City)?|Rural Municipality|Municipality/gi, "").trim();
      const ne = o.n.split(",")[0].replace(/(उप)?महानगरपालिका|गाउँपालिका|नगरपालिका/g, "").trim();
      if (en.length > 3) places.push([norm(en).trim(), o.d]);
      if (ne.length > 1) places.push([norm(ne).trim(), o.d]);
    }
    PLACES = places.filter((p) => p[0]).sort((a, b) => b[0].length - a[0].length);
    DATA = d;
    return d;
  }

  function placeIn(q) {
    // Nepali joins postpositions to the place: पोखरामा, काठमाडौँको, ललितपुरबाट.
    const n = norm(q).replace(/(मा|को|का|की|बाट|लाई|ले|सम्म) /g, " ") + norm(q);
    for (const [name, district] of PLACES) if (n.includes(` ${name} `)) return { name, district };
    return null;
  }

  function tokens(q) {
    const out = [];
    for (const t of norm(q).trim().split(" ")) {
      if (!t || STOP.has(t)) continue;
      if (t.length < 2 && !/\p{Script=Devanagari}/u.test(t)) continue;
      const v = Object.prototype.hasOwnProperty.call(SYNONYMS, t) ? SYNONYMS[t] : t;
      if (v) out.push(v);
    }
    return out;
  }

  // Every word must match the start of a word in the office's name, kind, place or website.
  // With `loose`, a longer question may miss one word.
  function search(q, f = {}) {
    if (!DATA) return [];
    const list = DATA.offices.filter((o) => (!f.c || o.c === f.c) && (!f.p || o.p === f.p) && (!f.d || o.d === f.d) && (!f.kinds || f.kinds.includes(o.k)));
    const toks = tokens(q || "");
    if (!toks.length) return list;
    const scored = [];
    for (const o of list) {
      let score = 0;
      let hits = 0;
      for (const t of toks) {
        if (o._hay.includes(` ${t}`)) { hits++; score += t.length + (o._name.includes(` ${t}`) ? 6 : 0); }
      }
      if (hits === toks.length || (f.loose && toks.length > 2 && hits >= toks.length - 1)) {
        // A name that starts with the first word ranks higher; a palika named so ranks highest (a bare place name means its government).
        if (o._starts.some((n) => n.startsWith(` ${toks[0]}`))) score += o.c === "local" ? 12 : 8;
        scored.push([score + (hits === toks.length ? 100 : 0), o]);
      }
    }
    return scored.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  }

  // For the chat: offices near a place named in a service question, or offices matching a question no service matched.
  async function forChat(q, serviceId) {
    if (serviceId === "__hello") return null;
    await load();
    if (serviceId) {
      const where = placeIn(q);
      const topic = window.NG_KB && (window.NG_KB.topics || []).find((t) => t.id === serviceId);
      const kinds = SERVICE_KINDS[serviceId] || (topic && (topic.level === "local" ? LOCAL_KINDS : topic.find && [topic.find.en]));
      if (!where || !kinds) return null;
      // The palika the person named comes first, then the district's other offices of that kind.
      const named = (o) => (o._name.includes(` ${where.name}`) ? 0 : 1);
      const hits = search("", { d: where.district, kinds }).sort((a, b) => named(a) - named(b));
      return hits.length ? { hits: hits.slice(0, 3), total: hits.length, district: where.district } : null;
    }
    const hits = search(q, { loose: true });
    return hits.length ? { hits: hits.slice(0, 4), total: hits.length, q } : null;
  }

  function dateText(r) {
    if (!r) return "";
    if (lang() === "ne") {
      const bs = window.NG_BS && window.NG_BS.toBS(new Date(`${r}T12:00:00+05:45`));
      return bs ? window.NG_BS.format(bs, "ne") : digits(r);
    }
    const d = new Date(`${r}T00:00:00`);
    return isNaN(d) ? r : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function creditLine(read, src) {
    const link = `<a href="https://govtechnepal.com/websites" rel="noopener">${esc(tr(T.dirName))}</a>`;
    const date = read ? (src ? `<a href="${esc(src)}" rel="noopener">${esc(dateText(read))}</a>` : esc(dateText(read))) : "";
    const text = read ? tr(T.credit).replace("{date}", date) : tr(T.creditNoDate);
    return `<p class="dir-credit">${text.replace("{link}", link)}</p>`;
  }

  function phoneList(lines) {
    return lines.map(([text, tel]) => (tel ? `<a href="tel:${esc(tel)}">${esc(text)}</a>` : esc(text))).join("<br>");
  }
  function mailList(list) {
    return list.map((m) => `<a href="mailto:${esc(m)}">${esc(m)}</a>`).join("<br>");
  }

  const ICON_PHONE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6.6 3.5 8.4 7 7 8.6a9.7 9.7 0 0 0 4.4 4.4L13 11.6l3.5 1.8-.6 2.5c-.2.8-1 1.3-1.8 1.2A12.7 12.7 0 0 1 2.9 5.9c-.1-.8.4-1.6 1.2-1.8Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  const ICON_MAIL = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.8" y="4.5" width="14.4" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m3.5 5.5 6.5 5 6.5-5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';

  // Line icons for the kind of office, drawn like the seals' icons.
  const KIND_ICON = {
    federal: '<path d="M3.5 9.5 12 4.5l8.5 5M5.5 11.5v6.5M9.8 11.5v6.5M14.2 11.5v6.5M18.5 11.5v6.5M3.5 20.5h17"/>',
    office: '<rect x="5.5" y="3.5" width="13" height="17" rx="1.5"/><path d="M9 7.5h1.5M13.5 7.5H15M9 11h1.5M13.5 11H15M10.5 20.5v-4h3v4"/>',
    authority: '<path d="M12 3.5 19 6v5.6c0 4.3-3 7.3-7 8.9-4-1.6-7-4.6-7-8.9V6z"/><path d="m9 12 2.1 2.1L15.2 10"/>',
    commission: '<path d="M12 4v16.5M7.5 20.5h9M5 8h14M5 8l-2.5 6h5zM19 8l-2.5 6h5z"/>',
    province: '<path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0 1 13 0c0 5.3-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.4"/>',
    district: '<path d="M4.5 20.5h15M6 20.5V9.5h12v11M9 9.5V6.5h6v3M9.5 13h1.5M13 13h1.5M10.5 20.5v-3.5h3v3.5"/>',
    local: '<path d="M4 11.5 12 4.8l8 6.7M6.5 9.8v10.7h11V9.8M10 20.5V15h4v5.5"/>',
  };
  const badge = (c) => `<span class="office-badge" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${KIND_ICON[c] || KIND_ICON.office}</svg></span>`;

  // A dialable number, grouped the way it's written in Nepal: 01-5970330, 061-457648, 9851-123456.
  function prettyTel(tel) {
    let s = tel;
    if (tel.startsWith("+977")) {
      const n = tel.slice(4);
      if (n.length === 10) s = `${n.slice(0, 4)}-${n.slice(4)}`;
      else if (n[0] === "1") s = `01-${n.slice(1)}`;
      else s = `0${n.slice(0, 2)}-${n.slice(2)}`;
    } else if (/^1(660|810|800)\d{7}$/.test(tel)) {
      s = `${tel.slice(0, 4)}-${tel.slice(4, 6)}-${tel.slice(6)}`;
    }
    return digits(s);
  }

  function card(o) {
    const ne = lang() === "ne";
    const place = [o.d ? districtName(o.d) : "", o.p ? provinceName(o.p) : ""].filter(Boolean).join(", ");
    const kind = ne ? (CATEGORY[o.c] ? tr(CATEGORY[o.c]) : "") : o.k;
    const wards = o.wd ? (lang() === "ne" ? `${digits(o.wd)} वडा` : `${o.wd} wards`) : "";
    const meta = [[kind, place].filter(Boolean).join(", "), wards].filter(Boolean).join(" · ");
    const call = (o.ph || []).concat(o.tf || []).find((line) => line[1]);

    const actions = [
      call ? `<a class="btn btn-navy" href="tel:${esc(call[1])}" title="${esc(call[0])}">${ICON_PHONE}<span>${esc(prettyTel(call[1]))}</span></a>` : "",
      safeUrl(o.w) ? `<a class="btn btn-soft ext" href="${esc(o.w)}" rel="noopener"><span>${esc(host(o.w))}</span></a>` : "",
      o.em && o.em.length ? `<a class="btn btn-soft btn-icon" href="mailto:${esc(o.em[0])}" aria-label="${esc(tr(T.email))} ${esc(o.em[0])}" title="${esc(o.em[0])}">${ICON_MAIL}</a>` : "",
    ].join("");

    const rows = [];
    if (o.l) rows.push([tr(T.address), esc(o.l)]);
    if (o.ph) rows.push([tr(T.phone), phoneList(o.ph)]);
    if (o.tf) rows.push([tr(T.tollFree), phoneList(o.tf)]);
    if (o.em) rows.push([tr(T.email), mailList(o.em)]);
    if (safeUrl(o.wa)) rows.push([tr(T.whatsapp), `<a href="${esc(o.wa)}" rel="noopener">${esc(o.wa.replace("https://", ""))}</a>`]);
    for (const role of Object.keys(ROLE)) {
      const p = o.pp && o.pp[role];
      if (!p) continue;
      const who = [p.n, p.t].filter(Boolean).map(esc).join(", ");
      rows.push([tr(ROLE[role]), [who, p.ph ? phoneList(p.ph) : "", p.em ? mailList(p.em) : ""].filter(Boolean).join("<br>")]);
    }
    if (o.g) {
      const g = o.g;
      rows.push([tr(T.complaints), [g.u ? `<a href="${esc(g.u)}" rel="noopener">${esc(g.t || host(g.u))}</a>` : esc(g.t || ""),
        g.ph ? phoneList(g.ph) : "", g.em ? mailList(g.em) : ""].filter(Boolean).join("<br>")]);
    }
    const status = tr(STATUS[o.s] || STATUS.listed);
    const read = safeUrl(o.src) ? `<a href="${esc(o.src)}" rel="noopener">${esc(dateText(o.r))}</a>` : esc(dateText(o.r));
    const source = tr(T.readOn).replace("{status}", esc(status)).replace("{date}", read) + (o.et ? ` ${esc(tr(T.translated))}` : "");

    return `<article class="office" id="o-${esc(o.id)}">
      ${badge(o.c)}
      <div><h3 class="office-name">${esc(ne ? o.n : o.e)}</h3><p class="office-alt">${esc(ne ? o.e : o.n)}</p>${meta ? `<p class="office-meta">${esc(meta)}</p>` : ""}</div>
      ${actions ? `<div class="office-actions">${actions}</div>` : ""}
      <details class="office-more"><summary>${esc(tr(T.all))}</summary>
        ${rows.length ? `<dl class="office-dl">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join("")}</dl>` : ""}
        <p class="office-source">${source}</p>
      </details>
    </article>`;
  }

  function chatBlock(res) {
    const head = res.district ? tr(T.near).replace("{place}", districtName(res.district)) : tr(T.matching);
    const href = res.district ? `${HOME}offices/#district=${encodeURIComponent(res.district)}` : `${HOME}offices/#find=${encodeURIComponent(res.q)}`;
    const more = res.total > res.hits.length
      ? `<a class="dir-more" href="${href}">${esc(tr(T.seeAll).replace("{n}", digits(res.total.toLocaleString("en-IN"))))}</a>` : "";
    return `<section class="answer-offices"><h4>${esc(head)}</h4><div class="office-list compact">${res.hits.map(card).join("")}</div>${more}${creditLine()}</section>`;
  }

  window.NG_DIR = {
    load, search, forChat, card, chatBlock, creditLine, dateText, districtName, provinceName, prettyTel,
    categories: () => CATEGORY,
    provinces: () => Object.keys(PROVINCE_NE),
    districts: () => (DATA ? DATA.offices.reduce((m, o) => { if (o.d && o.p) m[o.d] = o.p; return m; }, {}) : {}),
    total: () => (DATA ? DATA.offices.length : 3317),
  };
})();
