"""turkey.osm.pbf -> admin/admin_full.json : il (admin_level=4) ve ilçe (admin_level=6) sınırları.
Çıktı: [{id, ad, seviye, ref, iso, halkalar: [[ [lon,lat],... ] (dış), ...], ic: [[...]] }]  (≈30 m sadeleştirilmiş)
Kaynak: © OpenStreetMap katkıcıları (ODbL)."""
import osmium, json, sys, math
PBF = sys.argv[1] if len(sys.argv) > 1 else 'turkey.osm.pbf'
TOL = 0.0003

def dp(pts, tol):  # Douglas-Peucker (yinelemesiz)
    n = len(pts)
    if n < 5: return pts
    keep = [False] * n; keep[0] = keep[-1] = True; st = [(0, n - 1)]
    while st:
        a, b = st.pop()
        if b <= a + 1: continue
        ax, ay = pts[a]; bx, by = pts[b]; dx, dy = bx - ax, by - ay; l2 = dx * dx + dy * dy
        md, mi = -1, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            if l2 == 0: d = (px - ax) ** 2 + (py - ay) ** 2
            else:
                t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / l2)); d = (px - ax - dx * t) ** 2 + (py - ay - dy * t) ** 2
            if d > md: md, mi = d, i
        if md > tol * tol: keep[mi] = True; st.append((a, mi)); st.append((mi, b))
    return [p for p, k in zip(pts, keep) if k]

def ring(r):
    pts = [(n.lon, n.lat) for n in r if n.location.valid()]
    if len(pts) < 4: return None
    # kapalı halka: iki yarıya bölüp sadeleştir (ilk=son olduğu için)
    h = len(pts) // 2; s = dp(pts[:h + 1], TOL)[:-1] + dp(pts[h:], TOL)
    return [[round(x, 5), round(y, 5)] for x, y in s] if len(s) >= 4 else None

flt = osmium.filter.TagFilter(('boundary', 'administrative'))
out = []; n = 0
fp = osmium.FileProcessor(PBF).with_areas(flt).with_filter(osmium.filter.EntityFilter(osmium.osm.AREA)).with_filter(flt)
for o in fp:
    if not o.is_area() or o.from_way(): continue
    lv = o.tags.get('admin_level')
    if lv not in ('4', '6'): continue
    outer, inner = [], []
    try:
        for r in o.outer_rings():
            q = ring(r)
            if q: outer.append(q)
            for ir in o.inner_rings(r):
                qi = ring(ir)
                if qi: inner.append(qi)
    except Exception as e:
        print('hata', o.orig_id(), e, flush=True); continue
    if not outer: continue
    out.append({'id': o.orig_id(), 'ad': o.tags.get('name', ''), 'seviye': int(lv), 'ref': o.tags.get('ref', ''), 'iso': o.tags.get('ISO3166-2', ''), 'wd': o.tags.get('wikidata', ''), 'halkalar': outer, 'ic': inner})
    n += 1
    if n % 100 == 0: print(n, o.tags.get('name', ''), flush=True)
json.dump(out, open('admin/admin_full.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('BITTI il', sum(1 for a in out if a['seviye'] == 4), 'ilce', sum(1 for a in out if a['seviye'] == 6), flush=True)
