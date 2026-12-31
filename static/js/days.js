/* National days, festivals and public holidays.

   - 2083 comes from the Ministry of Home Affairs' list of public holidays for 2083,
     published 2082/11/18 (2 March 2026). Every date was checked against bs.js.
   - For other years only the days fixed in the Bikram Sambat calendar are known (New
     Year, Republic Day …); festivals that follow the moon need that year's list. Add it
     to DATED when the ministry publishes it.

   greet: the wish shown on the day, for days that are celebrated; solemn days have none.
   scope: who the holiday is for, when it isn't everyone. */
window.NG_DAYS = (function () {
  "use strict";

  const SOURCE = { en: "Ministry of Home Affairs, public holidays 2083", ne: "गृह मन्त्रालय, सार्वजनिक बिदा २०८३", url: "https://moha.gov.np" };

  const VALLEY = { en: "Kathmandu Valley", ne: "काठमाडौं उपत्यका" };
  const DATED = {
    2083: [
      { from: "01-01", en: "New Year 2083", ne: "नयाँ वर्ष २०८३", greet: { en: "Happy New Year 2083", ne: "नयाँ वर्ष २०८३ को शुभकामना" } },
      { from: "01-18", en: "Labour Day, Buddha Jayanti, Chandi Purnima and Ubhauli", ne: "श्रमिक दिवस, बुद्ध जयन्ती, चण्डी पूर्णिमा र उभौली पर्व" },
      { from: "02-15", en: "Republic Day", ne: "गणतन्त्र दिवस", greet: { en: "Happy Republic Day", ne: "गणतन्त्र दिवसको शुभकामना" } },
      { from: "05-12", en: "Raksha Bandhan", ne: "रक्षाबन्धन", greet: { en: "Happy Raksha Bandhan", ne: "रक्षाबन्धनको शुभकामना" } },
      { from: "05-13", en: "Gai Jatra", ne: "गाईजात्रा", scope: { en: "Kathmandu Valley and the Newar community", ne: "काठमाडौं उपत्यका र नेवार समुदाय" } },
      { from: "05-19", en: "Shree Krishna Janmashtami and Gaura Parva", ne: "श्रीकृष्ण जन्माष्टमी र गौरा पर्व" },
      { from: "05-29", en: "Haritalika Teej", ne: "हरितालिका तीज", scope: { en: "Women", ne: "महिला" }, greet: { en: "Happy Teej", ne: "तीजको शुभकामना" } },
      { from: "06-03", en: "Constitution Day", ne: "संविधान दिवस", greet: { en: "Happy Constitution Day", ne: "संविधान दिवसको शुभकामना" } },
      { from: "06-09", en: "Indra Jatra", ne: "इन्द्रजात्रा", scope: VALLEY },
      { from: "06-18", en: "Jitiya Parva", ne: "जितिया पर्व", scope: { en: "Women who observe Jitiya", ne: "जितिया पर्व मनाउने महिला" } },
      { from: "06-25", en: "Ghatasthapana", ne: "घटस्थापना" },
      { from: "06-31", to: "07-06", en: "Dashain", ne: "बडा दशैं", greet: { en: "Happy Dashain", ne: "बडा दशैंको शुभकामना" } },
      { from: "07-22", to: "07-26", en: "Tihar", ne: "तिहार", greet: { en: "Happy Tihar", ne: "शुभ दीपावली" } },
      { from: "07-25", en: "Falgunanda Jayanti", ne: "फाल्गुनन्द जयन्ती", scope: { en: "The Kirat community", ne: "किरात समुदाय" } },
      { from: "07-29", en: "Chhath", ne: "छठ पर्व", greet: { en: "Happy Chhath", ne: "छठ पर्वको शुभकामना" } },
      { from: "08-17", en: "International Day of Persons with Disabilities", ne: "अन्तर्राष्ट्रिय अपाङ्गता दिवस", scope: { en: "People with disabilities", ne: "अपाङ्गता भएका व्यक्ति" } },
      { from: "09-09", en: "Dhanya Purnima, Udhauli and Yomari Punhi", ne: "धान्य पूर्णिमा, उधौली पर्व र योमरी पुन्ही" },
      { from: "09-10", en: "Christmas", ne: "क्रिसमस", greet: { en: "Merry Christmas", ne: "क्रिसमसको शुभकामना" } },
      { from: "09-15", en: "Tamu Lhosar", ne: "तमु ल्होसार", greet: { en: "Happy Tamu Lhosar", ne: "तमु ल्होसारको शुभकामना" } },
      { from: "09-27", en: "Prithvi Jayanti and National Unity Day", ne: "पृथ्वी जयन्ती तथा राष्ट्रिय एकता दिवस" },
      { from: "10-01", en: "Maghe Sankranti and Maghi", ne: "माघे संक्रान्ति र माघी पर्व", greet: { en: "Happy Maghe Sankranti and Maghi", ne: "माघे संक्रान्ति र माघीको शुभकामना" } },
      { from: "10-16", en: "Martyrs’ Day", ne: "शहीद दिवस" },
      { from: "10-24", en: "Sonam Lhosar", ne: "सोनाम ल्होसार", greet: { en: "Happy Sonam Lhosar", ne: "सोनाम ल्होसारको शुभकामना" } },
      { from: "10-28", en: "Basanta Panchami", ne: "बसन्त पञ्चमी", scope: { en: "Schools and colleges", ne: "शैक्षिक संस्था" } },
      { from: "11-07", en: "Democracy Day", ne: "प्रजातन्त्र दिवस", greet: { en: "Happy Democracy Day", ne: "प्रजातन्त्र दिवसको शुभकामना" } },
      { from: "11-22", en: "Maha Shivaratri", ne: "महाशिवरात्रि", greet: { en: "Happy Maha Shivaratri", ne: "महाशिवरात्रिको शुभकामना" } },
      { from: "11-24", en: "International Women’s Day", ne: "अन्तर्राष्ट्रिय नारी दिवस", scope: { en: "Women employees", ne: "महिला कर्मचारी" }, greet: { en: "Happy International Women’s Day", ne: "अन्तर्राष्ट्रिय नारी दिवसको शुभकामना" } },
      { from: "11-25", en: "Gyalpo Lhosar", ne: "ग्याल्पो ल्होसार", greet: { en: "Happy Gyalpo Lhosar", ne: "ग्याल्पो ल्होसारको शुभकामना" } },
      { from: "12-07", en: "Fagu Purnima (Holi)", ne: "फागु पूर्णिमा (होली)", scope: { en: "The 56 hill and mountain districts", ne: "हिमाल र पहाडका ५६ जिल्ला" }, greet: { en: "Happy Holi", ne: "फागु पूर्णिमाको शुभकामना" } },
      { from: "12-08", en: "Terai Holi", ne: "तराई होली", scope: { en: "The 21 Terai districts", ne: "तराईका २१ जिल्ला" }, greet: { en: "Happy Holi", ne: "होलीको शुभकामना" } },
      { from: "12-23", en: "Ghode Jatra", ne: "घोडेजात्रा", scope: VALLEY },
    ],
  };

  // Days fixed in the BS calendar, for years without a published list.
  const FIXED = [
    { from: "01-01", en: "New Year {y}", ne: "नयाँ वर्ष {y}", greet: { en: "Happy New Year {y}", ne: "नयाँ वर्ष {y} को शुभकामना" } },
    { from: "02-15", en: "Republic Day", ne: "गणतन्त्र दिवस", greet: { en: "Happy Republic Day", ne: "गणतन्त्र दिवसको शुभकामना" } },
    { from: "06-03", en: "Constitution Day", ne: "संविधान दिवस", greet: { en: "Happy Constitution Day", ne: "संविधान दिवसको शुभकामना" } },
    { from: "09-27", en: "Prithvi Jayanti and National Unity Day", ne: "पृथ्वी जयन्ती तथा राष्ट्रिय एकता दिवस" },
    { from: "10-01", en: "Maghe Sankranti and Maghi", ne: "माघे संक्रान्ति र माघी पर्व", greet: { en: "Happy Maghe Sankranti and Maghi", ne: "माघे संक्रान्ति र माघीको शुभकामना" } },
    { from: "10-16", en: "Martyrs’ Day", ne: "शहीद दिवस" },
    { from: "11-07", en: "Democracy Day", ne: "प्रजातन्त्र दिवस", greet: { en: "Happy Democracy Day", ne: "प्रजातन्त्र दिवसको शुभकामना" } },
  ];

  const NE_DIGITS = "०१२३४५६७८९";
  const nd = (s) => String(s).replace(/\d/g, (d) => NE_DIGITS[d]);
  const key = (m, d) => `${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  // Fill in the year: "{y}" becomes 2084 (or २०८४ in Nepali).
  const fill = (day, year) => {
    const out = { ...day, year, official: !!DATED[year] };
    for (const f of ["en", "ne"]) out[f] = day[f].replace("{y}", f === "ne" ? nd(year) : year);
    if (day.greet) out.greet = { en: day.greet.en.replace("{y}", year), ne: day.greet.ne.replace("{y}", nd(year)) };
    return out;
  };
  const daysOf = (year) => (DATED[year] || FIXED).map((d) => fill(d, year));

  // The occasions on a BS date ({ year, month, day }).
  function on(bs) {
    if (!bs) return [];
    const k = key(bs.month, bs.day);
    return daysOf(bs.year).filter((d) => (d.to ? k >= d.from && k <= d.to : k === d.from));
  }

  // The next n occasions from a BS date, today included, as { …day, bs: { year, month, day } }.
  function upcoming(bs, n) {
    if (!bs) return [];
    const k = key(bs.month, bs.day);
    const out = [];
    for (const year of [bs.year, bs.year + 1]) {
      for (const d of daysOf(year)) {
        const last = d.to || d.from;
        if (year === bs.year && last < k) continue;
        const [m, day] = d.from.split("-").map(Number);
        out.push({ ...d, bs: { year, month: m, day } });
      }
    }
    return out.slice(0, n);
  }

  return { on, upcoming, SOURCE };
})();
