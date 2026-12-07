# Sketchfab (CC-BY) atlı heykel → models/heykel.json (int16 konum, taban y=0, yükseklik metre×1.309; tek renk bronz, oyunda boyanır).
# Ham model depoya girmez. Atıf: models/ATIF_heykel.txt
import trimesh, numpy as np, json, base64, os, fast_simplification
SRC = '/home/user/osm/sf'; OUT = '/home/user/t-rkiye-sokaklar-/models'; K = 1.309
M = [('atli', 'f95079772abb4c59b26124e8bc59ddd5', 4.6, 100000)]  # ad, uid, yükseklik (m), üçgen bütçesi
RES = {}; AT = []
for key, uid, Hm, bud in M:
    sc = trimesh.load(f'{SRC}/{uid}/m.glb'); m = sc.to_geometry() if hasattr(sc, 'to_geometry') else sc
    m = trimesh.Trimesh(m.vertices, m.faces, process=False); m.merge_vertices(merge_tex=True, merge_norm=True); V = np.asarray(m.vertices, np.float64); F = np.asarray(m.faces)
    for _ in range(4):
        if len(F) <= bud * 1.1: break
        V, F = fast_simplification.simplify(V.astype(np.float32), F.astype(np.int32), target_reduction=1 - bud / len(F)); V = V.astype(np.float64)
    mn, mx = V.min(0), V.max(0); s = Hm * K / (mx[1] - mn[1]); V = (V - [(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2]) * s
    RES[key] = {'p': base64.b64encode(np.round(V * 512).astype(np.int16).tobytes()).decode(), 'i': base64.b64encode(F.astype(np.uint16 if len(V) < 65536 else np.uint32).tobytes()).decode(), 'i32': int(len(V) >= 65536), 'h': float(V[:, 1].max()), 'k': 512}
    mt = json.load(open(f'{SRC}/{uid}/meta.json')); AT.append(f'{key}: "{mt["name"]}" — {mt["user"]} — {mt["url"]}')
    print(key, len(F), 'üçgen', len(V), 'köşe', 'ext', (V.max(0) - V.min(0)).round(2))
json.dump(RES, open(f'{OUT}/heykel.json', 'w'), separators=(',', ':'))
open(f'{OUT}/ATIF_heykel.txt', 'w').write('Heykel modeli — Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Değişiklik: sadeleştirildi, tek renge (bronz) çevrildi, ölçeklendi; yumuşak normaller oyunda hesaplanır.\n\n' + '\n'.join(AT) + '\n')
print('KiB', os.path.getsize(f'{OUT}/heykel.json') // 1024)
