"""Turns GovTech Nepal's Nepal Government Directory into the site's office data.

Reads  data/govtech/cards.json and data/govtech/districts.json (copied unchanged, see SOURCE.md)
       data/nepal-locations/*.json (Nepal's provinces, districts and 753 local governments, see SOURCE.md)
Writes static/data/offices.json      every office, compact, for the Offices page
       static/js/office-contacts.js  contacts of the offices the service answers name

Each local government in the directory is joined to its entry in nepal-locations, which
gives one consistent name in English and Nepali and its number of wards; the directory's
own spellings are kept as search aliases. The same data gives the places the office search
and the chat recognise: districts, their headquarters and every palika, in both scripts.

Contacts stay as each office writes them. A number gets a dialable tel: link only
when it can be dialled as it stands; anything else is shown as written, without one.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "govtech"

SOURCE = {
    "name": "Nepal Government Directory",
    "by": "GovTech Nepal",
    "url": "https://govtechnepal.com/websites",
    "repo": "https://github.com/nirajbhusal/GovTech",
    "commit": "49847bbfcc435a8c0b3f53ec76828aae21e796db",
    "read": ["2026-12-28", "2026-12-30"],
}
LOCATIONS = ROOT / "data" / "nepal-locations"
LOCATIONS_SOURCE = {
    "name": "nepal-locations",
    "by": "Manish Sahani",
    "repo": "https://github.com/ma-nees/nepal-locations",
    "commit": "337187425e3f5f43db262ac7197f48a0a845930b",
    "license": "MIT",
}
# The directory's district names that differ from the official ones.
DISTRICT_ALIASES = {
    "Nawalparasi (Bardaghat Susta East)": "Nawalpur",
    "Nawalparasi (Bardaghat Susta West)": "Parasi",
    "Rukum East": "Eastern Rukum",
    "Rukum West": "Western Rukum",
}
# Corrections on our side, so the copied data stays unchanged. Kanchanpur's NP-M7604 is
# listed as a second "Mahakali Municipality" (Darchula has the real one); its own website,
# dodharachandanimun.gov.np, names it Dodhara Chandani.
PALIKA_FIXES = {"NP-M7604": {"name": "Dodhara Chandani Municipality", "shortName": "Dodhara Chandani",
                             "nameNp": "दोधारा चाँदनी नगरपालिका", "shortNameNp": "दोधारा चाँदनी"}}
NE_SPELLING = {"गाँउपालिका": "गाउँपालिका", "गाँउ पालिका": "गाउँपालिका"}


def own_name_ne(name):
    """An office's own Nepali name, without the office words and district it sometimes adds:
    "विराटनगर महानगरपालिका नगर कार्यपालिकाको कार्यालय" -> "विराटनगर महानगरपालिका"."""
    name = name.split(",")[0]
    for wrong, right in NE_SPELLING.items():
        name = name.replace(wrong, right)
    name = re.sub(r"\s*(नगर|गाउँ)?\s*कार्यपालिकाको कार्यालय.*$", "", name)
    return re.sub(r"\s+", " ", name).strip()
TYPE_WORDS = re.compile(r"(sub-?\s?metropolitan( city)?|metropolitan( city)?|rural municipality|municipality|"
                        r"upamahanagarpalika|mahanagarpalika|gaunpalika|gaupalika|nagarpalika|submetropolition|"
                        r"office of the (municipal|rural municipal|village) executive)", re.I)
NE_TYPE_WORDS = re.compile(r"(उप-?महानगरपालिका|महानगरपालिका|गाउँपालिका|गाउँ पालिका|नगरपालिका|नगर कार्यपालिकाको कार्यालय|गाउँ कार्यपालिकाको कार्यालय|कार्यपालिकाको कार्यालय)")
CATEGORY_ORDER = ["federal", "office", "authority", "commission", "province", "district", "local"]
ROLES = ["office_head", "spokesperson", "information_officer"]

NE_TO_ASCII = str.maketrans("०१२३४५६७८९", "0123456789")
RUN = re.compile(r"[+(]*\d[\d\s\-()+]*")
EMAIL = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")


def national(d):
    """A Nepali number without trunk or country prefix, or None if it is not dialable as written."""
    if d.startswith("977"):
        r = d[3:].lstrip("0") if d[3:4] == "0" else d[3:]
    elif d.startswith("0"):
        r = d[1:]
    elif len(d) == 10 and d.startswith("9"):
        r = d
    else:
        return None
    if len(r) == 10 and r[:2] in ("98", "97", "96"):
        return r
    if len(r) == 8 and r[0] not in "09":
        return r
    return None


def dial(text):
    """First number in the text that can be dialled as written, as a tel: value."""
    t = text.translate(NE_TO_ASCII)
    whole = re.sub(r"\D", "", t)
    if re.fullmatch(r"1\d{2,3}", whole):                 # short code: 100, 1111, 1098
        return whole
    for m in RUN.finditer(t):
        run = m.group(0)
        d = re.sub(r"\D", "", run)
        if len(d) == 11 and d.startswith(("1660", "1810", "1800")):   # toll-free
            return d
        if len(d) < 7:
            continue
        if run.lstrip("(").startswith("+") and not d.startswith("977") and 8 <= len(d) <= 15:
            return "+" + d                                   # foreign number with its country code
        # A run can hold a range or two numbers (01-4117192-199, "98.. 98.."): dial the first.
        chunks = [c for c in re.split(r"[\s\-()]+", run) if c]
        acc = ""
        for c in chunks:
            acc += re.sub(r"\D", "", c)
            n = national(acc)
            if n:
                return "+977" + n
    return None


def phones(text):
    """[[as written, tel or ""], ...] for each line an office lists."""
    out = []
    for part in re.split(r"\s*[|;]\s*", text or ""):
        part = part.strip()
        if part:
            out.append([part, dial(part) or ""])
    return out


def emails(text):
    return [e for e in re.split(r"[\s|,;]+", text or "") if EMAIL.match(e)]


def link(url):
    return url if isinstance(url, str) and re.match(r"https?://", url) else ""


def whatsapp(text):
    if not text:
        return ""
    if text.startswith("https://wa.me/"):
        return text
    n = dial(text)
    return f"https://wa.me/{n[1:]}" if n and n.startswith("+9779") else ""


def person(p):
    if not p or not (p.get("name") or p.get("phone") or p.get("email")):
        return None
    out = {"n": p.get("name", ""), "t": p.get("title", "")}
    if p.get("phone"):
        out["ph"] = phones(p["phone"])
    if emails(p.get("email")):
        out["em"] = emails(p["email"])
    return out


def compact(c):
    o = {"id": c["id"], "c": c["category"], "n": c["name"], "e": c["name_en"], "k": c["kind"],
         "s": c["status"], "src": link(c["source"]), "r": c["read_on"]}
    if c.get("name_en_source") == "translation":
        o["et"] = 1
    for key, val in (("l", c["location"]), ("d", c["district"]), ("p", c["province"]), ("w", link(c["website"]))):
        if val:
            o[key] = val
    if c["phone"]:
        o["ph"] = phones(c["phone"])
    if c["toll_free"]:
        o["tf"] = phones(c["toll_free"])
    if emails(c["email"]):
        o["em"] = emails(c["email"])
    if whatsapp(c["whatsapp"]):
        o["wa"] = whatsapp(c["whatsapp"])
    people = {}
    for role in ROLES:
        p = person(c.get(role))
        if p:
            people[role] = p
    if people:
        o["pp"] = people
    g = c.get("grievance") or {}
    grievance = {k: v for k, v in (("t", g.get("title", "")), ("n", g.get("name", "")), ("u", link(g.get("url", ""))),
                                   ("ph", phones(g.get("phone", ""))), ("em", emails(g.get("email", "")))) if v}
    if grievance.get("u") or grievance.get("ph") or grievance.get("em"):
        o["g"] = grievance
    return o


def plain_en(name):
    """"Pokhara Metropolitan, Kaski" -> "pokhara"; for matching only."""
    return re.sub(r"[^a-z]", "", TYPE_WORDS.sub("", name.split(",")[0].lower()))


def plain_ne(name):
    return re.sub(r"[\s,।-]", "", NE_TYPE_WORDS.sub("", name.split(",")[0]))


def join_locations(offices):
    """Gives each local government its official names and ward count, and returns the
    official Nepali district names and the places people name, each with its district."""
    import difflib
    if not (LOCATIONS / "municipalities.json").exists():
        return None, None, 0
    provinces = json.loads((LOCATIONS / "provinces.json").read_text(encoding="utf-8"))
    districts = json.loads((LOCATIONS / "districts.json").read_text(encoding="utf-8"))
    palikas = [{**m, **PALIKA_FIXES.get(m["id"], {})}
               for m in json.loads((LOCATIONS / "municipalities.json").read_text(encoding="utf-8"))]
    official = {d["name"]: d for d in districts}
    by_district = {}
    for m in palikas:
        by_district.setdefault(m["districtId"], []).append(m)
    # Directory district name -> official district record.
    local = [o for o in offices if o["c"] == "local"]
    dir_districts = sorted({o.get("d") for o in offices if o.get("d")})
    district_of = {}
    for name in dir_districts:
        d = official.get(DISTRICT_ALIASES.get(name, name))
        if d:
            district_of[name] = d
    matched, unmatched = 0, []
    for o in local:
        d = district_of.get(o.get("d"))
        if not d:
            unmatched.append(o["e"]); continue
        choices = by_district.get(d["id"], [])
        en = {plain_en(m["shortName"]): m for m in choices}
        ne = {plain_ne(m["shortNameNp"]): m for m in choices}
        m = en.get(plain_en(o["e"])) or ne.get(plain_ne(o["n"]))
        if not m:
            close = difflib.get_close_matches(plain_en(o["e"]), en.keys(), n=1, cutoff=0.8)
            m = en[close[0]] if close else None
        if not m:
            close = difflib.get_close_matches(plain_ne(o["n"]), ne.keys(), n=1, cutoff=0.8)
            m = ne[close[0]] if close else None
        if not m:
            unmatched.append(o["e"]); continue
        aliases = [x for x in (o["n"], o["e"], m["nameNp"]) if x]
        # English from nepal-locations (consistent); Nepali as the office writes it.
        o["n"] = own_name_ne(o["n"]) or m["nameNp"]
        o["e"] = m["name"]
        o["al"] = [a for a in aliases if a not in (o["n"], o["e"])]
        o["wd"] = m["wardCount"]
        matched += 1
    names_ne = {name: d["nameNp"] for name, d in district_of.items()}
    # Places: [what people write, the directory's district], longest names first in the browser.
    places = []
    def add(text, district):
        for t in {text, text.split(",")[0]}:
            t = t.strip()
            if len(t) > 2 and [t, district] not in places:
                places.append([t, district])
    for name, d in district_of.items():
        for t in (name, d["name"], d["nameNp"], d["headquarters"], d["headquartersNp"]):
            add(t, name)
    for o in local:
        if o.get("d") in district_of:
            for t in [o["e"], o["n"], *o.get("al", [])]:
                add(TYPE_WORDS.sub("", t.split(",")[0]).strip(), o["d"])
                add(NE_TYPE_WORDS.sub("", t.split(",")[0]).strip(), o["d"])
    if unmatched:
        print(f"nepal-locations: {len(unmatched)} local governments not matched: {unmatched[:5]}")
    return names_ne, places, matched


def domain(url):
    return re.sub(r"^www\.", "", re.sub(r"^https?://", "", url).split("/")[0].lower())


def main():
    data = json.loads((SRC / "cards.json").read_text())
    cards = data["cards"]
    by_id = {c["id"]: c for c in cards}
    districts = json.loads((SRC / "districts.json").read_text())["districts"]

    # Nepali district names, as each District Administration Office writes its own.
    district_ne = {}
    for d in districts:
        name = by_id.get(d["district_office"], {}).get("name", "")
        m = re.match(r"जिल्ला प्रशासन कार्यालय[,\s]+(.+)$", name)
        if m:
            district_ne[d["district"]] = m.group(1).strip()

    rank = {c: i for i, c in enumerate(CATEGORY_ORDER)}
    ordered = sorted(cards, key=lambda c: rank.get(c["category"], len(rank)))
    offices = [compact(c) for c in ordered]

    out = ROOT / "static" / "data"
    out.mkdir(parents=True, exist_ok=True)
    names_ne, places, joined = join_locations(offices)
    # District names in Nepali stay as the district offices write them; nepal-locations fills gaps.
    for name, ne in (names_ne or {}).items():
        district_ne.setdefault(name, ne)
    payload = {"source": SOURCE, "districts": district_ne, "districts_en": dict(DISTRICT_ALIASES), "offices": offices}
    if places:
        payload["places"] = places
        payload["locations"] = LOCATIONS_SOURCE
    (out / "offices.json").write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")))

    # Contacts for the offices the service answers name, matched by website.
    kb = (ROOT / "static" / "js" / "kb.js").read_text()
    kb_offices = dict(re.findall(r'^\s+([\w-]+): \{ en: "[^"]*", ne: "[^"]*", url: "([^"]+)" \}', kb, re.M))
    contacts = {}
    for key, url in kb_offices.items():
        found = [c for c in cards if c["website"] and domain(c["website"]) == domain(url)]
        found.sort(key=lambda c: c["category"] == "district")     # the department, not its district branches
        if found:
            o = compact(found[0])
            contacts[key] = {k: o[k] for k in ("id", "ph", "tf", "em", "src", "r", "s") if k in o}
    missing = sorted(set(kb_offices) - set(contacts))
    js = ("/* Generated by tools/build_offices.py from GovTech Nepal's Nepal Government Directory. Do not edit. */\n"
          f"window.NG_CONTACTS = {json.dumps({'source': SOURCE, 'offices': contacts}, ensure_ascii=False, indent=1)};\n")
    (ROOT / "static" / "js" / "office-contacts.js").write_text(js)

    dialable = sum(1 for o in offices if any(t for _, t in o.get("ph", []) + o.get("tf", [])))
    print(f"offices: {len(offices)} ({dialable} with a dialable number), local governments with official names: {joined}/753, "
          f"districts in Nepali: {len(district_ne)}, "
          f"answer offices matched: {len(contacts)}/{len(kb_offices)}" + (f", missing: {missing}" if missing else ""))


if __name__ == "__main__":
    main()
