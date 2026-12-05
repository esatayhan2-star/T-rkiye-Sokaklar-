"""Adım 1: turkey.osm.pbf -> z10 karolarına bölünmüş ara dosyalar (shards/).
Kayıt satırları (TAB ayrımlı):
  R z14x z14y cls name lanes oneway flags  lon,lat;lon,lat...   (yol parçası, z14 karosuna göre kesilmiş)
  B z14x z14y height  coords                                     (bina, ağırlık merkezine göre)
  A z14x z14y kind    coords                                     (su/park/orman alanı)
Koordinatlar 1e-6 derece tamsayı.
"""
import osmium, math, os, sys

PBF = sys.argv[1] if len(sys.argv) > 1 else 'turkey.osm.pbf'
OUT = 'shards3'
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
    if l == 'cemetery' or t.get('amenity') == 'grave_yard':
        return 'c'
    if le in ('park', 'garden', 'pitch', 'golf_course') or l in ('grass', 'recreation_ground', 'meadow', 'village_green'):
        return 'p'
    if n == 'wood' or l == 'forest':
        return 'n' if t.get('leaf_type') == 'needleleaved' else ('m' if t.get('leaf_type') == 'mixed' else 'f')
    if t.get('aeroway') == 'apron':
        return 'r'
    if l in ('farmland', 'orchard', 'vineyard'):
        return 'g'
    return None


SHOP = {'supermarket':1,'convenience':1,'grocery':1,'greengrocer':1,'general':1,'bakery':2,'pastry':2,'confectionery':2,
        'clothes':8,'shoes':8,'boutique':8,'butcher':9,'hairdresser':7,'beauty':7,'barber':7}
AMEN = {'pharmacy':3,'cafe':4,'restaurant':5,'fast_food':5,'bank':6,'atm':6,'fuel':10}
STREET = {'street_lamp':21,'traffic_signals':22,'bus_stop':24,'crossing':25,'stop':26}
BKIND = {'house':1,'detached':1,'semidetached_house':1,'terrace':1,'bungalow':1,'residential':2,'apartments':2,
         'commercial':3,'retail':3,'office':3,'supermarket':3,'industrial':4,'warehouse':4,'factory':4,'hangar':4,
         'mosque':5,'school':6,'university':6,'kindergarten':6,'garage':7,'garages':7,'shed':7,'roof':7,'carport':7,
         'hospital':8,'church':9,'cathedral':9}
LKIND = {'jersey_barrier':1,'guard_rail':2,'wall':3,'retaining_wall':3,'fence':4,'hedge':6}


import re as _re


def under(t):  # yer altı yapıları (metro istasyonu, otopark, inşaat) yerin üstünde çizilmez
    if t.get('location') in ('underground', 'underwater'):
        return True
    try:
        return float(t.get('layer', '0').split(';')[0]) < 0
    except ValueError:
        return False


def bkind(t):
    b = t.get('building')
    if is_cemevi(t):
        return 11
    if t.get('religion') == 'jewish' or b == 'synagogue':
        return 10
    if t.get('religion') == 'christian' and t.get('amenity') == 'place_of_worship':
        return 9
    if t.get('amenity') == 'place_of_worship' and t.get('religion') == 'muslim':
        return 5
    if b in ('roof', 'canopy'):
        return 12  # sundurma: direkler üstünde ince çatı
    if t.get('shop') == 'mall' or b == 'mall':
        return 13  # AVM
    if b in ('train_station', 'transportation') or t.get('aerialway') == 'station' or t.get('amenity') == 'bus_station' or t.get('railway') == 'station' or t.get('public_transport') == 'station':
        return 14  # gar, otogar, teleferik istasyonu
    if t.get('historic') == 'tomb' or b in ('tomb', 'mausoleum') or t.get('tomb') in ('türbe', 'mausoleum', 'turbe'):
        return 15  # türbe
    return BKIND.get(b, 0)


def is_clock_tower(t):
    nm = (t.get('name') or '').lower()
    return (t.get('man_made') == 'tower' and (t.get('tower:type') == 'clock' or 'saat kulesi' in nm)) or t.get('building') == 'clock_tower' or (t.get('amenity') == 'clock' and t.get('support') == 'tower')
def is_cemevi(t):
    n = ' '.join(t.get(k, '') for k in ('name', 'name:tr', 'alt_name'))
    return bool(_re.search(r'cem\s*-?\s*ev', n, _re.I)) or t.get('denomination', '').lower() in ('alevi', 'alevism', 'alevite', 'bektashi', 'bektaşi', 'alevi_bektashi') or t.get('building') == 'cemevi' or t.get('amenity') == 'cemevi'

ROOF = {'flat': 0, 'dome': 1, 'onion': 2, 'cone': 3, 'pyramidal': 3, 'conical': 3, 'gabled': 4, 'hipped': 4, 'round': 1, 'half-dome': 5}


def num(v):
    try:
        return float(str(v).replace('m', '').replace(',', '.').strip())
    except (ValueError, TypeError):
        return None


def part_line(t, pts):  # 3D bina parçası: alt yükseklik, üst yükseklik, çatı tipi, çatı yüksekliği, renk
    h = num(t.get('height'))
    lv = num(t.get('building:levels'))
    if h is None and lv is not None:
        h = lv * 3.2
    mh = num(t.get('min_height'))
    if mh is None:
        ml = num(t.get('building:min_level'))
        mh = ml * 3.2 if ml is not None else 0
    rs = ROOF.get(t.get('roof:shape'), 0)
    if t.get('building') == 'minaret' or t.get('building:part') == 'minaret' or t.get('man_made') == 'minaret':
        rs = 3 if rs == 0 else rs
        h = h or 30
    if h is None:
        return None
    rh = num(t.get('roof:height')) or 0
    col = (t.get('building:colour') or t.get('colour') or '').replace('\t', '')
    rcol = (t.get('roof:colour') or '').replace('\t', '')
    cx = sum(p[0] for p in pts) / len(pts) / 1e6
    cy = sum(p[1] for p in pts) / len(pts) / 1e6
    tx, ty = tile(cx, cy, 14)
    return tx, ty, f"Q\t{tx}\t{ty}\t{round(mh,1)}\t{round(h,1)}\t{rs}\t{round(rh,1)}\t{col}\t{rcol}\t{';'.join(f'{a},{b}' for a, b in pts)}\n"


def pcat(t):
    if t.get('natural') == 'tree':
        tx = ' '.join(t.get(k, '') for k in ('genus', 'species', 'taxon', 'species:tr', 'taxon:tr', 'name', 'leaf_type')).lower()
        if any(w in tx for w in ('palm', 'phoenix', 'washingtonia', 'trachycarpus', 'chamaerops', 'hurma')):
            return 40
        if any(w in tx for w in ('cupressus', 'servi', 'selvi', 'thuja', 'mazı')):
            return 42
        if 'needleleaved' in tx or any(w in tx for w in ('pinus', 'cedrus', 'abies', 'picea', 'çam', 'sedir', 'göknar', 'ladin', 'juniperus', 'ardıç')):
            return 39
        return 20
    if t.get('amenity') == 'atm':
        return 41
    if is_cemevi(t):
        return 47
    if t.get('amenity') == 'place_of_worship' and t.get('religion') == 'muslim':
        return 12
    if t.get('amenity') == 'place_of_worship' and t.get('religion') == 'christian':
        return 45
    if t.get('amenity') == 'place_of_worship' and t.get('religion') == 'jewish':
        return 46
    if t.get('man_made') == 'minaret' or t.get('building') == 'minaret':
        return 13
    if is_clock_tower(t):
        return 48
    a = t.get('amenity')
    if a in AMEN:
        return AMEN[a]
    sh = t.get('shop')
    if sh:
        return SHOP.get(sh, 11)
    if t.get('railway') == 'subway_entrance' or (t.get('railway') == 'entrance' and t.get('subway') == 'yes'):
        return 43
    if t.get('railway') in ('station', 'halt', 'tram_stop') or (t.get('public_transport') == 'station' and t.get('railway')):
        return 44
    if t.get('public_transport') == 'platform' and t.get('bus') == 'yes' and t.get('highway') != 'bus_stop':
        return 24
    hw = t.get('highway')
    if hw in STREET:
        return STREET[hw]
    if t.get('barrier') == 'bollard':
        return 23
    if t.get('advertising') in ('billboard', 'column', 'board', 'poster_box'):
        return 27
    if t.get('historic') in ('monument', 'memorial') or t.get('tourism') == 'artwork':
        txt = ' '.join(t.get(k, '') for k in ('name', 'description', 'inscription', 'subject', 'artwork_subject')).lower()
        m = t.get('memorial') or t.get('artwork_type') or ''
        if 'atlı' in txt or 'equestrian' in txt or 'equestrian' in m:
            return 36
        if m == 'bust' or 'büst' in txt:
            return 34
        if m in ('obelisk', 'column') or 'anıt' in txt and t.get('historic') == 'monument' and m not in ('statue',):
            return 35
        if m in ('plaque', 'stone', 'stele', 'stolperstein', 'blue_plaque'):
            return 37
        if m == 'statue' or 'heykel' in txt or 'statue' in m:
            return 28
        return 38
    if t.get('historic') == 'memorial':
        return 37
    if a == 'fountain' or a == 'drinking_water':
        return 29
    if a == 'bench' or t.get('leisure') == 'picnic_table':
        return 30
    if a == 'waste_basket' or a == 'recycling':
        return 31
    if t.get('traffic_sign') or hw == 'give_way':
        return 32
    if t.get('emergency') == 'fire_hydrant':
        return 33
    if t.get('public_transport') == 'platform' and t.get('bus') == 'yes':
        return 24
    return 0


class H(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.n = [0, 0, 0, 0, 0]

    def node(self, nd):
        t = nd.tags
        if not t:
            return
        c = pcat(t)
        if not c:
            return
        lon, lat = nd.location.lon, nd.location.lat
        tx, ty = tile(lon, lat, 14)
        nm = clean(t.get('name') or t.get('subject') or '') if c in (12, 28, 34, 35, 36, 38, 44, 45, 46, 48) else ''
        out(tx, ty, f"P\t{tx}\t{ty}\t{c}\t{int(round(lon*1e6))},{int(round(lat*1e6))}\t{nm}\n")
        self.n[3] += 1

    def area(self, a):  # çok parçalı alanlar (relation): Karacaahmet gibi büyük mezarlıklar, parklar, ormanlar, büyük binalar
        if a.from_way():
            return
        t = a.tags
        k = area_kind(t)
        isb = 'building' in t
        if 'building:part' in t:
            for ring in a.outer_rings():
                pts = [(int(round(n.lon * 1e6)), int(round(n.lat * 1e6))) for n in ring][:-1]
                if len(pts) >= 3:
                    ql = part_line(t, pts)
                    if ql:
                        out(ql[0], ql[1], ql[2])
            return
        if not k and not isb:
            return
        if isb and under(t):
            return
        try:
            for ring in a.outer_rings():
                pts = [(int(round(n.lon * 1e6)), int(round(n.lat * 1e6))) for n in ring]
                if len(pts) < 4:
                    continue
                pts = pts[:-1]
                xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
                cx = sum(xs) / len(xs) / 1e6; cy = sum(ys) / len(ys) / 1e6
                tx, ty = tile(cx, cy, 14)
                if isb:
                    bk = bkind(t)
                    if bk == 11:
                        out(tx, ty, f"P\t{tx}\t{ty}\t47\t{int(round(cx*1e6))},{int(round(cy*1e6))}\t{clean(t.get('name'))}\n")
                    elif bk == 5:
                        out(tx, ty, f"P\t{tx}\t{ty}\t12\t{int(round(cx*1e6))},{int(round(cy*1e6))}\t{clean(t.get('name'))}\n")
                    holes = []
                    for inner in a.inner_rings(ring):
                        ip = [(int(round(n.lon * 1e6)), int(round(n.lat * 1e6))) for n in inner][:-1]
                        if len(ip) >= 3:
                            holes.append(';'.join(f'{x},{y}' for x, y in ip))
                    h = ''
                    try:
                        if t.get('height'):
                            h = str(round(float(t.get('height').replace('m', '').strip()), 1))
                        elif t.get('building:levels'):
                            h = str(round(float(t.get('building:levels')) * 3.2, 1))
                    except ValueError:
                        pass
                    out(tx, ty, f"B\t{tx}\t{ty}\t{h}\t{bk}\t{';'.join(f'{x},{y}' for x, y in pts)}\t{'|'.join(holes)}\n")
                else:
                    if max(xs) - min(xs) > 60000 or max(ys) - min(ys) > 45000:
                        continue
                    if len(pts) > 1500:
                        pts = pts[::len(pts) // 1500 + 1]
                    out(tx, ty, f"A\t{tx}\t{ty}\t{k}\t{';'.join(f'{a},{b}' for a, b in pts)}\n")
                self.n[2] += 1
        except Exception:
            return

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
            elif ('building:part' in t or t.get('man_made') == 'minaret') and w.is_closed() and len(w.nodes) >= 4:
                pts = [(int(round(n.lon * 1e6)), int(round(n.lat * 1e6))) for n in w.nodes][:-1]
                ql = part_line(t, pts)
                if ql:
                    out(ql[0], ql[1], ql[2])
            elif 'building' in t and w.is_closed() and len(w.nodes) >= 4 and under(t):
                c = pcat(t)
                if c and c not in (20, 39, 40, 42):
                    pts = [(int(round(n.lon * 1e6)), int(round(n.lat * 1e6))) for n in w.nodes][:-1]
                    cx = sum(p[0] for p in pts) / len(pts) / 1e6; cy = sum(p[1] for p in pts) / len(pts) / 1e6
                    tx, ty = tile(cx, cy, 14)
                    out(tx, ty, f"P\t{tx}\t{ty}\t{c}\t{int(round(cx*1e6))},{int(round(cy*1e6))}\t\n")
            elif 'building' in t and w.is_closed() and len(w.nodes) >= 4 and w.id not in MPOUT:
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
                bk = bkind(t)
                if t.get('roof:shape') in ROOF and ROOF[t.get('roof:shape')] in (1, 2, 3, 5):
                    ql = part_line(t, pts[:-1])
                    if ql:
                        out(ql[0], ql[1], ql[2])
                lv = t.get('building:levels', '')
                c = pcat(t)
                if c and c not in (20, 39, 40, 42):
                    nm = clean(t.get('name')) if c in (12, 45, 46, 48) else ''
                    out(tx, ty, f"P\t{tx}\t{ty}\t{c}\t{int(round(cx*1e6))},{int(round(cy*1e6))}\t{nm}\n")
                out(tx, ty, f"B\t{tx}\t{ty}\t{h}\t{bk}\t{';'.join(f'{a},{b}' for a, b in pts[:-1])}\n")
                self.n[1] += 1
            elif (t.get('railway') in ('rail', 'subway', 'light_rail', 'tram', 'narrow_gauge', 'monorail') or t.get('aeroway') in ('runway', 'taxiway')) and len(w.nodes) >= 2 and not w.is_closed():
                rw, aw = t.get('railway'), t.get('aeroway')
                tun = t.get('tunnel') not in (None, 'no') or t.get('location') == 'underground' or t.get('layer', '0').startswith('-')
                if aw:
                    k = 11 if aw == 'runway' else 12
                elif tun:
                    k = 13 if rw in ('subway', 'light_rail', 'rail') else 0
                else:
                    k = {'rail': 7, 'narrow_gauge': 7, 'subway': 8, 'monorail': 8, 'light_rail': 9, 'tram': 10}[rw]
                if not k:
                    return
                if t.get('bridge') not in (None, 'no') and k != 13:
                    k += 20
                pts = [(int(round(n.lon * 1e6)), int(round(n.lat * 1e6))) for n in w.nodes]
                for i in range(0, len(pts) - 1, 30):
                    seg = pts[i:i + 31]
                    tx, ty = tile(seg[0][0] / 1e6, seg[0][1] / 1e6, 14)
                    out(tx, ty, f"L\t{tx}\t{ty}\t{k}\t{';'.join(f'{a},{b}' for a, b in seg)}\n")
                self.n[4] += 1
            elif t.get('railway') == 'platform' and len(w.nodes) >= 2:
                if under(t) or t.get('tunnel') not in (None, 'no'):
                    return
                cov = t.get('covered') in ('yes', 'partial') or t.get('shelter') == 'yes'
                pts = [(int(round(n.lon * 1e6)), int(round(n.lat * 1e6))) for n in w.nodes]
                if w.is_closed() and len(pts) >= 4:
                    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
                    tx, ty = tile(sum(xs) / len(xs) / 1e6, sum(ys) / len(ys) / 1e6, 14)
                    out(tx, ty, f"A\t{tx}\t{ty}\t{'Q' if cov else 'q'}\t{';'.join(f'{a},{b}' for a, b in pts[:-1])}\n")
                else:
                    for i in range(0, len(pts) - 1, 30):
                        seg = pts[i:i + 31]
                        tx, ty = tile(seg[0][0] / 1e6, seg[0][1] / 1e6, 14)
                        out(tx, ty, f"L\t{tx}\t{ty}\t{15 if cov else 14}\t{';'.join(f'{a},{b}' for a, b in seg)}\n")
                self.n[4] += 1
            elif t.get('aerialway') in ('cable_car', 'gondola', 'mixed_lift', 'chair_lift') and len(w.nodes) >= 2:
                k = 17 if t.get('aerialway') == 'chair_lift' else 16
                pts = [(int(round(n.lon * 1e6)), int(round(n.lat * 1e6))) for n in w.nodes]
                for i in range(0, len(pts) - 1, 30):
                    seg = pts[i:i + 31]
                    tx, ty = tile(seg[0][0] / 1e6, seg[0][1] / 1e6, 14)
                    out(tx, ty, f"L\t{tx}\t{ty}\t{k}\t{';'.join(f'{a},{b}' for a, b in seg)}\n")
                self.n[4] += 1
            elif (t.get('barrier') in LKIND or t.get('natural') == 'tree_row') and len(w.nodes) >= 2:
                k = 5 if t.get('natural') == 'tree_row' else LKIND[t.get('barrier')]
                pts = [(int(round(n.lon * 1e6)), int(round(n.lat * 1e6))) for n in w.nodes]
                for i in range(0, len(pts) - 1, 30):
                    seg = pts[i:i + 31]
                    tx, ty = tile(seg[0][0] / 1e6, seg[0][1] / 1e6, 14)
                    out(tx, ty, f"L\t{tx}\t{ty}\t{k}\t{';'.join(f'{a},{b}' for a, b in seg)}\n")
                self.n[4] += 1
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


# çok parçalı (avlulu) binaların dış halkası olan yollar ayrıca çizilmez: avluyu örterler
MPOUT = set()
for r in osmium.FileProcessor(PBF, osmium.osm.RELATION):
    if r.tags.get('type') == 'multipolygon' and 'building' in r.tags:
        for m in r.members:
            if m.type == 'w' and m.role == 'outer':
                MPOUT.add(m.ref)
print('avlulu bina dış halkası', len(MPOUT), flush=True)
h = H()
h.apply_file(PBF, locations=True, idx='flex_mem')
for f in files.values():
    f.close()
print('BİTTİ', h.n)
