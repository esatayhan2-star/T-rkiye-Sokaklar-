"""Wikimedia Commons: Türkiye'deki konum etiketli tüm dosyaları tara (başlık + koordinat). Uyarlamalı ızgara: 500 sonuç dolarsa 4'e böl."""
import json, time, urllib.request, urllib.parse, os, math, sys, glob
B = sys.argv[1] if len(sys.argv) > 1 else ''; LA0 = float(sys.argv[2]) if len(sys.argv) > 2 else 35.8; LA1 = float(sys.argv[3]) if len(sys.argv) > 3 else 42.2
LO0 = float(sys.argv[4]) if len(sys.argv) > 4 else 25.6; LO1 = float(sys.argv[5]) if len(sys.argv) > 5 else 44.9
UA = 'TurkiyeSokaklariMap/0.1 (game map indexing)'
OUT = f'/home/user/osm/wm/photos{B}.jsonl'; DONE = f'/home/user/osm/wm/done{B}.txt'
done = set()
for f in glob.glob('/home/user/osm/wm/done*.txt'): done |= set(open(f).read().split())
seen = set()
for f in glob.glob('/home/user/osm/wm/photos*.jsonl'):
    for l in open(f): seen.add(json.loads(l)[0])
fo = open(OUT, 'a'); fd = open(DONE, 'a')
def q(lat, lon, r):
    u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({'action': 'query', 'list': 'geosearch', 'gscoord': f'{lat}|{lon}', 'gsradius': int(r), 'gsnamespace': 6, 'gslimit': 500, 'gsprimary': 'all', 'format': 'json'})
    for t in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=60) as f:
                return json.load(f)['query']['geosearch']
        except Exception as e:
            time.sleep(5 * (t + 1))
    return []
def cell(lat, lon, step, depth):
    key = f'{lat:.5f},{lon:.5f},{step:.5f}'
    if key in done: return
    r = step * 111000 * 0.75
    res = q(lat, lon, max(10, min(10000, r)))
    time.sleep(0.6)
    if len(res) >= 500 and depth < 14:
        h = step / 2
        for dy in (-h / 2, h / 2):
            for dx in (-h / 2, h / 2):
                cell(lat + dy, lon + dx / math.cos(math.radians(lat)), h, depth + 1)
    else:
        for g in res:
            if g['pageid'] not in seen:
                seen.add(g['pageid']); fo.write(json.dumps([g['pageid'], g['title'][5:], round(g['lat'], 6), round(g['lon'], 6)], ensure_ascii=False) + '\n')
        fo.flush()
    fd.write(key + '\n'); fd.flush(); done.add(key)
step = 0.12
lat = LA0
while lat < LA1 - 1e-6:
    lon = LO0
    while lon < LO1:
        cell(lat, lon, step, 0)
        lon += step / math.cos(math.radians(lat))
    lat += step
    print('enlem', round(lat, 2), len(seen), flush=True)
print('BITTI', len(seen))
