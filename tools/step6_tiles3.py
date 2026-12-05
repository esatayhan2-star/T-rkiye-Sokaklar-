"""Adım 2: shards/*.txt -> oyunun okuyacağı paketler.
data/t/{z12x}_{z12y}.json : 16 adet z14 karosu içeren paket  {"x_y": karo, ...}
Karo: {"o":[lon0,lat0], "n":[isimler], "r":[[cls,isim,şerit,tekyön,bayrak, x0,y0,dx,dy,...]], "b":[[yükseklik_dm, ...]], "a":[[tür, ...]]}
Koordinat birimi Q=2e-6 derece, karo köşesine göre, ardışık farklar (delta).
data/ov/{z8x}_{z8y}.json : genel bakış — otoyol/devlet yolu/ana yollar, sadeleştirilmiş (harita ve uzak görüş için)
data/index.json : hangi paketler var
"""
import os, json, glob, math, sys
from collections import defaultdict

Q = 5
import sys
SH = 'shards3'
DT = 'data3'
os.makedirs(DT + '/t', exist_ok=True)
os.makedirs(DT + '/ov', exist_ok=True)


def t2ll(x, y, z):
    n = 1 << z
    lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n))))
    return x / n * 360 - 180, lat


def enc(pts, ox, oy):
    o = []
    px, py = ox, oy
    for x, y in pts:
        qx, qy = round((x - ox) / Q), round((oy - y) / Q)
        if not o:
            o += [qx, qy]
        else:
            o += [qx - px, qy - py]
        px, py = qx, qy
    return o


def simplify(pts, eps):
    if len(pts) < 3:
        return pts
    (x0, y0), (x1, y1) = pts[0], pts[-1]
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy) or 1
    dmax, idx = 0, 0
    for i in range(1, len(pts) - 1):
        d = abs(dy * pts[i][0] - dx * pts[i][1] + x1 * y0 - y1 * x0) / L
        if d > dmax:
            dmax, idx = d, i
    if dmax > eps:
        return simplify(pts[:idx + 1], eps)[:-1] + simplify(pts[idx:], eps)
    return [pts[0], pts[-1]]


overview = defaultdict(list)
index = {}
shards = sorted(glob.glob(SH + '/*.txt'))
for si, sf in enumerate(shards):
    z10x, z10y = map(int, os.path.basename(sf)[:-4].split('_'))
    bundles = defaultdict(dict)
    tiles = defaultdict(lambda: {'n': [], 'r': [], 'b': [], 'a': [], 'l': [], 'm': [], 'q': [], 'bh': {}, '_p': defaultdict(list), '_n': {}})
    with open(sf, encoding='utf-8') as f:
        for line in f:
            p = line.rstrip('\n').split('\t')
            tx, ty = int(p[1]), int(p[2])
            T = tiles[(tx, ty)]
            lon0, lat0 = t2ll(tx, ty, 14)
            ox, oy = round(lon0 * 1e6), round(lat0 * 1e6)
            T['o'] = [ox, oy]
            if p[0] == 'R':
                cls, name, lanes, ow, flags, co = int(p[3]), p[4], p[5], int(p[6]), int(p[7]), p[8]
                pts = [tuple(map(int, c.split(','))) for c in co.split(';')]
                ni = -1
                if name:
                    ni = T['_n'].get(name)
                    if ni is None:
                        ni = T['_n'][name] = len(T['n'])
                        T['n'].append(name)
                T['r'].append([cls, ni, int(lanes) if lanes else 0, ow, flags] + enc(pts, ox, oy))
                if cls in (1, 2, 3, 11, 12):
                    overview[(tx >> 6, ty >> 6)].append([cls, name, simplify(pts, 15)])
            elif p[0] == 'B':
                h = round(float(p[3]) * 10) if p[3] else 0
                h = max(0, min(h, 6000))
                pts = [tuple(map(int, c.split(','))) for c in p[5].split(';')]
                if len(p) > 6 and p[6]:  # iç avlular (çok parçalı binalar)
                    T['bh'][str(len(T['b']))] = [enc([tuple(map(int, c.split(','))) for c in r.split(';')], ox, oy) for r in p[6].split('|')]
                T['b'].append([h * 16 + int(p[4])] + enc(pts, ox, oy))
            elif p[0] == 'P':
                c = int(p[3]); xy = tuple(map(int, p[4].split(',')))
                if len(p) > 5 and p[5]:
                    ni = T['_n'].get(p[5])
                    if ni is None:
                        ni = T['_n'][p[5]] = len(T['n']); T['n'].append(p[5])
                    T['m'].append([c, ni] + enc([xy], ox, oy))
                else:
                    T['_p'][c].append(xy)
            elif p[0] == 'L':
                pts = [tuple(map(int, c.split(','))) for c in p[4].split(';')]
                T['l'].append([int(p[3])] + enc(pts, ox, oy))
            elif p[0] == 'Q':
                pts = [tuple(map(int, c.split(','))) for c in p[9].split(';')]
                ci = []
                for cs in (p[7], p[8]):
                    if not cs:
                        ci.append(-1); continue
                    ni = T['_n'].get(cs)
                    if ni is None:
                        ni = T['_n'][cs] = len(T['n']); T['n'].append(cs)
                    ci.append(ni)
                T['q'].append([int(float(p[3]) * 10), int(float(p[4]) * 10), int(p[5]), int(float(p[6]) * 10), ci[0], ci[1]] + enc(pts, ox, oy))
            elif p[0] == 'A':
                pts = [tuple(map(int, c.split(','))) for c in p[4].split(';')]
                T['a'].append([p[3]] + enc(pts, ox, oy))
    for (tx, ty), T in tiles.items():
        del T['_n']
        P = T.pop('_p')
        T['p'] = [[c] + enc(sorted(set(v)), *T['o']) for c, v in sorted(P.items())]
        for k in ('n', 'r', 'b', 'a', 'l', 'p', 'm', 'q', 'bh'):
            if not T[k]:
                del T[k]
        bundles[(tx >> 2, ty >> 2)][f'{tx}_{ty}'] = T
    for (bx, by), B in bundles.items():
        s = json.dumps(B, ensure_ascii=False, separators=(',', ':'))
        with open(f'{DT}/t/{bx}_{by}.json', 'w', encoding='utf-8') as f:
            f.write(s)
        index[f'{bx}_{by}'] = len(s.encode())
    print(f'{si + 1}/{len(shards)} {sf}', flush=True)

# genel bakış: z8 paketleri, koordinatlar 1e-5 derece mutlak/delta
for (x, y), roads in overview.items():
    out = []
    for cls, name, pts in roads:
        q = []
        px = py = 0
        for a, b in pts:
            qa, qb = round(a / 10), round(b / 10)
            q += [qa - px, qb - py]
            px, py = qa, qb
        out.append([cls, name, q])
    with open(f'{DT}/ov/{x}_{y}.json', 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
with open(DT + '/index.json', 'w') as f:
    json.dump({'t': index, 'ov': [f'{x}_{y}' for x, y in overview]}, f, separators=(',', ':'))
print('BİTTİ', len(index), 'paket', sum(index.values()) / 1e6, 'MB')
