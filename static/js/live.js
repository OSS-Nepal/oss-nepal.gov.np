/* Live from official sources, read straight from the browser: disaster alerts from the
   government's BIPAD portal and the day's exchange rates from Nepal Rastra Bank. Both answer
   any website (they send Access-Control-Allow-Origin: *). Answers are kept in the browser for
   15 and 30 minutes so the sources aren't asked on every page view. */
(function () {
  "use strict";

  const NG = window.NG;
  if (!NG) return;
  const { lang, tr, digits, esc } = NG;

  const T = {
    alerts: { en: "Alerts right now", ne: "अहिलेका चेतावनी" },
    alertsFrom: { en: "Live from BIPAD, the government’s disaster portal", ne: "सरकारको विपद् पोर्टल BIPAD बाट प्रत्यक्ष" },
    allAlerts: { en: "All alerts on BIPAD", ne: "BIPAD मा सबै चेतावनी" },
    noAlerts: { en: "No active alerts right now.", ne: "अहिले कुनै सक्रिय चेतावनी छैन।" },
    rates: { en: "Exchange rates today", ne: "आजको विनिमय दर" },
    ratesFrom: { en: "Set by Nepal Rastra Bank for {date}", ne: "{date} का लागि नेपाल राष्ट्र बैंकले तोकेको" },
    allRates: { en: "All rates on nrb.org.np", ne: "nrb.org.np मा सबै दर" },
    currency: { en: "Currency", ne: "मुद्रा" },
    buy: { en: "Buy", ne: "खरिद" },
    sell: { en: "Sell", ne: "बिक्री" },
    failed: { en: "This live feed couldn’t load. Try again later, or open the source.", ne: "यो प्रत्यक्ष जानकारी खुलेन। केहीबेरपछि फेरि हेर्नुहोस् वा स्रोत खोल्नुहोस्।" },
    loading: { en: "Loading…", ne: "खुल्दैछ…" },
    alert: { en: "Alert", ne: "चेतावनी" },
  };
  const HAZARD = {
    pollution: { en: "Air pollution", ne: "वायु प्रदूषण" },
    fire: { en: "Fire", ne: "आगलागी" },
    flood: { en: "Flood", ne: "बाढी" },
    river: { en: "River flood", ne: "नदी बाढी" },
    landslide: { en: "Landslide", ne: "पहिरो" },
    earthquake: { en: "Earthquake", ne: "भूकम्प" },
    rain: { en: "Rain", ne: "वर्षा" },
    rainfall: { en: "Heavy rain", ne: "भारी वर्षा" },
    snow: { en: "Snow", ne: "हिमपात" },
    snowfall: { en: "Snowfall", ne: "हिमपात" },
    wind: { en: "Strong wind", ne: "हावाहुरी" },
    windstorm: { en: "Windstorm", ne: "हावाहुरी" },
    drought: { en: "Drought", ne: "खडेरी" },
    avalanche: { en: "Avalanche", ne: "हिमपहिरो" },
    "heavy rainfall": { en: "Heavy rain", ne: "भारी वर्षा" },
    lightning: { en: "Lightning", ne: "चट्याङ" },
    "cold wave": { en: "Cold wave", ne: "शीतलहर" },
  };
  const CURRENCY_NE = { USD: "अमेरिकी डलर", EUR: "युरो", GBP: "बेलायती पाउन्ड", AUD: "अस्ट्रेलियाली डलर", INR: "भारतीय रुपैयाँ", SAR: "साउदी रियाल", QAR: "कतारी रियाल", AED: "युएई दिराम", MYR: "मलेसियाली रिंगेट", KRW: "दक्षिण कोरियाली वन", JPY: "जापानी येन", CNY: "चिनियाँ युआन" };
  const FIRST = ["USD", "EUR", "GBP", "AUD", "INR", "SAR", "QAR", "AED", "MYR", "KRW", "JPY", "CNY"];

  /* ---------- Fetch, with a short cache in the browser ---------- */
  function cached(key, minutes, url, shape) {
    try {
      const hit = JSON.parse(localStorage.getItem(key) || "null");
      if (hit && Date.now() - hit.t < minutes * 60000) return Promise.resolve(hit.d);
    } catch (e) { /* storage off */ }
    // Give up after 12 seconds, so a slow source shows its message instead of loading forever.
    const ctrl = "AbortController" in window ? new AbortController() : null;
    if (ctrl) setTimeout(() => ctrl.abort(), 12000);
    return fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", signal: ctrl ? ctrl.signal : undefined })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((json) => {
        const d = shape(json);
        try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), d })); } catch (e) { /* storage full or off */ }
        return d;
      });
  }
  const npDay = (offset) => new Date(Date.now() + (5 * 60 + 45) * 60000 + (offset || 0) * 86400000).toISOString().slice(0, 10);

  function ago(iso) {
    const ne = lang() === "ne";
    const mins = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60000));
    if (mins < 60) return ne ? `${digits(mins)} मिनेट अगाडि` : `${mins} min ago`;
    const h = Math.round(mins / 60);
    if (h < 24) return ne ? `${digits(h)} घण्टा अगाडि` : `${h} h ago`;
    const d = Math.round(h / 24);
    return ne ? `${digits(d)} दिन अगाडि` : `${d} d ago`;
  }

  /* ---------- Alerts (BIPAD) ---------- */
  let alerts = null;
  let alertsFailed = false;
  // Line icons for the kinds of hazard, each with its own tint.
  const ICONS = {
    pollution: '<path d="M4 15.5h11.5a3.5 3.5 0 1 0-1.2-6.8A5 5 0 0 0 4.6 10 2.8 2.8 0 0 0 4 15.5Z"/><path d="M6 19h4M12.5 19h5.5"/>',
    fire: '<path d="M12 3.5c.6 3-2.2 4.4-2.2 7.2a2.2 2.2 0 0 0 4.4 0c0-.9-.4-1.6-.8-2.2 2.4 1.2 3.8 3.4 3.8 5.7a5.2 5.2 0 0 1-10.4 0c0-4.2 3.6-6.4 5.2-10.7Z"/>',
    water: '<path d="M3.5 9.5c1.4 0 1.4-1.2 2.8-1.2s1.4 1.2 2.8 1.2 1.4-1.2 2.9-1.2 1.4 1.2 2.8 1.2 1.4-1.2 2.8-1.2 1.4 1.2 2.9 1.2M3.5 14c1.4 0 1.4-1.2 2.8-1.2s1.4 1.2 2.8 1.2 1.4-1.2 2.9-1.2 1.4 1.2 2.8 1.2 1.4-1.2 2.8-1.2 1.4 1.2 2.9 1.2M3.5 18.5c1.4 0 1.4-1.2 2.8-1.2s1.4 1.2 2.8 1.2 1.4-1.2 2.9-1.2 1.4 1.2 2.8 1.2 1.4-1.2 2.8-1.2 1.4 1.2 2.9 1.2"/>',
    landslide: '<path d="M3.5 19.5 10 8l3.5 5 2-2.5 5 9z"/><circle cx="16.5" cy="17" r="1"/><circle cx="19" cy="15" r=".8"/>',
    quake: '<path d="M2.5 12h4l2-5 3 11 2.5-8 1.8 4H21.5"/>',
    rain: '<path d="M5 13h11a3.5 3.5 0 1 0-1.2-6.8A5 5 0 0 0 5.6 7.6 2.8 2.8 0 0 0 5 13Z"/><path d="M8 16l-1 3M12 16l-1 3M16 16l-1 3"/>',
    bolt: '<path d="M13 3 6 13.5h5L10 21l7-10.5h-5z"/>',
    cold: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6.5l2.5-2M9.5 19.5 12 17.5l2.5 2"/>',
    alert: '<path d="M12 4 21 19.5H3z"/><path d="M12 10v4.5M12 17v.1"/>',
  };
  const KIND_ICON = { pollution: "pollution", fire: "fire", flood: "water", river: "water", landslide: "landslide", earthquake: "quake", rain: "rain", rainfall: "rain", "heavy rainfall": "rain", snow: "cold", snowfall: "cold", avalanche: "cold", lightning: "bolt", "cold wave": "cold" };
  const icon = (type) => {
    const k = KIND_ICON[(type || "").toLowerCase()] || "alert";
    return `<span class="alert-ic" data-kind="${k}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg></span>`;
  };

  // "Pollution Alert at Nepalgunj-13, Banke" says the hazard twice: show the place, and the hazard below it.
  function describe(a) {
    const kind = HAZARD[(a.type || "").toLowerCase()];
    const label = kind ? tr(kind) : (a.type ? a.type[0].toUpperCase() + a.type.slice(1) : tr(T.alert));
    const aqi = (a.desc || "").match(/^AQI value is greater than (\d+)$/i);
    if (lang() === "ne") {
      // "नेपालगञ्ज-१३, बाँकेमा वातावरणीय प्रदुषण": the place is what comes before "मा".
      const ne = (a.ne || "").match(/^(.*\S)मा\s+\S.*$/);
      return { place: ne ? ne[1] : (a.ne || a.en), detail: aqi ? `${label}: AQI ${digits(aqi[1])} भन्दा बढी` : label };
    }
    // River gauges send raw readings ("Basin:Karnali Elevation:141 … Water level:100006.6"): keep the basin.
    const basin = (a.desc || "").match(/Basin:\s*([A-Za-z ]+?)(?=\s+\w+:|$)/);
    if (basin) return { place: ((a.en || "").match(/\bat\s+(.+)$/i) || [0, a.en])[1], detail: `${label}: ${basin[1].trim()} basin` };
    const m = (a.en || "").match(/\bat\s+(.+)$/i);
    const detail = a.desc ? `${label}: ${a.desc.replace(/^AQI value is greater than (\d+)$/i, "AQI above $1")}` : label;
    return { place: m ? m[1] : (a.en || a.ne), detail };
  }

  function renderAlerts() {
    document.querySelectorAll("[data-live-alerts]").forEach((box) => {
      const limit = Number(box.dataset.limit) || 6;
      const cards = box.dataset.variant === "cards";
      const more = `<a class="live-more ext" href="https://bipadportal.gov.np/" rel="noopener">${esc(tr(T.allAlerts))}</a>`;
      const head = `<div class="live-head"><div><h3><span class="live-dot" aria-hidden="true"></span>${esc(tr(T.alerts))}</h3><p>${esc(tr(T.alertsFrom))}</p></div>${cards ? more : ""}</div>`;
      let body;
      // While BIPAD answers, the cards show as soft placeholders; a message sits in a card too.
      const note = (text) => (cards ? `<div class="alert-card alert-message"><p>${esc(text)}</p></div>` : `<p class="live-note">${esc(text)}</p>`);
      const skeleton = `<ul class="alert-cards" aria-hidden="true">${'<li class="alert-card is-skeleton"><div class="alert-top"><span class="sk sk-ic"></span><span class="sk sk-time"></span></div><span class="sk sk-place"></span><span class="sk sk-detail"></span></li>'.repeat(limit)}</ul><p class="visually-hidden" role="status">${esc(tr(T.loading))}</p>`;
      if (alertsFailed) body = note(tr(T.failed));
      else if (!alerts) body = cards ? skeleton : note(tr(T.loading));
      else if (!alerts.length) body = note(tr(T.noAlerts));
      else body = `<ul class="${cards ? "alert-cards" : "alert-list"}">${alerts.slice(0, limit).map((a) => {
        const d = describe(a);
        const when = `<time class="alert-when" datetime="${esc(a.at)}">${esc(ago(a.at))}</time>`;
        return cards
          ? `<li class="alert-card"><div class="alert-top">${icon(a.type)}${when}</div><p class="alert-place">${esc(d.place)}</p><p class="alert-detail">${esc(d.detail)}</p></li>`
          : `<li class="alert-row">${icon(a.type)}<span class="alert-text"><b>${esc(d.place)}</b><small>${esc(d.detail)}</small></span>${when}</li>`;
      }).join("")}</ul>`;
      box.innerHTML = `${head}${body}${cards ? "" : more}`;
    });
  }

  /* ---------- Exchange rates (Nepal Rastra Bank) ---------- */
  let rates = null;
  let ratesFailed = false;
  function renderRates() {
    document.querySelectorAll("[data-live-rates]").forEach((box) => {
      const bs = rates && lang() === "ne" && window.NG_BS ? window.NG_BS.toBS(new Date(`${rates.date}T12:00:00+05:45`)) : null;
      const dateText = rates ? (bs ? window.NG_BS.format(bs, "ne") : lang() === "ne" ? digits(rates.date) : new Date(`${rates.date}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })) : "";
      const head = `<div class="live-head"><div><h3><span class="live-dot is-calm" aria-hidden="true"></span>${esc(tr(T.rates))}</h3><p>${rates ? esc(tr(T.ratesFrom).replace("{date}", dateText)) : ""}</p></div></div>`;
      let rows;
      if (ratesFailed) rows = `<p class="live-note">${esc(tr(T.failed))}</p>`;
      else if (!rates) rows = `<p class="live-note">${esc(tr(T.loading))}</p>`;
      else rows = `<table class="rates-table"><thead><tr><th scope="col">${esc(tr(T.currency))}</th><th scope="col">${esc(tr(T.buy))}</th><th scope="col">${esc(tr(T.sell))}</th></tr></thead><tbody>${
        rates.rows.map((r) => `<tr><th scope="row"><b>${esc(r.iso)}</b> <span>${esc(lang() === "ne" ? (CURRENCY_NE[r.iso] || r.name) : r.name)}${r.unit > 1 ? ` (${digits(r.unit)})` : ""}</span></th><td>${esc(digits(r.buy))}</td><td>${esc(digits(r.sell))}</td></tr>`).join("")
      }</tbody></table>`;
      box.innerHTML = `${head}${rows}<a class="live-more ext" href="https://www.nrb.org.np/forex/" rel="noopener">${esc(tr(T.allRates))}</a>`;
    });
  }

  function start() {
    if (document.querySelector("[data-live-alerts]")) {
      renderAlerts();
      cached("ng-alerts", 15, "https://bipadportal.gov.np/api/v1/alert/?format=json&limit=8&ordering=-created_on", (d) =>
        (d.results || []).filter((a) => a && a.public !== false && a.createdOn).map((a) => ({
          en: String(a.title || "").slice(0, 160), ne: String(a.titleNe || "").slice(0, 160),
          desc: String(a.description || "").slice(0, 140), type: a.referenceType || "", at: a.createdOn,
        })))
        .then((d) => { alerts = d; renderAlerts(); }, () => { alertsFailed = true; renderAlerts(); });
    }
    if (document.querySelector("[data-live-rates]")) {
      renderRates();
      cached(`ng-rates-${npDay(0)}`, 30, `https://www.nrb.org.np/api/forex/v1/rates?page=1&per_page=10&from=${npDay(-6)}&to=${npDay(0)}`, (d) => {
        const days = ((d.data || {}).payload || []).filter((x) => x && x.rates && x.rates.length).sort((a, b) => (a.date < b.date ? 1 : -1));
        if (!days.length) throw new Error("no rates");
        const day = days[0];
        const by = Object.fromEntries(day.rates.map((r) => [r.currency.iso3, r]));
        return { date: day.date, rows: FIRST.filter((c) => by[c]).map((c) => ({ iso: c, name: by[c].currency.name, unit: by[c].currency.unit, buy: by[c].buy, sell: by[c].sell })) };
      }).then((d) => { rates = d; renderRates(); }, () => { ratesFailed = true; renderRates(); });
    }
  }

  document.addEventListener("ng:lang", () => { renderAlerts(); renderRates(); });
  start();
})();
