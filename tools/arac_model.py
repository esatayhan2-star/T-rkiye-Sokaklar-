# Sketchfab (CC-BY) araç modellerini oyunun küçük ikili biçimine çevirir: plaka/rozet/iç mekân atılır, ≤8k üçgene indirilir,
# doku yerine köşe rengi kullanılır (depoya ham model ya da doku girmez). Çıktı: models/arac.json (dizin + base64 ikili) + models/ATIF.txt
import trimesh, numpy as np, json, re, sys, os, struct, fast_simplification
SRC = '/home/user/osm/sf'; OUT = '/home/user/t-rkiye-sokaklar-/models'
# kimlik: (uid, oyundaki ad, uzunluk m, bütçe üçgen, ön yön düzeltmesi: 0 otomatik / 1 çevir)
M = [('seda', '39894be8516b4cf7a8cbca7033c2d636', 4.45, 6500, 0), ('sed9', '1968c06ab88f4b74bbddcdf037acfbb9', 4.7, 7000, 0),
     ('hb80', 'fbe2f56fd06f40eaa88388a9c76b6a7c', 3.75, 7000, 0), 
     ('s124', 'fb0a08cf22b34feaa5df2b7bfe8e5bb2', 4.15, 7600, 1), ('stwg', '83192a4d7ccb4aa8ba0928bebcfe83ae', 4.4, 4400, 0),
     ('vank', '794dd0d59d7d4eae9a15a87802546619', 4.3, 7000, 0),
     ('obus', 'd1b260bf1af646d5a1f81921c7eae6f3', 11.4, 8000, 0),
     ('pkup', '813647cb02614fa3bcd6c3401bd69f02', 4.3, 7000, 1)]
DROP = re.compile(r'shadow|ground|plate|badge|interior|steering|seat|bottom|suspens|number|logo|emblem|text|decal|driver|kpp|gas|brush|hand_stop|connect', re.I)
PAINT = re.compile(r'paint|bodymat|bodycolor|^base$', re.I); GLASS = re.compile(r'glass|window|screen', re.I); WHEEL = re.compile(r'wheel|tyre|tire|rim|rubber|disc', re.I)
def conv(key, uid, L, budget, flip, ov=None):
    sc = trimesh.load(f'{SRC}/{uid}/m.glb'); parts = []
    for n in sc.graph.nodes_geometry:
        T, gname = sc.graph[n]; m = sc.geometry[gname].copy(); m.apply_transform(T)
        mat = getattr(m.visual, 'material', None); mn = (getattr(mat, 'name', '') or '')
        tag = n + ' ' + gname + ' ' + mn
        if DROP.search(tag): continue
        tex = getattr(mat, 'baseColorTexture', None); bc = getattr(mat, 'baseColorFactor', None)
        k = 'w' if WHEEL.search(tag) else 'g' if GLASS.search(mn) else 'p' if PAINT.search(mn) else 'c'
        if ov: k = 'p' if re.search(ov['p'], mn) else 'g' if re.search(ov['g'], mn) else 'c'
        V = np.asarray(m.vertices, np.float64); F = np.asarray(m.faces)
        if tex is not None:
            try: col = m.visual.to_color().vertex_colors[:, :3].astype(np.float32)
            except Exception: col = np.full((len(V), 3), 128, np.float32)
            if k == 'p': # dokulu gövde: baskın renge yakın yüzler boya, kalanı (krom, çıta, far) sabit renk
                q = (col // 24).astype(int); key = q[:, 0] * 10000 + q[:, 1] * 100 + q[:, 2]; u, c2 = np.unique(key, return_counts=True); dom = col[key == u[c2.argmax()]].mean(0)
                import colorsys; hd, sd_, vd = colorsys.rgb_to_hsv(*(dom / 255)); hsv = np.array([colorsys.rgb_to_hsv(*(c / 255)) for c in col]); dh = np.abs(hsv[:, 0] - hd); dh = np.minimum(dh, 1 - dh)
                near = ((dh < .09) & (hsv[:, 1] > .22) & (hsv[:, 2] > .12)) if sd_ > .2 else (np.abs(col - dom).max(1) < 46); fp = near[F].any(1)
                parts.append(['c', V, F[~fp], col, mn]); F = F[fp]
        else:
            lin = (np.array(bc[:3], np.float32) / 255) if bc is not None else np.array([.5, .5, .5], np.float32)
            col = np.tile(np.round(255 * lin ** (1 / 2.2)), (len(V), 1)).astype(np.float32)
        parts.append([k, V, F, col, mn])
    # eksenler: Y yukarı; uzun yatay eksen = z
    allv = np.vstack([p[1] for p in parts if p[0] != 'w'] or [p[1] for p in parts]); ext = allv.max(0) - allv.min(0)
    if ext[0] > ext[2]:
        for p in parts: p[1] = p[1][:, [2, 1, 0]] * [-1, 1, 1]
        allv = np.vstack([p[1] for p in parts])
    allv = np.vstack([p[1] for p in parts]); mn_, mx_ = allv.min(0), allv.max(0); s = L / (mx_[2] - mn_[2]); c = [(mn_[0] + mx_[0]) / 2, mn_[1], (mn_[2] + mx_[2]) / 2]
    for p in parts: p[1] = (p[1] - c) * s
    # ön = -z: kırmızı stop lambaları arkada (+z) olmalı
    red = [p[1][:, 2].mean() for p in parts if re.search(r'lightr|brake|tail|stop', p[4], re.I)]
    fl = (np.mean(red) < 0) if red else False
    if fl ^ bool(flip):
        for p in parts: p[1] = p[1] * [-1, 1, -1]
    # sınıfa göre birleştir; tekerlekler dört çeyreğe ayrılır
    groups = {}
    for k, v, f, col, mn in parts:
        if k == 'w':
            cen = v[f].mean(1); q = (cen[:, 0] > 0) * 1 + (cen[:, 2] > 0) * 2
            for qi in range(4):
                ff = f[q == qi]
                if len(ff): groups.setdefault('w%d' % qi, []).append((v, ff, col))
        else: groups.setdefault(k, []).append((v, f, col))
    cnt = {k: sum(len(f) for _, f, _ in g) for k, g in groups.items()}; wt = sum(min(n, 320) for k, n in cnt.items() if k[0] == 'w'); bt = sum(n for k, n in cnt.items() if k[0] != 'w'); out = []
    for k in sorted(groups):
        vs, fs, cs, o = [], [], [], 0
        for v, f, col in groups[k]: vs.append(v); fs.append(f + o); cs.append(col); o += len(v)
        m = trimesh.Trimesh(np.vstack(vs), np.vstack(fs), vertex_colors=np.hstack([np.vstack(cs), np.full((o, 1), 255)]).astype(np.uint8), process=False)
        m.merge_vertices(merge_tex=True, merge_norm=True)
        ratio = min(1, 320 / cnt[k]) if k[0] == 'w' else min(1, (budget - wt) / bt)
        if ratio < .97 and len(m.faces) > 60:
            col0 = m.visual.vertex_colors[:, :3].astype(np.float32); v0 = np.asarray(m.vertices)
            v2, f2 = fast_simplification.simplify(v0.astype(np.float32), np.asarray(m.faces), target_reduction=1 - ratio, agg=4)
            from scipy.spatial import cKDTree
            idx = cKDTree(v0).query(v2)[1]; m = trimesh.Trimesh(v2, f2, vertex_colors=np.hstack([col0[idx], np.full((len(v2), 1), 255)]).astype(np.uint8), process=False)
        col = m.visual.vertex_colors[:, :3].copy(); sm = trimesh.graph.smooth_shade(trimesh.Trimesh(m.vertices, m.faces, process=False), angle=np.radians(38))
        idx2 = None
        from scipy.spatial import cKDTree
        idx2 = cKDTree(np.asarray(m.vertices)).query(np.asarray(sm.vertices))[1]
        V = np.asarray(sm.vertices, np.float32); N = np.asarray(sm.vertex_normals, np.float32); C = col[idx2]; F = np.asarray(sm.faces)
        pos = None
        if k[0] == 'w':
            pos = ((V.min(0) + V.max(0)) / 2); V = V - pos; rr = np.hypot(V[:, 1], V[:, 2]); C = C.copy(); C[rr > .68 * rr.max()] = (24, 24, 26)
        out.append((k[0], V, N, C, F, None if pos is None else [round(float(x), 3) for x in pos]))
    return out
def main():
    blob = bytearray(); idx = {}; atif = ['Araç modelleri — Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Değişiklik: plaka/rozet/iç mekân çıkarıldı, sadeleştirildi, yeniden renklendirildi, adlar kurgusaldır.', '']
    for key, uid, L, budget, flip, *ov in M:
        try: parts = conv(key, uid, L, budget, flip, ov[0] if ov else None)
        except Exception as e: print(key, 'HATA', e); continue
        info = json.load(open(f'{SRC}/{uid}.json')); P = []; nt = 0
        allv = np.vstack([p[1] for p in parts if p[0] == 'p'] + [p[1] + p[5] for p in parts if p[0] == 'w']); ext = allv.max(0) - allv.min(0); ext[1] = allv.max(0)[1]
        for k, V, N, C, F, pos in parts:
            if len(V) > 65535: raise SystemExit('çok köşe')
            while len(blob) % 4: blob.append(0)
            o = len(blob); blob += np.round(V * 1000).astype('<i2').tobytes(); 
            blob += np.round(N * 127).astype('i1').tobytes(); blob += C.astype('u1').tobytes()
            while len(blob) % 2: blob.append(0)
            oi = len(blob); blob += F.astype('<u2').tobytes(); nt += len(F)
            P.append({'k': k, 'o': o, 'n': len(V), 'oi': oi, 'ni': int(F.size), **({'p': pos} if pos else {})})
        idx[key] = {'W': round(float(ext[0]), 2), 'H': round(float(ext[1]), 2), 'L': round(float(ext[2]), 2), 'parts': P}
        atif.append(f"{key}: \"{info['name']}\" — {info['author']} — {info['url']}"); print(key, 'üçgen', nt, 'boyut', np.round(ext, 2), [p[0] for p in parts])
    import base64; json.dump({'m': idx, 'b': base64.b64encode(bytes(blob)).decode()}, open(OUT + '/arac.json', 'w'), separators=(',', ':')); # tek JSON: ikili veri base64 (yayın ortamı .bin sunmuyor) open(OUT + '/ATIF.txt', 'w', encoding='utf-8').write('\n'.join(atif) + '\n'); print(len(blob))
main()
