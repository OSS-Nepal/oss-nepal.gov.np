"""What search engines, link previews and AI answer engines read.

build.py uses this for:
- each page's <head>: canonical address, the other language's address, Open Graph
  and Twitter card tags, and structured data (JSON-LD);
- a page for every guide and topic in kb.js, at /services/<id>/ and /en/services/<id>/;
- sitemap.xml, robots.txt, llms.txt and llms-full.txt.

Every page exists twice: Nepali at /…/ and English at /en/…/.
"""
import html
import json
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LANGS = ("ne", "en")
LOCALE = {"ne": "ne_NP", "en": "en_GB"}
SITE_NAME = {"en": "Nepal.gov.np (concept)", "ne": "Nepal.gov.np (अवधारणा)"}
ABOUT = {
    "en": "A concept redesign of the Government of Nepal's official website, by OSS Nepal. "
          "Not an official government website.",
    "ne": "OSS Nepal द्वारा नेपाल सरकारको आधिकारिक वेबसाइटको अवधारणा डिजाइन। "
          "यो सरकारको आधिकारिक वेबसाइट होइन।",
}
PUBLISHER = {"@type": "Organization", "name": "OSS Nepal", "url": "https://github.com/OSS-Nepal"}
OG_SIZE = (1200, 630)
# Guides with a fuller page of their own elsewhere.
GUIDE_PAGE = {"passport": "passport/"}

T = {
    "services": {"en": "Services", "ne": "सेवाहरू"},
    "home": {"en": "Home", "ne": "गृहपृष्ठ"},
    "all": {"en": "All services", "ne": "सबै सेवा"},
    "steps": {"en": "Steps", "ne": "चरणहरू"},
    "bring": {"en": "Bring these", "ne": "यी कागजात लैजानुहोस्"},
    "where": {"en": "Where to go", "ne": "कहाँ जाने"},
    "who": {"en": "Who handles it", "ne": "कसले हेर्छ"},
    "contact": {"en": "Contact the office", "ne": "कार्यालयमा सम्पर्क"},
    "ask": {"en": "Ask about this", "ne": "यसबारे सोध्नुहोस्"},
    "site": {"en": "Official website", "ne": "आधिकारिक वेबसाइट"},
    "related": {"en": "Related", "ne": "सम्बन्धित"},
    "note": {"en": "Rules and fees can change. Confirm with the office before you go.",
             "ne": "नियम र शुल्क फेरिन सक्छन्। जानुअघि कार्यालयसँग पुष्टि गर्नुहोस्।"},
    "topic_note": {"en": "There’s no step-by-step guide for this yet, so confirm the details with the office before you go.",
                   "ne": "यसका लागि चरणबद्ध जानकारी अहिले छैन, त्यसैले जानुअघि विवरण कार्यालयसँग पुष्टि गर्नुहोस्।"},
    "find_near": {"en": "Find a {kind} near you", "ne": "नजिकको {kind} खोज्नुहोस्"},
    "find_palika": {"en": "Find your palika", "ne": "आफ्नो पालिका खोज्नुहोस्"},
    "credit": {"en": "Contacts from the {link} by GovTech Nepal, read on {date}.",
               "ne": "सम्पर्क GovTech Nepal को {link} बाट, {date} मा पढिएको।"},
    "dir": {"en": "Nepal Government Directory", "ne": "नेपाल सरकारी निर्देशिका"},
    "other": {"en": "Who handles what", "ne": "कुन काम कसले हेर्छ"},
}
NE_DIGITS = str.maketrans("0123456789", "०१२३४५६७८९")
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
# The icon for tools with no office (the date converter): a calendar leaf.
CALENDAR = ('<svg viewBox="0 0 24 24" aria-hidden="true" style="width:56%;height:56%;color:#DC143C"><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/>'
            '<path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>')
ICON_PHONE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6.6 3.5 8.4 7 7 8.6a9.7 9.7 0 0 0 4.4 4.4L13 11.6l3.5 1.8-.6 2.5c-.2.8-1 1.3-1.8 1.2A12.7 12.7 0 0 1 2.9 5.9c-.1-.8.4-1.6 1.2-1.8Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>'
ICON_MAIL = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.8" y="4.5" width="14.4" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m3.5 5.5 6.5 5 6.5-5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>'


def site_url():
    """NG_SITE_URL, else https:// and the domain in CNAME."""
    env = os.environ.get("NG_SITE_URL")
    if env:
        return env.rstrip("/")
    cname = ROOT / "CNAME"
    if cname.exists() and cname.read_text().strip():
        return "https://" + cname.read_text().strip()
    return "http://localhost:8080"


def esc(s):
    return html.escape(str(s), quote=True)


def path_for(slug, lang):
    """Address of a page below the site root: "" (home), "services/", "en/services/pan/"."""
    return slug if lang == "ne" else "en/" + slug


def root_for(path):
    depth = path.count("/")
    return "./" if depth == 0 else "../" * depth


def guide_slug(entry_id):
    return GUIDE_PAGE.get(entry_id, f"services/{entry_id}/")


def digits(s, lang):
    return s.translate(NE_DIGITS) if lang == "ne" else s


def pretty_tel(tel):
    if tel.startswith("+977"):
        n = tel[4:]
        if len(n) == 10:
            return f"{n[:4]}-{n[4:]}"
        if n[:1] == "1":
            return f"01-{n[1:]}"
        return f"0{n[:2]}-{n[2:]}"
    if re.fullmatch(r"1(660|810|800)\d{7}", tel):
        return f"{tel[:4]}-{tel[4:6]}-{tel[6:]}"
    return tel


BS_MONTHS = ["वैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज", "कात्तिक", "मंसिर", "पुस", "माघ", "फागुन", "चैत"]


def bs_date(iso):
    """A date (YYYY-MM-DD) in Bikram Sambat, from the month-length table in static/js/bs.js."""
    import datetime
    table = {int(y): [int(n) for n in days.split(",")]
             for y, days in re.findall(r"(\d{4}): \[([\d, ]+)\]", (ROOT / "static/js/bs.js").read_text(encoding="utf-8"))}
    if not table:
        return None
    y = min(table)
    n = (datetime.date.fromisoformat(iso) - datetime.date(2013, 4, 14)).days  # BS 2070 वैशाख १
    if n < 0:
        return None
    while y in table and n >= sum(table[y]):
        n -= sum(table[y])
        y += 1
    if y not in table:
        return None
    m = 0
    while n >= table[y][m]:
        n -= table[y][m]
        m += 1
    return y, m + 1, n + 1


def date_text(iso, lang):
    if not iso:
        return ""
    if lang == "ne":
        bs = bs_date(iso)
        return f"{BS_MONTHS[bs[1] - 1]} {digits(str(bs[2]), lang)}, {digits(str(bs[0]), lang)}" if bs else digits(iso, lang)
    y, m, d = iso.split("-")
    return f"{int(d)} {MONTHS[int(m) - 1]} {y}"


def short(text, limit=158):
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) <= limit:
        return text
    cut = text[:limit].rsplit(" ", 1)[0].rstrip(",;:")
    return cut + "…"


def ld(obj):
    """A JSON-LD script; "</" is escaped so text can never close the script."""
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + "</script>"


def og_image(slug):
    """The share image for a page, if it has been made (tools/og_images.mjs)."""
    for name in (slug, "default"):
        if (ROOT / "static" / "img" / "og" / f"{name}.png").exists():
            return f"{site_url()}/assets/img/og/{name}.png"
    return ""


def head(*, lang, slug, title, description, og_slug, og_alt, graph, noindex=False, og_type="website"):
    """Tags for <head>: canonical, language alternates, Open Graph, Twitter card, JSON-LD."""
    base = site_url()
    url = f"{base}/{path_for(slug, lang)}"
    lines = []
    if noindex:
        lines.append('<meta name="robots" content="noindex">')
    else:
        lines.append(f'<link rel="canonical" href="{esc(url)}">')
        for l in LANGS:
            lines.append(f'<link rel="alternate" hreflang="{l}" href="{esc(base)}/{esc(path_for(slug, l))}">')
        lines.append(f'<link rel="alternate" hreflang="x-default" href="{esc(base)}/{esc(path_for(slug, "ne"))}">')
    image = og_image(og_slug)
    tags = [
        ("og:type", og_type), ("og:site_name", SITE_NAME[lang]), ("og:title", title),
        ("og:description", description), ("og:url", url), ("og:locale", LOCALE[lang]),
        ("og:locale:alternate", LOCALE["en" if lang == "ne" else "ne"]),
    ]
    if image:
        tags += [("og:image", image), ("og:image:width", str(OG_SIZE[0])), ("og:image:height", str(OG_SIZE[1])),
                 ("og:image:alt", og_alt)]
    lines += [f'<meta property="{k}" content="{esc(v)}">' for k, v in tags]
    lines.append(f'<meta name="twitter:card" content="{"summary_large_image" if image else "summary"}">')
    lines.append(f'<meta name="twitter:title" content="{esc(title)}">')
    lines.append(f'<meta name="twitter:description" content="{esc(description)}">')
    if image:
        lines.append(f'<meta name="twitter:image" content="{esc(image)}">')
        lines.append(f'<meta name="twitter:image:alt" content="{esc(og_alt)}">')
    if graph:
        lines.append(ld({"@context": "https://schema.org", "@graph": graph}))
    return "\n".join(lines)


# ---------- Structured data ----------

def website(lang):
    base = site_url()
    return {
        "@type": "WebSite", "@id": f"{base}/#website", "url": f"{base}/{path_for('', lang)}",
        "name": SITE_NAME[lang], "alternateName": "Nepal.gov.np", "description": ABOUT[lang],
        "inLanguage": ["ne", "en"], "publisher": PUBLISHER,
    }


def webpage(lang, slug, title, description, crumbs=None):
    base = site_url()
    url = f"{base}/{path_for(slug, lang)}"
    page = {"@type": "WebPage", "@id": f"{url}#page", "url": url, "name": title, "description": description,
            "inLanguage": lang, "isPartOf": {"@id": f"{base}/#website"}}
    image = og_image(slug.strip("/").split("/")[-1] or "home")
    if image:
        page["primaryImageOfPage"] = {"@type": "ImageObject", "url": image}
    out = [page]
    if crumbs:
        items = [("", T["home"][lang])] + crumbs
        out.append({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": name, "item": f"{base}/{path_for(s, lang)}"}
            for i, (s, name) in enumerate(items)]})
    return out


def service_about(entry, office, lang):
    provider = {"@type": "GovernmentOrganization", "name": office[lang]}
    if office.get("url"):
        provider["url"] = office["url"]
    return {"@type": "GovernmentService", "name": entry["title"][lang], "serviceType": entry["title"]["en"],
            "areaServed": {"@type": "Country", "name": "Nepal"}, "provider": provider}


def howto(entry, office, lang, url):
    return {
        "@type": "HowTo", "@id": f"{url}#howto", "name": entry["title"][lang], "description": entry["summary"][lang],
        "inLanguage": lang, "url": url,
        "step": [{"@type": "HowToStep", "position": i + 1, "text": s} for i, s in enumerate(entry["steps"][lang])],
        "supply": [{"@type": "HowToSupply", "name": b} for b in entry["bring"][lang]],
        "about": service_about(entry, office, lang), "publisher": PUBLISHER,
    }


def faq_from_html(body, lang):
    """FAQPage from a page's <details> questions (the e-Passport page)."""
    pairs = []
    for block in re.findall(r"<details>(.*?)</details>", body, re.S):
        q = re.search(rf'<summary>.*?<span lang="{lang}">(.*?)</span>', block, re.S)
        a = re.findall(rf'<p lang="{lang}">(.*?)</p>', block, re.S)
        if q and a:
            strip = lambda s: re.sub(r"<[^>]+>", "", s).strip()
            pairs.append({"@type": "Question", "name": strip(q.group(1)),
                          "acceptedAnswer": {"@type": "Answer", "text": " ".join(strip(x) for x in a)}})
    return {"@type": "FAQPage", "mainEntity": pairs} if pairs else None


# ---------- A page per guide and topic ----------

def seals(partial_html):
    """Office id -> its logo markup, from the generated seal templates."""
    return dict(re.findall(r'<span data-seal="([\w-]+)">(.*?)</span>', partial_html))


def emblem():
    return '<img class="logo-img logo-mark" src="{{root}}assets/img/logos/emblem.png" alt="" loading="lazy" decoding="async">'


def domain(url):
    return re.sub(r"^https?://(www\.)?", "", url).split("/")[0]


def contacts_html(office_id, contacts, lang):
    c = contacts.get(office_id)
    if not c:
        return ""
    lines = [l for l in (c.get("ph") or []) + (c.get("tf") or []) if l[1]][:2]
    mails = (c.get("em") or [])[:1]
    if not lines and not mails:
        return ""
    pills = "".join(f'<a class="btn btn-soft" href="tel:{esc(tel)}" title="{esc(text)}">{ICON_PHONE}<span>{esc(digits(pretty_tel(tel), lang))}</span></a>'
                    for text, tel in lines)
    pills += "".join(f'<a class="btn btn-soft" href="mailto:{esc(m)}">{ICON_MAIL}<span>{esc(m)}</span></a>' for m in mails)
    read = date_text(c.get("r", ""), lang)
    date = f'<a href="{esc(c["src"])}" rel="noopener">{esc(read)}</a>' if c.get("src") and read else esc(read)
    link = f'<a href="https://govtechnepal.com/websites" rel="noopener">{esc(T["dir"][lang])}</a>'
    credit = T["credit"][lang].replace("{link}", link).replace("{date}", date)
    return (f'<div class="answer-contact"><h2>{esc(T["contact"][lang])}</h2>'
            f'<div class="contact-row">{pills}</div><p class="dir-credit">{credit}</p></div>')


def source_card(office_id, office, seal, lang, home):
    if office.get("local"):
        return (f'<a class="source-card" href="{home}offices/#level=local"><span class="rm-seal">{seal}</span>'
                f'<span class="source-meta"><span class="source-label">{esc(T["who"][lang])}</span>'
                f'<span class="source-name">{esc(T["find_palika"][lang])}</span><span class="source-url">Nepal.gov.np/offices</span></span></a>')
    return (f'<a class="source-card" href="{esc(office["url"])}" rel="noopener"><span class="rm-seal">{seal}</span>'
            f'<span class="source-meta"><span class="source-label">{esc(T["site"][lang])}</span>'
            f'<span class="source-name">{esc(office[lang])}</span><span class="source-url">{esc(domain(office["url"]))}</span></span></a>')


def entry_page(entry, kind, kb, contacts, seal_map, lang, home):
    """The body of a guide's or topic's page, in one language."""
    office = kb["offices"].get(entry["office"]) if entry.get("office") else None
    seal = seal_map.get(entry["office"], emblem())
    entries = {e["id"]: e for e in kb["services"] + kb.get("topics", [])}
    related = "".join(f'<a class="chip" href="{home}{guide_slug(r)}">{esc(entries[r]["title"][lang])}</a>'
                      for r in entry.get("related", []) if r in entries)
    lead = entry["summary"][lang] if kind == "guide" else ""
    out = [f'''<section class="page-hero guide-hero">
  <div class="wrap">
    <p class="guide-back"><a href="{home}services/">{esc(T["all"][lang])}</a></p>
    {f'<p class="answer-office guide-office"><span class="rm-seal">{seal}</span>{esc(office[lang])}</p>' if office else ""}
    <h1 class="display">{esc(entry["title"][lang])}</h1>
    {f'<p class="lead">{esc(lead)}</p>' if lead else ""}
    <div class="btn-row">
      <button class="btn btn-navy" type="button" data-service="{esc(entry["id"])}">{esc(T["ask"][lang])}</button>
      {f'<a class="btn btn-soft ext" href="{esc(office["url"])}" rel="noopener">{esc(domain(office["url"]))}</a>' if office and office.get("url") else ""}
    </div>
  </div>
</section>
<section class="block guide">
  <div class="narrow">''']
    if kind == "guide":
        out.append(f'<h2>{esc(T["steps"][lang])}</h2><ol class="answer-steps">'
                   + "".join(f"<li>{esc(s)}</li>" for s in entry["steps"][lang]) + "</ol>")
        out.append(f'<h2>{esc(T["bring"][lang])}</h2><ul class="answer-bring">'
                   + "".join(f"<li>{esc(s)}</li>" for s in entry["bring"][lang]) + "</ul>")
        out.append(f'<h2>{esc(T["where"][lang])}</h2><p class="answer-where">{esc(entry["where"][lang])}</p>')
    else:
        out.append(f'<p class="guide-about">{esc(entry["about"][lang])}</p>')
        if entry.get("widget") == "holidays":
            out.append('<div class="guide-widget" data-holidays data-limit="8"></div>')
        if entry.get("widget") == "date":
            out.append('<div class="guide-widget" data-date-widget></div>')
        if entry.get("level") == "local":
            out.append(f'<p class="answer-find"><a href="{home}offices/#level=local">{esc(T["find_palika"][lang])}</a></p>')
        elif entry.get("find"):
            href = f'{home}offices/#find={esc(entry["find"]["en"]).replace(" ", "%20")}'
            out.append(f'<p class="answer-find"><a href="{href}">{esc(T["find_near"][lang].replace("{kind}", entry["find"][lang]))}</a></p>')
    if office:
        out.append(source_card(entry["office"], office, seal, lang, home))
        out.append(contacts_html(entry["office"], contacts, lang))
        out.append(f'<p class="answer-note">{esc(T["note" if kind == "guide" else "topic_note"][lang])}</p>')
    if related:
        out.append(f'<div class="answer-related"><p>{esc(T["related"][lang])}</p>{related}</div>')
    out.append("</div>\n</section>")
    return "\n".join(x for x in out if x)


def services_list(kb, seal_map, lang, home):
    """The Services page's list, written into the page so it can be read without JavaScript.
    static/js/site.js renderServices() draws the same markup when the list is filtered."""
    entries = {e["id"]: e for e in kb["services"] + kb.get("topics", [])}
    groups = kb["groups"] + [{"id": "other", "title": T["other"], "services": [t["id"] for t in kb.get("topics", [])]}]
    see = {"en": "See the steps", "ne": "चरणहरू हेर्नुहोस्"}
    out = []
    for g in groups:
        rows = []
        for sid in g["services"]:
            s = entries.get(sid)
            if not s:
                continue
            office = kb["offices"].get(s["office"]) or {}
            text = s["summary"][lang] if "summary" in s else short(s["about"][lang], 140)
            site = (f'<a class="btn btn-soft ext" href="{esc(office["url"])}" rel="noopener">{esc(domain(office["url"]))}</a>'
                    if office.get("url") else "")
            rows.append(f'''<li class="svc" id="{esc(sid)}">
          <span class="rm-seal">{seal_map.get(s["office"], emblem()) if s.get("office") else CALENDAR}</span>
          <div><h3><a href="{home}{guide_slug(sid)}">{esc(s["title"][lang])}</a></h3><p>{esc(text)}</p></div>
          <div class="svc-actions">
            <button class="btn btn-navy" type="button" data-service="{esc(sid)}">{esc(see[lang])}</button>
            {site}
          </div></li>''')
        if rows:
            out.append(f'<section class="svc-group" aria-labelledby="g-{g["id"]}"><h2 id="g-{g["id"]}">{esc(g["title"][lang])}</h2>'
                       f'<ul class="svc-list">{"".join(rows)}</ul></section>')
    return "".join(out)


# ---------- Files for crawlers ----------

def sitemap(slugs):
    base = site_url()
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for slug in slugs:
        alts = "".join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{esc(base)}/{esc(path_for(slug, l))}"/>' for l in LANGS)
        alts += f'<xhtml:link rel="alternate" hreflang="x-default" href="{esc(base)}/{esc(path_for(slug, "ne"))}"/>'
        for l in LANGS:
            out.append(f"<url><loc>{esc(base)}/{esc(path_for(slug, l))}</loc>{alts}</url>")
    out.append("</urlset>")
    return "\n".join(out) + "\n"


def robots():
    return ("# Everyone may read this site, search engines and AI assistants included.\n"
            "User-agent: *\nAllow: /\n\n"
            f"Sitemap: {site_url()}/sitemap.xml\n")


def llms(kb, pages):
    """llms.txt: a plain summary of the site for AI assistants (llmstxt.org)."""
    base = site_url()
    out = ["# Nepal.gov.np (concept)", "",
           "> A concept redesign of the Government of Nepal's official website, made by OSS Nepal. "
           "It is not an official government website. It explains common government services in Nepal, "
           "in Nepali and English: the steps, the documents to bring and the office responsible, "
           "with a link to that office's own website.", "",
           "For anything official, such as fees, forms and deadlines, use the responsible office's website, "
           "which every page links to. Each page also exists in Nepali: drop /en/ from the address.", "",
           "## Guides", ""]
    for s in kb["services"]:
        office = kb["offices"][s["office"]]
        out.append(f'- [{s["title"]["en"]}]({base}/{path_for(guide_slug(s["id"]), "en")}): {s["summary"]["en"]} '
                   f'Office: {office["en"]}.')
    out += ["", "## Who handles what", ""]
    for t in kb.get("topics", []):
        office = kb["offices"].get(t["office"]) if t.get("office") else None
        out.append(f'- [{t["title"]["en"]}]({base}/{path_for(guide_slug(t["id"]), "en")}): {short(t["about"]["en"], 220)}'
                   + (f' Handled by: {office["en"]}.' if office else ""))
    out += ["", "## Pages", ""]
    for slug, title, description in pages:
        out.append(f"- [{title}]({base}/{path_for(slug, 'en')}): {description}")
    out += ["", "## Optional", "", f"- [Every guide in full, in English and Nepali]({base}/llms-full.txt)", ""]
    return "\n".join(out)


def llms_full(kb):
    """llms-full.txt: every guide and topic in full, English then Nepali."""
    base = site_url()
    out = ["# Nepal.gov.np (concept): every guide in full", "", f"> {ABOUT['en']}", ""]
    for lang in ("en", "ne"):
        out += [f"## {'In English' if lang == 'en' else 'नेपालीमा'}", ""]
        for s in kb["services"]:
            office = kb["offices"][s["office"]]
            out += [f'### {s["title"][lang]}', "", f'{base}/{path_for(guide_slug(s["id"]), lang)}', "",
                    s["summary"][lang], "",
                    f'{T["steps"][lang]}:', *[f"{i + 1}. {x}" for i, x in enumerate(s["steps"][lang])], "",
                    f'{T["bring"][lang]}:', *[f"- {x}" for x in s["bring"][lang]], "",
                    f'{T["where"][lang]}: {s["where"][lang]}', "",
                    f'{T["who"][lang]}: {office[lang]}' + (f' ({office["url"]})' if office.get("url") else ""), ""]
        for t in kb.get("topics", []):
            office = kb["offices"].get(t["office"]) if t.get("office") else None
            out += [f'### {t["title"][lang]}', "", f'{base}/{path_for(guide_slug(t["id"]), lang)}', "", t["about"][lang], ""]
            if office:
                out += [f'{T["who"][lang]}: {office[lang]}' + (f' ({office["url"]})' if office.get("url") else ""), ""]
    return "\n".join(out)
