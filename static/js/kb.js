/* Service guide used to answer questions in the browser.
   Every entry names the office that runs the service and links to it.
   Keep steps general: fees and timelines change, so the UI always asks
   people to confirm with the office. Keywords are lowercase and may be
   English, romanised Nepali or Devanagari.

   How the chat uses these fields (see answer.js):
   - keywords: words that name the subject. One alone can settle an answer,
     unless other entries use it too.
   - weak: words that hint at the subject but are shared or vague ("tax",
     "house"). They count for a third as much, and never decide alone.
   - does: the tasks a guide explains: apply, renew, pay, replace, correct,
     status, complain. Asked for another task, the chat points to the office
     instead of giving steps that don't fit.
   - unless: phrases that use a keyword to mean something else ("date of
     birth" isn't about registering a birth).
   - topics (below the guides): subjects with no guide yet. Each names the
     office responsible and says in a few lines how it works. A topic may carry a
     widget (the holiday list, the date converter) and may have no office at all.
   Every change here is checked by tools/chat_cases.json when the site builds. */
window.NG_KB = (function () {
  const offices = {
    dop: { en: "Department of Passports", ne: "राहदानी विभाग", url: "https://nepalpassport.gov.np" },
    dotm: { en: "Department of Transport Management", ne: "यातायात व्यवस्था विभाग", url: "https://dotm.gov.np" },
    moha: { en: "Ministry of Home Affairs", ne: "गृह मन्त्रालय", url: "https://moha.gov.np" },
    donidcr: { en: "Department of National ID and Civil Registration", ne: "राष्ट्रिय परिचयपत्र तथा पञ्जीकरण विभाग", url: "https://donidcr.gov.np" },
    ocr: { en: "Office of the Company Registrar", ne: "कम्पनी रजिस्ट्रारको कार्यालय", url: "https://ocr.gov.np" },
    ird: { en: "Inland Revenue Department", ne: "आन्तरिक राजस्व विभाग", url: "https://ird.gov.np" },
    dofe: { en: "Department of Foreign Employment", ne: "वैदेशिक रोजगार विभाग", url: "https://dofe.gov.np" },
    psc: { en: "Public Service Commission", ne: "लोक सेवा आयोग", url: "https://psc.gov.np" },
    police: { en: "Nepal Police", ne: "नेपाल प्रहरी", url: "https://nepalpolice.gov.np" },
    opmcm: { en: "Office of the Prime Minister and Council of Ministers", ne: "प्रधानमन्त्री तथा मन्त्रिपरिषद्को कार्यालय", url: "https://opmcm.gov.np" },
    doi: { en: "Department of Immigration", ne: "अध्यागमन विभाग", url: "https://immigration.gov.np" },
    dolma: { en: "Department of Land Management and Archive", ne: "भूमि व्यवस्थापन तथा अभिलेख विभाग", url: "https://dolma.gov.np" },
    nea: { en: "Nepal Electricity Authority", ne: "नेपाल विद्युत प्राधिकरण", url: "https://nea.org.np" },
    ecn: { en: "Election Commission", ne: "निर्वाचन आयोग", url: "https://election.gov.np" },
    palika: { en: "Your ward office or palika", ne: "आफ्नो वडा कार्यालय वा पालिका", local: true },
  };

  const services = [
    {
      id: "passport",
      office: "dop",
      title: { en: "Apply for an e-passport", ne: "ई-राहदानी बनाउने" },
      summary: {
        en: "Nepal issues electronic passports. You fill in the form online, then visit an office once for your photo, fingerprints and signature.",
        ne: "नेपालले विद्युतीय राहदानी (ई-राहदानी) जारी गर्छ। अनलाइन फारम भरेपछि फोटो, औंठाछाप र हस्ताक्षरका लागि एक पटक कार्यालय जानुपर्छ।",
      },
      steps: {
        en: [
          "Fill in the online application on the Department of Passports website and choose an office and date.",
          "Pay the fee shown on your application, online or at a listed bank.",
          "Visit the office on your date with your documents for photo, fingerprints and signature.",
          "Check your application status online and collect the passport when it’s ready.",
        ],
        ne: [
          "राहदानी विभागको वेबसाइटमा अनलाइन फारम भर्नुहोस् र कार्यालय तथा मिति छान्नुहोस्।",
          "फारममा देखाइएको शुल्क अनलाइन वा तोकिएको बैंकमा तिर्नुहोस्।",
          "तोकिएको दिन कागजात लिएर फोटो, औंठाछाप र हस्ताक्षरका लागि कार्यालय जानुहोस्।",
          "अनलाइनबाट आवेदनको अवस्था हेर्नुहोस् र तयार भएपछि राहदानी बुझ्नुहोस्।",
        ],
      },
      bring: {
        en: ["Citizenship certificate, original and a copy", "Printed online application", "Your old passport, if renewing", "For a child: birth certificate and a parent’s citizenship"],
        ne: ["नागरिकताको प्रमाणपत्र (सक्कल र प्रतिलिपि)", "छापिएको अनलाइन फारम", "पुरानो राहदानी (नवीकरण भए)", "नाबालकका लागि: जन्मदर्ता प्रमाणपत्र र आमा वा बुबाको नागरिकता"],
      },
      where: {
        en: "Your District Administration Office or Area Administration Office. Fast-track service is at the Department of Passports, Tripureshwor. Abroad: your nearest Nepali embassy or consulate.",
        ne: "आफ्नो जिल्ला प्रशासन कार्यालय वा इलाका प्रशासन कार्यालय। द्रुत सेवा राहदानी विभाग, त्रिपुरेश्वरमा। विदेशमा: नजिकको नेपाली दूतावास वा महावाणिज्य दूतावास।",
      },
      keywords: ["passport", "e-passport", "epassport", "rahadani", "rahdani", "राहदानी", "पासपोर्ट", "mrp", "travel document"],
      does: ["apply", "renew", "status"],
      related: ["national-id", "citizenship", "police-clearance"],
    },
    {
      id: "driving-licence",
      office: "dotm",
      title: { en: "Get or renew a driving licence", ne: "सवारी चालक अनुमतिपत्र लिने वा नवीकरण गर्ने" },
      summary: {
        en: "Smart driving licences are issued by Transport Management Offices. New applicants take a written test and a practical trial; renewals don’t.",
        ne: "स्मार्ट सवारी चालक अनुमतिपत्र यातायात व्यवस्था कार्यालयले जारी गर्छ। नयाँ आवेदकले लिखित र ट्रायल परीक्षा दिनुपर्छ; नवीकरणमा परीक्षा लाग्दैन।",
      },
      steps: {
        en: [
          "Fill in the online application on the Department of Transport Management website and book a date.",
          "Visit your Transport Management Office for biometrics and a document check.",
          "Pass the written test, then the practical trial for your vehicle category.",
          "Collect your smart licence when it’s printed. To renew, apply before it expires and visit once for biometrics.",
        ],
        ne: [
          "यातायात व्यवस्था विभागको वेबसाइटमा अनलाइन फारम भरी मिति बुक गर्नुहोस्।",
          "बायोमेट्रिक र कागजात जाँचका लागि यातायात व्यवस्था कार्यालय जानुहोस्।",
          "लिखित परीक्षा पास गरेपछि आफ्नो सवारी वर्गको ट्रायल दिनुहोस्।",
          "स्मार्ट लाइसेन्स छापिएपछि बुझ्नुहोस्। नवीकरणका लागि म्याद सकिनुअघि आवेदन दिई एक पटक बायोमेट्रिकका लागि जानुहोस्।",
        ],
      },
      bring: {
        en: ["Citizenship certificate, original and a copy", "Blood group report", "Printed online application", "Your current licence, if renewing"],
        ne: ["नागरिकताको प्रमाणपत्र (सक्कल र प्रतिलिपि)", "रक्त समूह (ब्लड ग्रुप) रिपोर्ट", "छापिएको अनलाइन फारम", "हालको लाइसेन्स (नवीकरण भए)"],
      },
      where: {
        en: "The Transport Management Office (यातायात व्यवस्था कार्यालय) for your area.",
        ne: "आफ्नो क्षेत्रको यातायात व्यवस्था कार्यालय।",
      },
      keywords: ["driving", "licence", "license", "driver", "trial", "smart card", "driving licence", "लाइसेन्स", "सवारी चालक", "चालक अनुमतिपत्र", "चालक", "ट्रायल"],
      weak: ["bike", "scooter", "car", "vehicle", "सवारी", "गाडी", "मोटरसाइकल"],
      does: ["apply", "renew"],
      related: ["national-id", "complaint"],
    },
    {
      id: "citizenship",
      office: "moha",
      title: { en: "Get a citizenship certificate", ne: "नागरिकताको प्रमाणपत्र लिने" },
      summary: {
        en: "Citizenship by descent is issued by your District Administration Office once you turn 16. Your ward office recommends you first.",
        ne: "वंशजको नाताले नागरिकता १६ वर्ष पूरा भएपछि जिल्ला प्रशासन कार्यालयले जारी गर्छ। पहिले वडा कार्यालयको सिफारिस चाहिन्छ।",
      },
      steps: {
        en: [
          "Get a recommendation letter (सिफारिस) from your ward office.",
          "Gather your documents: a parent’s citizenship, your birth certificate and your school certificate.",
          "Apply at your District Administration Office. A parent or close relative usually comes along to confirm your identity (सनाखत).",
          "Collect your certificate once the office has verified your details.",
        ],
        ne: [
          "आफ्नो वडा कार्यालयबाट सिफारिस लिनुहोस्।",
          "कागजात जुटाउनुहोस्: आमा वा बुबाको नागरिकता, जन्मदर्ता र शैक्षिक प्रमाणपत्र।",
          "जिल्ला प्रशासन कार्यालयमा निवेदन दिनुहोस्। सनाखतका लागि प्रायः आमा, बुबा वा नजिकको नातेदार साथमा जानुपर्छ।",
          "विवरण प्रमाणित भएपछि नागरिकता बुझ्नुहोस्।",
        ],
      },
      bring: {
        en: ["Ward office recommendation", "A parent’s citizenship certificate", "Birth registration certificate", "School or education certificate", "Recent passport-size photos"],
        ne: ["वडा कार्यालयको सिफारिस", "आमा वा बुबाको नागरिकता", "जन्मदर्ता प्रमाणपत्र", "शैक्षिक प्रमाणपत्र", "हालसालै खिचिएको पासपोर्ट साइजको फोटो"],
      },
      where: {
        en: "Your District Administration Office (जिल्ला प्रशासन कार्यालय).",
        ne: "आफ्नो जिल्ला प्रशासन कार्यालय।",
      },
      keywords: ["citizenship", "citizen", "nagarikta", "nagrikta", "नागरिकता", "ctzn", "sanakhat", "सनाखत"],
      weak: ["16 years", "certificate"],
      does: ["apply"],
      related: ["birth", "national-id", "passport"],
    },
    {
      id: "national-id",
      office: "donidcr",
      title: { en: "Get your National ID", ne: "राष्ट्रिय परिचयपत्र बनाउने" },
      summary: {
        en: "The National ID gives you a National Identity Number (NIN), which more and more services ask for. Enrolment is free.",
        ne: "राष्ट्रिय परिचयपत्रले राष्ट्रिय परिचय नम्बर दिन्छ, जुन धेरै सेवामा माग्न थालिएको छ। दर्ता निःशुल्क छ।",
      },
      steps: {
        en: [
          "Pre-enrol online on the Department of National ID and Civil Registration website.",
          "Visit your enrolment centre with your citizenship for photo, fingerprints and an iris scan.",
          "Receive your National Identity Number. The card itself is printed and handed out later.",
        ],
        ne: [
          "राष्ट्रिय परिचयपत्र तथा पञ्जीकरण विभागको वेबसाइटमा अनलाइन पूर्व-दर्ता गर्नुहोस्।",
          "नागरिकता लिएर फोटो, औंठाछाप र आँखाको नानी स्क्यानका लागि दर्ता केन्द्र जानुहोस्।",
          "राष्ट्रिय परिचय नम्बर पाउनुहुन्छ। कार्ड पछि छापेर वितरण गरिन्छ।",
        ],
      },
      bring: {
        en: ["Citizenship certificate, original", "Pre-enrolment printout or number"],
        ne: ["नागरिकताको सक्कल प्रमाणपत्र", "पूर्व-दर्ताको प्रिन्ट वा नम्बर"],
      },
      where: {
        en: "The enrolment centre in your district, usually at the District Administration Office.",
        ne: "आफ्नो जिल्लाको दर्ता केन्द्र, प्रायः जिल्ला प्रशासन कार्यालयमा।",
      },
      keywords: ["national id", "national identity", "nid", "nin", "identity card", "parichaya", "parichay", "परिचयपत्र", "परिचय पत्र", "राष्ट्रिय परिचय"],
      weak: ["id card", "card"],
      does: ["apply"],
      related: ["citizenship", "passport"],
    },
    {
      id: "birth",
      office: "donidcr",
      title: { en: "Register a birth", ne: "जन्मदर्ता गर्ने" },
      summary: {
        en: "Register your child’s birth at your ward office within 35 days. It’s the first document your child will need for school, citizenship and a passport.",
        ne: "बच्चा जन्मेको ३५ दिनभित्र वडा कार्यालयमा जन्मदर्ता गर्नुहोस्। विद्यालय, नागरिकता र राहदानीका लागि चाहिने पहिलो कागजात यही हो।",
      },
      steps: {
        en: [
          "Go to your local ward office (वडा कार्यालय).",
          "Fill in the birth registration form. A parent or another family member can register.",
          "Show the parents’ citizenship certificates and the hospital birth record, if you have one.",
          "Collect the birth registration certificate.",
        ],
        ne: [
          "आफ्नो वडा कार्यालय जानुहोस्।",
          "जन्मदर्ता फारम भर्नुहोस्। आमा, बुबा वा परिवारको अन्य सदस्यले दर्ता गराउन सक्नुहुन्छ।",
          "आमाबुबाको नागरिकता र अस्पतालको जन्म विवरण (भए) देखाउनुहोस्।",
          "जन्मदर्ता प्रमाणपत्र लिनुहोस्।",
        ],
      },
      bring: {
        en: ["Parents’ citizenship certificates", "Hospital or health post birth record, if any"],
        ne: ["आमाबुबाको नागरिकता", "अस्पताल वा स्वास्थ्य चौकीको जन्म विवरण (भए)"],
      },
      where: {
        en: "Your ward office. You can still register after 35 days, but a late fee applies.",
        ne: "आफ्नो वडा कार्यालय। ३५ दिनपछि पनि दर्ता गर्न सकिन्छ, तर विलम्ब शुल्क लाग्छ।",
      },
      keywords: ["birth", "baby", "born", "newborn", "janma", "जन्म", "जन्मदर्ता", "शिशु"],
      weak: ["child", "बच्चा", "certificate"],
      unless: ["date of birth", "birth date", "dob", "जन्म मिति", "janma miti"],
      does: ["apply"],
      related: ["citizenship", "marriage"],
    },
    {
      id: "marriage",
      office: "donidcr",
      title: { en: "Register a marriage", ne: "विवाह दर्ता गर्ने" },
      summary: {
        en: "Register your marriage at your ward office within 35 days. You’ll need the certificate for joint documents, a spouse’s citizenship and many visas.",
        ne: "विवाह भएको ३५ दिनभित्र वडा कार्यालयमा दर्ता गर्नुहोस्। संयुक्त कागजात, पति वा पत्नीको नागरिकता र धेरै भिसाका लागि यो चाहिन्छ।",
      },
      steps: {
        en: [
          "Go together to the ward office where you live.",
          "Fill in the marriage registration form.",
          "Show both citizenship certificates and photos.",
          "Collect your marriage registration certificate.",
        ],
        ne: [
          "दुवै जना आफू बसोबास गर्ने वडा कार्यालय जानुहोस्।",
          "विवाह दर्ता फारम भर्नुहोस्।",
          "दुवैको नागरिकता र फोटो देखाउनुहोस्।",
          "विवाह दर्ता प्रमाणपत्र लिनुहोस्।",
        ],
      },
      bring: {
        en: ["Both spouses’ citizenship certificates", "Passport-size photos of both"],
        ne: ["पति र पत्नी दुवैको नागरिकता", "दुवैको पासपोर्ट साइजको फोटो"],
      },
      where: {
        en: "Your ward office. Both spouses should be present.",
        ne: "आफ्नो वडा कार्यालय। दुवै जना उपस्थित हुनुपर्छ।",
      },
      keywords: ["marriage", "married", "marry", "wedding", "bibaha", "bibah", "vivah", "biha", "विवाह", "बिहे"],
      weak: ["spouse", "wife", "husband", "certificate"],
      does: ["apply"],
      related: ["birth", "citizenship"],
    },
    {
      id: "company",
      office: "ocr",
      title: { en: "Register a company", ne: "कम्पनी दर्ता गर्ने" },
      summary: {
        en: "Private and public companies register online with the Office of the Company Registrar. Sole-proprietor firms (फर्म) register separately, so ask your palika.",
        ne: "प्राइभेट र पब्लिक कम्पनी कम्पनी रजिस्ट्रारको कार्यालयमा अनलाइन दर्ता हुन्छन्। एकल स्वामित्वको फर्म भने छुट्टै दर्ता हुन्छ, त्यसैले आफ्नो पालिकामा सोध्नुहोस्।",
      },
      steps: {
        en: [
          "Create an account on the Office of the Company Registrar’s online system and check that your name is available.",
          "Upload your memorandum and articles of association and the shareholders’ details.",
          "Pay the registration fee, which depends on your authorised capital.",
          "Get your registration certificate, then a PAN or VAT number from the Inland Revenue Department.",
        ],
        ne: [
          "कम्पनी रजिस्ट्रारको कार्यालयको अनलाइन प्रणालीमा खाता खोली नाम उपलब्ध छ कि छैन जाँच्नुहोस्।",
          "प्रबन्धपत्र, नियमावली र शेयरधनीको विवरण अपलोड गर्नुहोस्।",
          "अधिकृत पूँजीअनुसारको दर्ता शुल्क तिर्नुहोस्।",
          "दर्ता प्रमाणपत्र लिनुहोस्, त्यसपछि आन्तरिक राजस्व विभागबाट प्यान वा भ्याट नम्बर लिनुहोस्।",
        ],
      },
      bring: {
        en: ["Citizenship of every shareholder", "Memorandum and articles of association", "Registered office address"],
        ne: ["सबै शेयरधनीको नागरिकता", "प्रबन्धपत्र र नियमावली", "रजिस्टर्ड कार्यालयको ठेगाना"],
      },
      where: {
        en: "Online, with a visit to the Office of the Company Registrar in Tripureshwor if they ask.",
        ne: "अनलाइन; आवश्यक परे कम्पनी रजिस्ट्रारको कार्यालय, त्रिपुरेश्वर।",
      },
      keywords: ["company", "business", "startup", "start-up", "pvt", "private limited", "register my business", "कम्पनी", "व्यवसाय", "फर्म", "firm"],
      weak: ["उद्योग"],
      does: ["apply"],
      related: ["pan"],
    },
    {
      id: "pan",
      office: "ird",
      title: { en: "Get a PAN number", ne: "प्यान (स्थायी लेखा नम्बर) लिने" },
      summary: {
        en: "A Permanent Account Number (PAN) is your tax ID. You need one for salaried jobs, contracts and many bank services.",
        ne: "स्थायी लेखा नम्बर (प्यान) तपाईंको कर पहिचान नम्बर हो। तलबी जागिर, ठेक्का र धेरै बैंकिङ सेवामा यो चाहिन्छ।",
      },
      steps: {
        en: [
          "Fill in the PAN registration form on the Inland Revenue Department’s taxpayer portal.",
          "Write down your submission number.",
          "Visit your nearest Inland Revenue Office or Taxpayer Service Office with your documents.",
          "Collect your PAN card.",
        ],
        ne: [
          "आन्तरिक राजस्व विभागको करदाता पोर्टलमा प्यान दर्ता फारम भर्नुहोस्।",
          "फारम बुझाएपछि आएको नम्बर टिपेर राख्नुहोस्।",
          "कागजात लिएर नजिकको आन्तरिक राजस्व कार्यालय वा करदाता सेवा कार्यालय जानुहोस्।",
          "प्यान कार्ड बुझ्नुहोस्।",
        ],
      },
      bring: {
        en: ["Citizenship certificate, original and a copy", "A passport-size photo", "Your submission number"],
        ne: ["नागरिकताको प्रमाणपत्र (सक्कल र प्रतिलिपि)", "पासपोर्ट साइजको फोटो", "फारम बुझाएको नम्बर"],
      },
      where: {
        en: "Your nearest Inland Revenue Office or Taxpayer Service Office.",
        ne: "नजिकको आन्तरिक राजस्व कार्यालय वा करदाता सेवा कार्यालय।",
      },
      keywords: ["pan", "pan number", "pan card", "permanent account", "प्यान", "स्थायी लेखा"],
      weak: ["tax", "kar", "कर", "vat", "भ्याट", "card"],
      does: ["apply"],
      related: ["company"],
    },
    {
      id: "labour-permit",
      office: "dofe",
      title: { en: "Go abroad for work safely", ne: "सुरक्षित रूपमा वैदेशिक रोजगारीमा जाने" },
      summary: {
        en: "To work abroad legally you need a labour permit (श्रम स्वीकृति) from the Department of Foreign Employment. Only use licensed agencies or government-to-government schemes.",
        ne: "कानुनी रूपमा विदेशमा काम गर्न वैदेशिक रोजगार विभागबाट श्रम स्वीकृति चाहिन्छ। इजाजतप्राप्त संस्था वा सरकारबीचको सम्झौता (जीटूजी) मार्फत मात्र जानुहोस्।",
      },
      steps: {
        en: [
          "Before you pay anything, check on the Department of Foreign Employment website that the recruitment agency is licensed.",
          "Get your job offer, contract and visa in writing, and keep copies.",
          "Complete the pre-departure orientation and medical check at approved centres.",
          "Pay into the welfare fund and insurance, then receive your labour permit.",
        ],
        ne: [
          "कुनै पनि रकम तिर्नुअघि म्यानपावर कम्पनी इजाजतप्राप्त हो कि होइन, वैदेशिक रोजगार विभागको वेबसाइटमा जाँच्नुहोस्।",
          "रोजगारीको प्रस्ताव, सम्झौता र भिसा लिखित रूपमा लिनुहोस् र प्रतिलिपि राख्नुहोस्।",
          "स्वीकृत केन्द्रमा अभिमुखीकरण तालिम र स्वास्थ्य परीक्षण गर्नुहोस्।",
          "कल्याणकारी कोष र बीमा तिरेपछि श्रम स्वीकृति लिनुहोस्।",
        ],
      },
      bring: {
        en: ["Valid passport", "Job contract and visa", "Orientation and medical certificates"],
        ne: ["म्याद भएको राहदानी", "रोजगार सम्झौता र भिसा", "अभिमुखीकरण तालिम र स्वास्थ्य परीक्षणको प्रमाणपत्र"],
      },
      where: {
        en: "The Department of Foreign Employment and its offices. Many steps are online.",
        ne: "वैदेशिक रोजगार विभाग र यसका कार्यालयहरू। धेरै काम अनलाइन हुन्छ।",
      },
      keywords: ["abroad for work", "work abroad", "foreign employment", "labour", "labor", "labour permit", "work visa", "manpower", "recruitment", "gulf", "malaysia", "qatar", "dubai", "saudi", "korea", "eps", "shram", "baideshik", "वैदेशिक", "श्रम", "म्यानपावर", "वैदेशिक रोजगार"],
      weak: ["permit", "विदेश", "रोजगार", "abroad", "job"],
      does: ["apply"],
      related: ["passport", "police-clearance"],
    },
    {
      id: "loksewa",
      office: "psc",
      title: { en: "Apply for a Lok Sewa exam", ne: "लोक सेवा आयोगको परीक्षामा आवेदन दिने" },
      summary: {
        en: "Civil service jobs are filled through Public Service Commission exams. You apply online when a vacancy is advertised.",
        ne: "निजामती सेवाका पदहरू लोक सेवा आयोगको परीक्षाबाट पूर्ति हुन्छन्। विज्ञापन खुलेपछि अनलाइन आवेदन दिनुहोस्।",
      },
      steps: {
        en: [
          "Create your profile on the Public Service Commission’s online application system.",
          "Watch for vacancy advertisements (विज्ञापन) that match your qualifications.",
          "Apply online and pay the exam fee before the deadline.",
          "Print your admit card, sit the written exam, and attend the interview if shortlisted.",
        ],
        ne: [
          "लोक सेवा आयोगको अनलाइन आवेदन प्रणालीमा आफ्नो प्रोफाइल बनाउनुहोस्।",
          "आफ्नो योग्यता मिल्ने विज्ञापन हेर्नुहोस्।",
          "म्याद सकिनुअघि अनलाइन आवेदन दिई परीक्षा शुल्क तिर्नुहोस्।",
          "प्रवेशपत्र छापी लिखित परीक्षा दिनुहोस्, छनोट भए अन्तर्वार्तामा सहभागी हुनुहोस्।",
        ],
      },
      bring: {
        en: ["Citizenship certificate", "Academic certificates and transcripts", "A recent photo and a scan of your signature"],
        ne: ["नागरिकताको प्रमाणपत्र", "शैक्षिक प्रमाणपत्र र लब्धाङ्कपत्र", "हालसालैको फोटो र हस्ताक्षरको स्क्यान"],
      },
      where: {
        en: "Online. Exams are held at centres across the country.",
        ne: "अनलाइन। परीक्षा देशभरका केन्द्रमा हुन्छ।",
      },
      keywords: ["lok sewa", "loksewa", "lok seva", "psc", "civil service", "government job", "sarkari jagir", "kharidar", "section officer", "लोक सेवा", "लोकसेवा", "सरकारी जागिर", "खरिदार", "नायब सुब्बा"],
      weak: ["vacancy", "sarkari", "अधिकृत", "exam", "job"],
      does: ["apply"],
      related: ["citizenship"],
    },
    {
      id: "police-clearance",
      office: "police",
      title: { en: "Get a police clearance report", ne: "प्रहरी रिपोर्ट (चारित्रिक प्रमाणपत्र) लिने" },
      summary: {
        en: "A police clearance report shows you have no criminal record. Embassies and employers often ask for one. You apply online.",
        ne: "प्रहरी रिपोर्टले तपाईंको आपराधिक रेकर्ड छैन भन्ने देखाउँछ। दूतावास र रोजगारदाताले प्रायः यो माग्छन्। आवेदन अनलाइन दिइन्छ।",
      },
      steps: {
        en: [
          "Apply on the Nepal Police online clearance system.",
          "Upload your citizenship or passport and a photo, then pay the fee.",
          "Track your application with its reference number.",
          "Collect or download the report as the status page tells you.",
        ],
        ne: [
          "नेपाल प्रहरीको अनलाइन प्रहरी रिपोर्ट प्रणालीमा आवेदन दिनुहोस्।",
          "नागरिकता वा राहदानी र फोटो अपलोड गरी शुल्क तिर्नुहोस्।",
          "सन्दर्भ नम्बरबाट आवेदनको अवस्था हेर्नुहोस्।",
          "अवस्था पेजमा भनेअनुसार रिपोर्ट बुझ्नुहोस् वा डाउनलोड गर्नुहोस्।",
        ],
      },
      bring: {
        en: ["Scan of your citizenship certificate or passport", "A recent photo"],
        ne: ["नागरिकता वा राहदानीको स्क्यान", "हालसालैको फोटो"],
      },
      where: {
        en: "Online. Reports are issued by Nepal Police Headquarters, Naxal.",
        ne: "अनलाइन। प्रहरी रिपोर्ट नेपाल प्रहरी प्रधान कार्यालय, नक्सालबाट जारी हुन्छ।",
      },
      keywords: ["police clearance", "police report", "clearance", "character certificate", "criminal record", "background check", "pcc", "प्रहरी रिपोर्ट", "चारित्रिक", "प्रहरी प्रतिवेदन"],
      weak: ["police", "प्रहरी", "certificate"],
      does: ["apply", "status"],
      related: ["labour-permit", "passport"],
    },
    {
      id: "complaint",
      office: "opmcm",
      title: { en: "Complain about a government service", ne: "सरकारी सेवाबारे गुनासो गर्ने" },
      summary: {
        en: "Hello Sarkar, run by the Office of the Prime Minister, takes complaints about any government office and passes them to the people responsible.",
        ne: "प्रधानमन्त्री कार्यालयअन्तर्गतको हेलो सरकारले जुनसुकै सरकारी कार्यालयबारेको गुनासो लिएर सम्बन्धित निकायमा पठाउँछ।",
      },
      steps: {
        en: [
          "Call 1111 toll-free, or file your complaint online with Hello Sarkar.",
          "Say which office, what happened and when. Attach photos or receipts if you have them.",
          "Write down your complaint number.",
          "Use the number to follow progress until it’s resolved.",
        ],
        ne: [
          "निःशुल्क नम्बर ११११ मा फोन गर्नुहोस् वा हेलो सरकारमा अनलाइन गुनासो दर्ता गर्नुहोस्।",
          "कुन कार्यालय, के भयो र कहिले भयो खुलाउनुहोस्। फोटो वा रसिद भए संलग्न गर्नुहोस्।",
          "गुनासो नम्बर टिपेर राख्नुहोस्।",
          "समाधान नभएसम्म त्यही नम्बरबाट प्रगति हेर्नुहोस्।",
        ],
      },
      bring: {
        en: ["The office’s name and the date of the problem", "Any receipts, letters or photos"],
        ne: ["कार्यालयको नाम र समस्या भएको मिति", "रसिद, पत्र वा फोटो (भए)"],
      },
      where: {
        en: "By phone or online, from anywhere. To report corruption, you can also go to the Commission for the Investigation of Abuse of Authority (ciaa.gov.np).",
        ne: "फोन वा अनलाइनबाट, जहाँबाट पनि। भ्रष्टाचारको उजुरी अख्तियार दुरुपयोग अनुसन्धान आयोग (ciaa.gov.np) मा पनि दिन सकिन्छ।",
      },
      keywords: ["complaint", "complain", "grievance", "hello sarkar", "gunaso", "bribe", "corruption", "गुनासो", "उजुरी", "हेलो सरकार", "घुस", "भ्रष्टाचार"],
      weak: ["delay", "rude", "not working", "1111"],
      does: ["complain", "status"],
      related: ["police-clearance"],
    },
    {
      id: "visa-extension",
      office: "doi",
      title: { en: "Extend a tourist visa", ne: "पर्यटक भिसा थप गर्ने" },
      summary: {
        en: "Visitors can extend a tourist visa at the Department of Immigration in Kathmandu or the Immigration Office in Pokhara, after filling in a form online.",
        ne: "पर्यटकले अनलाइन फारम भरेपछि काठमाडौंको अध्यागमन विभाग वा पोखराको अध्यागमन कार्यालयमा पर्यटक भिसा थप गर्न सक्छन्।",
      },
      steps: {
        en: [
          "Fill in the online visa extension form on the Department of Immigration website.",
          "Visit the office in person with your passport within the time shown.",
          "Pay the extension fee and collect your passport with the new visa.",
        ],
        ne: [
          "अध्यागमन विभागको वेबसाइटमा अनलाइन भिसा थप फारम भर्नुहोस्।",
          "तोकिएको समयभित्र राहदानी लिएर कार्यालयमा उपस्थित हुनुहोस्।",
          "भिसा थप शुल्क तिरी नयाँ भिसासहित राहदानी लिनुहोस्।",
        ],
      },
      bring: {
        en: ["Passport with your current visa", "Your online form submission", "A passport-size photo"],
        ne: ["हालको भिसासहितको राहदानी", "अनलाइन फारम बुझाएको प्रमाण", "पासपोर्ट साइजको फोटो"],
      },
      where: {
        en: "Department of Immigration, Kalikasthan, Kathmandu, or the Immigration Office in Pokhara.",
        ne: "अध्यागमन विभाग, कालिकास्थान, काठमाडौं वा अध्यागमन कार्यालय, पोखरा।",
      },
      keywords: ["visa", "tourist visa", "visa extension", "immigration", "foreigner", "भिसा", "अध्यागमन"],
      weak: ["tourist", "visitor", "पर्यटक"],
      does: ["renew", "apply"],
      related: ["complaint"],
    },
    {
      id: "land",
      office: "dolma",
      title: { en: "Transfer land or check land records", ne: "जग्गा नामसारी वा जग्गाको अभिलेख" },
      summary: {
        en: "Land ownership is recorded at the Land Revenue Office (मालपोत कार्यालय) of the district where the land is. Yearly land tax is paid to your palika.",
        ne: "जग्गाको स्वामित्व जग्गा रहेको जिल्लाको मालपोत कार्यालयमा अभिलेख हुन्छ। वार्षिक भूमिकर आफ्नो पालिकामा तिरिन्छ।",
      },
      steps: {
        en: [
          "Find the Land Revenue Office for the district where the land is.",
          "For a sale or gift, have a licensed deed writer (लेखापढी व्यवसायी) prepare the deed.",
          "Both parties visit the office with their documents and pay the registration fee and any tax due.",
          "Collect the updated land ownership certificate (लालपुर्जा).",
        ],
        ne: [
          "जग्गा रहेको जिल्लाको मालपोत कार्यालय पत्ता लगाउनुहोस्।",
          "बिक्री वा बकसपत्रका लागि इजाजतप्राप्त लेखापढी व्यवसायीबाट लिखत तयार गराउनुहोस्।",
          "दुवै पक्ष कागजात लिएर कार्यालय जानुहोस् र रजिस्ट्रेसन शुल्क तथा लाग्ने कर तिर्नुहोस्।",
          "नयाँ जग्गाधनी प्रमाणपुर्जा (लालपुर्जा) लिनुहोस्।",
        ],
      },
      bring: {
        en: ["Land ownership certificate (लालपुर्जा)", "Citizenship of both parties", "Land tax receipt from your palika", "Recent photos"],
        ne: ["जग्गाधनी प्रमाणपुर्जा (लालपुर्जा)", "दुवै पक्षको नागरिकता", "पालिकामा भूमिकर तिरेको रसिद", "हालसालैको फोटो"],
      },
      where: {
        en: "The Land Revenue Office (मालपोत कार्यालय) in the district where the land is.",
        ne: "जग्गा रहेको जिल्लाको मालपोत कार्यालय।",
      },
      keywords: ["land", "plot", "lalpurja", "malpot", "kitta", "jagga", "namsari", "land record", "land transfer", "जग्गा", "मालपोत", "लालपुर्जा", "नामसारी", "कित्ता"],
      weak: ["property", "house", "घर", "सम्पत्ति"],
      does: ["apply", "correct"],
      related: ["complaint"],
    },
    {
      id: "electricity",
      office: "nea",
      title: { en: "Pay your electricity bill", ne: "बिजुलीको बिल तिर्ने" },
      summary: {
        en: "Nepal Electricity Authority bills can be paid through mobile banking and digital wallets, or at an NEA counter.",
        ne: "नेपाल विद्युत प्राधिकरणको बिल मोबाइल बैंकिङ, डिजिटल वालेट वा प्राधिकरणको काउन्टरबाट तिर्न सकिन्छ।",
      },
      steps: {
        en: [
          "Find your SC number, customer ID and NEA counter on your bill.",
          "In your bank app or wallet, choose Nepal Electricity Authority and enter those details.",
          "Check the amount, pay, and keep the receipt.",
        ],
        ne: [
          "बिलमा आफ्नो एससी नम्बर, ग्राहक आईडी र काउन्टर हेर्नुहोस्।",
          "बैंक एप वा वालेटमा नेपाल विद्युत प्राधिकरण छानी ती विवरण हाल्नुहोस्।",
          "रकम जाँचेर भुक्तानी गर्नुहोस् र रसिद राख्नुहोस्।",
        ],
      },
      bring: {
        en: ["SC number and customer ID", "Your NEA counter (branch) name"],
        ne: ["एससी नम्बर र ग्राहक आईडी", "विद्युत प्राधिकरणको काउन्टर (शाखा) को नाम"],
      },
      where: {
        en: "Online, or at your NEA distribution centre.",
        ne: "अनलाइन वा आफ्नो वितरण केन्द्रमा।",
      },
      keywords: ["electricity", "electric", "power bill", "light bill", "electricity bill", "nea", "bijuli", "बिजुली", "बत्ती", "विद्युत", "बिजुली बिल"],
      weak: ["meter", "bill", "बिल"],
      does: ["pay"],
      related: ["complaint"],
    },
  ];


  // Subjects with no step-by-step guide yet. The chat answers these by saying who
  // handles them and how it generally works, and links to the office.
  // `find` is what to search the office directory for; `level: "local"` lists palikas.
  const topics = [
    {
      id: "income-tax",
      office: "ird",
      title: { en: "Pay income tax or VAT", ne: "आयकर वा भ्याट तिर्ने" },
      about: {
        en: "Income tax and VAT are run by the Inland Revenue Department. Taxpayers with a PAN file returns and pay through its online taxpayer portal, and Inland Revenue Offices and Taxpayer Service Offices help in person. If you’re salaried, your employer usually deducts income tax from your pay.",
        ne: "आयकर र भ्याट आन्तरिक राजस्व विभागले हेर्छ। प्यान भएका करदाताले विभागको अनलाइन करदाता पोर्टलबाट विवरण बुझाएर कर तिर्छन्, र आन्तरिक राजस्व कार्यालय तथा करदाता सेवा कार्यालयले प्रत्यक्ष सहयोग गर्छन्। तलबी कर्मचारीको आयकर प्रायः रोजगारदाताले तलबबाटै कट्टा गर्छ।",
      },
      keywords: ["income tax", "aayakar", "aaykar", "ayakar", "आयकर", "vat", "भ्याट", "tds", "tax return", "file return", "tax filing", "e-filing", "taxpayer", "करदाता", "salary tax", "कर विवरण"],
      weak: ["tax", "kar", "कर"],
      find: { en: "Inland Revenue Office", ne: "आन्तरिक राजस्व कार्यालय" },
      related: ["pan", "company"],
    },
    {
      id: "vehicle-tax",
      office: "dotm",
      title: { en: "Pay vehicle tax", ne: "सवारी साधन कर तिर्ने" },
      about: {
        en: "Yearly vehicle tax is collected by your province. Pay it at a Transport Management Office in the province, or online where the province offers it, and the payment is recorded in your vehicle’s blue book (बिलबुक).",
        ne: "वार्षिक सवारी साधन कर प्रदेश सरकारले उठाउँछ। प्रदेशको यातायात व्यवस्था कार्यालयमा, वा प्रदेशले सुविधा दिएको भए अनलाइन तिर्न सकिन्छ, र भुक्तानी सवारीको बिलबुकमा जनाइन्छ।",
      },
      keywords: ["vehicle tax", "bike tax", "motorcycle tax", "scooter tax", "car tax", "road tax", "bluebook", "blue book", "billbook", "bill book", "sawari kar", "sawari sadhan kar", "सवारी कर", "सवारी साधन कर", "बिलबुक", "ब्लुबुक"],
      weak: ["tax", "kar", "कर", "vehicle", "bike", "car", "सवारी", "गाडी"],
      find: { en: "Transport Management Office", ne: "यातायात व्यवस्था कार्यालय" },
      related: ["driving-licence"],
    },
    {
      id: "property-tax",
      office: "palika",
      title: { en: "Pay house and land tax", ne: "घरजग्गा कर तिर्ने" },
      about: {
        en: "House and land tax (property tax and land revenue, भूमिकर) is collected by your palika, usually at your ward office or the palika’s revenue section. Some palikas take payment online. Take your last receipt and your land ownership certificate (लालपुर्जा).",
        ne: "घरजग्गा कर (सम्पत्ति कर र भूमिकर) आफ्नो पालिकाले उठाउँछ, प्रायः वडा कार्यालय वा पालिकाको राजस्व शाखामा। केही पालिकामा अनलाइन पनि तिर्न सकिन्छ। अघिल्लो रसिद र जग्गाधनी प्रमाणपुर्जा (लालपुर्जा) लैजानुहोस्।",
      },
      keywords: ["property tax", "house tax", "land tax", "house and land tax", "ghar kar", "ghar jagga kar", "gharjagga kar", "sampatti kar", "bhumi kar", "malpot tirne", "घर कर", "घरजग्गा कर", "घर जग्गा कर", "जग्गा कर", "सम्पत्ति कर", "भूमिकर", "भूमि कर", "मालपोत तिर्ने"],
      weak: ["tax", "kar", "कर", "property", "house", "land", "घर", "जग्गा", "सम्पत्ति"],
      level: "local",
      related: ["land"],
    },
    {
      id: "traffic-fine",
      office: "police",
      title: { en: "Pay a traffic fine", ne: "ट्राफिक जरिवाना तिर्ने" },
      about: {
        en: "Traffic fines are issued by the Traffic Police. The ticket (चिट) says how much and where to pay: usually a bank or the traffic office named on it, and in some places a payment app. If your licence was held, take the receipt to that office to collect it.",
        ne: "ट्राफिक जरिवाना ट्राफिक प्रहरीले गर्छ। कति र कहाँ तिर्ने भन्ने चिटमै लेखिएको हुन्छ: प्रायः बैंक वा चिटमा उल्लेखित ट्राफिक कार्यालय, र कतै भुक्तानी एपबाट पनि। लाइसेन्स राखिएको भए रसिद लिएर सोही कार्यालयबाट फिर्ता लिनुहोस्।",
      },
      keywords: ["traffic", "traffic fine", "traffic ticket", "traffic chit", "challan", "chalan", "jariwana", "जरिवाना", "ट्राफिक", "ट्राफिक चिट", "took my licence", "took my license", "licence taken", "license taken", "लाइसेन्स लग्यो", "लाइसेन्स खोस्यो", "लाइसेन्स राख्यो"],
      weak: ["fine", "chit", "चिट"],
      find: { en: "Traffic Police Office", ne: "ट्राफिक प्रहरी कार्यालय" },
      related: ["driving-licence"],
    },
    {
      id: "voter",
      office: "ecn",
      title: { en: "Register to vote", ne: "मतदाता नामावलीमा नाम दर्ता गर्ने" },
      about: {
        en: "Voter registration is run by the Election Commission. Register at your District Election Office, or at a registration camp the Commission runs, with your citizenship certificate. Your photo and fingerprints are taken there.",
        ne: "मतदाता दर्ता निर्वाचन आयोगले गर्छ। नागरिकताको प्रमाणपत्र लिएर जिल्ला निर्वाचन कार्यालय वा आयोगले सञ्चालन गरेको दर्ता शिविरमा नाम दर्ता गर्न सकिन्छ। त्यहीँ फोटो र औंठाछाप लिइन्छ।",
      },
      keywords: ["voter", "vote", "voting", "election", "voter id", "voter card", "matdata", "matdan", "nirwachan", "मतदाता", "मतदान", "निर्वाचन", "भोट"],
      find: { en: "Election Office", ne: "निर्वाचन कार्यालय" },
      related: ["citizenship", "national-id"],
    },
    {
      id: "ward-recommendation",
      office: "palika",
      title: { en: "Get a recommendation letter from your ward", ne: "वडाबाट सिफारिस लिने" },
      about: {
        en: "Many applications start with a recommendation letter (सिफारिस) from your ward office: citizenship, some land work, scholarships, and proof of residence or relationship. Visit your ward office with your citizenship certificate and the papers the letter is about.",
        ne: "धेरै आवेदन वडा कार्यालयको सिफारिसबाट सुरु हुन्छन्: नागरिकता, जग्गासम्बन्धी केही काम, छात्रवृत्ति, र बसोबास वा नाता प्रमाणित। नागरिकता र सम्बन्धित कागजात लिएर वडा कार्यालय जानुहोस्।",
      },
      keywords: ["recommendation", "recommendation letter", "sifaris", "sifarish", "सिफारिस", "relationship verification", "residence certificate", "नाता प्रमाणित", "बसोबास"],
      weak: ["ward office", "ward", "wada", "वडा", "वडा कार्यालय", "letter"],
      level: "local",
      related: ["citizenship", "birth"],
    },
    {
      id: "allowance",
      office: "palika",
      title: { en: "Get a social security allowance", ne: "सामाजिक सुरक्षा भत्ता लिने" },
      about: {
        en: "Allowances for senior citizens, single women, people with disabilities and some others are paid through your palika. Register at your ward office with your citizenship certificate, and your disability ID card if it applies. Payments usually go into a bank account.",
        ne: "ज्येष्ठ नागरिक, एकल महिला, अपाङ्गता भएका व्यक्ति र अन्य केहीका लागि भत्ता पालिकामार्फत दिइन्छ। नागरिकता, र लागू भए अपाङ्गता परिचयपत्र, लिएर वडा कार्यालयमा दर्ता हुनुहोस्। भत्ता प्रायः बैंक खातामा आउँछ।",
      },
      keywords: ["allowance", "senior citizen", "elderly", "old age", "single women", "single woman", "widow", "disability", "bhatta", "briddha bhatta", "भत्ता", "वृद्ध भत्ता", "बृद्ध भत्ता", "जेष्ठ नागरिक", "ज्येष्ठ नागरिक", "एकल महिला", "अपाङ्गता", "सामाजिक सुरक्षा भत्ता"],
      weak: ["social security", "सामाजिक सुरक्षा"],
      level: "local",
      related: ["citizenship"],
    },
    {
      id: "date",
      office: null,
      title: { en: "Today’s date and a date converter", ne: "आजको मिति र मिति रूपान्तरण" },
      about: {
        en: "Government forms usually ask for dates in Bikram Sambat (BS). Here is today’s date in BS and AD, and a converter between the two.",
        ne: "सरकारी फारममा प्रायः विक्रम संवत् (वि.सं.) मा मिति माग्छ। यहाँ आजको मिति वि.सं. र ई.सं. मा छ, र दुवैबीच मिति रूपान्तरण गर्न सकिन्छ।",
      },
      keywords: ["date", "today's date", "todays date", "what date", "nepali date", "bs date", "ad date", "ad to bs", "bs to ad", "convert date", "date converter",
        "bikram sambat", "vikram samvat", "patro", "calendar", "miti", "gate", "kati gate", "nepal time", "time in nepal", "what time",
        "मिति", "गते", "कति गते", "आजको मिति", "पात्रो", "क्यालेन्डर", "विक्रम संवत्", "बिक्रम सम्बत", "वि.सं.", "नेपाल समय"],
      weak: ["today", "aaja", "आज", "time", "समय", "convert"],
      unless: ["date of birth", "birth date", "जन्म मिति", "trial date", "exam date", "expiry date", "expire date"],
      widget: "date",
      related: ["holidays"],
    },
    {
      id: "holidays",
      office: "moha",
      title: { en: "Public holidays", ne: "सार्वजनिक बिदा" },
      about: {
        en: "The Ministry of Home Affairs publishes each year’s public holidays. Most are for everyone; some are only for a region, a community or women, as noted below. Provinces can add up to six of their own, so check with your local office too.",
        ne: "गृह मन्त्रालयले हरेक वर्षका सार्वजनिक बिदा प्रकाशित गर्छ। धेरैजसो बिदा सबैका लागि हुन्छन्; केही कुनै क्षेत्र, समुदाय वा महिलाका लागि मात्र हुन्छन्, तल लेखिएझैं। प्रदेशले आफ्नै छवटासम्म बिदा थप्न सक्छन्, त्यसैले स्थानीय कार्यालयमा पनि बुझ्नुहोस्।",
      },
      keywords: ["holiday", "public holiday", "bida", "sarbajanik bida", "बिदा", "सार्वजनिक बिदा", "chhutti", "छुट्टी", "office closed"],
      weak: ["festival", "parva", "चाड", "पर्व", "tomorrow", "भोलि"],
      widget: "holidays",
      related: ["complaint"],
    },
  ];

  const groups = [
    { id: "identity", title: { en: "Identity and documents", ne: "परिचय र कागजात" }, services: ["citizenship", "national-id", "passport", "birth", "marriage", "police-clearance"] },
    { id: "travel", title: { en: "Driving and travel", ne: "सवारी र यात्रा" }, services: ["driving-licence", "visa-extension"] },
    { id: "work", title: { en: "Work and business", ne: "काम र व्यवसाय" }, services: ["labour-permit", "loksewa", "company", "pan"] },
    { id: "home", title: { en: "Home and land", ne: "घर र जग्गा" }, services: ["land", "electricity"] },
    { id: "help", title: { en: "When something goes wrong", ne: "समस्या परेमा" }, services: ["complaint"] },
  ];

  const popular = ["passport", "driving-licence", "national-id", "labour-permit"];

  return { offices, services, topics, groups, popular };
})();
