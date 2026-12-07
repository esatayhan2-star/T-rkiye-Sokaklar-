# Sketchfab (CC-BY) ağaç modellerini oyunun küçük biçimine çevirir: Y yukarı, taban y=0, gövde ekseni ortada, hedef yüksekliğe ölçek;
# katı parçalar köşe rengi (doku örneklenir) + sadeleştirme; yaprak kartları UV'yi korur ve işlenmiş (256 px, yeniden renklendirilmiş) tek bir
# yaprak dokusunu kullanır. Ham model / ham doku depoya girmez. Çıktı: models/agac.json, models/agac_yaprak.png, models/ATIF.txt'ye ek.
import trimesh, numpy as np, json, base64, os, re, fast_simplification
from PIL import Image
SRC = '/home/user/osm/sf'; OUT = '/home/user/t-rkiye-sokaklar-/models'
# oyundaki türlerin prosedürel model boyları (birim) — örnek ölçeği değişmesin diye aynı boya getirilir
H = {'cedar': 9.0, 'plane': 11.0, 'linden': 7.6, 'broad': 8.0, 'cypress': 9.6, 'conifer': 9.6}

def lin2srgb(c): return np.clip(255 * (np.asarray(c, np.float64) / 255) ** (1 / 2.2), 0, 255)

def parts_of(uid, pick):
    sc = trimesh.load(f'{SRC}/{uid}/m.glb'); out = []
    for n in sc.graph.nodes_geometry:
        T, g = sc.graph[n]; m = sc.geometry[g].copy(); m.apply_transform(T); mat = getattr(m.visual, 'material', None); mn = getattr(mat, 'name', '') or ''
        tag = n + ' ' + mn; r = pick(n, mn, m)
        if not r: continue
        out.append((r, m, mat))
    return out

def solid(m, mat, tint=None):
    V = np.asarray(m.vertices, np.float64); F = np.asarray(m.faces)
    tex = getattr(mat, 'baseColorTexture', None)
    if getattr(m.visual, 'kind', None) == 'vertex' or (hasattr(m.visual, 'vertex_attributes') and 'color' in getattr(m.visual, 'vertex_attributes', {})):
        col = np.asarray(m.visual.vertex_colors)[:, :3].astype(np.float64)
    elif tex is not None:
        try: col = m.visual.to_color().vertex_colors[:, :3].astype(np.float64)
        except Exception: col = np.full((len(V), 3), 110.0)
    else:
        bc = getattr(mat, 'baseColorFactor', None); col = np.tile(lin2srgb(bc[:3]) if bc is not None else [110, 110, 110], (len(V), 1)).astype(np.float64)
    if tint is not None: col = col * tint
    return V, F, col

def simplify(V, F, col, target):
    if len(F) <= target: return V, F, col
    V2, F2 = fast_simplification.simplify(V.astype(np.float32), F.astype(np.int32), target_reduction=1 - target / len(F))
    # renk: en yakın eski köşeden
    from scipy.spatial import cKDTree
    _, idx = cKDTree(V).query(V2); return V2.astype(np.float64), F2, col[idx]

def pack(groups, key, budget_solid):
    # groups: [('s', V, F, col) | ('l', V, F, uv, col)]
    allv = np.vstack([g[1] for g in groups]); ymin = allv[:, 1].min(); top = allv[:, 1].max()
    low = allv[allv[:, 1] < ymin + (top - ymin) * .08]; cx, cz = (low[:, 0].mean(), low[:, 2].mean()) if len(low) else (allv[:, 0].mean(), allv[:, 2].mean())
    s = H[key] / (top - ymin); out = {}
    S = [g for g in groups if g[0] == 's']; L = [g for g in groups if g[0] == 'l']
    nS = sum(len(g[2]) for g in S)
    sv, sf, sc_, o = [], [], [], 0
    for g in S:
        V, F, col = simplify(g[1], g[2], g[3], max(12, int(budget_solid * len(g[2]) / max(1, nS))))
        sv.append(V); sf.append(F + o); sc_.append(col); o += len(V)
    def enc(V, F, col, uv=None):
        V = (V - [cx, ymin, cz]) * s; d = {'p': base64.b64encode(np.round(V * 256).astype(np.int16).tobytes()).decode(), 'c': base64.b64encode(np.clip(col, 0, 255).astype(np.uint8).tobytes()).decode(), 'i': base64.b64encode(np.asarray(F).astype(np.uint16).tobytes()).decode()}
        if uv is not None: d['u'] = base64.b64encode(np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16).tobytes()).decode()
        return d, len(F)
    tri = 0
    if S: out['s'], n = enc(np.vstack(sv), np.vstack(sf), np.vstack(sc_)); tri += n
    if L:
        lv, lf, lu, lc, o = [], [], [], [], 0
        for g in L: lv.append(g[1]); lf.append(g[2] + o); lu.append(g[3]); lc.append(g[4]); o += len(g[1])
        out['l'], n = enc(np.vstack(lv), np.vstack(lf), np.vstack(lc), np.vstack(lu)); tri += n
    out['t'] = tri; return out

RES = {}; ATIF = []
def add(key, uid, groups, budget=600):
    m = json.load(open(f'{SRC}/{uid}/meta.json'))
    v = pack(groups, key, budget); RES.setdefault(key, []).append(v)
    a = f'{m["name"]} — {m["user"]} — {m["url"]}'
    if a not in ATIF: ATIF.append(a)
    print(key, len(RES[key]), 'üçgen', v['t'], m['name'])

# afcm: katı stilize ağaçlar (yaprak döken 2, çam 2, servi 2)
AF = 'cfd430981fcb4670bf113ff6f863f664'
for key, pre in [('conifer', 'Pine_Tree_1_'), ('conifer', 'Pine_Tree_2_'), ('cypress', 'Cypress_1_'), ('cypress', 'Cypress_2_')]:
    G = [('s',) + solid(m, mat, [1.0, 1.0, 1.0] if 'Bark' in mat.name or 'Bank' in mat.name else [1.05, 1.15, 1.0]) for _, m, mat in parts_of(AF, lambda n, mn, m: mn.startswith(pre))]
    add(key, AF, G, 500)
# Aroy-Art meşe: yaprak döken
AR = '909de376b61d4a2fb073e195fb719619'; add('broad', AR, [('s',) + solid(m, mat) for _, m, mat in parts_of(AR, lambda n, mn, m: True)], 700)
# nenjo servi (dokulu katı)
NJ = '2c596282c551468ea6c6a129405e6b68'; add('cypress', NJ, [('s',) + solid(m, mat) for _, m, mat in parts_of(NJ, lambda n, mn, m: True)], 600)
# Sereib: 6 ağaç; yaprak kartları (UV korunur), gövdeler bileşenlere ayrılıp en yakın taca atanır
SB = '6fad6d1b2d7e4b2187ea6e6a721606ff'; P = parts_of(SB, lambda n, mn, m: True)
leaves = [(m, mat) for _, m, mat in P if 'leaves' in mat.name]; bark = [(m, mat) for _, m, mat in P if 'bark' in mat.name][0]
def split(m):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    V = np.asarray(m.vertices); F = np.asarray(m.faces); _, inv = np.unique(np.round(V, 4), axis=0, return_inverse=True); inv = inv.ravel(); Fk = inv[F]; n = inv.max() + 1
    e = np.vstack([Fk[:, [0, 1]], Fk[:, [1, 2]]]); nc, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)), directed=False); fl = lab[Fk[:, 0]]
    return [m.submesh([np.where(fl == k)[0]], append=True) for k in range(nc)]
comps = split(bark[0])
# gövdeler: tabana inen (y min < 0.5) bileşenlerin xz merkezi
base = [c for c in comps if c.bounds[0][1] < .6 and c.bounds[1][1] > 2]
TR = []
for c in sorted(base, key=lambda c: -len(c.faces)):
    q = c.vertices[c.vertices[:, 1] < c.bounds[0][1] + .5][:, [0, 2]].mean(0)
    if all(np.hypot(*(q - t)) > 2.5 for t in TR): TR.append(q)
TR = TR[:6]; print('gövde', len(TR), [np.round(t, 1).tolist() for t in TR])
near = lambda xz: int(np.argmin([np.hypot(*(xz - t)) for t in TR]))
barks = [[] for _ in TR]
for c in comps: barks[near(c.bounds.mean(0)[[0, 2]])].append(c)
LV = [[[], [], []] for _ in TR]
for lm, lmat in leaves:
    V = np.asarray(lm.vertices); F = np.asarray(lm.faces); uv = np.asarray(lm.visual.uv, np.float64).copy(); uv[:, 1] = 1 - uv[:, 1]
    fc = V[F].mean(1)[:, [0, 2]]; who = np.array([near(x) for x in fc])
    for t in range(len(TR)):
        ff = F[who == t]
        if not len(ff): continue
        u, inv = np.unique(ff.ravel(), return_inverse=True); LV[t][0].append(V[u]); LV[t][1].append(inv.reshape(-1, 3)); LV[t][2].append(uv[u])
lt = leaves[0][1].baseColorTexture.convert('RGBA').resize((256, 256), Image.LANCZOS); a = np.asarray(lt).astype(np.float64); a[..., :3] *= .82; a[..., 0] *= .9
# v195: atlas 512x256 — sol yarı Sereib yaprağı, sağ yarı sedir iğnesi (Valery.Li); UV'ler u*.5 (+.5) ile yarıya taşınır
CD = '6bf28d5c230a4dbcbc350ab7e4964a89'; CP = parts_of(CD, lambda n, mn, m: True)
ct = [mat for _, m, mat in CP if mat.name == 'CedarOfLebanonNeedles'][0].baseColorTexture.convert('RGBA').resize((256, 256), Image.LANCZOS); b = np.asarray(ct).astype(np.float64); b[..., :3] *= .9
Image.fromarray(np.concatenate([a, b], 1).astype(np.uint8)).save(f'{OUT}/agac_yaprak.png', optimize=True)
for t in range(len(TR)):
    vs, fs, us, o = [], [], [], 0
    for V, F, U in zip(*LV[t]): vs.append(V); fs.append(F + o); us.append(U); o += len(V)
    V = np.vstack(vs); F = np.vstack(fs); U = np.vstack(us)
    # kart azaltma: bağlı bileşen = kart; ~%30 kart kalır (v192: %55), kalanlar merkezleri etrafında 1,2 kat büyür
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    e = np.vstack([F[:, [0, 1]], F[:, [1, 2]]]); nc, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(V), len(V))), directed=False)
    rng = np.random.default_rng(7 + t); keep = rng.random(nc) < .55; V = V.copy()
    for k in np.where(keep)[0]:
        vi = np.where(lab == k)[0]; c = V[vi].mean(0); V[vi] = c + (V[vi] - c) * 1.2
    F = F[keep[lab[F[:, 0]]]]; u, inv = np.unique(F.ravel(), return_inverse=True); V, U, F = V[u], U[u], inv.reshape(-1, 3)
    U = U.copy(); U[:, 0] = np.clip(U[:, 0], 0, 1) * .5
    G = [('l', V, F, U, np.full((len(V), 3), 255.0))]
    if barks[t]: bm = trimesh.util.concatenate(barks[t]); Vb, Fb, Cb = solid(bm, bark[1]); G.append(('s', Vb, Fb, Cb * [.95, .9, .85]))
    add('plane', SB, G, 300)  # v194: Sereib ıhlamur olarak seyrek ve eğri duruyordu; yalnız çınar
# v195: sedir (Lübnan sediri, Valery.Li): iğne kartlarının ~%6'sı kalır, 1,8 kat büyür; dallar sadeleştirilir; 2 varyant (farklı kart seçimi)
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
NL = [(m, mat) for _, m, mat in CP if mat.name == 'CedarOfLebanonNeedles']; BK = [(m, mat) for _, m, mat in CP if mat.name == 'CedarOfLebanonBark'][0]
for vi_ in range(2):
    vs, fs, us, o = [], [], [], 0
    for lm, _ in NL:
        V = np.asarray(lm.vertices, np.float64); F = np.asarray(lm.faces); U = np.asarray(lm.visual.uv, np.float64).copy()
        e = np.vstack([F[:, [0, 1]], F[:, [1, 2]]]); nc, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(V), len(V))), directed=False)
        keep = np.random.default_rng(31 + vi_).random(nc) < .06; V = V.copy()
        for k in np.where(keep)[0]:
            ii = np.where(lab == k)[0]; c = V[ii].mean(0); V[ii] = c + (V[ii] - c) * 1.8
        F = F[keep[lab[F[:, 0]]]]; u, inv = np.unique(F.ravel(), return_inverse=True); vs.append(V[u]); fs.append(inv.reshape(-1, 3) + o); uu = U[u]; uu[:, 0] = .5 + np.clip(uu[:, 0], 0, 1) * .5; us.append(uu); o += len(u)
    V = np.vstack(vs); G = [('l', V, np.vstack(fs), np.vstack(us), np.full((len(V), 3), 235.0))]
    bc = sorted(split(BK[0]), key=lambda c: -float(np.ptp(c.vertices, 0).max())); sel, nf = [], 0
    for c in bc:
        if nf > 9000: break
        sel.append(c); nf += len(c.faces)
    bm = trimesh.util.concatenate(sel); bm.visual = BK[0].visual.__class__(uv=None) if False else bm.visual
    Vb, Fb, Cb = np.asarray(bm.vertices, np.float64), np.asarray(bm.faces), np.tile([92., 74., 58.], (len(bm.vertices), 1)); G.append(('s', Vb, Fb, Cb))
    add('cedar', CD, G, 1400)  # yalnız gövde ve kalın kollar (en uzun bileşenler); düz kahverengi
# Google Poly: çınar ailesinden sycamore (çınar), at kestanesi (yaprak döken); polyone: 8 dokulu katı ağaç
import glob
for key, uid, bud in [('plane', '05a52474ceee4680b608af74dc05ed8d', 650), ('broad', 'd6c243007449450aa778cf057a7ddd8d', 900)]:
    ob = trimesh.load(glob.glob(f'{SRC}/{uid}/src/x/*.[oO][bB][jJ]')[0], force='mesh'); im = np.asarray(Image.open(max(glob.glob(f'{SRC}/{uid}/src/x/unnamed*.png'), key=lambda f: Image.open(f).size[0])).convert('RGB')).astype(np.float64)
    uv = np.asarray(ob.visual.uv); px = np.clip((uv[:, 0] % 1) * (im.shape[1] - 1), 0, im.shape[1] - 1).astype(int); py = np.clip((1 - uv[:, 1] % 1) * (im.shape[0] - 1), 0, im.shape[0] - 1).astype(int)
    add(key, uid, [('s', np.asarray(ob.vertices, np.float64), np.asarray(ob.faces), im[py, px])], bud)
PO = '196525a9936a40c1ba7e74ce5c071d59'
for key, nm in [('plane', 'SM_FreeTree_02'), ('plane', 'SM_FreeTree_04'), ('linden', 'SM_FreeTree_05'), ('linden', 'SM_FreeTree_06'), ('linden', 'SM_FreeTree_07'), ('broad', 'SM_FreeTree_01')]:
    add(key, PO, [('s',) + solid(m, mat) for _, m, mat in parts_of(PO, lambda n, mn, m, nm=nm: n.startswith(nm))], 800)
json.dump(RES, open(f'{OUT}/agac.json', 'w'), separators=(',', ':'))
print('agac.json KiB', os.path.getsize(f'{OUT}/agac.json') // 1024, 'yaprak png KiB', os.path.getsize(f'{OUT}/agac_yaprak.png') // 1024)
open(f'{OUT}/ATIF_agac.txt', 'w').write('Ağaç modelleri — Sketchfab, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Değişiklik: sadeleştirildi, köşe rengine çevrildi, ölçeklendi; yaprak dokusu küçültülüp yeniden renklendirildi.\n\n' + '\n'.join(ATIF) + '\n')
