"""Adım 1: turkey.osm.pbf -> z10 karolarına bölünmüş ara dosyalar (shards/).
Kayıt satırları (TAB ayrımlı):
  R z14x z14y cls name lanes oneway flags  lon,lat;lon,lat...   (yol parçası, z14 karosuna göre kesilmiş)
  B z14x z14y height  coords                                     (bina, ağırlık merkezine göre)
  A z14x z14y kind    coords                                     (su/park/orman alanı)
Koordinatlar 1e-6 derece tamsayı.
"""
import osmium, math, os, sys

PBF = sys.argv[1] if len(sys.argv) > 1 else 'turkey.osm.pbf'
OUT = 'shards'
os.makedirs(OUT, exist_ok=True)

ROAD = {'motorway': 1, 'trunk': 2, 'primary': 3, 'secondary': 4, 'tertiary': 5,
        'unclassified': 6, 'residential': 7, 'living_street': 8, 'service': 9,
        'motorway_link': 11, 'trunk_link': 12, 'primary_link': 13, 'secondary_link': 14, 'tertiary_link': 15}
SKIP_SERVICE = {'parking_aisle', 'driveway', 'drive-through'}


def tile(lon, lat, z):
    n = 1 << z
    s = math.sin(math.radians(max(-85, min(85, lat))))
    return int((lon + 180) / 360 * n), int((0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n)


files = {}


def out(z14x, z14y, line):
    k = (z14x >> 4, z14y >> 4)
    f = files.get(k)
    if f is None:
        if len(files) > 900:
            for ff in files.values():
                ff.close()
            files.clear()
        f = files[k] = open(f'{OUT}/{k[0]}_{k[1]}.txt', 'a', encoding='utf-8')
    f.write(line)


def clean(s):
    return (s or '').replace('\t', ' ').replace('\n', ' ')


def area_kind(t):
    n, l, le = t.get('natural'), t.get('landuse'), t.get('leisure')
    if n == 'water' or l in ('reservoir', 'basin') or t.get('waterway') == 'riverbank':
        return 'w'
    if le in ('park', 'garden', 'pitch', 'golf_course') or l in ('grass', 'recreation_ground', 'cemetery', 'meadow', 'village_green'):
        return 'p'
    if n == 'wood' or l == 'forest':
        return 'f'
    if l in ('farmland', 'orchard', 'vineyard'):
        return 'g'
    return None


class H(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.n = [0, 0, 0]

    def way(self, w):
        t = w.tags
        hw = t.get('highway')
        try:
            if hw in ROAD:
                if hw == 'service' and t.get('service') in SKIP_SERVICE:
                    return
                if t.get('area') == 'yes':
                    return
                pts = [(int(round(n.lon * 1e6)), int(round(n.lat * 1e6))) for n in w.nodes]
                if len(pts) < 2:
                    return
                flags = (1 if t.get('bridge') not in (None, 'no') else 0) | (2 if t.get('tunnel') not in (None, 'no') else 0) | (4 if t.get('junction') == 'roundabout' else 0)
                ow = t.get('oneway')
                ow = 1 if ow in ('yes', '1', 'true') or t.get('junction') == 'roundabout' or hw.startswith('motorway') else (-1 if ow == '-1' else 0)
                name = clean(t.get('name') or t.get('ref'))
                lanes = t.get('lanes', '')
                lanes = lanes if lanes.isdigit() else ''
                head = f"{ROAD[hw]}\t{name}\t{lanes}\t{ow}\t{flags}\t"
                # z14 karolarına göre kes
                run = [pts[0]]
                cur = tile(pts[0][0] / 1e6, pts[0][1] / 1e6, 14)
                for p in pts[1:]:
                    run.append(p)
                    tp = tile(p[0] / 1e6, p[1] / 1e6, 14)
                    if tp != cur:
                        out(cur[0], cur[1], f"R\t{cur[0]}\t{cur[1]}\t{head}{';'.join(f'{a},{b}' for a, b in run)}\n")
                        run = [run[-2], p]
                        cur = tp
                if len(run) >= 2:
                    out(cur[0], cur[1], f"R\t{cur[0]}\t{cur[1]}\t{head}{';'.join(f'{a},{b}' for a, b in run)}\n")
                self.n[0] += 1
            elif 'building' in t and w.is_closed() and len(w.nodes) >= 4:
                pts = [(int(round(n.lon * 1e6)), int(round(n.lat * 1e6))) for n in w.nodes]
                h = ''
                try:
                    if t.get('height'):
                        h = str(round(float(t.get('height').replace('m', '').strip()), 1))
                    elif t.get('building:levels'):
                        h = str(round(float(t.get('building:levels')) * 3.2, 1))
                except ValueError:
                    pass
                cx = sum(p[0] for p in pts[:-1]) / (len(pts) - 1) / 1e6
                cy = sum(p[1] for p in pts[:-1]) / (len(pts) - 1) / 1e6
                tx, ty = tile(cx, cy, 14)
                out(tx, ty, f"B\t{tx}\t{ty}\t{h}\t{';'.join(f'{a},{b}' for a, b in pts[:-1])}\n")
                self.n[1] += 1
            elif w.is_closed() and len(w.nodes) >= 4:
                k = area_kind(t)
                if not k:
                    return
                pts = [(int(round(n.lon * 1e6)), int(round(n.lat * 1e6))) for n in w.nodes]
                xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
                if max(xs) - min(xs) > 40000 or max(ys) - min(ys) > 30000:  # çok büyük alanları atla
                    return
                tx, ty = tile(sum(xs) / len(xs) / 1e6, sum(ys) / len(ys) / 1e6, 14)
                out(tx, ty, f"A\t{tx}\t{ty}\t{k}\t{';'.join(f'{a},{b}' for a, b in pts[:-1])}\n")
                self.n[2] += 1
        except osmium.InvalidLocationError:
            return
        if sum(self.n) % 500000 == 0:
            print('yol/bina/alan', self.n, flush=True)


h = H()
h.apply_file(PBF, locations=True, idx='flex_mem')
for f in files.values():
    f.close()
print('BİTTİ', h.n)
