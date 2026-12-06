"""Bursa Commons fotoğraflarından cephe rengi: küçük resim geçici olarak indirilir (depoya girmez), baskın yapı tonu çıkarılır -> wm/color_bursa.jsonl"""
import json, urllib.request, urllib.parse, time, os, io, hashlib
import numpy as np
from PIL import Image
UA = 'geo-photo-indexer/0.1'
J = json.load(open('/home/user/t-rkiye-sokaklar-/data/foto_bursa.json'))
OUT = 'wm/color_bursa.jsonl'; have = set(json.loads(l)[0] for l in open(OUT)) if os.path.exists(OUT) else set(); fo = open(OUT, 'a')
def color(im):
    a = np.asarray(im.convert('RGB').resize((160, 120)), dtype=np.float32)[24:96].reshape(-1, 3)
    r, g, b = a[:, 0], a[:, 1], a[:, 2]; mx = a.max(1); mn = a.min(1); sat = (mx - mn) / (mx + 1)
    sky = (b >= r) & (b >= g) & (mx > 130) & (b - r > 12) | (mn > 235)
    veg = (g > r + 6) & (g > b + 6)
    dark = mx < 55
    m = ~(sky | veg | dark); frac = float(m.mean())
    if frac < 0.3: return None, frac
    q = (a[m] // 24).astype(int); k = q[:, 0] * 144 + q[:, 1] * 12 + q[:, 2]
    u, c = np.unique(k, return_counts=True); best = u[c.argmax()]; sel = a[m][k == best]
    if len(sel) < 0.12 * m.sum(): return None, frac
    return [int(v) for v in sel.mean(0)], frac
J.sort(key=lambda f: (f[0] - 40.19) ** 2 + ((f[1] - 29.06) * .76) ** 2)
for f in J:
    t = f[2]
    if t in have: continue
    u = urllib.parse.quote(t.replace(' ', '_'), safe=''); url = f'https://upload.wikimedia.org/wikipedia/commons/thumb/{f[5][0]}/{f[5]}/{u}/500px-{u}'
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=40) as r: d = r.read()
        c, fr = color(Image.open(io.BytesIO(d)))
    except Exception as e:
        time.sleep(20); continue
    fo.write(json.dumps([t, f[0], f[1], c, round(fr, 2)], ensure_ascii=False) + '\n'); fo.flush(); time.sleep(1.5)
print('BITTI')
