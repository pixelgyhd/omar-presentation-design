import re, os, urllib.request, urllib.error

base = "https://pixelgyhd.github.io/omar-presentation-design/"
pages = ["index.html", "work/academic.html", "work/brand.html", "work/net.html", "work/pitch.html"]
refs = set()
for p in pages:
    html = open(p, encoding="utf-8").read()
    for m in re.finditer(r'(?:href|src|poster)="([^"]+)"', html):
        u = m.group(1)
        if u.startswith(("http", "mailto:", "#", "data:")):
            continue
        path = os.path.normpath(os.path.join(os.path.dirname(p), u.split("#")[0]))
        refs.add(path)

print("local refs:", len(refs))
bad = []
for r in sorted(refs):
    url = base + r
    try:
        req = urllib.request.Request(url, method="HEAD")
        with urllib.request.urlopen(req, timeout=20) as resp:
            code = resp.status
            ct = resp.headers.get("content-type", "")
    except urllib.error.HTTPError as e:
        code = e.code
        ct = ""
    except Exception as e:
        code = "ERR"
        ct = str(e)
    if code != 200:
        bad.append((r, code, ct))
    print(code, ct, r)
print("BAD:", bad if bad else "none")
