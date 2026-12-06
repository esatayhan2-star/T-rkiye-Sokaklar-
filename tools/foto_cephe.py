#!/usr/bin/env python3
"""Wikimedia fotoğraflarından cephe dokusu (elle seçilmiş, elle köşe işaretli).
Ham fotoğraf depoya girmez: 500 px küçük resimden cephe dörtgeni perspektifle düzeltilir, sıkıştırılmış webp yazılır.
Seçim ölçütü: cepheye yakın dik bakış, kırpılan alanda yüz / plaka yok, lisans CC BY / CC BY-SA.
Köşeler küçük resim pikselinde: sol-üst, sağ-üst, sağ-alt, sol-alt. Çıktı: tex/cephe/*.webp, data/cephe_bursa.json, tex/cephe/ATIF.txt"""
import json, hashlib, os
import numpy as np
from PIL import Image
SRC = '/home/user/osm/wm/thumb'; REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = {f[2]: f for f in json.load(open(REPO + '/data/foto_bursa.json'))}
SEC = [  # başlık, köşeler, çıktı (g, y), tahmini cephe genişliği (m), yüksekliği (m)
  ['TARİHİ AHŞAP (KERPİÇ) EVLER BURSA - panoramio (1).jpg', [(50, 93), (458, 120), (458, 291), (47, 288)], (512, 256), 13, 6.5],
  ['Bursa-tahtakale - panoramio.jpg', [(60, 78), (497, 58), (497, 288), (60, 290)], (512, 256), 16, 8],
  ['TARİHİ AHŞAP TÜRK EVLERİ - panoramio (13).jpg', [(24, 33), (340, 27), (340, 298), (16, 290)], (256, 256), 8, 7],
  ['Building in Bursa.jpg', [(226, 92), (440, 156), (440, 243), (226, 245)], (384, 256), 13, 8],
  ['Bursa, Turkey - panoramio.jpg', [(130, 66), (254, 96), (254, 262), (130, 262)], (256, 256), 7, 6.5],
]
def coef(dst, src):  # PIL PERSPECTIVE: çıktı (x, y) → kaynak
    A = []; B = []
    for (x, y), (u, v) in zip(dst, src): A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; B += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()
out = []; atif = ['Cephe dokuları — kaynak fotoğraflar (Wikimedia Commons), kırpılmış ve perspektifi düzeltilmiştir:', '']
for k, (t, q, (w, h), gm, ym) in enumerate(SEC):
    f = J[t]; im = Image.open(f'{SRC}/{hashlib.md5(t.encode()).hexdigest()}.jpg').convert('RGB')
    r = im.transform((w, h), Image.PERSPECTIVE, coef([(0, 0), (w, 0), (w, h), (0, h)], q), Image.BICUBIC)
    name = f'c{k:02d}.webp'; r.save(f'{REPO}/tex/cephe/{name}', quality=72, method=6)
    av = np.asarray(r.resize((8, 8), Image.BOX), float).reshape(-1, 3); av = av[np.argsort(av.sum(1))][24:56].mean(0); hx = '#%02x%02x%02x' % tuple(int(v) for v in av)  # orta parlaklıktaki piksellerin ortalaması = duvar tonu
    if k < 3: out.append([f[0], f[1], name, gm, ym, t, f[3], f[4], hx])  # c03, c04: düşük çözünürlük, oyunda kullanılmıyor (dosya ve atıf duruyor)
    atif.append(f'{name}: "{t}" — {f[3]} — {f[4]} — https://commons.wikimedia.org/wiki/File:{t.replace(" ", "_")}')
json.dump(out, open(REPO + '/data/cephe_bursa.json', 'w'), ensure_ascii=False, separators=(',', ':'))
open(REPO + '/tex/cephe/ATIF.txt', 'w', encoding='utf-8').write('\n'.join(atif) + '\n'); print(len(out), 'cephe')
