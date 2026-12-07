# Sketchfab'dan model indirir (yalnız CC0 / CC-BY). Ham dosyalar depo dışına (/home/user/osm/sf/<uid>/m.glb) iner; depoya girmez.
# Belirteç ağ vekilinde (api.sketchfab.com) eklenir; burada belirteç okunmaz ya da yazılmaz.
import json, os, sys, time, urllib.request, urllib.error
SRC = '/home/user/osm/sf'
OK = {'CC Attribution', 'CC0 Public Domain', 'Public Domain'}
def get(url):
    for k in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'tr-sokaklar-model-indir/1.0'}), timeout=120) as r: return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(30 * (k + 1))
    raise RuntimeError('429 sürüyor')
for uid in sys.argv[1:]:
    time.sleep(4)
    d = f'{SRC}/{uid}'; os.makedirs(d, exist_ok=True)
    meta = json.loads(get(f'https://api.sketchfab.com/v3/models/{uid}'))
    lic = (meta.get('license') or {}).get('label', '')
    info = {'uid': uid, 'name': meta.get('name'), 'user': meta['user']['username'], 'url': meta.get('viewerUrl'), 'license': lic, 'faces': meta.get('faceCount')}
    json.dump(info, open(f'{d}/meta.json', 'w'), ensure_ascii=False)
    if lic not in OK: print('ATLA lisans', uid, lic); continue
    if os.path.exists(f'{d}/m.glb'): print('VAR', uid, info['name']); continue
    dl = json.loads(get(f'https://api.sketchfab.com/v3/models/{uid}/download'))
    if 'glb' not in dl: print('GLB YOK', uid, list(dl)); continue
    open(f'{d}/m.glb', 'wb').write(get(dl['glb']['url'])); print('İNDİ', uid, info['name'], info['user'], lic, os.path.getsize(f'{d}/m.glb') // 1024, 'KiB')
