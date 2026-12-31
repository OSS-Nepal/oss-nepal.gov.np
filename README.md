# Nepal.gov.np: a redesign concept

A bilingual (नेपाली / English) front door to the Government of Nepal, inspired by
america.gov's single-question approach. Instead of a feed of notices, the page starts
with "Namaste, Nepal." and a box where people describe what they need. Each answer
gives the steps, the documents to bring, where to go, the office that runs the service
and that office's own phone number and email.

This is a design prototype, not an official government service. Every page exists in
Nepali (`/…/`) and English (`/en/…/`); the language button opens the other one, and a
choice of English is remembered on the home page.

## Run it

```sh
python3 build.py                      # builds ./site from ./src, ./static and ./data
python3 -m http.server 8080 -d site   # open http://localhost:8080 (Nepali at /, English at /en/)
```

No dependencies. Python 3.8+ for the build, and Node.js for the chat checks it runs
(skipped if Node isn't installed; `--skip-chat-tests` skips them on purpose). The browser
does the rest.

## Publish

`.github/workflows/pages.yml` builds the site on GitHub and publishes it on GitHub Pages:
on every push to `main`, and every hour so the updates feed stays current. The custom
domain is in `CNAME` (`nepal.diwas.info.np`); the build copies it into the site and uses
it for the links in the RSS feed.

One-time setup:

1. **DNS:** a `CNAME` record for `nepal` on `diwas.info.np`, pointing to `oss-nepal.github.io`.
2. **GitHub:** Settings → Pages → Source: **GitHub Actions**, and Custom domain:
   `nepal.diwas.info.np`. A site published by a workflow takes its domain from this
   setting, not from the `CNAME` file. Once the certificate is issued, tick **Enforce HTTPS**.

## Pages

| Address (source) | What it does |
| --- | --- |
| `/` (`index.html`) | Hero with the question box and drifting example questions, the National ID promo, the statement (its icons are buttons), two featured services, the "753 local governments" visual, privacy and sources, live updates, and emergency numbers. |
| `/how-it-works/` | Why to trust the answers, the question-to-office walkthrough, tips, privacy, a sources table with the directory credit, and accessibility notes. |
| `/services/` | Every service in the guide, grouped by life event, with a filter that accepts Nepali, romanised Nepali or English. |
| `/offices/` | Search 3,317 government offices, from ministries to every palika, by name, place or kind (`land office Kaski`, `मालपोत`, `Pokhara`), filtered by level, province and district. Each office has tap-to-call, its website, officers and complaint channels, and the page and date its contacts came from. Search terms go after `#` (`#find=…`), so they never reach a server. |
| `/passport/` | Regular vs fast-track service, four steps, a document checklist for "myself / my child / I live abroad", a warning about agents (दलाल), and FAQ. |
| `/services/<id>/` | A page for each guide and topic, made from `kb.js`: the same steps, documents, office and contacts as the chat's answer, readable without JavaScript. The e-Passport guide is `/passport/`. |
| `/updates/` | Real updates from the Nepal Government Updates Portal (officials' posts, notices, Lok Sewa notices) with type tabs and an office filter; each opens in a reading panel with a link to its original and has its own address (`/updates/#u-…`). Below: live disaster alerts and today's exchange rates. RSS at `/updates/feed.xml`. |

## Search, sharing and AI answers

`tools/seo.py` writes what search engines, link previews and AI assistants read:

- **Each page's `<head>`:** its own title and description in its language, the canonical
  address, the other language's address (`hreflang`), Open Graph and Twitter card tags, and
  structured data: the site, the page and its breadcrumbs, the steps of each guide (`HowTo`,
  naming the office that provides the service) and the e-Passport FAQ (`FAQPage`).
- **A page per guide and topic** (`/services/<id>/`), so the answers can be found and quoted
  without running the chat.
- **`sitemap.xml`** with both languages of every page, **`robots.txt`**, a **404 page**, and
  **`llms.txt`** and **`llms-full.txt`**, plain-text summaries of the site and every guide
  for AI assistants.
- **Share images:** one per page, guide and topic (1200×630, in `static/img/og/`), and the
  home-screen icon. After changing a title, redraw them with `node tools/og_images.mjs`
  (it uses a local Chrome) and commit the images.

Titles read "… | Nepal.gov.np (concept)", and the structured data names OSS Nepal as the
publisher, so results never present the site as the government's own.

## How answers work

Asking turns the page into a full-page conversation, as on america.gov: the ask box
glides into a dock at the bottom, the question sits on the right and the answer reads
below it. The chat has its own address (`?q=…`), so Back closes it and a link reopens it.

`static/js/kb.js` holds what the chat knows:

- **Guides:** 15 step-by-step answers, each with a summary, steps, documents, where to go
  and the responsible office.
- **Topics:** 7 subjects with no guide yet (income tax, vehicle tax, house and land tax,
  traffic fines, voter registration, ward recommendations, allowances). Each names the
  office that handles it and says in a few lines how it works.

`static/js/answer.js` decides, in the browser; nothing typed is sent anywhere. It reads
two things from a question:

- **The subject**, from each entry's `keywords` (English, romanised Nepali and Devanagari:
  `passport`, `rahadani` and `राहदानी` all match, as do typos like `pasport` and joined
  forms like `passportko`). A word counts for less the more entries share it, and `weak`
  words ("tax", "house") never decide alone.
- **The task**: apply, renew, pay, replace, correct, check status or complain. Each guide
  lists the tasks it covers in `does`.

From those it gives one of six kinds of reply:

| Reply | When | Example |
| --- | --- | --- |
| The guide | one guide fits the subject and the task | "renew my passport" |
| A topic | no guide, but we know who handles it | "pay bike tax" |
| The office | a guide fits the subject, not the task | "I lost my passport" |
| Which one? | several entries fit about equally | "where to pay tax" |
| Hello | a greeting | "namaste" |
| No match | nothing fits: office search, Hello Sarkar | "weather in Kathmandu" |

**When the chat answers wrongly,** add the question to `tools/chat_cases.json` with what
it should do, then change `kb.js` (a keyword, a `weak` word, a task in `does`, or a
phrase in `unless`) until `node tools/test_chat.mjs` passes. `python3 build.py` runs the
same checks and stops if any fail. Besides the written cases, it checks that every
title and every keyword leads to its own entry: 384 checks in all.

The office directory adds two things:

- **Contacts:** each service answer shows its office's phone and email.
- **Offices near a place:** a question that names a place ("passport office in Pokhara",
  "पोखरामा नागरिकता") also lists that district's offices for the service. A question no
  service matches ("land office kaski", "Budhanilkantha municipality") answers with
  matching offices.

When nothing matches, the page says so and points to Hello Sarkar (1111) and the
directory instead of guessing.

To add a guide, add an entry to `services` in `kb.js` and list its id in a `groups` entry;
to add a topic, add it to `topics`. Which local offices a guide lists is `SERVICE_KINDS` in
`static/js/directory.js`; a topic names them with `find` (or `level: "local"` for palikas).

## Structure

```
build.py                    static site builder (partials + front matter); also runs tools/build_offices.py
tools/gen_art.py            generates the flag, office logo partials, laurel and mountain silhouettes
tools/build_offices.py      turns the directory into static/data/offices.json and static/js/office-contacts.js
data/govtech/               GovTech Nepal's directory data, copied unchanged (see SOURCE.md there)
data/nepal-locations/       Nepal's provinces, districts and 753 local governments (MIT; see SOURCE.md there)
src/layout.html             page shell
src/404.html                the page for addresses that don't exist
src/partials/               header, menu, footer, ask bar, chat page, statement icons, renders, generated SVGs
src/pages/                  one file per page
static/css/site.css         all styles, with the motion layer at the end
static/img/logos/           office logos from their own websites (see SOURCES.md there)
static/img/og/              share images, drawn by tools/og_images.mjs
static/img/photos/          the Sagarmatha photo (credited below)
static/js/site.js           language, menu, the chat page, voice input, tilt, services, sources
static/js/directory.js      the office directory: loading, search, office cards
static/js/offices.js        the Offices page
static/js/motion.js         scenes that start when seen (the privacy card)
static/js/bs.js             Bikram Sambat dates and Nepal time
static/js/days.js           national days, festivals and public holidays (2083 list from the Home Ministry)
static/js/roman.js          romanised Nepali typing for the ask boxes
src/photos.json             the home page's photos, one a day, with their places and credits
static/js/kb.js             what the chat knows: guides, topics, offices
static/js/answer.js         how the chat decides: subject, task, and which kind of reply
tools/chat_cases.json       questions the chat must handle, with the expected reply
tools/test_chat.mjs         runs those cases and checks every title and keyword (build.py runs it)
tools/seo.py                page metadata, structured data, guide pages, sitemap, robots.txt, llms.txt
tools/kb_json.mjs           hands kb.js to build.py as data, for the guide pages
tools/og_images.mjs         draws the share images and the home-screen icon with a local Chrome
static/js/home.js           homepage statement and its buttons, logo wall, example questions
static/js/updates.js        the updates feed and reading panel (real data from static/data/updates.json)
static/js/live.js           live disaster alerts (BIPAD) and exchange rates (Nepal Rastra Bank), read in the browser
tools/fetch_updates.py      fetches the real updates at build time; writes static/data/updates.json and feed.xml (RSS)
static/js/front-door.js     the 753 palika dots that gather into the flag's sun
site/                       build output: Nepali pages at the root, English under en/, each page in its own folder
```

## Design

Modelled on america.gov's layout, finish and motion, made Nepali:

- **Hero:** a rounded card with a photo from a different part of Nepal each day, "Namaste, Nepal" in
  a large serif, a pill search box with voice input, and example questions drifting
  under it.
- **Rendered objects** instead of stock imagery: a holographic National ID card, a
  maroon e-passport with gold foil, and gold wedding rings. The card and passport tilt
  with the pointer.
- **Statement:** a large serif paragraph that fills in word by word as you scroll. Its
  icons are buttons: the arrow takes you to the ask box, the logos cycle through
  offices, and the fingerprint scans and shows a check.
- **Dark cards:** 753 palika dots that gather into the twelve-rayed sun from the flag
  (with a pause button); a night sky over the Himalaya, after america.gov's privacy card,
  with twinkling stars, beacons, a shooting star and a padlock that clicks shut; and a
  slowly scrolling wall of office logos.
- **Footer:** a full-width "Nepal.gov.np" wordmark with today's date and the time in
  Nepal beneath it, two half-garlands of rhododendron (लालीगुराँस, the national flower),
  as they ring the national emblem, and a hem of Dhaka weave along the bottom edge.
- **Nepali touches:**
  - Today's date in Bikram Sambat on the hero and in the footer, with Nepal time
    (UTC+5:45). Older updates, exchange rates and contact dates are in BS on the Nepali
    pages. `static/js/bs.js` holds the calendar.
  - A band of Dhaka weave, drawn on the loom's grid in the flag's colours
    (`tools/gen_art.py`), as the footer's hem and along the bottom of the share images.
  - The flag's twelve-rayed sun turns while the chat finds an answer.
  - The whole country on the home page: the photo moves between Sagarmatha, Bandipur's
    sea of clouds, Patan, the Janaki Mandir, Rara Lake and Lumbini, a crossfade every
    8 seconds, each credited with its place and province (`src/photos.json`). Today's
    photo comes with the page; the next loads only when it's due. A pause button stops
    it, and it stays still for reduced motion, data saver, a hidden tab or a hero
    scrolled out of view.
  - Today's date and a date converter: asking "what date is today", "आज कति गते" or
    "convert AD to BS" gives today in BS and AD, the time in Nepal, any festival today
    and the next public holiday, and converts dates both ways. It also has its own
    page, `/services/date/`.
  - National days and festivals: on the day, the hero wishes it ("तमु ल्होसारको
    शुभकामना") and the footer names it. The coming public holidays, on calendar leaves,
    are on the Updates page and answer "next public holiday" in the chat. They come
    from the Ministry of Home Affairs' list for 2083 in `static/js/days.js`; add each
    new year's list there when it's published.
  - Romanised Nepali typing: the "अ" switch in every ask box turns "raahadaanee" into
    राहदानी as you type, in the scheme people already use (`static/js/roman.js`).
  - The 404 page has the Danphe, the national bird.
- **Motion,** after america.gov:
  - Kept to a few moments, as on america.gov: nothing is hidden waiting for a scroll
    animation, so fast scrolling never shows blank or half-drawn sections.
  - The gold button glints and the header flag catches the light now and then.
  - The statement's words sharpen in one after another when it comes into view.
  - The ID card, passport and rings settle as their section scrolls (CSS scroll-driven
    animations, where the browser has them).
  - Chat messages rise in, and pages cross-fade.
  - All of it is off for people who ask for reduced motion.
- **Type:** Newsreader for display with Noto Serif Devanagari for Nepali headings, and
  Inter with Noto Sans Devanagari for text. Both Devanagari faces draw the Nepali forms
  of झ and ९ on text marked `lang="ne"`, not the Hindi ones. **Colour:** navy from the flag's blue for actions, crimson
  for small details, a gold gradient for the featured action.
- **Language:** every string exists in English and Nepali, marked with `lang`; each page
  is built in both, with Devanagari digits on the Nepali pages.
- **Logos:** each office's own mark from its website. Most use the national emblem;
  Nepal Police and the Electricity Authority have their own. The header keeps the flag,
  drawn to the Constitution's construction (Schedule 1, in `tools/gen_art.py`), so the
  site reads as a concept.

## Credits

- **Office directory:** the [Nepal Government Directory](https://govtechnepal.com/websites) by
  [GovTech Nepal](https://github.com/nirajbhusal/GovTech), an open community project
  (commit 49847bb, offices read 28 to 30 Dec 2026). It is credited in the footer, on the
  Offices page, under every answer that uses it and in the sources section. Corrections
  go to them.
- **Logos:** the offices' own marks; where each came from is in `static/img/logos/SOURCES.md`.
- **Updates:** the [Nepal Government Updates Portal](https://nepal.gov.np/updates), fetched when the site is built. **Alerts:** [BIPAD](https://bipadportal.gov.np/), the government's disaster portal. **Exchange rates:** [Nepal Rastra Bank](https://www.nrb.org.np/forex/). The last two are read live in the browser.
- **Photos,** from Wikimedia Commons, stored in `static/img/photos/`:
  - Mount Everest as seen from Drukair, by shrimpo1967, edited by Papa Lima Whiskey 2, CC BY-SA 2.0.
  - Bandipur, by Shrestha Aajib; Patan Durbar Square, by Bijay Chaurasia; Janaki Mandir,
    by Aditya Pal; Rara Lake, by Chandra Chakradhar; Maya Devi Temple, Lumbini, by Gaurav
    Bhandari; Himalayan monal (डाँफे), by Pratap Gurung. All CC BY-SA 4.0; links in
    `src/photos.json` and on the 404 page.
- **Public holidays:** the Ministry of Home Affairs' list for 2083, published 2082/11/18.
- **Provinces, districts and local governments:** [nepal-locations](https://github.com/ma-nees/nepal-locations)
  by Manish Sahani (MIT), from the federal affairs ministry, the National Statistics Office and
  the Postal Services Department. It gives every local government one English name and its
  ward count, and lets the search and the chat recognise every spelling of a place.

## License

The code and text in this repository are under the [MIT License](LICENSE).

These are not covered by it and belong to their owners:

- **Office directory** (`data/govtech/`, `static/data/offices.json`,
  `static/js/office-contacts.js`): GovTech Nepal's Nepal Government Directory.
- **Updates** (`static/data/updates.json`, `static/data/feed.xml`): the Nepal
  Government Updates Portal.
- **Logos** (`static/img/logos/`): the Government of Nepal and the offices named.
- **Photos** (`static/img/photos/`), from Wikimedia Commons: CC BY-SA 2.0 and 4.0, as credited above.
