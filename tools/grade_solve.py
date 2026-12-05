"""grade/ways.npz + elev/*.json -> grade/prof.npz : yolların boyuna yükseklik profili (köprü, viyadük, üst/alt geçit, tünel, rampalar).

Yöntem
  1. Köprü/tünel (ve katmanı 0 olmayan) yollar "zincir"lere toplanır (uç uca bağlı köprü parçaları tek yapı sayılır).
  2. Zincirin taban profili: uçlardaki arazi yükseklikleri arasında doğrusal (dallanan yapılarda harmonik) — vadiyi düz geçer, dağın içinden düz geçer.
  3. Düğüm paylaşmadan kesişen yollar bulunur (üstten/alttan geçiş). Üstteki ile alttaki arasında açıklık (yol 5,7 m; ray 6,7 m)
     kalana dek köprü zinciri yukarı, tünel zinciri aşağı itilir.
  4. Zincire bağlanan sıradan yollara rampa verilir (yol %5,5, ray %2,5 eğim; uçları yumuşatılır). Rampa başka bir zincirin ucuna
     ulaşırsa o zincirin ucu da onunla birlikte kalkar.
  5. 3-4 yakınsayana dek yinelenir.
Çıktı: yol başına (konum = düğüm sırası + kesir, değer). Zincir üyeleri "mutlak" (deniz seviyesinden metre), diğerleri "göreli" (araziye göre fark).
Kullanım: python3 grade_solve.py [lat0 lat1 lon0 lon1 [çıktı]]"""
import numpy as np, math, json, os, sys, time
from scipy import sparse
from scipy.sparse import csgraph
from scipy.sparse.linalg import splu

t0 = time.time()
def log(*a): print(f'[{time.time() - t0:6.1f}]', *a, flush=True)

BBOX = tuple(map(float, sys.argv[1:5])) if len(sys.argv) > 4 else None
OUT = sys.argv[5] if len(sys.argv) > 5 else 'grade/prof.npz'
RE = 6378137 * math.cos(math.radians(39)); TWOPI_RE = 2 * math.pi * RE
STEP = 12.0       # örnekleme aralığı (m)
G_ROAD, G_RAIL = 0.055, 0.025   # rampa eğimi
C_ROAD, C_RAIL = 5.7, 6.7       # alttaki yol / ray için gereken açıklık (yol yüzeyinden yol yüzeyine)
CELL = 150.0      # yakınlık ızgarası (m); zincirlerin 2 hücre çevresindeki yollar hesaba girer
SEA_H = 8.0       # deniz üstündeki uzun köprülerin en az yüksekliği
TOL = 0.03
DMAX = 3.2 * C_RAIL  # bir zincirin en çok kaldırılması / indirilmesi
G_IN, G_CAP = 0.07, 0.12   # zincir içi yükselmenin eğimi ve sabit uçtan uzaklaştıkça izin verilen en çok eğim

d = np.load('grade/ways.npz')
wid, wcls, wflag, wlayer, wstart, nid, nlon, nlat = (d[k] for k in ('wid', 'wcls', 'wflag', 'wlayer', 'wstart', 'nid', 'nlon', 'nlat'))
nW = len(wid)
X = np.radians(nlon) * RE
Z = -np.log(np.tan(np.pi / 4 + nlat * np.pi / 360)) * RE
log('yol', nW, 'düğüm', len(nid))

# ---------- yol türleri
rail = wcls >= 21
br = (wflag & 1) > 0; tu = (wflag & 2) > 0; cov = (wflag & 16) > 0
lay = wlayer.astype(np.int32)
lay = np.where(cov & ~br & ~tu, 0, lay)            # bina altı geçit / üstü örtülü yol: zemin katı
excl = rail & (tu | (lay < 0))                      # yer altı raylı sistem: çizilmiyor, hesaba girmez
kind = np.zeros(nW, np.int8)                        # 0 sıradan, 1 köprü gibi, 2 tünel gibi
kind[(br & ~tu) | (br & tu & (lay >= 0)) | (~br & ~tu & (lay > 0))] = 1
kind[(tu & ~br) | (br & tu & (lay < 0)) | (~br & ~tu & (lay < 0))] = 2
kind[excl] = 0
lvl = np.where(lay != 0, lay, np.where(kind == 1, 1, np.where(kind == 2, -1, 0)))
cnt_all = (wstart[1:] - wstart[:-1]).astype(np.int64)
ok = ~excl
if BBOX:
    la0, la1, lo0, lo1 = BBOX; f = wstart[:-1]
    ok &= (nlat[f] > la0 - .03) & (nlat[f] < la1 + .03) & (nlon[f] > lo0 - .04) & (nlon[f] < lo1 + .04)

# ---------- yerel yollar: zincirlerin çevresi
KM = 1 << 22
def way_nodes(ws):  # -> (düğüm dizinleri, yol sırası, yol içi sıra)
    c = cnt_all[ws]; tot = int(c.sum()); off = np.cumsum(c) - c
    idx = np.repeat(wstart[ws] - off, c) + np.arange(tot)
    return idx, np.repeat(np.arange(len(ws)), c), np.arange(tot) - np.repeat(off, c)

def seg_points(px, pz, same, step):
    """Parça (i -> i+1) boyunca 'step' aralıklı noktalar: parçanın başı + ara noktalar. -> (x, z, parça sırası)"""
    ln = np.where(same, np.hypot(np.r_[px[1:], 0] - px, np.r_[pz[1:], 0] - pz), 0)
    rep = np.maximum(1, np.ceil(ln / step)).astype(np.int64); src = np.repeat(np.arange(len(px)), rep)
    fr = (np.arange(len(src)) - np.repeat(np.cumsum(rep) - rep, rep)) / rep[src]; nx = np.minimum(src + 1, len(px) - 1)
    return px[src] + (px[nx] - px[src]) * fr, pz[src] + (pz[nx] - pz[src]) * fr, src, rep

def seg_any(px, pz, same, step, cell, cells):
    """Her parça için: noktalarından biri 'cells' kümesindeki bir hücrede mi?"""
    x, z, src, rep = seg_points(px, pz, same, step)
    hit = np.isin(np.floor(x / cell).astype(np.int64) * KM + np.floor(z / cell).astype(np.int64), cells)
    st = np.cumsum(rep) - rep; a = np.logical_or.reduceat(hit, st)            # parçanın başı ve ara noktaları
    return same & (a | np.r_[hit[st][1:], False])                              # ... ya da bitiş düğümü

def dilate(keys, r):
    return np.unique(np.concatenate([keys + i * KM + j for i in range(-r, r + 1) for j in range(-r, r + 1)]))

sp = np.flatnonzero((kind > 0) & ok)
idx, sw, sk = way_nodes(sp)
same = np.r_[sw[:-1] == sw[1:], False]
x, z, _, _ = seg_points(X[idx], Z[idx], same, CELL / 2)
act = dilate(np.unique(np.floor(x / CELL).astype(np.int64) * KM + np.floor(z / CELL).astype(np.int64)), 2)      # >= 300 m çevre: rampaların erişebileceği yer
x, z, _, _ = seg_points(X[idx], Z[idx], same, 25.0)
zone = dilate(np.unique(np.floor(x / 50).astype(np.int64) * KM + np.floor(z / 50).astype(np.int64)), 1)         # zincirin dibi: kesişen yollar
allw = np.flatnonzero(ok); idx, aw, ak = way_nodes(allw)
same = np.r_[aw[:-1] == aw[1:], False]
sa = seg_any(X[idx], Z[idx], same, CELL / 2, CELL, act)
local = np.zeros(nW, bool); local[allw[np.unique(aw[sa])]] = True
lw = np.flatnonzero(local)
log('zincir yolu', len(sp), 'çevredeki yol', len(lw))
del idx, aw, ak, same, sa, x, z

# 1. aşama: özgün düğümler üzerinde ağ uzaklığı — zincirlere yol boyunca 330 m içinde bağlanan düğümler
idx, on_way, on_k = way_nodes(lw); tot = len(idx)
ox, oz, oid = X[idx], Z[idx], nid[idx]
same = np.r_[on_way[:-1] == on_way[1:], False]
uo, inv = np.unique(oid, return_inverse=True); NU = len(uo)
ia = np.flatnonzero(same); el = np.maximum(np.hypot(ox[ia + 1] - ox[ia], oz[ia + 1] - oz[ia]), 0.01)
G1 = sparse.coo_matrix((np.r_[el, el], (np.r_[inv[ia], inv[ia + 1]], np.r_[inv[ia + 1], inv[ia]])), shape=(NU + 1, NU + 1)).tocsr()
cn = np.unique(inv[kind[lw][on_way] > 0])
G1 = G1 + sparse.coo_matrix((np.full(len(cn), 1e-6), (np.full(len(cn), NU), cn)), shape=(NU + 1, NU + 1)).tocsr()
reach = np.isfinite(csgraph.dijkstra(G1, directed=True, indices=NU, limit=330.0)[:NU])
del G1
live = same & (reach[inv] | np.r_[reach[inv][1:], False] | (kind[lw][on_way] > 0) | seg_any(ox, oz, same, 25.0, 50.0, zone))
wl = np.zeros(len(lw), bool); wl[np.unique(on_way[live])] = True
keepn = wl[on_way]                                    # hiç canlı parçası olmayan yollar düşer
idx, on_k, ox, oz, oid, live = idx[keepn], on_k[keepn], ox[keepn], oz[keepn], oid[keepn], live[keepn]
lw = lw[wl]; nL = len(lw); on_way = (np.cumsum(wl) - 1)[on_way[keepn]]; tot = len(idx)
same = np.r_[on_way[:-1] == on_way[1:], False]
log('yerel yol', nL, 'canlı parça', int(live.sum()), '/', int(same.sum()))

# ---------- örnekleme (canlı parçalar STEP aralıkla; özgün düğümler korunur)
ln = np.where(same, np.hypot(np.r_[ox[1:], 0] - ox, np.r_[oz[1:], 0] - oz), 0)
rep = np.where(live, np.maximum(1, np.ceil(ln / STEP)), 1).astype(np.int64)
s_src = np.repeat(np.arange(tot), rep); NS = len(s_src)
s_j = np.arange(NS) - np.repeat(np.cumsum(rep) - rep, rep)
s_f = s_j / rep[s_src]; nx = np.minimum(s_src + 1, tot - 1)
s_x = ox[s_src] + (ox[nx] - ox[s_src]) * s_f; s_z = oz[s_src] + (oz[nx] - oz[s_src]) * s_f
s_way = on_way[s_src]; s_pos = on_k[s_src] + s_f
uo, inv = np.unique(oid, return_inverse=True)
virt = s_j > 0
s_node = np.empty(NS, np.int64); s_node[~virt] = inv[s_src[~virt]]; s_node[virt] = len(uo) + np.arange(int(virt.sum()))
NN = len(uo) + int(virt.sum())
s_start = np.r_[0, np.cumsum(np.bincount(s_way, minlength=nL))]   # yol -> örnek aralığı
log('örnek', NS, 'düğüm', NN)
del X, Z, nlon, nlat, nid, idx, ox, oz, oid, ln, rep, s_src, s_j, s_f, nx, reach, inv, uo

# ---------- arazi (oyundaki H() ile aynı: z12 karosu başına 33x33, çift doğrusal)
fx = (s_x / TWOPI_RE + .5) * 4096; fy = (s_z / TWOPI_RE + .5) * 4096
tx = np.floor(fx).astype(np.int64); ty = np.floor(fy).astype(np.int64)
tkey = tx * 8192 + ty; uk, tinv = np.unique(tkey, return_inverse=True)
EG = np.zeros((len(uk), 1089), np.float32); miss = 0
for i, k in enumerate(uk):
    p = f'elev/{k // 8192}_{k % 8192}.json'
    if os.path.exists(p): EG[i] = json.load(open(p))
    else: miss += 1
gx = (fx - tx) * 32; gy = (fy - ty) * 32
gi = np.minimum(31, np.floor(gx)).astype(np.int64); gj = np.minimum(31, np.floor(gy)).astype(np.int64); u = gx - gi; v = gy - gj
s_T = ((EG[tinv, gj * 33 + gi] * (1 - u) + EG[tinv, gj * 33 + gi + 1] * u) * (1 - v) + (EG[tinv, (gj + 1) * 33 + gi] * (1 - u) + EG[tinv, (gj + 1) * 33 + gi + 1] * u) * v).astype(np.float64)
nT = np.zeros(NN); nT[s_node] = s_T
log('arazi karosu', len(uk), 'eksik', miss)
del EG, fx, fy, tx, ty, gx, gy, gi, gj, u, v, tkey

# ---------- kenarlar
e_ok = s_way[:-1] == s_way[1:]
ea = np.flatnonzero(e_ok); eb = ea + 1
e_len = np.maximum(np.hypot(s_x[eb] - s_x[ea], s_z[eb] - s_z[ea]), 0.01)
e_u, e_v = s_node[ea], s_node[eb]
lkind = kind[lw]; lrail = rail[lw]; llvl = lvl[lw]
e_kind = lkind[s_way[ea]]; e_rail = lrail[s_way[ea]]
om = e_kind == 0                                   # sıradan yol kenarları: rampalar bunlar boyunca yayılır
cost = np.maximum(e_len[om] * np.where(e_rail[om], G_RAIL, G_ROAD), 1e-4)
GO = sparse.coo_matrix((np.r_[cost, cost], (np.r_[e_u[om], e_v[om]], np.r_[e_v[om], e_u[om]])), shape=(NN + 1, NN + 1)).tocsr()
wsm = 1 / e_len[om]
WS = sparse.coo_matrix((np.r_[wsm, wsm], (np.r_[e_u[om], e_v[om]], np.r_[e_v[om], e_u[om]])), shape=(NN, NN)).tocsr()
rs = np.asarray(WS.sum(1)).ravel(); has_ord = rs > 0
WS = sparse.diags(np.where(has_ord, 1 / np.maximum(rs, 1e-12), 0)) @ WS

# ---------- zincirler
def chains(K):
    """K türündeki yolları ortak düğümlerden zincirlere toplar; harmonik çözücüleri kurar."""
    m = e_kind == K
    cu, cv, cl = e_u[m], e_v[m], e_len[m]
    nodes = np.unique(np.r_[cu, cv]); n = len(nodes)
    if n == 0: return None
    loc = np.full(NN, -1, np.int64); loc[nodes] = np.arange(n)
    a, b = loc[cu], loc[cv]; w = 1 / cl
    A = sparse.coo_matrix((np.r_[w, w], (np.r_[a, b], np.r_[b, a])), shape=(n, n)).tocsr()
    nc, lab = csgraph.connected_components(A, directed=False)
    deg = np.bincount(np.r_[a, b], minlength=n)
    ordn = has_ord[nodes]
    pin0 = deg == 1                                   # taban: zincir uçları
    for attempt in (ordn, np.ones(n, bool)):          # ucu olmayan (kapalı) zincir: sıradan yola bağlanan düğümler; o da yoksa hepsi
        has = np.zeros(nc, bool); has[lab[pin0]] = True
        if has.all(): break
        pin0 = pin0 | (attempt & ~has[lab])
    lap = sparse.diags(np.asarray(A.sum(1)).ravel()) - A
    def solver(pin):
        keep = sparse.diags((~pin).astype(float)); M = (keep @ lap + sparse.diags(pin.astype(float))).tocsc(); lu = splu(M)
        return lambda vals: lu.solve(np.where(pin, vals, 0.0))
    return dict(nodes=nodes, n=n, lab=lab, nc=nc, pin0=pin0, ordn=ordn, loc=loc, solver=solver, lap=lap, deg1=deg == 1)

CB, CT = chains(1), chains(2)
both = np.zeros(NN, bool)
if CB and CT: both[np.intersect1d(CB['nodes'], CT['nodes'])] = True
for C, name in ((CB, 'köprü'), (CT, 'tünel')):
    if not C: continue
    C['base'] = C['solver'](C['pin0'])
    C['pin'] = C['pin0'] | C['ordn'] | both[C['nodes']]
    C['ext'] = C['solver'](C['pin'])
    hm = C['base'](nT[C['nodes']]); b = hm - nT[C['nodes']]
    C['b'] = np.maximum(b, 0) if C is CB else np.maximum(-b, 0)   # köprü: araziden yukarı; tünel: araziden aşağı (derinlik, artı)
    C['e'] = np.zeros(C['n'])                                      # sabit düğümlerdeki ek kaldırma / indirme
    C['D'] = np.zeros(C['nc']); C['bump'] = np.zeros(C['n'])
    m = e_kind == (1 if C is CB else 2)                # zincir içi çizge (uzunluk) ve sabit düğüme uzaklık
    G = sparse.coo_matrix((np.r_[e_len[m], e_len[m]], (np.r_[e_u[m], e_v[m]], np.r_[e_v[m], e_u[m]])), shape=(NN + 1, NN + 1)).tocsr()
    C['G'] = G
    pn = C['nodes'][C['pin']]
    row = sparse.coo_matrix((np.full(len(pn), 1e-6), (np.full(len(pn), NN), pn)), shape=(NN + 1, NN + 1)).tocsr()
    C['dpin'] = csgraph.dijkstra(G + row, directed=True, indices=NN)[C['nodes']]
    log(name, 'zinciri', C['nc'], 'düğüm', C['n'], 'sabit', int(C['pin'].sum()))

# ---------- düğüm paylaşmadan kesişmeler
GC = 30.0
seg_a = ea; sax, saz, sbx, sbz = s_x[ea], s_z[ea], s_x[eb], s_z[eb]
ix0 = np.floor(np.minimum(sax, sbx) / GC).astype(np.int64); ix1 = np.floor(np.maximum(sax, sbx) / GC).astype(np.int64)
iz0 = np.floor(np.minimum(saz, sbz) / GC).astype(np.int64); iz1 = np.floor(np.maximum(saz, sbz) / GC).astype(np.int64)
rk, rsg = [], []
for dx in (0, 1):
    for dz in (0, 1):
        m = (ix0 + dx <= ix1) & (iz0 + dz <= iz1) if (dx or dz) else np.ones(len(ea), bool)
        if dx == 0 and dz == 0: pass
        elif dx and not dz: m = ix0 + 1 <= ix1
        elif dz and not dx: m = iz0 + 1 <= iz1
        else: m = (ix0 + 1 <= ix1) & (iz0 + 1 <= iz1)
        m = m & (e_len <= STEP + 1); rk.append(((ix0 + dx) * KM + (iz0 + dz))[m]); rsg.append(np.flatnonzero(m))
rk = np.concatenate(rk); rsg = np.concatenate(rsg)
o_ = np.argsort(rk, kind='stable'); rk = rk[o_]; rsg = rsg[o_]
spm = e_kind[rsg] > 0
qk, qs = rk[spm], rsg[spm]
lo = np.searchsorted(rk, qk, 'left'); hi = np.searchsorted(rk, qk, 'right'); c = hi - lo
A_ = np.repeat(qs, c); B_ = rsg[np.repeat(lo, c) + (np.arange(int(c.sum())) - np.repeat(np.cumsum(c) - c, c))]
m = s_way[ea[A_]] != s_way[ea[B_]]
A_, B_ = A_[m], B_[m]
pk = np.unique(np.minimum(A_, B_) * (len(ea) + 1) + np.maximum(A_, B_)); A_ = pk // (len(ea) + 1); B_ = pk % (len(ea) + 1)
rx, rz_ = sbx[A_] - sax[A_], sbz[A_] - saz[A_]; qx, qz = sbx[B_] - sax[B_], sbz[B_] - saz[B_]
den = rx * qz - rz_ * qx; wx, wz = sax[B_] - sax[A_], saz[B_] - saz[A_]
with np.errstate(divide='ignore', invalid='ignore'):
    tt = (wx * qz - wz * qx) / den; uu = (wx * rz_ - wz * rx) / den
    sinang = np.abs(den) / (np.hypot(rx, rz_) * np.hypot(qx, qz))
m = (np.abs(den) > 1e-9) & (tt >= 0) & (tt <= 1) & (uu >= 0) & (uu <= 1) & (sinang > 0.09)
A_, B_, tt, uu = A_[m], B_[m], tt[m], uu[m]
# kesişme noktası ortak bir düğümün dibindeyse gerçek kavşaktır
Xx = sax[A_] + (sbx[A_] - sax[A_]) * tt; Xz = saz[A_] + (sbz[A_] - saz[A_]) * tt
junc = np.zeros(len(A_), bool)
for (na, pa) in ((e_u[A_], 0), (e_v[A_], 1)):
    for (nb, pb) in ((e_u[B_], 0), (e_v[B_], 1)):
        px_ = np.where(pa == 0, sax[A_], sbx[A_]); pz_ = np.where(pa == 0, saz[A_], sbz[A_])
        junc |= (na == nb) & (np.hypot(px_ - Xx, pz_ - Xz) < 4)
A_, B_, tt, uu, Xx, Xz = A_[~junc], B_[~junc], tt[~junc], uu[~junc], Xx[~junc], Xz[~junc]
wa, wb = s_way[ea[A_]], s_way[ea[B_]]
la_, lb_ = llvl[wa], llvl[wb]
m = la_ != lb_
A_, B_, tt, uu, Xx, Xz, wa, wb, la_, lb_ = (q[m] for q in (A_, B_, tt, uu, Xx, Xz, wa, wb, la_, lb_))
up = la_ > lb_
U_seg = np.where(up, A_, B_); U_t = np.where(up, tt, uu); L_seg = np.where(up, B_, A_); L_t = np.where(up, uu, tt)
U_way = np.where(up, wa, wb); L_way = np.where(up, wb, wa)
# aynı iki yolun aynı noktadaki yinelenen kayıtları
key = (U_way * nL + L_way) * 4096 + (np.round(Xx / 3).astype(np.int64) % 64) * 64 + (np.round(Xz / 3).astype(np.int64) % 64)
_, fi = np.unique(key, return_index=True)
U_seg, U_t, L_seg, L_t, U_way, L_way, Xx, Xz = (q[fi] for q in (U_seg, U_t, L_seg, L_t, U_way, L_way, Xx, Xz))
X_C = np.where(lrail[L_way], C_RAIL, C_ROAD)
X_un0, X_un1 = e_u[U_seg], e_v[U_seg]; X_ln0, X_ln1 = e_u[L_seg], e_v[L_seg]
X_lowT = lkind[L_way] == 2; X_upB = (lkind[U_way] == 1) & ~X_lowT
X_tc = CT['lab'][CT['loc'][X_ln0]] if CT else np.zeros(len(U_seg), np.int64)
X_bc = CB['lab'][CB['loc'][X_un0]] if CB else np.zeros(len(U_seg), np.int64)
log('kesişme', len(U_seg), 'köprü kaldıran', int(X_upB.sum()), 'tünel indiren', int(X_lowT.sum()), 'ikisi de değil', int((~X_upB & ~X_lowT).sum()))

# ---------- "bağlı" kesişmeler: alttaki yol, üstteki köprünün ucuna rampa boyunca C metreden az inerek ulaşıyorsa
# köprünün ucunu kaldırmak alttaki yolu da kaldırır (açıklık kazanılmaz). Bunlarda yükselme köprünün kendi içinde yapılır.
import heapq
ip_, ix_, dt_ = GO.indptr, GO.indices, GO.data
labB = np.full(NN, -1, np.int64); labT = np.full(NN, -1, np.int64)
if CB: labB[CB['nodes'][CB['pin']]] = CB['lab'][CB['pin']]
if CT: labT[CT['nodes'][CT['pin']]] = CT['lab'][CT['pin']]
labB_, labT_ = labB, labT
def tie_cost(starts, lab, target, limit):
    seen = {}; h = list(starts); heapq.heapify(h)
    while h:
        c, n = heapq.heappop(h)
        if n in seen: continue
        seen[n] = c
        if lab[n] == target: return c
        for j in range(int(ip_[n]), int(ip_[n + 1])):
            c2 = c + float(dt_[j]); m_ = int(ix_[j])
            if c2 < limit and m_ not in seen: heapq.heappush(h, (c2, m_))
    return 1e9
X_tie = np.full(len(U_seg), 1e9)
gU = np.where(lrail[U_way], G_RAIL, G_ROAD) * e_len[U_seg]; gL = np.where(lrail[L_way], G_RAIL, G_ROAD) * e_len[L_seg]
for k in np.flatnonzero(X_upB):      # alttaki yoldan köprünün sabit düğümlerine
    if lkind[L_way[k]] != 0: continue
    X_tie[k] = tie_cost([(float(gL[k] * L_t[k]), int(X_ln0[k])), (float(gL[k] * (1 - L_t[k])), int(X_ln1[k]))], labB_, int(X_bc[k]), float(X_C[k]))
for k in np.flatnonzero(X_lowT):     # üstteki yoldan tünelin sabit düğümlerine
    if lkind[U_way[k]] != 0: continue
    X_tie[k] = tie_cost([(float(gU[k] * U_t[k]), int(X_un0[k])), (float(gU[k] * (1 - U_t[k])), int(X_un1[k]))], labT_, int(X_tc[k]), float(X_C[k]))
X_tied = X_tie < 1e8
log('bağlı kesişme', int(X_tied.sum()))
del ip_, ix_, dt_, labB_, labT_

# ---------- deniz üstü köprüler
if CB:
    seaN = nT[CB['nodes']] < 0.3
    sealen = np.bincount(CB['lab'][seaN], minlength=CB['nc']) * STEP
    seaN &= sealen[CB['lab']] >= 60

# ---------- yineleme
def tent(srcnodes, vals):
    """vals yüksekliğindeki kaynaklardan sıradan yollar boyunca eğimle inen en büyük zarf."""
    m = vals > TOL
    if not m.any(): return np.zeros(NN)
    sn, sv = srcnodes[m], vals[m]; top = float(sv.max()) + 1e-3
    G = GO.tolil(copy=False) if False else GO
    row = sparse.coo_matrix((top - sv + 1e-6, (np.full(len(sn), NN), sn)), shape=(NN + 1, NN + 1)).tocsr()
    dist = csgraph.dijkstra(G + row, directed=True, indices=NN, limit=top)
    out = top - dist[:NN]; out[~np.isfinite(out)] = 0
    return np.maximum(out, 0)

def smooth(o, fixed):
    free = has_ord & ~fixed
    for _ in range(8):
        o = np.where(free, 0.4 * o + 0.6 * (WS @ o), o)
    return o

def assemble():
    """Geçerli e değerleriyle bütün düğümlerin araziye göre farkı."""
    P = np.zeros(NN); N = np.zeros(NN); inB = np.zeros(NN, bool); inT = np.zeros(NN, bool)
    if CB: CB['own'] = CB['b'] + CB['ext'](CB['e']); P = tent(CB['nodes'], CB['own']); inB[CB['nodes']] = True; CB['own'] = CB['own'] + CB['bump']
    if CT: CT['own'] = CT['b'] + CT['ext'](CT['e']); N = tent(CT['nodes'], CT['own']); inT[CT['nodes']] = True; CT['own'] = CT['own'] + CT['bump']
    PB = P.copy(); NT = N.copy()
    if CB: PB[CB['nodes']] = CB['own']
    if CT: NT[CT['nodes']] = CT['own']
    if CB and N.any(): x = CB['ext'](NT[CB['nodes']]); m = ~inT[CB['nodes']]; NT[CB['nodes'][m]] = x[m]   # köprünün içine komşu alt geçidin etkisi
    if CT and P.any(): x = CT['ext'](PB[CT['nodes']]); m = ~inB[CT['nodes']]; PB[CT['nodes'][m]] = x[m]
    return PB - NT, P, N, inB | inT

for it in range(14):
    o, P, N, fixed = assemble()
    ch = 0.0
    for C, F in ((CB, P), (CT, N)):                 # başka zincirden gelen rampa bu zincirin ucunu da kaldırır / indirir
        if not C: continue
        inc = np.where(C['pin'], F[C['nodes']] - C['own'], 0)
        m = inc > TOL
        if m.any(): C['e'][m] += inc[m]; ch = max(ch, float(inc[m].max()))
    o = smooth(o, fixed)
    oU = o[X_un0] * (1 - U_t) + o[X_un1] * U_t; oL = o[X_ln0] * (1 - L_t) + o[X_ln1] * L_t
    defi = X_C - (oU - oL)
    nviol = int(((defi > TOL) & (X_upB | X_lowT)).sum())
    if CT:
        dd = np.zeros(CT['nc']); m = X_lowT & (defi > TOL)
        want = np.where(X_tied, np.minimum(defi, np.maximum(X_tie - 0.3 - CT['D'][X_tc], 0)), defi)   # bağlıysa bağ maliyetinden fazlası boşa gider
        np.maximum.at(dd, X_tc[m], want[m]); dd = np.minimum(dd, DMAX - CT['D'])
        CT['D'] += dd; CT['e'] = np.where(CT['pin'], np.maximum(CT['e'], CT['D'][CT['lab']]), 0); ch = max(ch, float(dd.max(initial=0)))
    if CB:
        dd = np.zeros(CB['nc']); m = X_upB & (defi > TOL)
        want = np.where(X_tied, np.minimum(defi, np.maximum(X_tie - 0.3 - CB['D'][X_bc], 0)), defi)
        np.maximum.at(dd, X_bc[m], want[m])
        hs = SEA_H - (nT[CB['nodes']] + o[CB['nodes']]); m = seaN & (hs > TOL); np.maximum.at(dd, CB['lab'][m], hs[m]); dd = np.minimum(dd, DMAX - CB['D'])
        CB['D'] += dd; CB['e'] = np.where(CB['pin'], np.maximum(CB['e'], CB['D'][CB['lab']]), 0); ch = max(ch, float(dd.max(initial=0)))
    log('tur', it, 'açıklığı eksik', nviol, 'en büyük değişim', round(ch, 2))
    if ch <= TOL: break
def bumps():
    o, P, N, fixed = assemble(); o = smooth(o, fixed)
    oU = o[X_un0] * (1 - U_t) + o[X_un1] * U_t; oL = o[X_ln0] * (1 - L_t) + o[X_ln1] * L_t
    defi = X_C - (oU - oL); tot = 0
    for C, sel, n0, n1 in ((CB, X_upB, X_un0, X_un1), (CT, X_lowT, X_ln0, X_ln1)):
        if not C: continue
        m = sel & (defi > TOL)
        if not m.any(): continue
        need = np.zeros(NN)                                    # düğümde gereken ek yükseklik
        np.maximum.at(need, n0[m], defi[m]); np.maximum.at(need, n1[m], defi[m])
        sn = np.flatnonzero(need > 0); sv = need[sn]; top = float(sv.max()) + 1e-3
        Gc = C['G'].copy(); Gc.data = np.maximum(Gc.data * G_IN, 1e-5)
        row = sparse.coo_matrix((top - sv + 1e-6, (np.full(len(sn), NN), sn)), shape=(NN + 1, NN + 1)).tocsr()
        q = top - csgraph.dijkstra(Gc + row, directed=True, indices=NN, limit=top)[C['nodes']]; q[~np.isfinite(q)] = 0
        add = np.minimum(np.maximum(q, 0), G_CAP * C['dpin'])
        C['bump'] = C['bump'] + add; tot += int(m.sum())
    return tot
for _ in range(3):
    nb = bumps(); log('zincir içi yükselme uygulanan kesişme', nb)
    if not nb: break
o, P, N, fixed = assemble(); o = smooth(o, fixed)
oU = o[X_un0] * (1 - U_t) + o[X_un1] * U_t; oL = o[X_ln0] * (1 - L_t) + o[X_ln1] * L_t
defi = X_C - (oU - oL); bad = (defi > 0.3) & (X_upB | X_lowT)
log('son: açıklığı 0,3 m’den fazla eksik kalan', int(bad.sum()), '/', int((X_upB | X_lowT).sum()))

# ---------- çıktı
s_o = o[s_node]
absw = lkind > 0
mx = np.maximum.reduceat(np.abs(s_o), s_start[:-1])
keep = absw | (mx >= 0.05)
val = np.where(absw[s_way], s_T + s_o, s_o)
km = keep[s_way]
pw = np.flatnonzero(keep)
pc = (s_start[1:] - s_start[:-1])[pw]
# zincir ucu bayrakları: 1 = yolun başı zincirin ucu (köprü ayağı / tünel ağzı), 2 = yolun sonu
isend = np.zeros(NN, bool)
for C in (CB, CT):
    if C: isend[C['nodes'][C['deg1']]] = True
ends = (isend[s_node[s_start[:-1]]] * 1 + isend[s_node[s_start[1:] - 1]] * 2) * absw
np.savez(OUT, ends=ends[pw].astype(np.int8), way=lw[pw], wid=wid[lw[pw]], mode=absw[pw].astype(np.int8), start=np.r_[0, np.cumsum(pc)], pos=s_pos[km].astype(np.float32), val=val[km].astype(np.float32),
         x=s_x[km], z=s_z[km], T=s_T[km].astype(np.float32),
         xc=np.c_[Xx, Xz], xdef=defi, xw=np.c_[wid[lw[U_way]], wid[lw[L_way]]])
if CB: log('köprü zinciri kaldırma: >0,5 m', int((CB['D'] > .5).sum()), 'en çok', round(float(CB['D'].max()), 1))
if CT: log('tünel zinciri indirme: >0,5 m', int((CT['D'] > .5).sum()), 'en çok', round(float(CT['D'].max()), 1))
log('BİTTİ profil', len(pw), 'mutlak', int(absw[pw].sum()), 'göreli', int((~absw[pw]).sum()), 'örnek', int(km.sum()))
