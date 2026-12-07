# Sketchfab (CC-BY) "Date Palm Tree" (neutralize) → models/palmiye.json: gövde ve yaprak ayrı parçalar (köşe dizisi, int16/1024, taban y=0, boy 1 birim; oyunda 3–5 m'ye ölçeklenir).
# Ham model depoya girmez. Atıf: models/ATIF_palmiye.txt
import trimesh, numpy as np, json, base64
SRC = '/home/user/osm/sf'; UID = '610b8f36efde491aafa4544ef8c5dcfc'; OUT = '/home/user/t-rkiye-sokaklar-/models'
sc = trimesh.load(f'{SRC}/{UID}/m.glb'); parts = {'g': [], 'y': []}
for n in sc.graph.nodes_geometry:
    T, gk = sc.graph[n]; m = sc.geometry[gk].copy(); m.apply_transform(T); bc = getattr(m.visual.material, 'baseColorFactor', None)
    V = np.asarray(m.vertices); F = np.asarray(m.faces); mn0, mx0 = V.min(0), V.max(0); hh = mx0[1] - mn0[1]; ax0 = (mn0 + mx0) / 2; C = V[F].mean(1)
    tr = (np.hypot(C[:, 0] - ax0[0], C[:, 2] - ax0[2]) < .07 * hh) & (C[:, 1] < mn0[1] + .8 * hh)  # gövde: eksene yakın, tepe altı
    parts['g'].append(V[F[tr]].reshape(-1, 3)); parts['y'].append(V[F[~tr]].reshape(-1, 3)); print(gk, 'gövde', tr.sum(), 'yaprak', (~tr).sum())
A = np.vstack([np.vstack(v) for v in parts.values() if v]); mn, mx = A.min(0), A.max(0); h = mx[1] - mn[1]; c0 = [(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2]
R = {k: base64.b64encode(np.round((np.vstack(v) - c0) / h * 1024).astype(np.int16).tobytes()).decode() for k, v in parts.items() if v}
json.dump(R, open(f'{OUT}/palmiye.json', 'w'), separators=(',', ':')); mt = json.load(open(f'{SRC}/{UID}/meta.json'))
open(f'{OUT}/ATIF_palmiye.txt', 'w').write(f'Palmiye modeli — Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Değişiklik: parçalara ayrıldı, ölçeklendi, oyunda renklendirildi.\n\npalmiye: "{mt["name"]}" — {mt["user"]} — {mt["url"]}\n')
print({k: len(v) for k, v in R.items()})
