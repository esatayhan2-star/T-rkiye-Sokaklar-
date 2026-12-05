"""pub3: teleferik/telesiyej (L 16/17) hatlarını halat aralığı (segment) ortasının düştüğü z14 karosuna böl."""
import json, glob, math, os
from collections import defaultdict
Q = 5
idx = json.load(open('pub3/data/index_full.json'))['t']
def t2ll(x, y, z=14):
    n = 1 << z
    return x / n * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n))))
def tile(lon, lat, z=14):
    n = 1 << z; la = math.radians(lat)
    return int((lon + 180) / 360 * n), int((1 - math.log(math.tan(la) + 1 / math.cos(la)) / math.pi) / 2 * n)
def dec(v, o):
    pts = []; qx = qy = 0
    for i in range(0, len(v), 2):
        qx += v[i]; qy += v[i + 1]; pts.append((o[0] + qx * Q, o[1] - qy * Q))
    return pts
def enc(pts, o):
    out = []; px = py = 0
    for k, (x, y) in enumerate(pts):
        qx, qy = round((x - o[0]) / Q), round((o[1] - y) / Q)
        out += [qx, qy] if k == 0 else [qx - px, qy - py]; px, py = qx, qy
    return out
files = {}
def load(f):
    if f not in files: files[f] = json.load(open(f'pub3/data/p/{f}.json', encoding='utf-8'))
    return files[f]
moved = defaultdict(list); dirty = set()
for fp in glob.glob('pub3/data/p/*.json'):
    f = os.path.basename(fp)[:-5]
    s = open(fp, encoding='utf-8').read()
    if '"l":' not in s: continue
    D = json.loads(s); ch = False
    for bk, B in D.items():
        for tk, T in B.items():
            if tk == '_e': continue
            keep = []
            for l in T.get('l', []):
                if l[0] not in (16, 17): keep.append(l); continue
                pts = dec(l[1:], T['o']); ch = True
                run, rt = [pts[0]], None
                for a, c in zip(pts, pts[1:]):
                    mx, my = (a[0] + c[0]) / 2e6, (a[1] + c[1]) / 2e6
                    t = tile(mx, my)
                    if rt is not None and t != rt:
                        moved[rt].append((l[0], run)); run = [a]
                    rt = t; run.append(c)
                moved[rt].append((l[0], run))
            if ch: T['l'] = keep
    if ch: files[f] = D; dirty.add(f)
n = 0
for (tx, ty), items in moved.items():
    bk = f'{tx >> 2}_{ty >> 2}'; tk = f'{tx}_{ty}'
    if bk not in idx: print('bundle yok', tk); continue
    f = str(idx[bk]); D = load(f); B = D.setdefault(bk, {})
    T = B.get(tk)
    if T is None:
        lon0, lat0 = t2ll(tx, ty); T = B[tk] = {'o': [round(lon0 * 1e6), round(lat0 * 1e6)]}
    for k, run in items: T.setdefault('l', []).append([k] + enc(run, T['o'])); n += 1
    dirty.add(f)
for f in dirty:
    for B in files[f].values():
        for tk, T in B.items():
            if tk != '_e' and 'l' in T and not T['l']: del T['l']
    json.dump(files[f], open(f'pub3/data/p/{f}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('parça', n, 'dosya', len(dirty))
