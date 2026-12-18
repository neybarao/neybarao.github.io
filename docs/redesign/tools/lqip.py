"""Add a tiny blurred placeholder (LQIP) to every raster <img> and case hero.

Run from the repo root: python3 -I docs/redesign/tools/lqip.py
Idempotent: placeholders are regenerated each run.
"""
import base64, glob, io, os, re
from PIL import Image, ImageFilter

CACHE = {}

def lqip(src, soft=False):
    key = (src, soft)
    if key in CACHE:
        return CACHE[key]
    path = src.lstrip("/")
    if not os.path.isfile(path) or not re.search(r"\.(png|jpe?g|webp)$", path, re.I):
        CACHE[key] = None
        return None
    im = Image.open(path).convert("RGB")
    w, h = im.size
    # Backgrounds can't take a CSS blur, so case heroes get the blur baked in
    size = 64 if soft else 24
    im = im.resize((size, max(1, round(size * h / w))), Image.LANCZOS)
    if soft:
        im = im.filter(ImageFilter.GaussianBlur(2.5))
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=50)
    CACHE[key] = "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()
    return CACHE[key]

IMG = re.compile(r"<img\b[^>]*>")

def fix_img(m):
    tag = m.group(0)
    tag = re.sub(r'\sdata-lqip=""|\sstyle="--lqip:url\(\'data:[^"]*\'\)"', "", tag)
    src = re.search(r'\ssrc="([^"]+)"', tag)
    if not src:
        return tag
    data = lqip(src.group(1))
    if not data or " style=" in tag:
        return tag
    return tag.replace("<img", f"<img data-lqip=\"\" style=\"--lqip:url('{data}')\"", 1)

HERO = re.compile(r'(class="case-hero[^"]*" style="--case-img:url\(\'([^\']+)\'\))(;--case-lqip:url\(\'data:[^\']*\'\))?"')

def fix_hero(m):
    data = lqip(m.group(2), soft=True)
    return m.group(1) + (f";--case-lqip:url('{data}')" if data else "") + '"'

for f in sorted(glob.glob("*.html") + glob.glob("pt/**/*.html", recursive=True)
                + glob.glob("work/*.html") + glob.glob("experiments/*.html")):
    s = open(f, encoding="utf-8").read()
    n = IMG.sub(fix_img, s)
    n = HERO.sub(fix_hero, n)
    if n != s:
        open(f, "w", encoding="utf-8").write(n)
        print("updated", f)
