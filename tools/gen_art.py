"""Generates the inline SVG partials: the flag mark and the engraved Himalaya panorama.

Run from the project root: python3 tools/gen_art.py
Writes src/partials/flag.html and src/partials/himalaya.html.
"""
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PARTIALS = ROOT / "src" / "partials"


def star(cx, cy, r_out, r_in, points, rot=-90):
    pts = []
    for i in range(points * 2):
        r = r_out if i % 2 == 0 else r_in
        a = math.radians(rot + i * 180 / points)
        pts.append(f"{cx + r * math.cos(a):.2f},{cy + r * math.sin(a):.2f}")
    return " ".join(pts)


def flag_geometry():
    """The flag as the Constitution of Nepal (Schedule 1) constructs it.

    Units: AB = 1, origin at A (bottom left of the crimson field), y pointing up.
    Returns the outer border polygon, the crimson field, the moon and the sun.
    """
    r2 = math.sqrt(2)
    A, B = (0.0, 0.0), (1.0, 0.0)
    C = (0.0, 4 / 3)                       # AC = AB + AB/3
    E = (1 - 1 / r2, 1 / r2)               # on BD with BE = AB
    F = (0.0, E[1])
    G = (1.0, E[1])                        # FG = AB, through E
    field = [A, B, E, G, C]

    def on_cg(x):                          # y on line CG at x
        return C[1] + (G[1] - C[1]) * x

    hx = 0.25                              # H: AH = AB/4; HI is the line x = hx
    J = (0.0, (C[1] + F[1]) / 2)           # midpoint of CF
    L = (hx, J[1])                         # JK meets HI
    M = (hx, J[1] + (G[1] - J[1]) * hx)    # JG meets HI
    mn = abs(M[0] + M[1] - 1) / r2         # shortest distance from M to BD
    N = (hx, M[1] - mn)
    ln = L[1] - N[1]                       # radius LN
    mq = math.sqrt(ln ** 2 - (L[1] - M[1]) ** 2)   # P, Q: circle (L, LN) meets the line through M
    # R, S: circle (N, NM) meets circle (L, LN); T is where RS meets HI.
    d = L[1] - N[1]
    a = (mn ** 2 - ln ** 2 + d ** 2) / (2 * d)
    ts = math.sqrt(mn ** 2 - a ** 2)
    T = (hx, N[1] + a)
    tm = M[1] - T[1]
    tn = T[1] - N[1]                       # border width
    U = (0.0, F[1] / 2)
    W = (hx, U[1])                         # sun centre

    # Border: every edge moved out by TN; corners meet at the same angles as the field's.
    def offset_polygon(poly, w):
        n = len(poly)
        area = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n))
        sign = 1 if area > 0 else -1       # counter-clockwise: outward normal is (dy, -dx)
        lines = []
        for i in range(n):
            (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % n]
            dx, dy = x2 - x1, y2 - y1
            ln_ = math.hypot(dx, dy)
            nx, ny = sign * dy / ln_, -sign * dx / ln_
            lines.append(((x1 + nx * w, y1 + ny * w), (dx, dy)))
        out = []
        for i in range(n):
            (p1, d1), (p2, d2) = lines[i - 1], lines[i]
            den = d1[0] * d2[1] - d1[1] * d2[0]
            t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den
            out.append((p1[0] + d1[0] * t, p1[1] + d1[1] * t))
        return out

    border = offset_polygon(field, tn)
    return dict(field=field, border=border, M=M, L=L, T=T, W=W, ln=ln, mq=mq, mn=mn, ts=ts, tm=tm)


def flag(cls="flag"):
    g = flag_geometry()
    xs = [p[0] for p in g["border"]]
    ys = [p[1] for p in g["border"]]
    x0, y1 = min(xs), max(ys)
    s = 100                                # AB = 100 user units

    def X(x): return (x - x0) * s
    def Y(y): return (y1 - y) * s          # flip: SVG y points down
    def pt(p): return f"{X(p[0]):.2f},{Y(p[1]):.2f}"
    w, h = (max(xs) - x0) * s, (y1 - min(ys)) * s

    M, L, T, W = g["M"], g["L"], g["T"], g["W"]
    # Crescent: lower half of circle (M, MQ) outside circle (L, LN); horns at P and Q.
    P, Q = (M[0] - g["mq"], M[1]), (M[0] + g["mq"], M[1])
    crescent = (f"M{pt(P)} A{g['mq'] * s:.2f} {g['mq'] * s:.2f} 0 0 0 {pt(Q)} "
                f"A{g['ln'] * s:.2f} {g['ln'] * s:.2f} 0 0 1 {pt(P)}Z")
    # Moon's upper part: disc (T, TM) with eight rays reaching the semicircle (T, TS).
    rays = []
    for i in range(17):
        r = g["ts"] if i % 2 else g["tm"]
        a = math.radians(i * 180 / 16)
        rays.append(pt((T[0] + r * math.cos(a), T[1] + r * math.sin(a))))
    # Sun: disc (W, MN) with twelve rays reaching (W, LN), two of them on the line HI.
    sun = []
    for i in range(24):
        r = g["ln"] if i % 2 == 0 else g["mn"]
        a = math.radians(90 + i * 15)
        sun.append(pt((W[0] + r * math.cos(a), W[1] + r * math.sin(a))))
    return f"""<svg class="{cls}" viewBox="0 0 {w:.2f} {h:.2f}" aria-hidden="true" focusable="false">
  <polygon points="{' '.join(pt(p) for p in g['border'])}" fill="#003893"/>
  <polygon points="{' '.join(pt(p) for p in g['field'])}" fill="#DC143C"/>
  <g fill="#fff">
    <path d="{crescent}"/>
    <circle cx="{X(T[0]):.2f}" cy="{Y(T[1]):.2f}" r="{g['tm'] * s:.2f}"/>
    <polygon points="{' '.join(rays)}"/>
    <circle cx="{X(W[0]):.2f}" cy="{Y(W[1]):.2f}" r="{g['mn'] * s:.2f}"/>
    <polygon points="{' '.join(sun)}"/>
  </g>
</svg>
"""


def himalaya():
    """Snow peaks of the high Himalaya behind terraced foothills.

    Back range: sharp summits with a jagged snowline under each peak.
    Front range: rolling hills drawn as stacked terrace lines.
    """
    W, H = 1600, 300
    base = H

    # (centre x, height, half-width). 690/726 is a fishtail summit.
    back_peaks = [
        (70, 150, 170), (250, 196, 150), (420, 170, 140), (560, 214, 130),
        (690, 262, 120), (726, 246, 50), (880, 200, 150), (1030, 236, 160),
        (1190, 188, 130), (1330, 276, 170), (1470, 214, 140), (1590, 170, 150),
    ]

    def back(x):
        h = 138 + 10 * math.sin(x * 0.005 + 0.4)
        for c, ph, w in back_peaks:
            t = abs(x - c) / w
            if t < 1:
                h = max(h, 138 + (ph - 138) * (1 - t) ** 1.8)
        alt = max(0.0, (h - 170) / 110)
        h += alt * alt * (5 * math.sin(x * 0.083) + 3 * math.sin(x * 0.21 + 1) + 1.6 * math.sin(x * 0.53 + 2))
        return base - h

    hills = [(-60, 120, 260), (260, 96, 230), (560, 120, 250), (900, 104, 260), (1240, 118, 250), (1560, 96, 230)]

    def front(x):
        h = 42
        for c, ph, w in hills:
            t = (x - c) / w
            h = max(h, ph * math.exp(-t * t * 1.6))
        h += 3 * math.sin(x * 0.02 + 1.1)
        return base - h

    step = 8
    xs = list(range(0, W + 1, step))
    back_y = [back(x) for x in xs]
    front_y = [front(x) for x in xs]

    def pts(ys):
        return " ".join(f"{x},{y:.1f}" for x, y in zip(xs, ys))

    # Snowline: a jagged line some way below each summit, only where the range is high.
    snow_line = 192
    caps = []          # (ridge points, snowline points) per snowy stretch
    ridge_seg, snow_seg = [], []
    for x, by in zip(xs, back_y):
        h = base - by
        if h > snow_line:
            depth = (h - snow_line) * 0.62 + 5 * math.sin(x * 0.29) + 3.5 * math.sin(x * 0.71 + 1)
            ridge_seg.append((x, by))
            snow_seg.append((x, by + max(3, depth)))
        elif ridge_seg:
            caps.append((ridge_seg, snow_seg))
            ridge_seg, snow_seg = [], []
    if ridge_seg:
        caps.append((ridge_seg, snow_seg))
    caps = [c for c in caps if len(c[0]) > 2]

    # Terraces: copies of the hill line pressed down towards the valley floor.
    terraces = []
    n = 9
    for k in range(1, n):
        f = (k / n) ** 1.25
        ys = [fy + (base - fy) * f for fy in front_y]
        terraces.append(
            f'<polyline class="hl hl-terrace" style="--i:{k + 3}" pathLength="1" points="{pts(ys)}" opacity="{0.7 - 0.55 * k / n:.2f}"/>'
        )

    sun_rays = []
    scx, scy = 1112, 70
    for i in range(12):
        a = math.radians(i * 30 - 90)
        x1, y1 = scx + 40 * math.cos(a), scy + 40 * math.sin(a)
        x2, y2 = scx + 54 * math.cos(a), scy + 54 * math.sin(a)
        sun_rays.append(f"M{x1:.1f} {y1:.1f} L{x2:.1f} {y2:.1f}")

    def fmt(seq):
        return " ".join(f"{x},{y:.1f}" for x, y in seq)

    snow = "\n  ".join(
        f'<polygon class="himalaya-cap" points="{fmt(r)} {fmt(reversed(sn))}"/>'
        f'<polyline class="hl hl-snow" style="--i:2" pathLength="1" points="{fmt(sn)}"/>'
        for r, sn in caps
    )
    return f"""<svg class="himalaya" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
  <g class="himalaya-sun">
    <circle cx="{scx}" cy="{scy}" r="31"/>
    <path d="{' '.join(sun_rays)}"/>
  </g>
  <polygon class="himalaya-back" points="0,{base} {pts(back_y)} {W},{base}"/>
  {snow}
  <polyline class="hl hl-ridge" style="--i:0" pathLength="1" points="{pts(back_y)}"/>
  <polygon class="himalaya-fill" points="0,{base} {pts(front_y)} {W},{base}"/>
  {chr(10).join('  ' + t for t in terraces).strip()}
  <polyline class="hl hl-hills" style="--i:3" pathLength="1" points="{pts(front_y)}"/>
</svg>
"""


# The offices answers come from, with the logo each office shows on its own website.
# Most use the national emblem; Nepal Police and the Electricity Authority have their own.
# Files and where they came from: static/img/logos/SOURCES.md.
SEALS = [
    # (abbreviation, Nepali name, English name, website, logo file, office id used in kb.js)
    ("DoP", "राहदानी विभाग", "Department of Passports", "https://nepalpassport.gov.np", "emblem.png", "dop"),
    ("DoTM", "यातायात व्यवस्था विभाग", "Department of Transport Management", "https://dotm.gov.np", "emblem.png", "dotm"),
    ("NID", "राष्ट्रिय परिचयपत्र तथा पञ्जीकरण विभाग", "National ID and Civil Registration", "https://donidcr.gov.np", "emblem.png", "donidcr"),
    ("OCR", "कम्पनी रजिस्ट्रारको कार्यालय", "Office of the Company Registrar", "https://ocr.gov.np", "emblem.png", "ocr"),
    ("IRD", "आन्तरिक राजस्व विभाग", "Inland Revenue Department", "https://ird.gov.np", "emblem.png", "ird"),
    ("PSC", "लोक सेवा आयोग", "Public Service Commission", "https://psc.gov.np", "emblem.png", "psc"),
    ("DoFE", "वैदेशिक रोजगार विभाग", "Department of Foreign Employment", "https://dofe.gov.np", "emblem.png", "dofe"),
    ("NP", "नेपाल प्रहरी", "Nepal Police", "https://nepalpolice.gov.np", "police.png", "police"),
    ("DoI", "अध्यागमन विभाग", "Department of Immigration", "https://immigration.gov.np", "emblem.png", "doi"),
    ("MoHA", "गृह मन्त्रालय", "Ministry of Home Affairs", "https://moha.gov.np", "emblem.png", "moha"),
    ("OPMCM", "प्रधानमन्त्री तथा मन्त्रिपरिषद्को कार्यालय", "Office of the Prime Minister", "https://opmcm.gov.np", "emblem.png", "opmcm"),
    ("DoLMA", "भूमि व्यवस्थापन तथा अभिलेख विभाग", "Land Management and Archive", "https://dolma.gov.np", "emblem.png", "dolma"),
    ("NEA", "नेपाल विद्युत प्राधिकरण", "Nepal Electricity Authority", "https://nea.org.np", "nea.jpg", "nea"),
]


def logo(file):
    """An office's logo, sized by its container (a white disc). The round seal fills it; the emblem sits inside."""
    kind = "logo-round" if file == "nea.jpg" else "logo-mark"
    return f'<img class="logo-img {kind}" src="{{{{root}}}}assets/img/logos/{file}" alt="" loading="lazy" decoding="async">'


def seals():
    items = []
    for abbr, ne, en, url, file, oid in SEALS:
        items.append(
            f'<li class="seal"><a href="{url}" rel="noopener"><span class="seal-disc">{logo(file)}</span>'
            f'<span class="seal-name"><span lang="en">{en}</span><span lang="ne">{ne}</span></span></a></li>'
        )
    return "\n".join(items) + "\n"


def seal_token():
    # Three overlapping logos for the statement paragraph: the emblem, Nepal Police, the Electricity Authority.
    by_id = {oid: file for abbr, ne, en, url, file, oid in SEALS}
    return "".join(f'<span class="tok-seal" style="--n:{j}">{logo(by_id[oid])}</span>' for j, oid in enumerate(["dop", "police", "nea"]))


def seal_minis():
    # Small logos keyed by abbreviation, for mock interfaces.
    return {abbr: logo(file) for abbr, ne, en, url, file, oid in SEALS}


def seal_templates():
    # One <template> the script clones to put an office's logo beside an answer.
    parts = [f'<span data-seal="{oid}">{logo(file)}</span>' for abbr, ne, en, url, file, oid in SEALS]
    return '<template id="seal-templates">' + "".join(parts) + "</template>\n"


def night_sky():
    """A fine starfield for the privacy card, after america.gov's: four groups of stars that
    twinkle on their own beats, and three brighter beacons with a faint cross of light."""
    import random
    rnd = random.Random(2083)
    groups = []
    for g in range(4):
        stars = []
        for _ in range(26):
            x, y = rnd.uniform(0, 400), rnd.uniform(0, 290)
            r = 0.9 if rnd.random() < 0.2 else 0.45
            stars.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}"/>')
        groups.append(f'<g class="sky-g" style="--dur:{10 + g * 1.5:.1f}s;--delay:{-1.7 * g:.1f}s">{"".join(stars)}</g>')
    beacons = []
    for x, y, d in [(86, 64, 0), (304, 42, -3), (342, 158, -6)]:
        beacons.append(
            f'<g class="beacon" transform="translate({x} {y})" style="--delay:{d}s"><circle r="1.3"/>'
            '<path d="M-7 0H7M0-7V7" stroke="#B3D9FF" stroke-width=".45" stroke-linecap="round" opacity=".55"/></g>'
        )
    return (f'<svg class="night-sky" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">'
            f'{"".join(groups)}{"".join(beacons)}</svg>\n')


def night_range():
    """The Himalaya at night for the privacy card: three filled layers, the far peaks catching a
    little moonlight at their tips. No outlines, so it reads as mountains, not a chart."""
    W, H = 600, 210
    far_peaks = [(50, 112, 80), (160, 146, 78), (238, 124, 64), (322, 182, 82), (346, 170, 28), (432, 136, 76), (532, 158, 90)]
    mid_peaks = [(100, 84, 130), (300, 96, 150), (500, 82, 130)]

    def ridge(x, peaks, base, jag):
        h = base + 6 * math.sin(x * 0.021)
        for c, ph, w in peaks:
            t = abs(x - c) / w
            if t < 1:
                h = max(h, base + (ph - base) * (1 - t) ** 1.6)
        high = max(0.0, (h - base - 20) / 100)
        h += high * jag * (3.2 * math.sin(x * 0.19) + 1.6 * math.sin(x * 0.47 + 1.3))
        return H - h

    xs = list(range(0, W + 1, 3))
    far = " ".join(f"{x},{ridge(x, far_peaks, 58, 1):.1f}" for x in xs)
    mid = " ".join(f"{x},{ridge(x, mid_peaks, 44, 0.4):.1f}" for x in xs)
    near = " ".join(f"{x},{H - 30 - 12 * math.sin(x * 0.011 + 0.8) - 6 * math.sin(x * 0.029):.1f}" for x in xs)
    top = H - 190
    return f"""<svg class="night-range" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="nr-far" gradientUnits="userSpaceOnUse" x1="0" y1="{top}" x2="0" y2="{H}"><stop offset="0" stop-color="#9FB6E6" stop-opacity=".55"/><stop offset=".16" stop-color="#2A4580"/><stop offset=".55" stop-color="#14254F"/><stop offset="1" stop-color="#0C1838"/></linearGradient>
    <linearGradient id="nr-mid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17295A"/><stop offset="1" stop-color="#0A142F"/></linearGradient>
  </defs>
  <polygon points="0,{H} {far} {W},{H}" fill="url(#nr-far)"/>
  <polygon points="0,{H} {mid} {W},{H}" fill="url(#nr-mid)"/>
  <polygon points="0,{H} {near} {W},{H}" fill="#050A18"/>
</svg>
"""


def laurel():
    """Half of a rhododendron garland (Lali Gurans, the national flower), as it rings the national
    emblem: red blossom clusters packed along a "(" arc, each backed by a rosette of pointed
    leaves. Mirror it with CSS for the right side."""
    W, H = 60, 124

    def arc(t):  # t = 0 at the bottom, 1 at the tip
        return 40 - 20 * math.sin(math.pi * t * 0.9), 114 - 102 * t

    def heading(t):
        x, y = arc(t)
        x2, y2 = arc(min(1.0, t + 0.01))
        return math.degrees(math.atan2(y2 - y, x2 - x))

    def leaf(x, y, ang, length, width, fill):
        a = math.radians(ang)
        tx, ty = x + length * math.cos(a), y + length * math.sin(a)
        nx, ny = -math.sin(a) * width, math.cos(a) * width
        mx, my = (x + tx) / 2, (y + ty) / 2
        return (f'<path d="M{x:.1f} {y:.1f}Q{mx + nx:.1f} {my + ny:.1f} {tx:.1f} {ty:.1f}'
                f'Q{mx - nx:.1f} {my - ny:.1f} {x:.1f} {y:.1f}Z" fill="{fill}"/>')

    leaves, blooms = [], []
    clusters = [0.03 + 0.94 * k / 7 for k in range(8)]   # close enough that the blossoms nearly touch
    # Leaves first, so the blossoms sit on them: a fan at each cluster and between clusters.
    for k, t in enumerate(clusters + [(a + b) / 2 for a, b in zip(clusters, clusters[1:])]):
        x, y = arc(t)
        out = heading(t) - 90           # away from the centre of the "("
        s_ = 1.0 - 0.25 * t
        for j, (da, ln) in enumerate([(-8, 17), (-46, 15), (32, 14), (-160, 10)]):
            fill = "#1B5528" if (j + k) % 2 else "#2C7438"
            leaves.append(leaf(x, y, out + da, ln * s_, 3.0 * s_, fill))
    for k, t in enumerate(clusters):
        x, y = arc(t)
        s_ = 1.0 - 0.25 * t
        # The blossoms: six overlapping bells, lit on their upper edge, dark at the heart.
        petals, lights = [], []
        for i in range(6):
            b = math.radians(i * 60 + 17 * k)
            px, py = x + 3.6 * s_ * math.cos(b), y + 3.6 * s_ * math.sin(b)
            petals.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{3.5 * s_:.1f}"/>')
            lights.append(f'<circle cx="{px - 0.5 * s_:.1f}" cy="{py - 1.0 * s_:.1f}" r="{1.6 * s_:.1f}"/>')
        blooms.append(f'<g fill="#C0122F">{"".join(petals)}</g><g fill="#E8475C" opacity=".8">{"".join(lights)}</g>'
                      f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{2.2 * s_:.1f}" fill="#7E0A1D"/>'
                      f'<circle cx="{x - 0.5:.1f}" cy="{y - 0.6:.1f}" r="{0.8 * s_:.1f}" fill="#F7C04A"/>')
    return f"""<svg class="laurel" viewBox="0 0 {W} {H}" aria-hidden="true" focusable="false">{''.join(leaves)}{''.join(blooms)}</svg>
"""


def dhaka(cell=2):
    """A band of Dhaka weave: a dense lattice of stepped diamonds between zigzag borders,
    on the grid a loom makes, in the flag's crimson and blue with white and gold.
    One repeat is drawn as an SVG pattern and tiled across the width."""
    colours = {"K": "#071D4A", "R": "#DC143C", "W": "#FFFFFF", "G": "#E3A52F", "B": "#1F4FA8"}
    P, H, MID = 14, 17, 8

    def pick(x, y):
        if y in (0, H - 1):
            return "R"
        if y in (1, 2) or y in (H - 3, H - 2):
            outer = y in (1, H - 2)
            k = x % 4
            return "W" if (k == 1 or (outer and k in (0, 2))) else "K"
        if y in (3, H - 4):
            return "K"
        cx = (P - 1) / 2
        d = abs(x - cx) + abs(y - MID)
        for limit, c in ((0.5, "W"), (1.5, "G"), (2.5, "R"), (3.5, "W"), (4.5, "R")):
            if d <= limit:
                return c
        cx2 = cx + P / 2 if x > cx else cx - P / 2
        d2 = abs(x - cx2) + abs(y - MID)
        for limit, c in ((0.5, "G"), (1.5, "W"), (2.5, "B")):
            if d2 <= limit:
                return c
        return "K"

    rects = [f'<rect width="{P * cell}" height="{H * cell}" fill="{colours["K"]}"/>']
    for y in range(H):
        for x in range(P):
            c = pick(x, y)
            if c != "K":
                rects.append(f'<rect x="{x * cell}" y="{y * cell}" width="{cell}" height="{cell}" fill="{colours[c]}"/>')
    w, h = P * cell, H * cell
    return (f'<svg class="dhaka" width="100%" height="{h}" aria-hidden="true" focusable="false" shape-rendering="crispEdges">'
            f'<defs><pattern id="dhaka-weave" width="{w}" height="{h}" patternUnits="userSpaceOnUse">{"".join(rects)}</pattern></defs>'
            f'<rect width="100%" height="{h}" fill="url(#dhaka-weave)"/></svg>\n')


if __name__ == "__main__":
    PARTIALS.mkdir(parents=True, exist_ok=True)
    (PARTIALS / "dhaka.html").write_text(dhaka())
    (PARTIALS / "flag.html").write_text(flag())
    (PARTIALS / "himalaya.html").write_text(himalaya())
    (PARTIALS / "seals.html").write_text(seals())
    (PARTIALS / "seal-token.html").write_text(seal_token())
    (PARTIALS / "laurel.html").write_text(laurel())
    (PARTIALS / "seal-templates.html").write_text(seal_templates())
    (PARTIALS / "night-range.html").write_text(night_range())
    (PARTIALS / "night-sky.html").write_text(night_sky())
    for abbr, svg in seal_minis().items():
        (PARTIALS / f"seal-{abbr.lower()}.html").write_text(svg)
    (ROOT / "static" / "img").mkdir(parents=True, exist_ok=True)
    (ROOT / "static" / "img" / "flag.svg").write_text(
        flag().replace('<svg class="flag"', '<svg xmlns="http://www.w3.org/2000/svg"')
    )
    print("wrote flag, himalaya, seals partials and img/flag.svg")
