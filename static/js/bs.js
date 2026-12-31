/* Bikram Sambat (BS) dates and Nepal time.

   Month lengths can't be computed: they're set each year by the calendar committee.
   The table below (BS 2070–2086) is the same in two independent open-source calendars,
   nepali-datetime and nepali-date, and gives the right New Year for 2080–2083
   (14 Apr 2023, 13 Apr 2024, 14 Apr 2025, 14 Apr 2026). Outside these years no BS date
   is shown. tools/seo.py reads this table too. */
window.NG_BS = (function () {
  "use strict";

  const START_BS = 2070;
  const START_AD = Date.UTC(2013, 3, 14); // BS 2070 वैशाख १
  const DAYS = {
    2070: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
    2071: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    2072: [31, 32, 31, 32, 31, 30, 30, 29, 30, 29, 30, 30],
    2073: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
    2074: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
    2075: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    2076: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
    2077: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
    2078: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
    2079: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
    2081: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
    2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    2084: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30],
    2085: [31, 32, 31, 32, 30, 31, 30, 30, 29, 30, 30, 30],
    2086: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 30, 30],
  };
  const NEPAL_OFFSET = 345; // minutes: Nepal time is UTC+5:45
  const MONTHS = {
    ne: ["वैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज", "कात्तिक", "मंसिर", "पुस", "माघ", "फागुन", "चैत"],
    en: ["Baisakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Asoj", "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra"],
  };
  const WEEKDAYS = {
    ne: ["आइतबार", "सोमबार", "मङ्गलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार"],
    en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  };
  const NE_DIGITS = "०१२३४५६७८९";
  const nd = (s) => String(s).replace(/\d/g, (d) => NE_DIGITS[d]);

  // The calendar day and clock in Nepal at a given moment.
  function inNepal(date) {
    const t = new Date((date || new Date()).getTime() + NEPAL_OFFSET * 60000);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate(), weekday: t.getUTCDay(), h: t.getUTCHours(), min: t.getUTCMinutes() };
  }

  // { year, month (1–12), day, weekday (0 = Sunday) }, or null outside the table.
  function toBS(date) {
    const p = inNepal(date);
    let n = Math.round((Date.UTC(p.y, p.m, p.d) - START_AD) / 86400000);
    if (n < 0) return null;
    let y = START_BS;
    while (DAYS[y]) {
      const length = DAYS[y].reduce((a, b) => a + b, 0);
      if (n < length) break;
      n -= length;
      y += 1;
    }
    if (!DAYS[y]) return null;
    let m = 0;
    while (n >= DAYS[y][m]) { n -= DAYS[y][m]; m += 1; }
    return { year: y, month: m + 1, day: n + 1, weekday: p.weekday };
  }

  // The AD date of a BS date, as a Date at midnight UTC (read it with getUTC…), or null.
  function toAD(year, month, day) {
    if (!DAYS[year] || month < 1 || month > 12 || day < 1 || day > DAYS[year][month - 1]) return null;
    let n = 0;
    for (let y = START_BS; y < year; y++) n += DAYS[y].reduce((a, b) => a + b, 0);
    for (let m = 0; m < month - 1; m++) n += DAYS[year][m];
    return new Date(START_AD + (n + day - 1) * 86400000);
  }

  // "बुधबार, पुस १६, २०८३" or "Wednesday, 16 Poush 2083".
  function format(bs, lang, options) {
    if (!bs) return "";
    const o = options || {};
    if (lang === "ne") {
      const s = `${MONTHS.ne[bs.month - 1]} ${nd(bs.day)}${o.year === false ? "" : `, ${nd(bs.year)}`}`;
      return o.weekday ? `${WEEKDAYS.ne[bs.weekday]}, ${s}` : s;
    }
    const s = `${bs.day} ${MONTHS.en[bs.month - 1]}${o.year === false ? "" : ` ${bs.year}`}`;
    return o.weekday ? `${WEEKDAYS.en[bs.weekday]}, ${s}` : s;
  }

  // Nepal time, the way it's said: "दिउँसो ३:४५" or "3:45 pm".
  function time(date, lang) {
    const p = inNepal(date);
    const h = p.h % 12 || 12;
    const mm = String(p.min).padStart(2, "0");
    if (lang === "ne") {
      const part = p.h < 4 ? "राति" : p.h < 12 ? "बिहान" : p.h < 17 ? "दिउँसो" : p.h < 20 ? "बेलुका" : "राति";
      return `${part} ${nd(h)}:${nd(mm)}`;
    }
    return `${h}:${mm} ${p.h < 12 ? "am" : "pm"}`;
  }

  // Days in a BS month, and the years the table covers.
  const daysIn = (year, month) => (DAYS[year] ? DAYS[year][month - 1] : 0);
  const YEARS = Object.keys(DAYS).map(Number);
  // The AD dates the table covers, as YYYY-MM-DD.
  const AD_RANGE = [new Date(START_AD).toISOString().slice(0, 10),
    new Date(START_AD + (YEARS.reduce((n, y) => n + DAYS[y].reduce((a, b) => a + b, 0), 0) - 1) * 86400000).toISOString().slice(0, 10)];

  return { toBS, toAD, format, time, daysIn, YEARS, AD_RANGE, MONTHS, WEEKDAYS };
})();
