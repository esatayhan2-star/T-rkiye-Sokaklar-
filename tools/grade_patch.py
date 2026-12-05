"""grade/prof.npz + pub3 -> out3/data/g/N.txt : yol parçalarının boyuna profili (oyunun okuduğu ek dosyalar) ve index.json'a "g" alanı.

Ana harita dosyalarına (data/p) dokunulmaz; her N dosyasının yanında küçük bir g/N dosyası durur:
  {z12 anahtarı: {karo anahtarı: {"r": {yol sırası: [kip, d0, v0, d1, v1, ...]}, "l": {hat sırası: [...]}}}}
  kip: 1 biti = mutlak yükseklik (köprü/tünel; yoksa araziye göre fark), 2 biti = parçanın başı yapının ucu (köprü ayağı / tünel ağzı), 4 biti = sonu
  d = parça boyunca uzaklık (dm),  v = değer (dm)
Yol parçaları step5/step6 ile aynı kurala göre yeniden üretilip karodaki kayıtla koordinat eşitliğinden bulunur.
Kullanım: python3 grade_patch.py [prof.npz]   (step8_txt3.py out3'ü sildiği için ondan SONRA çalıştırılır)"""
import numpy as np, math, json, os, sys, gzip, base64, zlib, time, shutil
from collections import defaultdict
t0 = time.time()
PROF = sys.argv[1] if len(sys.argv) > 1 else 'grade/prof.npz'
Q = 5
RE = 6378137 * math.cos(math.radians(39))
MX = lambda lon: lon * math.pi / 180 * RE
MZ = lambda lat: -math.log(math.tan(math.pi / 4 + lat * math.pi / 360)) * RE

def tile(lon, lat, z):  # step5 ile aynı
    n = 1 << z
    s = math.sin(math.radians(max(-85, min(85, lat))))
    return int((lon + 180) / 360 * n), int((0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n)

def t2ll(x, y, z):  # step6 ile aynı
    n = 1 << z
    lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n))))
    return x / n * 360 - 180, lat

def enc(pts, ox, oy):  # step6 ile aynı; ayrıca nicemlenmiş mutlak koordinatları döndürür
    o = []; q = []; px = py = 0
    for x, y in pts:
        qx, qy = round((x - ox) / Q), round((oy - y) / Q)
        if not o: o += [qx, qy]
        else: o += [qx - px, qy - py]
        px, py = qx, qy; q.append((qx, qy))
    return o, q

def rdp(d, v, eps):  # (uzaklık, değer) çizgisini sadeleştir
    n = len(d); keep = [False] * n; keep[0] = keep[-1] = True; st = [(0, n - 1)]
    while st:
        a, b = st.pop()
        if b - a < 2: continue
        da, va, db, vb = d[a], v[a], d[b], v[b]; L = (db - da) or 1e-9; m = 0; mi = -1
        for i in range(a + 1, b):
            e = abs(v[i] - (va + (vb - va) * (d[i] - da) / L))
            if e > m: m = e; mi = i
        if m > eps: keep[mi] = True; st.append((a, mi)); st.append((mi, b))
    return [i for i in range(n) if keep[i]]

P = np.load(PROF); W = np.load('grade/ways.npz')
pway, pmode, pstart, ppos, pval, pends = P['way'], P['mode'], P['start'], P['pos'], P['val'], P['ends']
wstart, wcls, nlon, nlat = W['wstart'], W['wcls'], W['nlon'], W['nlat']
idx = json.load(open('pub3/data/index_full.json'))['t']
jobs = defaultdict(list)   # dosya -> [(z12, karo, 'r'/'l', cls, koordinat dizisi, kayıt)]
nrun = 0
for pi in range(len(pway)):
    w = int(pway[pi]); a, b = int(wstart[w]), int(wstart[w + 1]); cls = int(wcls[w]); mode = int(pmode[pi])
    pos = ppos[pstart[pi]:pstart[pi + 1]]; val = pval[pstart[pi]:pstart[pi + 1]]
    pts = [(int(round(float(nlon[k]) * 1e6)), int(round(float(nlat[k]) * 1e6))) for k in range(a, b)]
    runs = []                                          # (karo, ilk düğüm, son düğüm)
    if cls < 21:                                       # yol: z14 karo sınırında kesilir
        i0 = 0; cur = tile(pts[0][0] / 1e6, pts[0][1] / 1e6, 14)
        for k in range(1, len(pts)):
            tp = tile(pts[k][0] / 1e6, pts[k][1] / 1e6, 14)
            if tp != cur: runs.append((cur, i0, k)); i0 = k - 1; cur = tp
        if len(pts) - i0 >= 2: runs.append((cur, i0, len(pts) - 1))
    else:                                              # ray: 30 parçalık dilimler, ilk noktanın karosunda
        for i in range(0, len(pts) - 1, 30):
            runs.append((tile(pts[i][0] / 1e6, pts[i][1] / 1e6, 14), i, min(i + 30, len(pts) - 1)))
    for (tx, ty), i0, i1 in runs:
        lon0, lat0 = t2ll(tx, ty, 14); ox, oy = round(lon0 * 1e6), round(lat0 * 1e6)
        co, q = enc(pts[i0:i1 + 1], ox, oy)
        xs = [MX((ox + qx * Q) / 1e6) for qx, qy in q]; zs = [MZ((oy - qy * Q) / 1e6) for qx, qy in q]
        cum = [0.0]
        for k in range(1, len(xs)): cum.append(cum[-1] + math.hypot(xs[k] - xs[k - 1], zs[k] - zs[k - 1]))
        m = (pos >= i0 - 1e-6) & (pos <= i1 + 1e-6)
        ps = pos[m] - i0; vs = val[m]
        if len(ps) < 2: continue
        dd = []; vv = []
        for p_, v_ in zip(ps.tolist(), vs.tolist()):
            k = min(int(p_ + 1e-6), len(cum) - 2); f = p_ - k
            dd.append(cum[k] + (cum[k + 1] - cum[k]) * f); vv.append(v_)
        if not mode and max(abs(v_) for v_ in vv) < 0.05: continue
        ki = rdp(dd, vv, 0.04)
        ent = [mode | (2 if i0 == 0 and pends[pi] & 1 else 0) | (4 if i1 == len(pts) - 1 and pends[pi] & 2 else 0)]   # 2/4: parçanın başı/sonu köprü ayağı ya da tünel ağzı
        for i in ki: ent += [int(round(dd[i] * 10)), int(round(vv[i] * 10))]
        bk = f'{tx >> 2}_{ty >> 2}'
        if bk not in idx: continue
        jobs[idx[bk]].append((bk, f'{tx}_{ty}', 'r' if cls < 21 else 'l', cls, tuple(co), ent)); nrun += 1
    if pi % 50000 == 0: print(pi, len(pway), round(time.time() - t0), flush=True)
print('parça', nrun, 'dosya', len(jobs), round(time.time() - t0), flush=True)

shutil.rmtree('out3/data/g', ignore_errors=True); os.makedirs('out3/data/g')
RAILK = {7, 8, 9, 10, 27, 28, 29, 30}
gi = {}; hit = miss = 0; raw_tot = txt_tot = 0
for f, items in sorted(jobs.items()):
    D = json.load(open(f'pub3/data/p/{f}.json', encoding='utf-8'))
    look = {}
    def table(bk, tk):
        if (bk, tk) not in look:
            T = D.get(bk, {}).get(tk) or {}; r = defaultdict(list); l = defaultdict(list)
            for i, e in enumerate(T.get('r', [])): r[(e[0], tuple(e[5:]))].append(i)
            for i, e in enumerate(T.get('l', [])):
                if e[0] in RAILK: l[tuple(e[1:])].append(i)
            look[(bk, tk)] = (r, l)
        return look[(bk, tk)]
    G = {}
    for bk, tk, kind, cls, co, ent in items:
        r, l = table(bk, tk)
        ids = r.get((cls, co)) if kind == 'r' else l.get(co)
        if not ids: miss += 1; continue
        hit += 1
        for i in ids: G.setdefault(bk, {}).setdefault(tk, {}).setdefault(kind, {})[str(i)] = ent
    if not G: continue
    raw = json.dumps(G, separators=(',', ':')).encode()
    txt = base64.b64encode(gzip.compress(raw, 9, mtime=0)).decode()
    open(f'out3/data/g/{f}.txt', 'w').write(txt)
    gi[str(f)] = zlib.adler32(raw) & 0x7fffffff; raw_tot += len(raw); txt_tot += len(txt)
ix = json.load(open('out3/data/index.json')); ix['g'] = gi
json.dump(ix, open('out3/data/index.json', 'w'), separators=(',', ':'))
print(f'BİTTİ eşleşen {hit} eşleşmeyen {miss} dosya {len(gi)} ham {raw_tot / 1e6:.1f} MB metin {txt_tot / 1e6:.1f} MB', round(time.time() - t0), flush=True)
