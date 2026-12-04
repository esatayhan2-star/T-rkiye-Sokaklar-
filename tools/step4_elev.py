"""Adım 4: her z12 paketi için AWS Terrain Tiles (Terrarium, SRTM tabanlı) karosundan 33x33 yükseklik ızgarası.
Çıktı: elev/{x}_{y}.json  -> [h0,h1,...] metre (tamsayı), satır satır kuzeyden güneye."""
import json, os, glob, io, sys, urllib.request, concurrent.futures as cf
from PIL import Image
keys = [os.path.basename(f)[:-5] for f in glob.glob('data/t/*.json')]
N = 33
def job(k):
    out = f'elev/{k}.json'
    if os.path.exists(out): return
    x, y = k.split('_')
    for t in range(5):
        try:
            b = urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png', timeout=30).read(); break
        except Exception:
            if t == 4: print('HATA', k, flush=True); return
    im = Image.open(io.BytesIO(b)).convert('RGB'); px = im.load()
    hs = []
    for j in range(N):
        for i in range(N):
            r, g, bb = px[min(255, i * 8), min(255, j * 8)]
            hs.append(max(-50, round(r * 256 + g + bb / 256 - 32768)))
    json.dump(hs, open(out, 'w'), separators=(',', ':'))
with cf.ThreadPoolExecutor(16) as ex:
    for n, _ in enumerate(ex.map(job, keys)):
        if n % 1000 == 0: print(n, len(keys), flush=True)
print('BİTTİ')
