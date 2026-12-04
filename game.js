// Türkiye Sokakları — gerçek OSM verisiyle açık dünya sürüş
const showErr = m => { const e = document.getElementById('st'); if (e) { e.style.display = 'block'; e.style.background = '#b00'; e.textContent = 'Hata: ' + m; } const l = document.getElementById('lst'); if (l) l.textContent = 'Hata: ' + m; };
addEventListener('error', e => showErr(e.message || 'bilinmeyen'));
addEventListener('unhandledrejection', e => showErr(String(e.reason && (e.reason.message || e.reason))));
if (typeof DecompressionStream == 'undefined') showErr('Tarayıcın çok eski (iOS 16.4 veya üstü gerekli). Ayarlar → Genel → Yazılım Güncelleme.');
{
const $ = id => document.getElementById(id);
const CITIES = {
  'İstanbul · Taksim': [41.0369, 28.985], 'İstanbul · Kadıköy': [40.9905, 29.0287], 'İstanbul · Beşiktaş': [41.043, 29.006],
  'Ankara · Kızılay': [39.9208, 32.8541], 'İzmir · Alsancak': [38.4365, 27.1428], 'Bursa': [40.1885, 29.061],
  'Antalya': [36.8969, 30.7133], 'Adana': [37.0, 35.3213], 'Konya': [37.8746, 32.4932], 'Gaziantep': [37.0662, 37.3833],
  'Kayseri': [38.7225, 35.4875], 'Eskişehir': [39.7767, 30.5206], 'Samsun': [41.2867, 36.33], 'Trabzon': [41.0027, 39.7168],
  'Diyarbakır': [37.9144, 40.2306], 'Erzurum': [39.9043, 41.2679], 'Mersin': [36.8, 34.6333], 'Denizli': [37.7765, 29.0864],
  'Van': [38.5012, 43.3729], 'Edirne': [41.6771, 26.5557]
};
// sınıf: 1 otoyol 2 devlet yolu 3 ana 4 ikincil 5 üçüncül 6 sınıfsız 7 mahalle 8 yaşam 9 servis, 11-15 bağlantılar
const WID = {1: 15, 2: 13, 3: 11, 4: 9.5, 5: 8, 6: 6.5, 7: 6.5, 8: 5, 9: 4.2, 11: 6, 12: 6, 13: 6, 14: 5.5, 15: 5.5};
const NAMES = {1: 'Otoyol', 2: 'Devlet yolu', 3: 'Ana cadde', 4: 'Cadde', 5: 'Cadde', 6: 'Yol', 7: 'Sokak', 8: 'Sokak', 9: 'Servis yolu'};
// ---------- projeksiyon (Mercator × cos39°: Türkiye boyunca ±%4 ölçek hatası)
const RE = 6378137 * Math.cos(39 * Math.PI / 180);
const MX = lon => lon * Math.PI / 180 * RE;
const MZ = lat => -Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * RE;
const iMX = x => x / RE * 180 / Math.PI;
const iMZ = z => (2 * Math.atan(Math.exp(-z / RE)) - Math.PI / 2) * 180 / Math.PI;
const tileOf = (lon, lat, z) => { const n = 2 ** z, s = Math.sin(lat * Math.PI / 180); return [Math.floor((lon + 180) / 360 * n), Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n)]; };
let OX = 0, OZ = 0; // kayan başlangıç noktası (dünya metresi)
// ---------- three
const MOBILE = matchMedia('(pointer:coarse)').matches;
const R = new THREE.WebGLRenderer({antialias: !MOBILE, powerPreference: 'high-performance'});
R.setPixelRatio(Math.min(MOBILE ? 1.25 : 1.75, devicePixelRatio));
R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); showErr('Grafik belleği doldu. Sayfayı yenile.'); }); $('g').appendChild(R.domElement);
const S = new THREE.Scene(); const SKY = new THREE.Color('#9fd0f5'); S.background = SKY; S.fog = new THREE.Fog(SKY, 300, 1400);
const cam = new THREE.PerspectiveCamera(62, 1, 0.5, 4000);
S.add(new THREE.HemisphereLight('#e8f4ff', '#6b6150', 0.8));
const sun = new THREE.DirectionalLight('#fff1d6', 0.8); sun.position.set(300, 500, 150); S.add(sun);
function resize() { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const ground = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), new THREE.MeshLambertMaterial({color: '#7f8652'}));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; S.add(ground);
// ---------- dokular
function ctex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
const noise = (g, w, h, b, n) => { for (let i = 0; i < n; i++) { const v = b + Math.random() * 25; g.fillStyle = `rgb(${v},${v},${v + 2})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
const asph = (g, w, h) => { g.fillStyle = '#45464a'; g.fillRect(0, 0, w, h); noise(g, w, h, 55, 6000); };
const tTwo = ctex(128, 512, (g, w, h) => { asph(g, w, h); g.fillStyle = '#eee'; g.fillRect(4, 0, 4, h); g.fillRect(w - 8, 0, 4, h); g.fillStyle = '#f4f4f4'; g.fillRect(w / 2 - 2, 0, 4, h * .5); });
const tOne = ctex(128, 512, (g, w, h) => { asph(g, w, h); g.fillStyle = '#eee'; g.fillRect(4, 0, 4, h); g.fillRect(w - 8, 0, 4, h); g.fillStyle = '#ddd'; g.fillRect(w / 3 - 1, 0, 3, h * .4); g.fillRect(2 * w / 3 - 1, 0, 3, h * .4); });
const tMot = ctex(128, 512, (g, w, h) => { asph(g, w, h); g.fillStyle = '#eee'; g.fillRect(4, 0, 5, h); g.fillRect(w - 9, 0, 5, h); g.fillStyle = '#ffd400'; g.fillRect(w / 2 - 3, 0, 2, h); g.fillRect(w / 2 + 1, 0, 2, h); g.fillStyle = '#ddd'; g.fillRect(w / 4 - 1, 0, 3, h * .4); g.fillRect(3 * w / 4 - 1, 0, 3, h * .4); });
const tPlain = ctex(128, 128, asph);
const tWalk = ctex(128, 128, (g, w, h) => { g.fillStyle = '#a19c93'; g.fillRect(0, 0, w, h); g.strokeStyle = '#86817a'; g.lineWidth = 2; for (let i = 0; i <= w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } });
const win = (g, x, y, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(x - 5, y - 5, w + 10, h + 10); g.fillStyle = '#2b3946'; g.fillRect(x, y, w, h); g.fillStyle = '#5d7488'; g.fillRect(x + 3, y + 3, w / 2 - 5, h - 6); g.fillStyle = '#f4f4f0'; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x - 5, y + h + 5, w + 10, 5); };
const facade = (style) => ctex(256, 128, (g, w, h) => { // 2 cephe aralığı × 1 kat (7m × 3m)
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, h - 10, w, 10);
  for (let b = 0; b < 2; b++) { const X = b * 128;
    if (style == 0 || (style == 1 && b == 1)) { win(g, X + 34, 26, 60, 72); g.fillStyle = '#8a5a3a'; g.fillRect(X + 28, 102, 72, 7); g.fillStyle = '#4f9a3c'; g.fillRect(X + 32, 94, 64, 9); }
    if (style == 1 && b == 0) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X + 10, 8, 108, 112); win(g, X + 22, 18, 40, 92); win(g, X + 72, 30, 36, 60);
      g.fillStyle = '#e9e9e4'; g.fillRect(X + 4, 84, 120, 6); g.fillRect(X + 4, 118, 120, 8); for (let k = 0; k < 13; k++) g.fillRect(X + 6 + k * 9, 88, 3, 32); }
    if (style == 2) { win(g, X + 18, 30, 92, 62); if (b == 0) { g.fillStyle = '#ddd'; g.fillRect(X + 80, 98, 34, 20); g.fillStyle = '#999'; g.beginPath(); g.arc(X + 97, 108, 7, 0, 7); g.fill(); } else { g.fillStyle = '#ccc'; g.beginPath(); g.ellipse(X + 100, 20, 12, 10, 0, 0, 7); g.fill(); } }
  }
});
const shopTex = ctex(256, 128, (g, w, h) => { g.fillStyle = '#d9d4cc'; g.fillRect(0, 0, w, h);
  for (let b = 0; b < 2; b++) { const X = b * 128;
    if (b == 0) { g.fillStyle = '#9aa0a4'; g.fillRect(X + 8, 34, 112, 94); g.fillStyle = '#7f858a'; for (let y = 36; y < 128; y += 6) g.fillRect(X + 8, y, 112, 2); }
    else { g.fillStyle = '#26333d'; g.fillRect(X + 8, 34, 112, 94); g.fillStyle = '#4f6575'; g.fillRect(X + 14, 40, 60, 84); g.fillStyle = '#ccc'; g.fillRect(X + 78, 34, 4, 94); }
    const cols = ['#c0392b', '#2d6fb5', '#2e8b57']; for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#f2efe8' : cols[b]; g.fillRect(X + 4 + k * 15, 10, 15, 22); }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X + 4, 32, 120, 4); }
});
const roadMats = [tTwo, tOne, tMot, tPlain].map((t, i) => new THREE.MeshLambertMaterial({map: t, polygonOffset: true, polygonOffsetFactor: -1 - i * 0.2, polygonOffsetUnits: -2}));
const walkMat = new THREE.MeshLambertMaterial({map: tWalk});
const wallMats = [0, 1, 2].map(s => new THREE.MeshLambertMaterial({map: facade(s), vertexColors: true})).concat([new THREE.MeshLambertMaterial({map: shopTex, vertexColors: true})]);
const roofMat = new THREE.MeshLambertMaterial({vertexColors: true});
const areaMat = new THREE.MeshLambertMaterial({vertexColors: true, polygonOffset: true, polygonOffsetFactor: -0.5});
const urbanMat = new THREE.MeshLambertMaterial({color: '#8d8a83'});
const crownMat = new THREE.MeshLambertMaterial({color: '#4c8a37'}), trunkMat = new THREE.MeshLambertMaterial({color: '#6b4a2f'});
const crownGeo = new THREE.IcosahedronGeometry(2.4, 0); crownGeo.translate(0, 4.6, 0);
const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 3, 5); trunkGeo.translate(0, 1.5, 0);
const AREA_COL = {w: '#3f8fd2', p: '#76b34f', f: '#4a8a3d', g: '#cdb874'};
// ---------- veri
async function loadBin(url) { // gzip + base64 metin olarak saklanan JSON
  const r = await fetch(url); if (!r.ok) throw r.status; const b64 = (await r.text()).trim();
  const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
}
let INDEX = null; const bundles = new Map(), pending = new Map();
fetch('data/index.json').then(r => { if (!r.ok) throw new Error('dizin ' + r.status); return r.json(); }).then(j => { INDEX = j; $('lst').textContent = 'Hazır: ' + Object.keys(j.sz).length + ' harita dosyası (' + Math.round(Object.values(j.sz).reduce((a, b) => a + b, 0) / 1e6) + ' MB). Türkiye\'nin tamamı.'; $('prog').firstChild.style.width = '100%'; })
  .catch(e => showErr('Veri dizini yüklenemedi: ' + e.message));
function getBundle(k) {
  if (bundles.has(k)) return bundles.get(k);
  if (!INDEX) return null;
  if (!(k in INDEX.t)) { bundles.set(k, {}); return bundles.get(k); }
  const fid = INDEX.t[k];
  if (!pending.has(fid)) pending.set(fid, loadBin('data/p/' + fid + '.txt')
    .then(j => { for (const kk in j) { const e = j[kk]._e; if (e) for (let i = 1; i < e.length; i++) e[i] += e[i - 1]; bundles.set(kk, j[kk]); } pending.delete(fid); })
    .catch(() => { setTimeout(() => pending.delete(fid), 8000); }));
  return null;
}
// ---------- karolar
const tiles = new Map(); // "x_y" -> {group, segs, blds, anchor}
const segGrid = new Map(), bldGrid = new Map(), GC = 40;
const gkey = (x, z) => Math.floor(x / GC) + ',' + Math.floor(z / GC);
function gadd(grid, x0, z0, x1, z1, it, list) { for (let i = Math.floor(Math.min(x0, x1) / GC); i <= Math.floor(Math.max(x0, x1) / GC); i++) for (let j = Math.floor(Math.min(z0, z1) / GC); j <= Math.floor(Math.max(z0, z1) / GC); j++) { const k = i + ',' + j; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(it); list.push(k); } }
function gremove(grid, keys, set) { for (const k of keys) { const a = grid.get(k); if (!a) continue; const f = a.filter(x => !set.has(x)); f.length ? grid.set(k, f) : grid.delete(k); } }
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function decode(arr, start, ox, oy) { // -> dünya metre noktaları
  const pts = []; let qx = 0, qy = 0;
  for (let i = start; i < arr.length; i += 2) { qx += arr[i]; qy += arr[i + 1]; const lon = (ox + qx * 5) / 1e6, lat = (oy - qy * 5) / 1e6; pts.push([MX(lon), MZ(lat)]); }
  return pts;
}
// ---------- arazi yüksekliği (z12 paketi başına 33x33 ızgara, SRTM)
const TWOPI_RE = 2 * Math.PI * RE;
let curAx = 0, curAz = 0, lastH = 0;
function H(x, z) {
  const fx = (x / TWOPI_RE + 0.5) * 4096, fy = (z / TWOPI_RE + 0.5) * 4096, tx = Math.floor(fx), ty = Math.floor(fy);
  const B = bundles.get(tx + '_' + ty), e = B && B._e; if (!e) return lastH;
  const gx = (fx - tx) * 32, gy = (fy - ty) * 32, i = Math.min(31, Math.floor(gx)), j = Math.min(31, Math.floor(gy)), u = gx - i, v = gy - j;
  const a = e[j * 33 + i], b = e[j * 33 + i + 1], c = e[(j + 1) * 33 + i], d = e[(j + 1) * 33 + i + 1];
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
const hl = (x, z) => H(x + curAx, z + curAz);
function densify(pts, step) { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; }
const terrMat = new THREE.MeshLambertMaterial({vertexColors: true});
function buildTile(key, T) {
  const [ox, oy] = T.o, ax = MX(ox / 1e6), az = MZ(oy / 1e6);
  const grp = new THREE.Group(); grp.userData.ax = ax; grp.userData.az = az; grp.position.set(ax - OX, 0, az - OZ);
  const tile = {grp, segs: [], blds: [], keysS: [], keysB: [], roads: []};
  const nB = (T.b || []).length, urban = nB > 40; curAx = ax; curAz = az;
  // yollar
  const geo = [[], [], [], []].map(() => ({p: [], u: [], i: []})), walk = {p: [], u: [], i: []};
  const nodeCount = new Map(), roadsPts = [];
  for (const r of T.r || []) {
    const pts = densify(decode(r, 5, ox, oy).map(p => [p[0] - ax, p[1] - az]), 12);
    roadsPts.push(pts);
    for (const p of pts) { const k = Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2); nodeCount.set(k, (nodeCount.get(k) || 0) + 1); }
  }
  (T.r || []).forEach((r, ri) => {
    const cls = r[0], pts = roadsPts[ri], lanes = r[2], ow = r[3];
    let w = WID[cls] || 6; if (lanes >= 3) w = Math.max(w, lanes * 3.4 * (ow ? 1 : 1)); if (lanes >= 2 && ow) w = Math.max(w, lanes * 3.5 + 1);
    const mi = cls == 1 || cls == 2 ? 2 : cls == 9 || cls == 8 || w < 5.5 ? 3 : ow ? 1 : 0;
    const y = 0.16 + (16 - cls) * 0.004, sideW = urban && cls >= 3 && cls <= 8 ? 2.6 : 0;
    ribbon(geo[mi], pts, w, y, w * 1.6);
    if (sideW) ribbon(walk, pts, w + sideW * 2, 0.12, 4);
    const name = r[1] >= 0 ? T.n[r[1]] : '';
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const s = [a[0] + ax, a[1] + az, b[0] + ax, b[1] + az, w, name, cls, ow];
      tile.segs.push(s); gadd(segGrid, s[0], s[1], s[2], s[3], s, tile.keysS);
    }
    tile.roads.push({pts: pts.map(p => [p[0] + ax, p[1] + az]), w, cls, ow});
    // kavşak diskleri
    for (const p of [pts[0], pts[pts.length - 1]]) { const k = Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2); if (nodeCount.get(k) > 1) disc(geo[3], p, w / 2 * 1.02, y + 0.002); }
  });
  geo.forEach((g, i) => addMesh(grp, g, roadMats[i]));
  addMesh(grp, walk, walkMat);
  { // arazi: 48x48 ızgara, karo boyunca
    const [tx, ty] = key.split('_').map(Number), n = 2 ** 14, x1 = (((tx + 1) / n) - 0.5) * TWOPI_RE - ax, z1 = (((ty + 1) / n) - 0.5) * TWOPI_RE - az, N = 48;
    const pos = [], col = [], idx = [], base = new THREE.Color(urban ? '#8d8a83' : '#7f8652'), alt = new THREE.Color(urban ? '#85827b' : '#8c8a58');
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x1 * i / N, z = z1 * j / N, h = hl(x, z); pos.push(x, h - 0.15, z);
      const c = base.clone().lerp(alt, hash(i + tx, j + ty)); if (!urban && h > 1800) c.lerp(new THREE.Color('#9a9488'), Math.min(1, (h - 1800) / 800)); col.push(c.r, c.g, c.b); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    grp.add(new THREE.Mesh(g, terrMat));
  }
  // alanlar + ağaçlar
  const ap = [], ac = [], trees = [];
  for (const a of T.a || []) {
    const pts = decode(a, 1, ox, oy).map(p => [p[0] - ax, p[1] - az]), col = new THREE.Color(AREA_COL[a[0]] || '#999');
    const y = a[0] == 'w' ? 0.09 : 0.06;
    let tri; try { tri = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []); } catch (e) { continue; }
    const wl = a[0] == 'w' ? Math.min(...pts.map(q => hl(q[0], q[1]))) : 0;
    for (const t of tri) for (const k of [t[0], t[2], t[1]]) { ap.push(pts[k][0], (a[0] == 'w' ? wl + 0.3 : y + 0.2 + hl(pts[k][0], pts[k][1])), pts[k][1]); ac.push(col.r, col.g, col.b); }
    if ((a[0] == 'p' || a[0] == 'f') && trees.length < 400) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
      const n = Math.min(120, (x1 - x0) * (z1 - z0) / (a[0] == 'f' ? 120 : 260));
      for (let i = 0; i < n * 2 && trees.length < 400; i++) { const x = x0 + hash(i, ox) * (x1 - x0), z = z0 + hash(oy, i) * (z1 - z0); if (pip(pts, x, z)) trees.push([x, z, 0.7 + hash(i, i) * 0.6]); }
    }
  }
  if (ap.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(ac, 3)); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, areaMat)); }
  if (trees.length) {
    const ic = new THREE.InstancedMesh(crownGeo, crownMat, trees.length), it = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length), m = new THREE.Matrix4();
    trees.forEach((t, i) => { m.makeScale(t[2], t[2], t[2]); m.setPosition(t[0], hl(t[0], t[1]) - 0.2, t[1]); ic.setMatrixAt(i, m); it.setMatrixAt(i, m); }); grp.add(ic, it);
  }
  // binalar
  const W = [0, 1, 2, 3].map(() => ({p: [], u: [], c: []})), rp = [], rc = [];
  const PAST = ['#efe3c4', '#f2d2b0', '#e9d98f', '#e8b9a0', '#cfdcb3', '#c9d9e3', '#f4f1ea', '#e6c8c8', '#d8c9a8'];
  const wall = (G, a, c, y0, y1, u0, u1, v0, v1, col) => { G.p.push(a[0], y0, a[1], c[0], y0, c[1], c[0], y1, c[1], a[0], y0, a[1], c[0], y1, c[1], a[0], y1, a[1]); G.u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); for (let k = 0; k < 6; k++) G.c.push(col.r, col.g, col.b); };
  (T.b || []).forEach((b, bi) => {
    const pts = decode(b, 1, ox, oy).map(p => [p[0] - ax, p[1] - az]); if (pts.length < 3) return;
    const hr = hash(b[2] | 0, (b[3] | 0) + bi);
    const floors = b[0] ? Math.max(1, Math.round(b[0] / 10 / 3)) : urban ? 4 + Math.floor(hr * 3) : 1 + Math.floor(hr * 2.5);
    const shop = urban && floors >= 3 && hash(bi, 9) < 0.75, gh = shop ? 3.6 : 0, h = gh + (floors - (shop ? 1 : 0)) * 3;
    const col = new THREE.Color(PAST[Math.floor(hash(bi, 13) * PAST.length)]).offsetHSL(0, 0, (hash(bi, 7) - 0.5) * 0.08);
    const scol = new THREE.Color('#ffffff'), G = W[Math.floor(hash(bi, 3) * 3)];
    let ar = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length]; ar += a[0] * c[1] - c[0] * a[1]; }
    let per = 0; const hs = pts.map(q => hl(q[0], q[1])), b0 = Math.min(...hs) - 1.5, b1 = Math.max(...hs);
    for (let i = 0; i < pts.length; i++) {
      let a = pts[i], c = pts[(i + 1) % pts.length]; if (ar > 0) [a, c] = [c, a];
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]), u0 = Math.round(per / 7 * 2) / 2, u1 = u0 + Math.max(0.5, Math.round(l / 7 * 2) / 2);
      if (b1 - b0 > 2) wall(W[3], a, c, b0, b1 - 0.1, u0, u1, 0, 0.001, col.clone().multiplyScalar(0.8));
      if (shop) wall(W[3], a, c, b1, b1 + gh, u0, u1, 0, 1, scol);
      wall(G, a, c, b1 + gh, b1 + h, u0, u1, 0, (h - gh) / 3, col); per += l;
    }
    const rcol = hash(bi, 11) < 0.35 ? new THREE.Color('#b0553c') : new THREE.Color().setHSL(0, 0, 0.5 + hash(bi, 5) * 0.2);
    try { for (const t of THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), [])) for (const k of (ar > 0 ? [t[0], t[1], t[2]] : [t[0], t[2], t[1]])) { rp.push(pts[k][0], b1 + h, pts[k][1]); rc.push(rcol.r, rcol.g, rcol.b); } } catch (e) {}
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const wp = pts.map(p => [p[0] + ax, p[1] + az]);
    for (const p of wp) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    tile.blds.push(wp); gadd(bldGrid, x0, z0, x1, z1, wp, tile.keysB);
  });
  W.forEach((G, i) => { if (!G.p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3)); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, wallMats[i])); });
  if (rp.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, roofMat)); }
  S.add(grp); tiles.set(key, tile);
}
function pip(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) != (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
function ribbon(G, pts, w, y, vs) {
  let d = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    let sc = 1; if (i > 0 && i < pts.length - 1) { const d1x = p[0] - a[0], d1z = p[1] - a[1], l1 = Math.hypot(d1x, d1z) || 1; const cos = (d1x / l1) * dx + (d1z / l1) * dz; sc = 1 / Math.max(0.5, Math.sqrt((1 + cos) / 2)); }
    if (i) d += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    const nx = -dz * w / 2 * sc, nz = dx * w / 2 * sc, o = G.p.length / 3;
    G.p.push(p[0] + nx, y + hl(p[0] + nx, p[1] + nz), p[1] + nz, p[0] - nx, y + hl(p[0] - nx, p[1] - nz), p[1] - nz); G.u.push(0, d / vs, 1, d / vs);
    if (i) G.i.push(o - 2, o, o - 1, o - 1, o, o + 1);
  }
}
function disc(G, p, r, y) { y += hl(p[0], p[1]); const o = G.p.length / 3; G.p.push(p[0], y, p[1]); G.u.push(0.5, 0.5); for (let k = 0; k <= 14; k++) { const a = k / 14 * Math.PI * 2; G.p.push(p[0] + Math.cos(a) * r, y, p[1] + Math.sin(a) * r); G.u.push(0.5, 0.5); if (k) G.i.push(o, o + k + 1, o + k); } }
function addMesh(grp, G, mat) { if (!G.p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2)); g.setIndex(G.i); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, mat)); }
function dropTile(key) {
  const t = tiles.get(key); if (!t) return; S.remove(t.grp);
  t.grp.traverse(o => { if (o.geometry && o.geometry !== crownGeo && o.geometry !== trunkGeo) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose && o.dispose(); });
  gremove(segGrid, t.keysS, new Set(t.segs)); gremove(bldGrid, t.keysB, new Set(t.blds)); tiles.delete(key);
}
let wantKeys = [];
function updateTiles() {
  const lon = iMX(P.x), lat = iMZ(P.z), [tx, ty] = tileOf(lon, lat, 14);
  const want = []; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) want.push([tx + dx, ty + dy]);
  want.sort((a, b) => Math.hypot(a[0] - tx, a[1] - ty) - Math.hypot(b[0] - tx, b[1] - ty));
  wantKeys = want;
  for (const k of [...tiles.keys()]) { const [x, y] = k.split('_').map(Number); if (Math.abs(x - tx) > 2 || Math.abs(y - ty) > 2) dropTile(k); }
  for (const k of [...bundles.keys()]) { const [x, y] = k.split('_').map(Number); if (Math.abs(x - (tx >> 2)) > 2 || Math.abs(y - (ty >> 2)) > 2) bundles.delete(k); }
}
function buildStep() { // her karede en fazla bir karo kur
  let missing = 0;
  for (const [x, y] of wantKeys) {
    const k = x + '_' + y; if (tiles.has(k)) continue;
    const B = getBundle((x >> 2) + '_' + (y >> 2)); if (!B) { missing++; continue; }
    if (B[k]) { buildTile(k, B[k]); return missing + 1; } else tiles.set(k, {grp: new THREE.Group(), segs: [], blds: [], keysS: [], keysB: [], roads: []});
  }
  return missing;
}
// ---------- çizgi film arabalar
function makeCar(color) {
  const g = new THREE.Group(), body = new THREE.MeshLambertMaterial({color}), dark = new THREE.MeshLambertMaterial({color: '#20262c'}), white = new THREE.MeshBasicMaterial({color: '#fffbe0'}), redl = new THREE.MeshBasicMaterial({color: '#ff3030'}), tire = new THREE.MeshLambertMaterial({color: '#151515'}), rim = new THREE.MeshLambertMaterial({color: '#e8e8e8'});
  const B = (w, h, d, m, x, y, z, r) => { const geo = new THREE.BoxGeometry(w, h, d); const b = new THREE.Mesh(geo, m); b.position.set(x, y, z); if (r) b.rotation.x = r; g.add(b); return b; };
  B(2.0, 0.7, 4.2, body, 0, 0.75, 0); B(1.75, 0.65, 2.1, body, 0, 1.4, 0.25); B(1.8, 0.5, 1.9, dark, 0, 1.38, 0.25); B(1.9, 0.12, 0.4, body, 0, 1.73, 0.25);
  B(0.42, 0.22, 0.06, white, -0.6, 0.85, -2.11); B(0.42, 0.22, 0.06, white, 0.6, 0.85, -2.11); B(0.45, 0.2, 0.06, redl, -0.62, 0.9, 2.11); B(0.45, 0.2, 0.06, redl, 0.62, 0.9, 2.11);
  B(2.06, 0.18, 4.3, dark, 0, 0.42, 0);
  const tg = new THREE.CylinderGeometry(0.48, 0.48, 0.42, 14); tg.rotateZ(Math.PI / 2); const rg = new THREE.CylinderGeometry(0.26, 0.26, 0.44, 10); rg.rotateZ(Math.PI / 2);
  for (const [x, z] of [[-0.95, -1.35], [0.95, -1.35], [-0.95, 1.35], [0.95, 1.35]]) { const t = new THREE.Mesh(tg, tire); t.position.set(x, 0.48, z); g.add(t); const r = new THREE.Mesh(rg, rim); r.position.set(x, 0.48, z); g.add(r); }
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.6), new THREE.MeshBasicMaterial({color: '#000', transparent: true, opacity: .3, depthWrite: false})); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.22; g.add(sh);
  return g;
}
const car = makeCar('#e30a17'); S.add(car);
const P = {y: 0, pitch: 0, x: 0, z: 0, h: 0, v: 0, steer: 0, nitro: 0.6, cam: 0, off: false, slip: 0};
// ---------- trafik
const traffic = [], TCOL = ['#ffd23f', '#2f7de1', '#ffffff', '#3cbf5a', '#f28c28', '#9b59d0', '#1e1e1e', '#e8e8e8', '#ffcf00'];
function spawnTraffic() {
  if (traffic.length >= 22) return;
  const cands = []; for (const t of tiles.values()) for (const r of t.roads) if (r.cls <= 7 && r.pts.length > 1) { const p = r.pts[0]; const d = Math.hypot(p[0] - P.x, p[1] - P.z); if (d > 120 && d < 450) cands.push(r); }
  if (!cands.length) return;
  const r = cands[Math.floor(Math.random() * cands.length)], dir = r.ow ? 1 : (Math.random() < .5 ? 1 : -1);
  const m = makeCar(TCOL[Math.floor(Math.random() * TCOL.length)]); S.add(m);
  traffic.push({m, r, i: dir > 0 ? 0 : r.pts.length - 1, dir, t: 0, v: r.cls <= 2 ? 26 : r.cls <= 4 ? 15 : 10, x: 0, z: 0, h: 0});
}
function nextRoad(c) { // uç noktada bağlanan yolu seç
  const end = c.r.pts[c.i]; const opts = [];
  for (const t of tiles.values()) for (const r of t.roads) { if (r === c.r || r.cls > 7) continue;
    const a = r.pts[0], b = r.pts[r.pts.length - 1];
    if (Math.abs(a[0] - end[0]) < 1 && Math.abs(a[1] - end[1]) < 1) opts.push([r, 1]);
    else if (!r.ow && Math.abs(b[0] - end[0]) < 1 && Math.abs(b[1] - end[1]) < 1) opts.push([r, -1]); }
  if (!opts.length) { if (c.r.ow) return false; c.dir *= -1; return true; }
  const [r, d] = opts[Math.floor(Math.random() * opts.length)]; c.r = r; c.dir = d; c.i = d > 0 ? 0 : r.pts.length - 1; return true;
}
function stepTraffic(dt) {
  for (let k = traffic.length - 1; k >= 0; k--) {
    const c = traffic[k];
    let j = c.i + c.dir;
    if (j < 0 || j >= c.r.pts.length) { if (!nextRoad(c)) { S.remove(c.m); traffic.splice(k, 1); continue; } c.t = 0; j = c.i + c.dir; if (j < 0 || j >= c.r.pts.length) continue; }
    const a = c.r.pts[c.i], b = c.r.pts[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01;
    const dp = Math.hypot(c.x - P.x, c.z - P.z), ahead = Math.sin(c.h) * (P.x - c.x) - Math.cos(c.h) * (P.z - c.z);
    const v = dp < 12 && ahead > 0 ? 0 : c.v; c.t += v * dt / L;
    if (c.t >= 1) { c.t = 0; c.i = j; continue; }
    const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, off = c.r.ow ? 0 : c.r.w / 4;
    c.x = a[0] + (b[0] - a[0]) * c.t + nx * off; c.z = a[1] + (b[1] - a[1]) * c.t + nz * off;
    const th = Math.atan2(b[0] - a[0], -(b[1] - a[1])); let d = ((th - c.h + Math.PI * 3) % (Math.PI * 2)) - Math.PI; c.h += d * Math.min(1, dt * 8);
    c.m.position.set(c.x - OX, H(c.x, c.z) + 0.15, c.z - OZ); c.m.rotation.y = -c.h;
    if (dp > 650) { S.remove(c.m); traffic.splice(k, 1); continue; }
    if (dp < 3.6) { const ux = (P.x - c.x) / (dp || 1), uz = (P.z - c.z) / (dp || 1); P.x += ux * (3.6 - dp); P.z += uz * (3.6 - dp); P.v *= 0.6; shake = 0.5; }
  }
}
// ---------- girdi
const K = {};
addEventListener('keydown', e => { const k = e.key.toLowerCase(); K[k] = 1; if (k.startsWith('arrow') || k == ' ') e.preventDefault();
  if (k == 'm') toggleMap(); if (k == 'c') P.cam = (P.cam + 1) % 3; if (k == 'r') snapToRoad(); if (k == 'escape') { closeMap(); openMenu(); } });
addEventListener('keyup', e => K[e.key.toLowerCase()] = 0);
addEventListener('blur', () => { for (const k in K) K[k] = 0; });
for (const b of document.querySelectorAll('#touch button')) { const k = 't' + b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); K[k] = 1; }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => K[k] = 0); }
$('bc').onclick = () => P.cam = (P.cam + 1) % 3; $('bm').onclick = openMenu; $('bmap').onclick = toggleMap; $('br').onclick = snapToRoad; $('bopen').onclick = () => { openMap(); };
// ---------- yol sorguları
function nearRoad(x, z, rad = 1) {
  let best = 1e9, seg = null; const i0 = Math.floor(x / GC), j0 = Math.floor(z / GC);
  for (let i = i0 - rad; i <= i0 + rad; i++) for (let j = j0 - rad; j <= j0 + rad; j++) { const a = segGrid.get(i + ',' + j); if (!a) continue;
    for (const s of a) { const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1; let t = ((x - s[0]) * dx + (z - s[1]) * dz) / l2; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(x - s[0] - t * dx, z - s[1] - t * dz) - s[4] / 2; if (d < best) { best = d; seg = s; } } }
  return [best, seg];
}
function inBuilding(x, z) { const a = bldGrid.get(gkey(x, z)); if (!a) return false; for (const p of a) if (pip(p, x, z)) return true; return false; }
let spawnPending = false;
function snapToRoad() {
  let [d, s] = nearRoad(P.x, P.z, 6);
  if (!s) { // en yakın ana yolu bul
    let bd = 1e9; for (const t of tiles.values()) for (const q of t.segs) { const dd = Math.hypot((q[0] + q[2]) / 2 - P.x, (q[1] + q[3]) / 2 - P.z) / (q[6] <= 5 ? 3 : 1); if (dd < bd) { bd = dd; s = q; } }
  }
  if (!s) return false;
  P.x = (s[0] + s[2]) / 2; P.z = (s[1] + s[3]) / 2; P.h = Math.atan2(s[2] - s[0], -(s[3] - s[1])); P.v = 0;
  if (!s[7]) { P.x += Math.cos(P.h) * s[4] / 4; P.z += Math.sin(P.h) * s[4] / 4; }
  return true;
}
// ---------- akış
let running = false, place = '', shake = 0;
function openMenu() { running = false; $('menu').style.display = 'flex'; }
$('cities').innerHTML = Object.keys(CITIES).map(c => `<button data-c="${c}">${c}</button>`).join('');
$('cities').onclick = e => { const b = e.target.closest('button'); if (b) teleport(...CITIES[b.dataset.c], b.dataset.c); };
function teleport(lat, lon, name) {
  for (const k of [...tiles.keys()]) dropTile(k); for (const c of traffic) S.remove(c.m); traffic.length = 0;
  OX = MX(lon); OZ = MZ(lat); P.x = OX; P.z = OZ; P.v = 0; P.h = 0; place = name || (lat.toFixed(3) + '°K ' + lon.toFixed(3) + '°D');
  $('menu').style.display = 'none'; closeMap(); spawnPending = true; running = false; updateTiles();
  cam.position.set(0, 6, 12);
}
function rebase() { // kayan başlangıç: büyük koordinatlarda titremeyi önler
  if (Math.abs(P.x - OX) < 2000 && Math.abs(P.z - OZ) < 2000) return;
  const dx = P.x - OX, dz = P.z - OZ; OX = P.x; OZ = P.z;
  for (const t of tiles.values()) { t.grp.position.x -= dx; t.grp.position.z -= dz; }
  cam.position.x -= dx; cam.position.z -= dz;
}
// ---------- fizik
let tick = 0, curName = '', curCls = 0;
function step(dt) {
  const f = K.w || K.arrowup || K.tf, b = K.s || K.arrowdown || K.tb, l = K.a || K.arrowleft || K.tl, r = K.d || K.arrowright || K.tr, hb = K[' '];
  const n = (K.shift || K.n || K.tn) && P.nitro > 0.02 && f;
  const [od, seg] = nearRoad(P.x, P.z); P.off = od > 2;
  const vmax = n ? 95 : P.off ? 22 : (seg && seg[6] <= 2 ? 70 : 52);
  if (f) P.v += (n ? 24 : P.v < 0 ? 20 : 11 * (1 - P.v / vmax) + 2.5) * dt;
  else if (b) P.v -= (P.v > 0 ? 26 : 7) * dt;
  else P.v -= Math.sign(P.v) * Math.min(Math.abs(P.v), 3.5 * dt);
  if (hb) P.v -= Math.sign(P.v) * Math.min(Math.abs(P.v), 14 * dt);
  if (P.v > vmax) P.v -= Math.min(P.v - vmax, (P.off ? 25 : 9) * dt);
  P.v = Math.max(-14, P.v);
  P.nitro = Math.max(0, Math.min(1, P.nitro + (n ? -0.24 : 0.04) * dt));
  const tgt = (r ? 1 : 0) - (l ? 1 : 0); P.steer += (tgt - P.steer) * Math.min(1, dt * 7);
  const sp = Math.abs(P.v);
  const grip = hb ? 1.7 : 1;
  P.h += P.steer * Math.min(1, sp / 5) * (1.7 - Math.min(1.05, sp / 65)) * grip * Math.sign(P.v || 1) * dt;
  P.slip += ((hb && sp > 10 ? P.steer * 0.5 : 0) - P.slip) * Math.min(1, dt * 3);
  if (!P.off && seg && Math.abs(tgt) < 0.1 && sp > 6 && !hb) { // hafif yol takibi
    let a = Math.atan2(seg[2] - seg[0], -(seg[3] - seg[1])), d = ((a - P.h) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    if (Math.abs(d) > Math.PI / 2) d = ((a + Math.PI - P.h) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    if (Math.abs(d) < 0.4) P.h += d * Math.min(1, dt * 2.2);
  }
  if (!(hb && Math.abs(P.v) < 1)) P.v -= 9.81 * Math.sin(P.pitch) * dt * 0.8; else P.v = 0;
  const mh = P.h - P.slip;
  const nx = P.x + Math.sin(mh) * P.v * dt, nz = P.z - Math.cos(mh) * P.v * dt;
  if (inBuilding(nx, nz) && nearRoad(nx, nz)[0] > 0) { P.v *= -0.3; shake = 0.6; } else { P.x = nx; P.z = nz; }
  if (seg && !P.off) { curName = seg[5]; curCls = seg[6]; } else if (P.off) { curName = ''; curCls = 0; }
  return n;
}
function camUpdate(dt, n) {
  const fx = Math.sin(P.h), fz = -Math.cos(P.h), sp = Math.abs(P.v), lx = P.x - OX, lz = P.z - OZ;
  const cfg = [[9, 3.6], [16, 7.5], [0.3, 1.25]][P.cam];
  if (P.cam == 2) cam.position.set(lx + fx * 0.3, P.y + cfg[1], lz + fz * 0.3);
  else { const k = Math.min(1, dt * 5); cam.position.x += (lx - fx * cfg[0] - cam.position.x) * k; cam.position.z += (lz - fz * cfg[0] - cam.position.z) * k; cam.position.y += (Math.max(P.y + cfg[1], H(cam.position.x + OX, cam.position.z + OZ) + 1.5) - cam.position.y) * k; }
  if (shake > 0) { cam.position.x += (Math.random() - .5) * shake; cam.position.y += (Math.random() - .5) * shake * 0.5; shake = Math.max(0, shake - dt * 2); }
  cam.lookAt(lx + fx * 8, P.y + 1.3 + Math.sin(P.pitch) * 8, lz + fz * 8);
  const fov = 60 + sp * 0.16 + (n ? 12 : 0); cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix();
}
// ---------- mini harita
function mini() {
  const c = $('mini'), d = Math.min(2, devicePixelRatio), w = c.clientWidth; if (c.width != w * d) c.width = c.height = w * d;
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#d9d2bd'; g.fillRect(0, 0, w, w);
  g.save(); g.translate(w / 2, w / 2); g.rotate(-P.h); const sc = w / 520; g.scale(sc, sc); g.translate(-P.x, -P.z); g.lineCap = 'round';
  g.fillStyle = '#a9a294'; for (const t of tiles.values()) for (const b of t.blds) { const p = b[0]; if (Math.abs(p[0] - P.x) > 380 || Math.abs(p[1] - P.z) > 380) continue; g.beginPath(); b.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.fill(); }
  for (const pass of [0, 1]) for (const t of tiles.values()) for (const s of t.segs) { if (Math.abs(s[0] - P.x) > 380 || Math.abs(s[1] - P.z) > 380) continue;
    g.strokeStyle = pass ? (s[6] <= 2 ? '#f6a623' : s[6] <= 4 ? '#ffe17a' : '#fff') : '#8a8478'; g.lineWidth = Math.max(5, s[4]) + (pass ? 0 : 3); g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); g.stroke(); }
  g.fillStyle = '#ffd23f'; for (const tc of traffic) { g.fillRect(tc.x - 3, tc.z - 3, 6, 6); }
  g.restore(); g.fillStyle = '#e30a17'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, w / 2 - 9); g.lineTo(w / 2 + 7, w / 2 + 7); g.lineTo(w / 2 - 7, w / 2 + 7); g.closePath(); g.fill(); g.stroke();
}
// ---------- büyük harita (genel bakış verisi)
const OV = new Map(); let ovLoading = false, mapView = {cx: 35, cy: 39, s: 70};
const mc = $('mapc');
function loadOverview() {
  if (ovLoading || !INDEX) return; ovLoading = true;
  loadBin('data/ov.txt').then(all => { for (const k in all) { const j = all[k]; const roads = j.map(([cls, name, q]) => { const pts = []; let x = 0, y = 0; for (let i = 0; i < q.length; i += 2) { x += q[i]; y += q[i + 1]; pts.push([x / 1e5, y / 1e5]); } return {cls, pts}; }); OV.set(k, roads); } drawMap(); }).catch(() => { ovLoading = false; });
}
function openMap() { $('menu').style.display = 'none'; running = false; $('map').style.display = 'flex'; loadOverview(); if (place) { mapView.cx = iMX(P.x); mapView.cy = iMZ(P.z); mapView.s = Math.max(mapView.s, 400); } requestAnimationFrame(drawMap); }
function closeMap() { $('map').style.display = 'none'; if (!place) $('menu').style.display = 'flex'; else if (!spawnPending) running = true; }
function toggleMap() { $('map').style.display == 'flex' ? closeMap() : openMap(); }
$('mapx').onclick = closeMap;
const mproj = (lon, lat, W, H) => [W / 2 + (lon - mapView.cx) * mapView.s, H / 2 - (lat - mapView.cy) * mapView.s * 1.3];
function drawMap() {
  const d = Math.min(2, devicePixelRatio), W = mc.clientWidth, H = mc.clientHeight; if (!W) return;
  if (mc.width != W * d || mc.height != H * d) { mc.width = W * d; mc.height = H * d; }
  const g = mc.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#16303f'; g.fillRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
  for (const cls of [3, 13, 2, 12, 1, 11]) { g.strokeStyle = cls % 10 == 1 ? '#ff8a3d' : cls % 10 == 2 ? '#ffd23f' : '#c9d6dc'; g.lineWidth = cls % 10 == 3 ? 0.8 : 1.6; g.beginPath();
    for (const roads of OV.values()) for (const r of roads) { if (r.cls != cls) continue; r.pts.forEach((p, i) => { const [x, y] = mproj(p[0], p[1], W, H); i ? g.lineTo(x, y) : g.moveTo(x, y); }); } g.stroke(); }
  g.font = '800 15px Saira Condensed'; g.textAlign = 'center';
  for (const [n, [la, lo]] of Object.entries(CITIES)) { if (n.includes('·') && !n.endsWith('Taksim') && !n.endsWith('Kızılay') && !n.endsWith('Alsancak')) continue; const [x, y] = mproj(lo, la, W, H); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); g.fillText(n.split(' ·')[0], x, y - 8); }
  if (place) { const [x, y] = mproj(iMX(P.x), iMZ(P.z), W, H); g.fillStyle = '#e30a17'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.stroke(); }
  if (!OV.size) { g.fillStyle = '#fff'; g.fillText('Yol ağı yükleniyor…', W / 2, H / 2); }
}
let drag = null, moved = 0; const ptrs = new Map();
mc.addEventListener('pointerdown', e => { mc.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); drag = [e.clientX, e.clientY]; moved = 0; });
mc.addEventListener('pointermove', e => { if (!ptrs.has(e.pointerId)) return; const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size == 2) { const [a, b] = [...ptrs.values()]; const others = [...ptrs.entries()].find(([k]) => k != e.pointerId)[1]; const d0 = Math.hypot(prev[0] - others[0], prev[1] - others[1]), d1 = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d0 > 0) mapView.s *= d1 / d0; moved += 10; }
  else { const dx = e.clientX - prev[0], dy = e.clientY - prev[1]; moved += Math.abs(dx) + Math.abs(dy); mapView.cx -= dx / mapView.s; mapView.cy += dy / mapView.s / 1.3; }
  drawMap(); });
mc.addEventListener('pointerup', e => { ptrs.delete(e.pointerId); if (moved < 6 && ptrs.size == 0) { const r = mc.getBoundingClientRect(), W = r.width, H = r.height; const lon = mapView.cx + (e.clientX - r.left - W / 2) / mapView.s, lat = mapView.cy - (e.clientY - r.top - H / 2) / mapView.s / 1.3; teleport(lat, lon); } });
mc.addEventListener('wheel', e => { e.preventDefault(); const f = Math.exp(-e.deltaY * 0.0015); const r = mc.getBoundingClientRect(); const mx = (e.clientX - r.left - r.width / 2) / mapView.s, my = (e.clientY - r.top - r.height / 2) / mapView.s / 1.3; mapView.cx += mx * (1 - 1 / f); mapView.cy -= my * (1 - 1 / f); mapView.s = Math.max(20, Math.min(20000, mapView.s * f)); drawMap(); }, {passive: false});
addEventListener('resize', () => { if ($('map').style.display == 'flex') drawMap(); });
// ---------- oyun içi fotoğraf modu (Mapillary) — yalnızca kendi sitemizde (GitHub Pages) çalışır
const INGAME_PHOTO = !/claude\.ai|claudeusercontent|anthropic/.test(location.hostname) && location.protocol.startsWith('http');
let mlyViewer = null, mlyLoading = null, photoOn = false;
const mlyToken = () => { if (window.MLY_TOKEN && window.MLY_TOKEN.startsWith('MLY|')) return window.MLY_TOKEN; try { return localStorage.getItem('mly_token') || ''; } catch (e) { return ''; } };
function loadMly() {
  if (mlyLoading) return mlyLoading;
  mlyLoading = new Promise((res, rej) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://unpkg.com/mapillary-js@4.1.2/dist/mapillary.css'; document.head.appendChild(l);
    const sc = document.createElement('script'); sc.src = 'https://unpkg.com/mapillary-js@4.1.2/dist/mapillary.js'; sc.onload = res; sc.onerror = () => { mlyLoading = null; rej(new Error('Mapillary yüklenemedi')); }; document.head.appendChild(sc); });
  return mlyLoading;
}
async function openPhoto() {
  if (!place) return;
  if (!INGAME_PHOTO) { location.href = 'https://esatayhan2-star.github.io/T-rkiye-Sokaklar-/'; return; }
  photoOn = true; running = false; $('photo').style.display = 'block';
  const tok = mlyToken(); if (!tok) { $('phk').style.display = 'flex'; $('phtok').value = ''; setTimeout(() => { $('phtok').value = ''; $('phtok').focus(); }, 50); return; }
  $('phk').style.display = 'none'; $('phs').textContent = 'En yakın fotoğraf aranıyor…';
  const lat = iMZ(P.z), lon = iMX(P.x);
  try {
    await loadMly(); let best = null;
    for (const d of [0.0004, 0.0012, 0.003]) {
      const r = await fetch(`https://graph.mapillary.com/images?access_token=${encodeURIComponent(tok)}&fields=id,computed_geometry,computed_compass_angle&bbox=${lon - d},${lat - d},${lon + d},${lat + d}&limit=30`);
      const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || ('HTTP ' + r.status));
      let bd = 1e9; for (const im of j.data || []) { const c = im.computed_geometry && im.computed_geometry.coordinates; if (!c) continue;
        let da = Math.abs((((im.computed_compass_angle || 0) - P.h * 180 / Math.PI) % 360 + 540) % 360 - 180) / 180; const dd = Math.hypot((c[0] - lon) * 85000, (c[1] - lat) * 111000) + da * 25; if (dd < bd) { bd = dd; best = im; } }
      if (best) break;
    }
    if (!photoOn) return;
    if (!best) { $('phs').textContent = 'Bu noktanın yakınında fotoğraf yok. Ana caddelerde dene.'; return; }
    $('phs').textContent = 'Oklarla sokakta ilerle';
    if (!mlyViewer) { mlyViewer = new mapillary.Viewer({accessToken: tok, container: 'mly', imageId: best.id, component: {cover: false}}); addEventListener('resize', () => mlyViewer && mlyViewer.resize()); }
    else { mlyViewer.resize(); await mlyViewer.moveTo(best.id); }
  } catch (e) { $('phs').textContent = 'Hata: ' + e.message + (/token|OAuth|auth/i.test(e.message) ? ' (anahtarı kontrol et)' : ''); if (/token|OAuth|auth/i.test(e.message)) { try { localStorage.removeItem('mly_token'); } catch (x) {} } }
}
function closePhoto() { photoOn = false; $('photo').style.display = 'none'; if (place && !spawnPending) running = true; }
$('phx').onclick = closePhoto; $('phcancel').onclick = closePhoto;
$('phsave').onclick = () => { const t = $('phtok').value.trim(); if (!t) return; try { localStorage.setItem('mly_token', t); } catch (e) {} openPhoto(); };
addEventListener('keydown', e => { if (e.key.toLowerCase() == 'f' && e.target.tagName != 'INPUT') { photoOn ? closePhoto() : openPhoto(); } });
if (INGAME_PHOTO) { const b = $('bph'); b.removeAttribute('href'); b.removeAttribute('target'); b.removeAttribute('rel'); b.style.cursor = 'pointer'; b.textContent = '📷 Fotoğraf (F)'; b.onclick = e => { e.preventDefault(); openPhoto(); }; }
// ---------- döngü
let last = performance.now(), loadWait = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; let n = false;
  if (place) {
    const missing = buildStep();
    if (spawnPending) { $('st').style.display = 'block'; $('st').textContent = 'Harita yükleniyor…'; loadWait += dt;
      if ((missing == 0 && wantKeys.every(([x, y]) => tiles.has(x + '_' + y))) || loadWait > 20) { spawnPending = false; loadWait = 0; if (!snapToRoad()) { $('st').textContent = 'Burada yol yok, haritadan başka bir yer seç.'; setTimeout(() => $('st').style.display = 'none', 3000); } else $('st').style.display = 'none'; running = true; } }
    else if (missing) { $('st').style.display = 'block'; $('st').textContent = 'Bölge yükleniyor…'; } else $('st').style.display = 'none';
    if (running) { n = step(dt); if (tick % 20 == 0) { updateTiles(); rebase(); } if (tick % 40 == 0) spawnTraffic(); stepTraffic(dt); tick++; }
    P.y = H(P.x, P.z) + 0.15; lastH = P.y; { const fx = Math.sin(P.h), fz = -Math.cos(P.h); P.pitch += (Math.atan2(H(P.x + fx * 2, P.z + fz * 2) - H(P.x - fx * 2, P.z - fz * 2), 4) - P.pitch) * 0.3; }
    car.position.set(P.x - OX, P.y, P.z - OZ); car.rotation.order = 'YXZ'; car.rotation.x = P.pitch; car.rotation.y = -(P.h - P.slip); car.rotation.z = -P.steer * Math.min(1, Math.abs(P.v) / 40) * 0.06;
    camUpdate(dt, n); sun.position.set(P.x - OX + 300, 500, P.z - OZ + 150); sun.target.position.set(P.x - OX, 0, P.z - OZ); sun.target.updateMatrixWorld();
    ground.position.set(P.x - OX, P.y - 40, P.z - OZ);
    $('sv').textContent = Math.round(Math.abs(P.v) * 3.6); $('nf').style.width = (P.nitro * 100) + '%';
    $('ist').textContent = curName || (P.off ? 'Yol dışı' : NAMES[curCls] || place); $('isn').textContent = place + ' · ' + iMZ(P.z).toFixed(4) + '°K ' + iMX(P.x).toFixed(4) + '°D';
    mini();
    if (!INGAME_PHOTO && tick % 30 == 0) $('bph').href = 'https://www.mapillary.com/app/?lat=' + iMZ(P.z).toFixed(6) + '&lng=' + iMX(P.x).toFixed(6) + '&z=18';
  }
  R.render(S, cam); requestAnimationFrame(loop);
}
cam.position.set(0, 50, 100); cam.lookAt(0, 0, 0);
requestAnimationFrame(loop);
}
