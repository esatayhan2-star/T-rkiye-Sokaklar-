import osmium, json
class H(osmium.SimpleHandler):
    def __init__(s): super().__init__(); s.out = []
    def way(s, w):
        n = w.tags.get('name', '')
        if 'highway' in w.tags and ('İşcan' in n or 'Iscan' in n or 'İscan' in n):
            try: c = [(x.lat, x.lon) for x in w.nodes]
            except Exception: return
            if 40.1 < c[0][0] < 40.3 and 28.9 < c[0][1] < 29.2: s.out.append([w.id, n, w.tags.get('bridge', ''), w.tags.get('layer', ''), w.tags.get('tunnel', ''), round(c[0][0], 5), round(c[0][1], 5), round(c[-1][0], 5), round(c[-1][1], 5)])
    def node(s, n):
        nm = n.tags.get('name', '')
        if 'Veled' in nm or 'Saray Cami' in nm: s.out.append(['node', nm, n.location.lat, n.location.lon])
    def area(s, a): pass
h = H(); h.apply_file('turkey.osm.pbf', locations=True, idx='flex_mem')
json.dump(h.out, open('wm/hasim.json', 'w'), ensure_ascii=False)
for o in h.out: print(o)
