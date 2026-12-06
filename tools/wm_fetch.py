"""Bursa Commons fotoğraflarının 500 px küçük resimlerini indirir (geçici klasör; depoya girmez). Kaldığı yerden sürer.
Kibar hız: istek başına 3 sn; 429 gelirse 60 sn'den başlayıp 10 dk'ya kadar katlanan bekleme. Günlük: wm/fetch.log"""
import json, urllib.request, urllib.parse, time, os, sys
UA = open('/home/user/osm/wm/ua.txt').read().strip()  # iletişim adresli User-Agent; yalnız Wikimedia için, depoya girmez
J = json.load(open('/home/user/t-rkiye-sokaklar-/data/foto_bursa.json')); OUT = '/home/user/osm/wm/thumb'; os.makedirs(OUT, exist_ok=True)
J.sort(key=lambda f: (f[0] - 40.19) ** 2 + ((f[1] - 29.06) * .76) ** 2)
log = lambda *a: (print(time.strftime('%H:%M:%S'), *a, flush=True))
back = 60; ok = 0
for n, f in enumerate(J):
    t = f[2]; name = urllib.parse.quote(t.replace(' ', '_'), safe=''); dst = f'{OUT}/{abs(hash(t)) % 10**12}.jpg'
    import hashlib; dst = f'{OUT}/{hashlib.md5(t.encode()).hexdigest()}.jpg'
    if os.path.exists(dst) or os.path.exists(dst + '.yok'): continue
    url = f'https://upload.wikimedia.org/wikipedia/commons/thumb/{f[5][0]}/{f[5]}/{name}/500px-{name}'
    while True:
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r: d = r.read()
            open(dst + '.tmp', 'wb').write(d); os.rename(dst + '.tmp', dst); ok += 1; back = 60; break
        except urllib.error.HTTPError as e:
            if e.code == 429: back = max(back, int(e.headers.get('Retry-After') or 0)); log('429, bekleme', back); time.sleep(back); back = min(600, back * 2); continue
            open(dst + '.yok', 'w').write(str(e.code)); break
        except Exception as e:
            log('hata', type(e).__name__); time.sleep(30)
    if ok % 25 == 0: log('indi', ok, 'sıra', n, '/', len(J))
    time.sleep(1.2)
log('BITTI', ok)
