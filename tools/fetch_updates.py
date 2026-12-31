"""Fetch the real updates feed when the site is built.

Reads the public JSON behind the Nepal Government Updates Portal (nepal.gov.np):
  /api/updates   officials' posts, newest first
  /api/notices   curated notices, each with the issuing office's source link
  /api/loksewa   Public Service Commission notices, with the PDF on psc.gov.np
and writes static/data/updates.json (for the feed) and static/data/feed.xml (RSS 2.0).

Officials' names are left out: an item shows its office, its date and a link to the original.
Offices are matched to GovTech Nepal's directory for their Nepali names and websites.
build.py runs this at most every 15 minutes; when the portal can't be reached, the last
saved copy stays in use.

    python3 tools/fetch_updates.py           # fetch now
    NG_SITE_URL=https://example.org python3 build.py   # RSS links (default: https:// + the domain in CNAME)
"""
import hashlib
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from email.utils import format_datetime
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "static" / "data"
API = "https://nepal.gov.np/api"
PORTAL = "https://nepal.gov.np"


def web(url):
    """A link from the portal's data, kept only if it's an http(s) address: anything
    else (javascript:, data:) would run in the page when someone clicks it."""
    return url.strip() if isinstance(url, str) and re.match(r"https?://", url.strip(), re.I) else ""
UA = "nepal-gov-np-concept/0.1 (build-time feed)"
MAX_AGE = 15 * 60          # seconds between fetches
POSTS, LOKSEWA = 14, 8     # how many of each to keep
# The site's address for links in the RSS feed: NG_SITE_URL, else the domain in CNAME.
_CNAME = ROOT / "CNAME"
SITE_URL = (os.environ.get("NG_SITE_URL")
            or (f"https://{_CNAME.read_text().strip()}" if _CNAME.exists() and _CNAME.read_text().strip() else "")
            or "http://localhost:8080").rstrip("/")

# The portal's short agency names, mapped to words that find the office in the directory.
AGENCIES = {
    "Home Ministry": "Ministry of Home Affairs",
    "MoHFS": "Ministry of Health",
    "NCHL": "Clearing House",
    "NDRRMA": "Disaster Risk Reduction Management Authority",
}
# Agencies the directory doesn't list: their full name and website.
KNOWN = {"NCHL": {"en": "Nepal Clearing House Limited", "ne": "Nepal Clearing House Limited", "url": "https://nchl.com.np"}}
SKIP = {"of", "the", "and", "for", "nepal", "government", "office"}


def get(path):
    req = urllib.request.Request(API + path, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.load(r)


def clean(text, limit=None):
    text = re.sub(r"\s+", " ", text or "").strip()
    if limit and len(text) > limit:
        text = text[:limit].rsplit(" ", 1)[0] + "…"
    return text


def tidy_title(text):
    """Some titles are file names (APF_Jawan_Pokhara_Exam_Center_Adv): give them back their spaces."""
    return clean(re.sub(r"[_]+", " ", text or ""))


def lang_of(text):
    return "ne" if re.search("[\u0900-\u097F]", text or "") else "en"


def words(s):
    return set(re.findall(r"[a-z]+", (s or "").lower())) - SKIP


def load_offices():
    p = ROOT / "data" / "govtech" / "cards.json"
    if not p.exists():
        return []
    keep = ("federal", "office", "authority", "commission")
    return [c for c in json.loads(p.read_text(encoding="utf-8"))["cards"] if c["category"] in keep]


def office_for(name_en, cards, hint=None):
    """The office's names and website, from the directory when it can be matched with confidence."""
    target = words(hint or name_en)
    best, score = None, 0.0
    for c in cards:
        w = words(c["name_en"])
        if not w or not target:
            continue
        s = len(w & target) / len(w | target)
        if hint and target <= w:
            s = max(s, 0.85)
        if s > score:
            best, score = c, s
    if best and score >= 0.6:
        return {"en": best["name_en"] if hint else (name_en or best["name_en"]), "ne": best["name"], "url": web(best["website"])}
    return {"en": name_en, "ne": name_en, "url": ""}


def logo_for(name):
    n = (name or "").lower()
    if "police" in n:
        return "police"
    if "electricity authority" in n:
        return "nea"
    return ""


def posts(cards):
    out, seen, cursor = [], set(), None
    for _ in range(3):
        page = get("/updates" + (f"?cursor={urllib.parse.quote(cursor)}" if cursor else ""))
        fresh = [p for p in page.get("items", []) if p["id"] not in seen]
        if not fresh:
            break
        for p in fresh:
            seen.add(p["id"])
            if p.get("status") not in (None, "APPROVED"):
                continue
            dept = (p.get("author") or {}).get("department") or ""
            title = tidy_title(p.get("title"))
            body = clean(p.get("content"), 900)
            atts = [{"name": clean(a.get("filename"), 90) or "attachment",
                     "url": f"{API}/updates/{p['id']}/attachments/{a['id']}"} for a in (p.get("attachments") or [])]
            out.append({
                "id": "p-" + p["id"][:8], "kind": "news", "orig": lang_of(title),
                "title": {"en": title, "ne": title}, "text": {"en": body, "ne": body},
                "office": office_for(dept, cards), "logo": logo_for(dept),
                "at": p["createdAt"], "link": f"{PORTAL}/updates/{p['id']}", "attachments": atts,
            })
        cursor = page.get("nextCursor")
        if not cursor or len(out) >= POSTS:
            break
    return out[:POSTS]


def notices(cards):
    out = []
    for n in get("/notices"):
        title_en, title_ne = tidy_title(n.get("titleEn")), tidy_title(n.get("titleNe"))
        text_en, text_ne = clean(n.get("contentEn"), 900), clean(n.get("contentNe"), 900)
        agency = n.get("issuingAgency") or ""
        office = office_for(AGENCIES.get(agency, agency), cards, hint=AGENCIES.get(agency))
        if not office["url"] and agency in KNOWN:
            office = dict(KNOWN[agency])
        out.append({
            "id": "n-" + n["id"][:8], "kind": "notice",
            "orig": None if (title_en and title_ne) else lang_of(title_en or title_ne),
            "title": {"en": title_en or title_ne, "ne": title_ne or title_en},
            "text": {"en": text_en or text_ne, "ne": text_ne or text_en},
            "office": office, "logo": logo_for(office["en"]),
            "at": n.get("publishedAt") or n.get("updatedAtSource"),
            "link": web(n.get("sourceUrl")) or f"{PORTAL}/notices/{n['id']}", "attachments": [],
        })
    return out


def loksewa(cards):
    office = office_for("Public Service Commission", cards, hint="Public Service Commission")
    out = []
    for n in get("/loksewa").get("items", [])[:LOKSEWA]:
        url = web(n.get("fileUrl")) or "https://psc.gov.np"
        title_en, title_ne = tidy_title(n.get("titleEn") or n.get("title")), tidy_title(n.get("titleNe") or n.get("title"))
        out.append({
            # When there is no English title, the Nepali one stands in: mark it as Nepali text.
            "id": "l-" + hashlib.sha1(url.encode()).hexdigest()[:8], "kind": "loksewa",
            "orig": lang_of(title_en) if title_en == title_ne else None,
            "title": {"en": title_en, "ne": title_ne},
            "text": {"en": "", "ne": ""}, "office": office, "logo": "",
            "at": n.get("publishedDate") or n.get("createdAt"), "link": url,
            "attachments": [{"name": "PDF", "url": url}],
        })
    return out


def rss(items, fetched_at):
    def rfc822(iso):
        return format_datetime(datetime.fromisoformat(iso.replace("Z", "+00:00")))
    kinds = {"news": "Update", "notice": "Notice", "loksewa": "Lok Sewa"}
    parts = []
    for it in items:
        title = it["title"]["ne"] or it["title"]["en"]
        desc = " | ".join(x for x in (it["office"]["en"], it["text"]["ne"] or it["text"]["en"]) if x)
        parts.append(
            "<item>"
            f"<title>{escape(title)}</title><link>{escape(it['link'])}</link>"
            f"<guid isPermaLink=\"true\">{escape(it['link'])}</guid><pubDate>{rfc822(it['at'])}</pubDate>"
            f"<category>{kinds[it['kind']]}</category><description>{escape(desc)}</description>"
            f"<source url=\"{PORTAL}/\">Nepal Government Updates Portal</source>"
            "</item>"
        )
    return ("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
            "<rss version=\"2.0\" xmlns:atom=\"http://www.w3.org/2005/Atom\"><channel>"
            "<title>Nepal.gov.np: updates</title>"
            f"<link>{SITE_URL}/updates/</link>"
            f"<atom:link href=\"{SITE_URL}/updates/feed.xml\" rel=\"self\" type=\"application/rss+xml\"/>"
            "<description>Updates, notices and Lok Sewa notices from Government of Nepal offices, gathered from the "
            "Nepal Government Updates Portal. A concept redesign, not an official feed.</description>"
            f"<language>ne</language><lastBuildDate>{rfc822(fetched_at)}</lastBuildDate>"
            + "".join(parts) + "</channel></rss>\n")


def fresh_enough():
    p = DATA / "updates.json"
    if not p.exists():
        return False
    try:
        at = datetime.fromisoformat(json.loads(p.read_text(encoding="utf-8"))["fetched_at"].replace("Z", "+00:00"))
    except (KeyError, ValueError):
        return False
    return (datetime.now(timezone.utc) - at).total_seconds() < MAX_AGE


def main(force=False):
    if not force and fresh_enough():
        print("updates: fetched less than 15 minutes ago, keeping them")
        return
    cards = load_offices()
    try:
        items = posts(cards) + notices(cards) + loksewa(cards)
    except Exception as err:  # offline, or the portal changed: keep the last saved copy
        print(f"updates: could not reach {PORTAL} ({err}); keeping the last saved copy", file=sys.stderr)
        return
    items.sort(key=lambda it: it["at"] or "", reverse=True)
    fetched_at = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
    payload = {
        "fetched_at": fetched_at,
        "source": {"name": "Nepal Government Updates Portal", "url": PORTAL},
        "items": items,
    }
    DATA.mkdir(parents=True, exist_ok=True)
    (DATA / "updates.json").write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (DATA / "feed.xml").write_text(rss(items, fetched_at), encoding="utf-8")
    counts = {k: sum(1 for it in items if it["kind"] == k) for k in ("news", "notice", "loksewa")}
    unmatched = sorted({it["office"]["en"] for it in items if not it["office"]["url"]})
    print(f"updates: {len(items)} items {counts}" + (f"; offices not in the directory: {unmatched}" if unmatched else ""))


if __name__ == "__main__":
    main(force="--force" in sys.argv)
