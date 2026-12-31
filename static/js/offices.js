/* Offices page: search and filter GovTech Nepal's directory of 3,317 government offices. */
(function () {
  "use strict";

  const NG = window.NG;
  const D = window.NG_DIR;
  const root = document.querySelector("[data-offices]");
  if (!NG || !D || !root) return;
  const { tr, esc, digits, lang } = NG;
  const $ = (sel) => document.querySelector(sel);

  const q = $("[data-office-q]");
  const level = $("[data-office-c]");
  const province = $("[data-office-p]");
  const district = $("[data-office-d]");
  const list = $("[data-office-results]");
  const count = $("[data-office-count]");
  const more = $("[data-office-more]");

  const PAGE = 24;
  const T = {
    allLevels: { en: "All levels", ne: "सबै तह" },
    allProvinces: { en: "All provinces", ne: "सबै प्रदेश" },
    allDistricts: { en: "All districts", ne: "सबै जिल्ला" },
    count: { en: "{n} offices", ne: "{n} कार्यालय" },
    countOne: { en: "1 office", ne: "१ कार्यालय" },
    countQ: { en: "{n} offices match “{q}”", ne: "“{q}” सँग {n} कार्यालय मिल्छन्" },
    countQOne: { en: "1 office matches “{q}”", ne: "“{q}” सँग १ कार्यालय मिल्छ" },
    none: { en: "No office matches. Try fewer words, the other language, or a district name.", ne: "कुनै कार्यालय मिलेन। थोरै शब्द, अर्को भाषा वा जिल्लाको नाम प्रयोग गर्नुहोस्।" },
    failed: { en: "The directory didn’t load. Check your connection and reload the page.", ne: "निर्देशिका खुलेन। इन्टरनेट जाँचेर पृष्ठ फेरि खोल्नुहोस्।" },
    loading: { en: "Loading 3,317 offices…", ne: "३,३१७ कार्यालय खुल्दैछन्…" },
  };

  let results = [];
  let shown = PAGE;
  let ready = false;

  // Filters live after "#" (#find=…&district=…), so a search never reaches a server; old ?find= links still work.
  const params = new URLSearchParams(location.hash.length > 1 ? location.hash.slice(1) : location.search);
  q.value = params.get("find") || "";

  function fillSelect(sel, items, allLabel, value) {
    sel.innerHTML = `<option value="">${esc(tr(allLabel))}</option>` +
      items.map(([v, label]) => `<option value="${esc(v)}"${v === value ? " selected" : ""}>${esc(label)}</option>`).join("");
  }
  function fillFilters(values) {
    const cats = D.categories();
    fillSelect(level, Object.keys(cats).map((k) => [k, tr(cats[k])]), T.allLevels, values.c);
    fillSelect(province, D.provinces().map((p) => [p, D.provinceName(p)]), T.allProvinces, values.p);
    const byDistrict = D.districts();
    const names = Object.keys(byDistrict).filter((d) => !values.p || byDistrict[d] === values.p)
      .map((d) => [d, D.districtName(d)]).sort((a, b) => a[1].localeCompare(b[1], lang() === "ne" ? "ne" : "en"));
    fillSelect(district, names, T.allDistricts, values.d);
  }
  const current = () => ({ c: level.value, p: province.value, d: district.value });

  function syncURL() {
    const u = new URL(location.href);
    const h = new URLSearchParams();
    for (const [k, v] of [["find", q.value.trim()], ["level", level.value], ["province", province.value], ["district", district.value]]) {
      u.searchParams.delete(k);
      if (v) h.set(k, v);
    }
    u.hash = h.toString();
    try { history.replaceState(history.state, "", u); } catch (e) { /* opened from a file */ }
  }

  function render() {
    const query = q.value.trim();
    const n = digits(results.length.toLocaleString("en-IN"));
    const one = results.length === 1;
    count.textContent = !results.length ? tr(T.none)
      : query ? tr(one ? T.countQOne : T.countQ).replace("{n}", n).replace("{q}", query) : tr(one ? T.countOne : T.count).replace("{n}", n);
    list.innerHTML = results.slice(0, shown).map(D.card).join("");
    more.hidden = results.length <= shown;
  }
  function run() {
    if (!ready) return;
    results = D.search(q.value, current());
    shown = PAGE;
    render();
    syncURL();
  }

  let timer = 0;
  q.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 120); });
  level.addEventListener("change", run);
  district.addEventListener("change", run);
  province.addEventListener("change", () => {
    const values = current();
    if (values.d && D.districts()[values.d] !== values.p) values.d = "";
    fillFilters(values);
    run();
  });
  more.addEventListener("click", () => {
    const first = shown;
    shown += PAGE;
    render();
    const next = list.children[first];
    if (next) next.querySelector("a, summary")?.focus({ preventScroll: true });
  });
  document.addEventListener("ng:lang", () => { if (ready) { fillFilters(current()); render(); } });

  count.textContent = tr(T.loading);
  // Apply the filters in the address; again when only the "#…" part changes (a link from the chat).
  function fromAddress() {
    const p = new URLSearchParams(location.hash.length > 1 ? location.hash.slice(1) : location.search);
    q.value = p.get("find") || "";
    const byDistrict = D.districts();
    const d = p.get("district") || "";
    fillFilters({ c: p.get("level") || "", p: p.get("province") || (d && byDistrict[d]) || "", d });
    run();
  }
  D.load().then(() => {
    ready = true;
    fromAddress();
    window.addEventListener("hashchange", fromAddress);
  }).catch(() => { count.textContent = tr(T.failed); });
})();
