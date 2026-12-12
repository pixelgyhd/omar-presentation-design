import re, io, os

BASE = "/tmp/pres"

# ---------- 1. fold the new CSS into style.css ----------
css = open(os.path.join(BASE, "assets/style.css"), encoding="utf-8").read()
extra = open(os.path.join(BASE, "assets/player.css"), encoding="utf-8").read()
if "video cards + deck player" not in css:
    css = css.rstrip() + "\n\n" + extra
    open(os.path.join(BASE, "assets/style.css"), "w", encoding="utf-8").write(css)
    print("style.css += player css")
os.remove(os.path.join(BASE, "assets/player.css"))

PLAY_ICON = '<svg class="i-play" viewBox="0 0 12 14" aria-hidden="true"><path d="M1 1l10 6-10 6z"/></svg>'
PAUSE_ICON = '<svg class="i-pause" viewBox="0 0 12 14" aria-hidden="true"><path d="M1 1h3.4v12H1zM7.6 1H11v12H7.6z"/></svg>'
FS_ICON = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1h4v1.6H2.6V5H1zM9 1h4v4h-1.6V2.6H9zM1 9h1.6v2.4H5V13H1zM11.4 9H13v4H9v-1.6h2.4z"/></svg>'

def vbar():
    return (
        '    <div class="vbar">\n'
        '      <button class="vbtn" id="vpp" type="button" aria-label="Play">' + PLAY_ICON + PAUSE_ICON + '</button>\n'
        '      <div class="vprog" id="vprog" role="slider" tabindex="0" aria-label="Seek" aria-valuemin="0">'
        '<i><b id="vfill"></b></i></div>\n'
        '      <span class="vtime"><b id="vcur">0:00</b> / <span id="vtot">0:00</span></span>\n'
        '      <button class="vbtn snd" id="vsnd" type="button">Sound on</button>\n'
        '      <button class="vbtn" id="vfs" type="button" aria-label="Fullscreen">' + FS_ICON + '</button>\n'
        '    </div>\n'
    )

# ---------- 2. work pages ----------
work_pages = ["academic", "brand", "net", "pitch"]
stage_re = re.compile(
    r'<div class="stage">\s*(<video[^>]*></video>)\s*<div class="stagebar">\s*'
    r'<span class="k lat">([^<]*)</span>\s*<button[^>]*>[^<]*</button>\s*</div>\s*</div>',
    re.S)
for slug in work_pages:
    p = os.path.join(BASE, "work", slug + ".html")
    h = open(p, encoding="utf-8").read()
    m = stage_re.search(h)
    assert m, "stage block not found in " + p
    video = m.group(1)
    caption = m.group(2)
    video = video.replace(' autoplay', '').replace(' loop', '')
    if 'preload=' not in video:
        video = video[:-1] + ' preload="metadata">'
    block = ('<div class="stage player">\n    ' + video + '\n' + vbar() + '  </div>\n'
             '  <div class="stagebar"><span class="k lat">' + caption + '</span></div>')
    h = h[:m.start()] + block + h[m.end():]
    if 'assets/player.js' not in h:
        h = h.replace('<link rel="stylesheet" href="../assets/style.css">',
                      '<link rel="stylesheet" href="../assets/style.css"><script src="../assets/player.js" defer></script>')
    open(p, "w", encoding="utf-8").write(h)
    print("patched", p)

# ---------- 3. home page cards ----------
META = {
    "academic": ("work/academic.html", "Academic", "0:22"),
    "pitch": ("work/pitch.html", "Mizan", "0:24"),
    "brand": ("work/brand.html", "Zaytoun", "0:24"),
    "net": ("work/net.html", "Networks", "0:30"),
}
p = os.path.join(BASE, "index.html")
h = open(p, encoding="utf-8").read()
thumb_re = re.compile(r'<div class="thumb">\s*<video ([^>]*?)></video>\s*</div>', re.S)

def repl(m):
    attrs = m.group(1)
    src = re.search(r'src="media/video/([a-z]+)\.mp4"', attrs)
    slug = src.group(1)
    href, name, dur = META[slug]
    attrs = attrs.replace(' autoplay', '').replace(' preload="metadata"', ' preload="metadata" data-card')
    return (
        '<div class="thumb">\n      <a class="thumblink" href="%s" aria-label="Watch the %s deck">\n'
        '        <video %s></video>\n'
        '        <div class="vmeta"><span class="pl">%s</span><span class="vd">%s</span><span class="vn">%s</span></div>\n'
        '      </a>\n    </div>' % (href, name, attrs, PLAY_ICON, dur, name)
    )

h, n = thumb_re.subn(repl, h)
print("home cards patched:", n)
assert n == 4, "expected 4 cards"
if 'assets/player.js' not in h:
    h = h.replace('<link rel="stylesheet" href="assets/style.css">',
                  '<link rel="stylesheet" href="assets/style.css"><script src="assets/player.js" defer></script>')
open(p, "w", encoding="utf-8").write(h)
print("patched", p)
