# Panoramax (CC-BY-SA 4.0) 360° sokak panoramalarından cephe kırpıntıları üretir.
# Akış: pano seç (≥28 m aralık) → sd.jpg indir (depoya girmez) → sol/sağ dik bakış (gnomonik, 76°) → yüz/insan/plaka bulanıklaştır → gökyüzü/yeşil eleği → aday + künye.
# Kullanım: pano_cephe.py aday   (adayları ve denetim sayfalarını üretir)   |   pano_cephe.py yaz 3,7,12…  (seçilenleri tex/cephe + data/cephe_bursa.json'a ekler)
import json, os, sys, math, urllib.request, time, numpy as np, cv2
PX = '/home/user/osm/px'; REPO = '/home/user/t-rkiye-sokaklar-'; UA = {'User-Agent': 'osm-game-research/1.0'}
D = 9.0; CH = 2.1; HF = math.radians(76); E0 = -math.atan(CH / D); E1 = math.radians(52); GM = 2 * D * math.tan(HF / 2); YM = CH + D * math.tan(E1); OW, OH = 512, int(round(512 * YM / GM)); ZK = 4.6
cd = cv2.data.haarcascades; FC = [cv2.CascadeClassifier(cd + n) for n in ('haarcascade_frontalface_default.xml', 'haarcascade_profileface.xml')]; PL = cv2.CascadeClassifier(cd + 'haarcascade_russian_plate_number.xml'); hog = cv2.HOGDescriptor(); hog.setSVMDetector(cv2.HOGDescriptor_getDefaultPeopleDetector())
def side(im, az0, yaw):  # yaw: bakış yönü (derece, kuzeyden saat yönünde); düz cephe düzlemine gnomonik izdüşüm
    H, W = im.shape[:2]; xs = (np.arange(OW) + .5) / OW * GM - GM / 2; ys = YM - (np.arange(OH) + .5) / OH * YM - CH; X, Y = np.meshgrid(xs, ys)
    az = np.degrees(np.arctan2(X, D)) + yaw; el = np.degrees(np.arctan2(Y, np.hypot(X, D)))
    u = (((az - az0 + 180) % 360) / 360 * W).astype(np.float32); v = ((90 - el) / 180 * H).astype(np.float32); return cv2.remap(im, u, v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
def blur(c):
    g = cv2.equalizeHist(cv2.cvtColor(c, cv2.COLOR_BGR2GRAY)); R = []
    for f in FC: R += [tuple(r) for r in f.detectMultiScale(g, 1.08, 3, minSize=(10, 10))]
    R += [tuple(r) for r in PL.detectMultiScale(g, 1.08, 3, minSize=(18, 6))]
    for x, y, w, h in R:
        x0, y0, x1, y1 = max(0, x - 4), max(0, y - 4), min(c.shape[1], x + w + 4), min(c.shape[0], y + h + 4); k = max(9, (max(w, h) // 3) | 1); c[y0:y1, x0:x1] = cv2.GaussianBlur(c[y0:y1, x0:x1], (k, k), 0)
    return len(R)
def score(c):
    hsv = cv2.cvtColor(c, cv2.COLOR_BGR2HSV).astype(int); h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    sky = ((h > 90) & (h < 130) & (s > 40) & (v > 120)) | ((v > 235) & (s < 25)); grn = (h > 30) & (h < 90) & (s > 60); up = slice(0, int(OH * .7))
    return float(sky[up].mean()), float(grn.mean())
def aday():
    F = [x for n in ('merkez', 'gorukle') for x in json.load(open(f'{PX}/{n}.json')) if (x['properties'].get('pers:interior_orientation') or {}).get('field_of_view') == 360]
    import collections; by = collections.defaultdict(list); BR = {}  # gidiş yönü: aynı dizideki komşu panodan (kamera merkezi çoğunda yana bakıyor, view:azimuth yalnız görüntü merkezidir)
    for x in json.load(open(f'{PX}/merkez.json')) + json.load(open(f'{PX}/gorukle.json')): by[x['collection']].append(x)
    for L in by.values():
        L.sort(key=lambda x: x['properties']['datetime'])
        for a, b in zip(L, L[1:]):
            (lo1, la1), (lo2, la2) = a['geometry']['coordinates'], b['geometry']['coordinates']; dx = (lo2 - lo1) * 85000; dy = (la2 - la1) * 111320
            if 3 < math.hypot(dx, dy) < 40: br = math.degrees(math.atan2(dx, dy)) % 360; BR[a['id']] = br; BR.setdefault(b['id'], br)
    seen = set(); S = []
    for x in F:
        lo, la = x['geometry']['coordinates']; k = (round(la / .00025), round(lo / .00033))
        if k in seen or x['id'] not in BR: continue
        seen.add(k); S.append(x)
    print('pano', len(F), 'seçilen', len(S)); C = []; lim = int(sys.argv[2]) if len(sys.argv) > 2 else 200
    for x in S[:lim]:
        p = f"{PX}/sd/{x['id']}.jpg"
        if not os.path.exists(p):
            try: open(p, 'wb').write(urllib.request.urlopen(urllib.request.Request(x['assets']['sd']['href'], headers=UA), timeout=60).read()); time.sleep(.3)
            except Exception as e: print('indirilemedi', e); continue
        im = cv2.imread(p)
        if im is None: continue
        lo, la = x['geometry']['coordinates']; az0 = x['properties'].get('view:azimuth') or 0
        for sg in (-1, 1):
            yaw = BR[x['id']] + 90 * sg; c = side(im, az0, yaw); sky, grn = score(c)
            if sky > .22 or grn > .3: continue
            c = np.ascontiguousarray(c[:int(OH * (YM - ZK) / YM)])  # zemin kat (tabela, marka, insan, araç) atılır: yalnız üst katlar kullanılır
            nb = blur(c); r = math.radians(yaw); la2 = la + 4.5 * math.cos(r) / 111320; lo2 = lo + 4.5 * math.sin(r) / (111320 * math.cos(math.radians(la)))
            i = len(C); cv2.imwrite(f'{PX}/cand/{i:03d}.jpg', c, [cv2.IMWRITE_JPEG_QUALITY, 88]); C.append({'i': i, 'lat': round(la2, 6), 'lon': round(lo2, 6), 'pla': round(la, 6), 'plo': round(lo, 6), 'yaw': round(yaw % 360, 1), 'id': x['id'], 'kim': x['properties'].get('geovisio:producer'), 'tarih': (x['properties'].get('datetime') or '')[:10], 'sky': round(sky, 2), 'grn': round(grn, 2), 'bl': nb})
    json.dump(C, open(f'{PX}/cand.json', 'w')); print('aday', len(C))
    for k in range(0, len(C), 40):
        sh = np.zeros((5 * (OH // 2 + 4), 8 * 260, 3), np.uint8)
        for j, c in enumerate(C[k:k + 40]):
            t = cv2.resize(cv2.imread(f"{PX}/cand/{c['i']:03d}.jpg"), (256, OH // 2)) if False else cv2.resize(cv2.copyMakeBorder(cv2.imread(f"{PX}/cand/{c['i']:03d}.jpg"), 0, OH - int(OH * (YM - ZK) / YM), 0, 0, cv2.BORDER_CONSTANT), (256, OH // 2)); cv2.putText(t, str(c['i']), (4, 22), cv2.FONT_HERSHEY_SIMPLEX, .7, (0, 255, 255), 2); y, x = (j // 8) * (OH // 2 + 4), (j % 8) * 260; sh[y:y + OH // 2, x:x + 256] = t
        cv2.imwrite(f'{PX}/sayfa{k // 40}.jpg', sh, [cv2.IMWRITE_JPEG_QUALITY, 80])
def yaz(ids):
    from PIL import Image
    C = json.load(open(f'{PX}/cand.json')); J = [e for e in json.load(open(f'{REPO}/data/cephe_bursa.json')) if not e[2].startswith('p')]; A = [l for l in open(f'{REPO}/tex/cephe/ATIF.txt', encoding='utf-8').read().split('\n') if l and not l.startswith('p') and 'Panoramax' not in l]
    A.append('Panoramax sokak panoramalarından kırpılan cepheler (CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/); yüz, insan ve plakalar bulanıklaştırıldı, perspektif düzeltildi:')
    for n, i in enumerate(ids):
        c = C[i]; im = Image.open(f"{PX}/cand/{i:03d}.jpg").convert('RGB'); fn = f'p{n:03d}.webp'; im.save(f'{REPO}/tex/cephe/{fn}', quality=72, method=6); a = np.asarray(im.resize((8, 8))).reshape(-1, 3).mean(0)
        J.append([c['lat'], c['lon'], fn, round(GM, 1), round(YM - ZK, 1), 'Panoramax ' + c['id'][:8], c['kim'], 'CC BY-SA 4.0', '#%02x%02x%02x' % tuple(int(v) for v in a), c['pla'], c['plo'], c['yaw']]); A.append(f"{fn}: Panoramax görüntüsü {c['id']} — {c['kim']} — {c['tarih']} — https://api.panoramax.xyz/#focus=pic&pic={c['id']}")
    json.dump(J, open(f'{REPO}/data/cephe_bursa.json', 'w'), ensure_ascii=False, separators=(',', ':')); open(f'{REPO}/tex/cephe/ATIF.txt', 'w', encoding='utf-8').write('\n'.join(A) + '\n'); print('yazıldı', len(ids), 'toplam', len(J))
if sys.argv[1] == 'aday': aday()
else: yaz([int(v) for v in sys.argv[2].split(',')])
