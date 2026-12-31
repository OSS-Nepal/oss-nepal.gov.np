"""Builds the static site into ./site with no dependencies.

    python3 build.py            # build once
    python3 -m http.server -d site 8080   # pages are at /, /services/, /offices/ and so on

Pages live in src/pages. Each starts with a front-matter block:

    ---
    title_en: Services
    title_ne: सेवाहरू
    nav: services
    scripts: services.js
    ---

and may use {{> partial}} includes from src/partials and {{key}} values
from its front matter. src/layout.html wraps every page.
"""
import re
import runpy
import shutil
import sys
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
OUT = ROOT / "site"
NAV_KEYS = ["home", "how", "services", "offices", "passport", "updates"]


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


def main():
    partials = {p.stem: p.read_text() for p in (SRC / "partials").glob("*.html")}
    layout = (SRC / "layout.html").read_text()

    # Office data from GovTech Nepal's directory (data/govtech, see SOURCE.md there).
    if (ROOT / "data" / "govtech" / "cards.json").exists():
        runpy.run_path(str(ROOT / "tools" / "build_offices.py"), run_name="__main__")
    # Real updates from the Nepal Government Updates Portal, fetched at most every 15 minutes.
    runpy.run_path(str(ROOT / "tools" / "fetch_updates.py"), run_name="__main__")

    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(ROOT / "static", OUT / "assets")
    # GitHub Pages: the custom domain, and no Jekyll processing.
    if (ROOT / "CNAME").exists():
        shutil.copyfile(ROOT / "CNAME", OUT / "CNAME")
    (OUT / ".nojekyll").write_text("")

    for page in sorted((SRC / "pages").glob("*.html")):
        meta, body = parse(page.read_text())
        values = dict(meta)
        # Pages refer to assets and each other relative to themselves: the home page sits at the
        # root, every other page one folder down. Works served, opened as files, or under a sub-path.
        root = "./" if page.stem == "index" else "../"
        values["root"] = root
        values["page"] = page.stem
        for key in NAV_KEYS:
            values[f"nav_{key}"] = ' aria-current="page"' if meta.get("nav") == key else ""
        scripts = [s.strip() for s in meta.get("scripts", "").split(",") if s.strip()]
        values["page_scripts"] = "\n".join(
            f'<script src="{root}assets/js/{s}" defer></script>' for s in scripts
        )
        values["site_header"] = "" if meta.get("header") == "none" else render(partials["header"], partials, values)
        values["content"] = render(body, partials, values)
        html = render(layout, partials, values)
        # Clean addresses: index.html at the root, every other page in its own folder (/services/).
        out = OUT / page.name if page.stem == "index" else OUT / page.stem / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(html)
        print(f"built {out.relative_to(OUT)}")

    # Old addresses (how-it-works.html …) lead on to the new ones.
    for page in sorted((SRC / "pages").glob("*.html")):
        if page.stem != "index":
            (OUT / page.name).write_text(
                f'<!DOCTYPE html><meta charset="utf-8"><title>Moved</title>'
                f'<meta http-equiv="refresh" content="0; url={page.stem}/">'
                f'<script>location.replace("{page.stem}/" + location.search + location.hash)</script>'
                f'<a href="{page.stem}/">This page has moved.</a>\n'
            )

    # The updates as RSS, at /updates/feed.xml.
    feed = ROOT / "static" / "data" / "feed.xml"
    if feed.exists():
        shutil.copyfile(feed, OUT / "updates" / "feed.xml")
        print("built updates/feed.xml")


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
    if "--skip-chat-tests" not in sys.argv:
        test_chat()
    main()
