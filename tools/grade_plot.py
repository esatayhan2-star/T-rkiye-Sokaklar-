"""prof npz -> PNG: yollar araziye göre farka göre boyanır (kırmızı yukarı, mavi aşağı). python3 grade_plot.py prof.npz lat lon yarıçap_m çıktı.png"""
import numpy as np, math, sys
from PIL import Image, ImageDraw, ImageFont
RE = 6378137 * math.cos(math.radians(39))
f, lat, lon, R, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
d = np.load(f); W = 1400; cx = math.radians(lon) * RE; cz = -math.log(math.tan(math.pi / 4 + lat * math.pi / 360)) * RE; sc = W / (2 * R)
# bütün yollar (soluk) için ways.npz
w = np.load('grade/ways.npz'); X = np.radians(w['nlon']) * RE; Z = -np.log(np.tan(np.pi / 4 + w['nlat'] * np.pi / 360)) * RE
im = Image.new('RGB', (W, W), '#f4f2ec'); g = ImageDraw.Draw(im)
m = (np.abs(X - cx) < R) & (np.abs(Z - cz) < R); ws = w['wstart']; own = np.searchsorted(ws, np.flatnonzero(m), 'right') - 1
for i in np.unique(own):
    a, b = ws[i], ws[i + 1]; pts = [((X[k] - cx) * sc + W / 2, (Z[k] - cz) * sc + W / 2) for k in range(a, b)]
    g.line(pts, fill='#c9c5ba' if w['wcls'][i] < 21 else '#b9a0c9', width=2 if w['wcls'][i] < 21 else 1)
st = d['start']; x, z, val, T, mode = d['x'], d['z'], d['val'], d['T'], d['mode']
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
except Exception: font = ImageFont.load_default()
def col(o):
    t = max(-1, min(1, o / 8))
    return (int(120 + 135 * max(t, 0) - 100 * max(-t, 0)), int(120 - 100 * abs(t)), int(120 + 135 * max(-t, 0) - 100 * max(t, 0)))
lab = []
for i in range(len(st) - 1):
    a, b = st[i], st[i + 1]
    if not ((np.abs(x[a:b] - cx) < R) & (np.abs(z[a:b] - cz) < R)).any(): continue
    o = val[a:b] - T[a:b] if mode[i] else val[a:b]
    for k in range(a, b - 1):
        g.line([((x[k] - cx) * sc + W / 2, (z[k] - cz) * sc + W / 2), ((x[k + 1] - cx) * sc + W / 2, (z[k + 1] - cz) * sc + W / 2)], fill=col((o[k - a] + o[k + 1 - a]) / 2), width=5 if mode[i] else 3)
    j = int(np.argmax(np.abs(o))); lab.append(((x[a + j] - cx) * sc + W / 2, (z[a + j] - cz) * sc + W / 2, o[j], mode[i]))
for px, pz, o, mo in lab:
    if abs(o) > .4 and 0 < px < W and 0 < pz < W: g.text((px + 4, pz - 6), f'{o:+.1f}', fill='#000' if mo else '#555', font=font)
im.save(out); print(out)
