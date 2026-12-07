# Sketchfab (CC-BY) ortam hayvanları: kedi, köpek, güvercin, martı → models/hayvan.json (köşe rengi, int16 konum, taban y=0, boy metre×1.309,
# uzun yatay eksen z, ön -z). Ham model depoya girmez. Atıf: models/ATIF_hayvan.txt
import trimesh, numpy as np, json, base64, os, fast_simplification
SRC = '/home/user/osm/sf'; OUT = '/home/user/t-rkiye-sokaklar-/models'; K = 1.309
# ad, uid, boy (m, uzun eksen), bütçe, tek renk (örnek rengiyle boyanır), ön düzeltme (1: 180°)
M = [('kedi', '1e7143dfafd04ff4891efcb06949a0b4', .46, 700, 1, 0), ('kopek', '1c8c763518ab4751bfcddf0b6a34011a', .85, 900, 0, 0),
     ('guvercin', '1707cf074a7e45fbbf621a886b4fb74e', .32, 346, 0, 0), ('marti', '7f16c26621d4475a8ae4e2603286a3e1', 1.25, 700, 0, 0)]
def lin2srgb(c): return np.clip(255 * (np.asarray(c, np.float64) / 255) ** (1 / 2.2), 0, 255)
RES = {}; AT = []
for key, uid, L, bud, mono, flip in M:
    sc = trimesh.load(f'{SRC}/{uid}/m.glb'); VV, FF, CC, o = [], [], [], 0
    for n in sc.graph.nodes_geometry:
        T, g = sc.graph[n]; m = sc.geometry[g].copy(); m.apply_transform(T); mat = getattr(m.visual, 'material', None)
        V = np.asarray(m.vertices, np.float64); F = np.asarray(m.faces)
        if mono: col = np.full((len(V), 3), 235.0)
        elif getattr(mat, 'baseColorTexture', None) is not None:
            try: col = m.visual.to_color().vertex_colors[:, :3].astype(np.float64)
            except Exception: col = np.full((len(V), 3), 150.0)
        else:
            bc = getattr(mat, 'baseColorFactor', None); col = np.tile(lin2srgb(bc[:3]) if bc is not None else [150, 150, 150], (len(V), 1))
        VV.append(V); FF.append(F + o); CC.append(col); o += len(V)
    V = np.vstack(VV); F = np.vstack(FF); C = np.vstack(CC)
    if len(F) > bud:
        V2, F2 = fast_simplification.simplify(V.astype(np.float32), F.astype(np.int32), target_reduction=1 - bud / len(F))
        from scipy.spatial import cKDTree; _, idx = cKDTree(V).query(V2); V, F, C = V2.astype(np.float64), F2, C[idx]
    ext = V.max(0) - V.min(0)
    if ext[0] > ext[2]: V = V[:, [2, 1, 0]] * [-1, 1, 1]; ext = V.max(0) - V.min(0)
    if flip: V = V * [-1, 1, -1]
    mn, mx = V.min(0), V.max(0); s = L * K / (mx[2] - mn[2]); V = (V - [(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2]) * s
    RES[key] = {'p': base64.b64encode(np.round(V * 1024).astype(np.int16).tobytes()).decode(), 'c': base64.b64encode(np.clip(C, 0, 255).astype(np.uint8).tobytes()).decode(),
                'i': base64.b64encode(F.astype(np.uint16).tobytes()).decode(), 'mono': mono, 'h': float(V[:, 1].max())}
    mt = json.load(open(f'{SRC}/{uid}/meta.json')); AT.append(f'{key}: "{mt["name"]}" — {mt["user"]} — {mt["url"]}')
    print(key, len(F), 'üçgen', 'boy', round(float(V[:, 1].max()), 2), 'uzunluk', round(float(V[:, 2].max() - V[:, 2].min()), 2))
json.dump(RES, open(f'{OUT}/hayvan.json', 'w'), separators=(',', ':'))
open(f'{OUT}/ATIF_hayvan.txt', 'w').write('Hayvan modelleri — Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Değişiklik: sadeleştirildi, köşe rengine çevrildi, ölçeklendi.\n\n' + '\n'.join(AT) + '\n')
print('KiB', os.path.getsize(f'{OUT}/hayvan.json') // 1024)
