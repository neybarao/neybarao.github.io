"""Rebuild the "More work" band on every case page and the all-cases pages (work/index.html).

Run from the repo root: python3 -I docs/redesign/tools/more_work.py
The home pages (index.html and pt/index.html) are the source: every case listed
there shows up on all the other case pages. The order rotates, so each page opens
with the case that follows it on the home and every case gets a turn in front.
Idempotent. Run it after adding, removing or reordering a case on the home.
"""
import os, re, sys

SECTION = re.compile(r'(<section class="case-section case-more">.*?<ul class="work__grid">\n).*?(</ul>\n</section>)', re.S)

def grab(pattern, text):
    m = re.search(pattern, text, re.S)
    if not m:
        sys.exit(f"pattern not found: {pattern}")
    return m.group(1).strip()

def cases(home):
    s = open(home, encoding="utf-8").read()
    block = grab(r'<section[^>]*\bid="work">(.*?)</section>', s)
    out = []
    for card in re.findall(r'<li class="work-card">.*?</li>', block, re.S):
        img = re.sub(r'\sdata-hero-[a-z]+="[^"]*"', "", grab(r"(<img\b[^>]*>)", card))
        out.append({
            "href": grab(r'class="work-card__link" href="([^"]+)"', card),
            "img": img,
            "title": grab(r'<h3 class="work-card__title">(.*?)</h3>', card),
            "year": grab(r'<span class="marker work-card__year">(.*?)</span>', card),
            "desc": grab(r'<p class="work-card__desc">(.*?)</p>', card),
        })
    return out

def render(c):
    return f'''<li class="work-card">
<a class="work-card__link" href="{c["href"]}">
<div class="work-card__media">{c["img"]}</div>
<div class="work-card__meta">
<h3 class="work-card__title">{c["title"]}</h3><span class="marker work-card__year">{c["year"]}</span>
</div>
<p class="work-card__desc">{c["desc"]}</p>
</a>
</li>
'''

INDEX = re.compile(r'(<section[^>]*class="section work-index">\n<ul class="work__grid">\n).*?(</ul>\n</section>)', re.S)

def fill(page, pattern, cards):
    s = open(page, encoding="utf-8").read()
    n, count = pattern.subn(lambda m: m.group(1) + cards + m.group(2), s)
    if count != 1:
        sys.exit(f"{page}: expected one list of cases, found {count}")
    if n != s:
        open(page, "w", encoding="utf-8").write(n)
        print("updated", page)

for home in ("index.html", "pt/index.html"):
    items = cases(home)
    listed = {c["href"].lstrip("/") for c in items}
    folder = os.path.join(os.path.dirname(home), "work")
    for name in sorted(os.listdir(folder)):
        page = f"{folder}/{name}"
        if name.endswith(".html") and name != "index.html" and page not in listed:
            print("warning: not on the home, so nothing links to it:", page)
    for i, c in enumerate(items):
        order = items[i + 1:] + items[:i]
        fill(c["href"].lstrip("/"), SECTION, "".join(map(render, order)))
    fill(f"{folder}/index.html", INDEX, "".join(map(render, items)))
