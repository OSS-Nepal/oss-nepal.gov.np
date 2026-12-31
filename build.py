"""Builds the static site into ./site with no dependencies.

    python3 build.py            # build once
    python3 -m http.server -d site 8080   # Nepali at /, English at /en/

Every page is built twice: Nepali at /…/ and English at /en/…/. Pages live in
src/pages. Each starts with a front-matter block:

    ---
    title_en: Services | Nepal.gov.np (concept)
    title_ne: सेवाहरू | Nepal.gov.np (अवधारणा)
    description_en: …
    description_ne: …
    nav: services
    scripts: services.js
    ---

and may use {{> partial}} includes from src/partials and {{key}} values from its
front matter. src/layout.html wraps every page. In templates, {{root}} leads to the
site's root (for assets) and {{home}} to the root of the page's language (for links).

Every guide and topic in static/js/kb.js also gets a page of its own, at
/services/<id>/; tools/seo.py writes those and the files for search engines.
"""
import json
import re
import runpy
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
OUT = ROOT / "site"
NAV_KEYS = ["home", "how", "services", "offices", "passport", "updates"]
sys.path.insert(0, str(ROOT / "tools"))
import seo  # noqa: E402


def parse(text):
    meta = {}
    if text.startswith("---"):
        _, block, text = text.split("---", 2)
        for line in block.strip().splitlines():
            key, _, value = line.partition(":")
            meta[key.strip()] = value.strip()
    return meta, text.strip()


def render(text, partials, values, depth=0):
    if depth > 8:
        raise RuntimeError("partials nested too deeply")

    def include(m):
        name = m.group(1)
        if name not in partials:
            raise KeyError(f"missing partial: {name}")
        return render(partials[name], partials, values, depth + 1)

    text = re.sub(r"\{\{>\s*([\w-]+)\s*\}\}", include, text)
    return re.sub(r"\{\{\s*([\w-]+)\s*\}\}", lambda m: values.get(m.group(1), ""), text)


def kb_data():
    """kb.js as data, read by Node. Without Node there are no guide pages."""
    node = shutil.which("node")
    if not node:
        print("skipped guide pages: Node.js isn't installed")
        return None
    result = subprocess.run([node, str(ROOT / "tools" / "kb_json.mjs")], capture_output=True, text=True)
    if result.returncode != 0:
        print(result.stderr.strip())
        return None
    return json.loads(result.stdout)


def contacts_data():
    p = ROOT / "static" / "js" / "office-contacts.js"
    if not p.exists():
        return {}
    s = p.read_text(encoding="utf-8")
    return json.loads(s[s.index("window.NG_CONTACTS =") + len("window.NG_CONTACTS ="):].strip().rstrip(";"))["offices"]


def hero_photos():
    """The home page's photos (src/photos.json), starting with today's (Nepal time); the
    page then moves through the rest. NG_HERO=<slug> starts with that one, to check it."""
    import datetime
    import os
    photos = json.loads((SRC / "photos.json").read_text(encoding="utf-8"))["photos"]
    wanted = os.environ.get("NG_HERO")
    nepal_day = (datetime.datetime.utcnow() + datetime.timedelta(minutes=345)).date().toordinal()
    start = next(i for i, p in enumerate(photos) if p["slug"] == wanted) if wanted else nepal_day % len(photos)
    return photos[start:] + photos[:start]


def page_name(title):
    """"Services | Nepal.gov.np (concept)" -> "Services"."""
    return title.split(" | ")[0].strip()


class Site:
    def __init__(self):
        self.partials = {p.stem: p.read_text() for p in (SRC / "partials").glob("*.html")}
        self.layout = (SRC / "layout.html").read_text()

    def write(self, *, slug, lang, page_id, title, title_en, title_ne, description, body, head_meta,
              nav=None, scripts=(), header=True, extra=None, out=None, fixed_root=None):
        path = seo.path_for(slug, lang)
        other = "en" if lang == "ne" else "ne"
        root = fixed_root or seo.root_for(path)
        home = root if lang == "ne" else root + "en/"
        values = {
            "lang": lang, "alt_lang": other, "root": root, "home": home,
            "alt": root + seo.path_for(slug, other), "page": page_id,
            "title": seo.esc(title), "title_en": seo.esc(title_en), "title_ne": seo.esc(title_ne),
            "description": seo.esc(description), "head_meta": head_meta,
            "page_scripts": "\n".join(f'<script src="{root}assets/js/{s}" defer></script>' for s in scripts),
        }
        for key in NAV_KEYS:
            values[f"nav_{key}"] = ' aria-current="page"' if nav == key else ""
        values.update(extra or {})
        for key, text in (extra or {}).items():
            values[key] = render(text, self.partials, values)
        values["site_header"] = render(self.partials["header"], self.partials, values) if header else ""
        values["content"] = render(body, self.partials, values)
        html = render(self.layout, self.partials, values)
        target = out or (OUT / path / "index.html")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(html)
        return target


def main():
    # Office data from GovTech Nepal's directory (data/govtech, see SOURCE.md there).
    if (ROOT / "data" / "govtech" / "cards.json").exists():
        runpy.run_path(str(ROOT / "tools" / "build_offices.py"), run_name="__main__")
    # Real updates from the Nepal Government Updates Portal, fetched at most every 15 minutes.
    runpy.run_path(str(ROOT / "tools" / "fetch_updates.py"), run_name="__main__")

    site = Site()
    kb = kb_data()
    contacts = contacts_data()
    seal_map = seo.seals(site.partials.get("seal-templates", ""))

    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(ROOT / "static", OUT / "assets")
    # GitHub Pages: the custom domain, and no Jekyll processing.
    if (ROOT / "CNAME").exists():
        shutil.copyfile(ROOT / "CNAME", OUT / "CNAME")
    (OUT / ".nojekyll").write_text("")

    slugs, llms_pages, count = [], [], 0
    pages = [(p.stem, *parse(p.read_text())) for p in sorted((SRC / "pages").glob("*.html"))]

    for stem, meta, body in pages:
        slug = "" if stem == "index" else f"{stem}/"
        og_slug = "home" if stem == "index" else stem
        slugs.append(slug)
        scripts = [s.strip() for s in meta.get("scripts", "").split(",") if s.strip()]
        for lang in seo.LANGS:
            title = meta[f"title_{lang}"]
            description = meta.get(f"description_{lang}") or meta.get("description_en", "")
            graph = [seo.website(lang)]
            graph += seo.webpage(lang, slug, title, description, None if stem == "index" else [(slug, page_name(title))])
            faq = seo.faq_from_html(body, lang)
            if faq:
                graph.append(faq)
            extra = {}
            if stem == "index":
                photos = hero_photos()
                photo = photos[0]
                extra["hero_photos_json"] = json.dumps(photos, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
                extra.update({"hero_slug": photo["slug"], "hero_position": photo["position"], "hero_brightness": str(photo.get("brightness", 1)),
                              "hero_place_en": photo["place"]["en"], "hero_place_ne": photo["place"]["ne"],
                              "hero_province_en": photo["province"]["en"], "hero_province_ne": photo["province"]["ne"],
                              "hero_author": seo.esc(photo["author"]), "hero_license": photo["license"], "hero_page": seo.esc(photo["page"])})
            if stem == "services" and kb:
                extra["services_list"] = seo.services_list(kb, seal_map, lang, seo.root_for(seo.path_for(slug, lang)) + ("" if lang == "ne" else "en/"))
            site.write(slug=slug, lang=lang, page_id=stem, title=title, title_en=meta["title_en"], title_ne=meta["title_ne"],
                       description=description, body=body, nav=meta.get("nav"), scripts=scripts,
                       header=meta.get("header") != "none", extra=extra,
                       head_meta=seo.head(lang=lang, slug=slug, title=title, description=description,
                                          og_slug=og_slug, og_alt=title, graph=graph))
            count += 1
        llms_pages.append((slug, page_name(meta["title_en"]), meta.get("description_en", "")))

    # A page for every guide and topic.
    if kb:
        entries = [(s, "guide") for s in kb["services"] if s["id"] not in seo.GUIDE_PAGE] + [(t, "topic") for t in kb.get("topics", [])]
        for entry, kind in entries:
            slug = seo.guide_slug(entry["id"])
            slugs.append(slug)
            office = kb["offices"].get(entry["office"]) if entry.get("office") else None
            titles = {l: f'{entry["title"][l]} | {seo.SITE_NAME[l]}' for l in seo.LANGS}
            for lang in seo.LANGS:
                description = seo.short(entry["summary"][lang] if kind == "guide" else entry["about"][lang])
                url = f"{seo.site_url()}/{seo.path_for(slug, lang)}"
                graph = [seo.website(lang)]
                graph += seo.webpage(lang, slug, titles[lang], description,
                                     [("services/", seo.T["services"][lang]), (slug, entry["title"][lang])])
                if kind == "guide":
                    graph.append(seo.howto(entry, office, lang, url))
                elif office:
                    graph[1]["about"] = seo.service_about(entry, office, lang)
                home = seo.root_for(seo.path_for(slug, lang)) + ("" if lang == "ne" else "en/")
                site.write(slug=slug, lang=lang, page_id="guide", title=titles[lang], title_en=titles["en"], title_ne=titles["ne"],
                           description=description, nav="services",
                           body=seo.entry_page(entry, kind, kb, contacts, seal_map, lang, home),
                           head_meta=seo.head(lang=lang, slug=slug, title=titles[lang], description=description,
                                              og_slug=entry["id"], og_alt=titles[lang], graph=graph, og_type="article"))
                count += 1
    print(f"built {count} pages ({count // 2} in each language)")

    # The page for addresses that don't exist. GitHub Pages serves it from any depth, so its links start at "/".
    meta, body = parse((SRC / "404.html").read_text())
    site.write(slug="", lang="ne", page_id="404", title=meta["title_ne"], title_en=meta["title_en"], title_ne=meta["title_ne"],
               description=meta["description_ne"], body=body, fixed_root="/", out=OUT / "404.html",
               head_meta=seo.head(lang="ne", slug="", title=meta["title_ne"], description=meta["description_ne"],
                                  og_slug="home", og_alt=meta["title_ne"], graph=None, noindex=True))

    # Old addresses (how-it-works.html …) lead on to the new ones.
    for stem, meta, body in pages:
        if stem != "index":
            (OUT / f"{stem}.html").write_text(
                f'<!DOCTYPE html><meta charset="utf-8"><title>Moved</title>'
                f'<meta name="robots" content="noindex"><link rel="canonical" href="{seo.site_url()}/{stem}/">'
                f'<meta http-equiv="refresh" content="0; url={stem}/">'
                f'<script>location.replace("{stem}/" + location.search + location.hash)</script>'
                f'<a href="{stem}/">This page has moved.</a>\n'
            )

    # The updates as RSS, at /updates/feed.xml.
    feed = ROOT / "static" / "data" / "feed.xml"
    if feed.exists():
        shutil.copyfile(feed, OUT / "updates" / "feed.xml")

    # For search engines and AI assistants.
    (OUT / "sitemap.xml").write_text(seo.sitemap(slugs))
    (OUT / "robots.txt").write_text(seo.robots())
    if kb:
        (OUT / "llms.txt").write_text(seo.llms(kb, llms_pages))
        (OUT / "llms-full.txt").write_text(seo.llms_full(kb))
    print(f"built sitemap.xml ({len(slugs) * 2} addresses), robots.txt, llms.txt, llms-full.txt")


def og_specs():
    """What tools/og_images.mjs draws: one share image per page, guide and topic."""
    specs = []
    for p in sorted((SRC / "pages").glob("*.html")):
        meta, _ = parse(p.read_text())
        if p.stem == "index":
            en = meta["title_en"].split(": ", 1)[-1]
            specs.append({"slug": "home", "ne": meta["title_ne"].split(": ", 1)[-1], "en": en[:1].upper() + en[1:],
                          "kicker_ne": "", "kicker_en": ""})
        else:
            specs.append({"slug": p.stem, "ne": page_name(meta["title_ne"]), "en": page_name(meta["title_en"]),
                          "kicker_ne": "", "kicker_en": ""})
    kb = kb_data()
    if kb:
        for e in kb["services"] + kb.get("topics", []):
            if e["id"] in seo.GUIDE_PAGE:
                continue
            office = kb["offices"].get(e["office"]) if e.get("office") else {"ne": "", "en": ""}
            specs.append({"slug": e["id"], "ne": e["title"]["ne"], "en": e["title"]["en"],
                          "kicker_ne": office["ne"], "kicker_en": office["en"]})
    specs.append({"slug": "default", "ne": "सरकारबाट जे चाहिन्छ, यहीँबाट सुरु गर्नुहोस्।",
                  "en": "Whatever you need from the government, start here.", "kicker_ne": "", "kicker_en": ""})
    return specs


def test_chat():
    """The chat's decisions must pass tools/chat_cases.json before the site is built."""
    node = shutil.which("node")
    if not node:
        print("skipped chat tests: Node.js isn't installed")
        return
    result = subprocess.run([node, str(ROOT / "tools" / "test_chat.mjs")], capture_output=True, text=True)
    print(result.stdout.strip())
    if result.returncode != 0:
        print(result.stderr.strip())
        sys.exit("build stopped: fix the chat checks above, or run with --skip-chat-tests")


if __name__ == "__main__":
    if "--og-specs" in sys.argv:
        print(json.dumps(og_specs(), ensure_ascii=False))
        sys.exit(0)
    if "--skip-chat-tests" not in sys.argv:
        test_chat()
    main()
