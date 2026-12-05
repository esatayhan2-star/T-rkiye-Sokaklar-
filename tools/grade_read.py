"""turkey.osm.pbf -> grade/ways.npz : bütün yollar (+ raylar) düğüm kimlikleri, koordinatlar ve köprü/tünel/katman etiketleriyle.
Yükseklik çözücüsünün (grade_solve.py) girdisi."""
import osmium, numpy as np, sys, time
PBF = sys.argv[1] if len(sys.argv) > 1 else 'turkey.osm.pbf'
ROAD = {'motorway': 1, 'trunk': 2, 'primary': 3, 'secondary': 4, 'tertiary': 5, 'unclassified': 6, 'residential': 7, 'living_street': 8, 'service': 9,
        'motorway_link': 11, 'trunk_link': 12, 'primary_link': 13, 'secondary_link': 14, 'tertiary_link': 15}
SKIP_SERVICE = {'parking_aisle', 'driveway', 'drive-through'}
RAIL = {'rail': 21, 'light_rail': 22, 'subway': 23, 'tram': 24, 'narrow_gauge': 21, 'funicular': 25}
wid, wcls, wflag, wlayer, wlanes, wstart = [], [], [], [], [], []
nid, nlon, nlat = [], [], []
t0 = time.time(); n = 0
fp = osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('highway', 'railway'))
for o in fp:
    if not o.is_way(): continue
    t = o.tags; hw = t.get('highway'); rw = t.get('railway')
    if hw in ROAD:
        if hw == 'service' and t.get('service') in SKIP_SERVICE: continue
        if t.get('area') == 'yes': continue
        c = ROAD[hw]
    elif rw in RAIL: c = RAIL[rw]
    else: continue
    br = t.get('bridge'); tu = t.get('tunnel')
    f = 0
    if br not in (None, 'no'): f |= 1
    if tu not in (None, 'no'): f |= 2 if tu != 'building_passage' else 16
    if t.get('junction') == 'roundabout': f |= 4
    if t.get('covered') in ('yes', 'arcade', 'colonnade'): f |= 16
    if t.get('cutting') not in (None, 'no'): f |= 32
    if t.get('embankment') not in (None, 'no'): f |= 64
    if t.get('ford') not in (None, 'no'): f |= 128
    ow = t.get('oneway')
    if ow in ('yes', '1', 'true') or t.get('junction') == 'roundabout' or (hw or '').startswith('motorway'): f |= 256
    try: ly = int(float(t.get('layer', '0').split(';')[0]))
    except Exception: ly = 0
    ln = t.get('lanes', ''); ln = int(ln) if ln.isdigit() else 0
    k = 0; st = len(nid)
    for nd in o.nodes:
        if not nd.location.valid(): continue
        nid.append(nd.ref); nlon.append(nd.lon); nlat.append(nd.lat); k += 1
    if k < 2:
        del nid[st:], nlon[st:], nlat[st:]; continue
    wid.append(o.id); wcls.append(c); wflag.append(f); wlayer.append(ly); wlanes.append(ln); wstart.append(st)
    n += 1
    if n % 200000 == 0: print(n, len(nid), round(time.time() - t0), flush=True)
wstart.append(len(nid))
np.savez('grade/ways.npz', wid=np.array(wid, np.int64), wcls=np.array(wcls, np.int8), wflag=np.array(wflag, np.int16), wlayer=np.array(wlayer, np.int8), wlanes=np.array(wlanes, np.int8),
         wstart=np.array(wstart, np.int64), nid=np.array(nid, np.int64), nlon=np.array(nlon, np.float64), nlat=np.array(nlat, np.float64))
print('BITTI yol', len(wid), 'dugum', len(nid), round(time.time() - t0), flush=True)
