"""wm/photos_bursa.jsonl -> wm/meta_bursa.jsonl : her fotoğraf için lisans, yazar, boyut, küçük resim adresi (yalnız üst veri)."""
import json, urllib.request, urllib.parse, time, re, os
UA = 'osm-game-research/1.0 (generic client)'
rows = [json.loads(l) for l in open('wm/photos_bursa.jsonl')]
OUT = 'wm/meta_bursa.jsonl'
have = set(json.loads(l)[0] for l in open(OUT)) if os.path.exists(OUT) else set()
rows = [r for r in rows if r[0] not in have]; fo = open(OUT, 'a')
strip = lambda s: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', s or '')).strip()[:120]
for i in range(0, len(rows), 50):
    ch = rows[i:i + 50]; by = {r[0]: r for r in ch}
    u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({'action': 'query', 'pageids': '|'.join(str(r[0]) for r in ch), 'prop': 'imageinfo', 'iiprop': 'extmetadata|size|url|mime', 'iiurlwidth': 640, 'iiextmetadatafilter': 'LicenseShortName|Artist|LicenseUrl|DateTimeOriginal|Categories', 'format': 'json'})
    for t in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=60) as f: J = json.load(f); break
        except Exception as e: time.sleep(5 * (t + 1)); J = None
    if not J: continue
    for pid, p in J['query']['pages'].items():
        ii = (p.get('imageinfo') or [None])[0]
        if not ii: continue
        m = ii.get('extmetadata', {}); g = lambda k: strip(m.get(k, {}).get('value', ''))
        r = by[int(pid)]
        fo.write(json.dumps([r[0], r[1], r[2], r[3], ii.get('width'), ii.get('height'), ii.get('mime'), g('LicenseShortName'), g('Artist'), g('DateTimeOriginal')[:10], m.get('Categories', {}).get('value', '')[:300], ii.get('thumburl')], ensure_ascii=False) + '\n')
    fo.flush(); time.sleep(0.7)
print('BITTI')
