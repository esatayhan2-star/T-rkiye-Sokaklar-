// Klasik araba modelleri — 70'ler, 80'ler ve 90'lar Türkiye sokaklarının ruhunu taşıyan, marka/logo içermeyen özgün tasarımlar.
// Yan profil çıkarımı (extrude) + cam ev, krom/plastik tampon, far, stop, ızgara, ayna, kapı çizgileri, plaka, jant kapağı.
(function () {
const T = THREE, PI = Math.PI, merge = Human.merge;
const MAT = new T.MeshLambertMaterial({vertexColors: true});
// tip: L uzunluk, W genişlik, belt bel çizgisi, hf kaput ön yüksekliği, ht bagaj arka yüksekliği, Xa..Xd cam ev (öne +), R tavan, wf/wr aks konumu, r tekerlek
const TYPES = {
  kirlangic: {mdl: 'hb80', ad: 'Kırlangıç', yil: 1977, L: 3.05, W: 1.4, belt: .8, hf: .66, ht: .82, Xa: .62, Xb: .25, Xc: -.52, Xd: -.95, R: 1.32, wf: 1.0, wr: -.88, r: .27, kapi: 2, far: 'yuvarlak', tampon: 'krom', izgara: 0, fiyat: 0, hiz: 32, ivme: 7},
  atmaca: {mdl: 's124', ad: 'Atmaca', yil: 1972, L: 4.25, W: 1.64, belt: .93, hf: .86, ht: .93, Xa: .58, Xb: .08, Xc: -.98, Xd: -1.35, R: 1.38, wf: 1.36, wr: -1.18, r: .3, kapi: 4, far: 'cift', tampon: 'krom', izgara: 1, fiyat: 15000, hiz: 40, ivme: 9},
  ceylan: {mdl: 's124', ad: 'Ceylan', yil: 1976, L: 4.35, W: 1.63, belt: .9, hf: .8, ht: .86, Xa: .62, Xb: .1, Xc: -.78, Xd: -1.58, R: 1.38, wf: 1.4, wr: -1.12, r: .3, kapi: 4, far: 'kare', tampon: 'krom', izgara: 2, fiyat: 22000, hiz: 42, ivme: 9.5},
  marti: {mdl: 'hb80', ad: 'Martı', yil: 1990, L: 3.68, W: 1.56, belt: .92, hf: .78, ht: .95, Xa: .62, Xb: .05, Xc: -1.55, Xd: -1.75, R: 1.44, wf: 1.18, wr: -1.18, r: .29, kapi: 4, far: 'serit', tampon: 'plastik', izgara: 3, fiyat: 30000, hiz: 46, ivme: 10.5},
  yaban: {mdl: 'seda', ad: 'Yaban', yil: 1987, L: 4.3, W: 1.7, belt: .92, hf: .8, ht: .92, Xa: .65, Xb: .02, Xc: -.95, Xd: -1.42, R: 1.4, wf: 1.38, wr: -1.15, r: .3, kapi: 4, far: 'serit', tampon: 'plastik', izgara: 4, fiyat: 45000, hiz: 50, ivme: 11.5},
  turna: {mdl: 'sed9', ad: 'Turna', yil: 1985, L: 4.4, W: 1.68, belt: .93, hf: .82, ht: 1.0, Xa: .66, Xb: .05, Xc: -2.0, Xd: -2.12, R: 1.43, wf: 1.4, wr: -1.18, r: .3, kapi: 4, far: 'serit', tampon: 'plastik', izgara: 4, fiyat: 52000, hiz: 50, ivme: 11},
  dogu: {mdl: 'sed9', ad: 'Doğu', yil: 1995, L: 4.45, W: 1.72, belt: .95, hf: .8, ht: .98, Xa: .75, Xb: .05, Xc: -1.0, Xd: -1.55, R: 1.42, wf: 1.42, wr: -1.2, r: .31, kapi: 4, far: 'serit', tampon: 'renkli', izgara: 5, fiyat: 85000, hiz: 58, ivme: 13},
  kamyonet: {mdl: 'pkup', ad: 'Yörük kamyonet', yil: 1995, L: 4.45, W: 1.72, belt: .95, hf: .8, ht: .98, Xa: .75, Xb: .05, Xc: -1.0, Xd: -1.55, R: 1.42, wf: 1.42, wr: -1.2, r: .31, kapi: 4, far: 'serit', tampon: 'renkli', izgara: 5, fiyat: 85000, hiz: 58, ivme: 13},
};
TYPES.panelvan = Object.assign({}, TYPES.kamyonet, {mdl: 'vank', ad: 'Panelvan', kamu: 1}); // D3: beyaz hafif ticari (yalnız trafikte)
// kutu gövdeli toplu taşıma: minibüs, dolmuş, servis, belediye otobüsü (kamu: galeride satılmaz, yalnız trafikte). H tavan, bn burun eğimi, cam: yan cam bandı [alt, üst], kp: sağ yandaki kapıların konumu
Object.assign(TYPES, {
  serce: {mdl: 'stwg', ad: 'Serçe minibüs', yil: 1984, kasa: 1, kamu: 1, L: 4.95, W: 1.92, H: 2.12, bn: .75, hb: 1.0, cam: [1.12, 1.82], pit: .98, wf: 1.62, wr: -1.38, r: .34, kp: [.75], renk: ['#f4f1e8', '#e9e2cf', '#dfe6ea'], serit: ['#b3261e', '#1d5fa8', '#2f7d46'], hiz: 34, ivme: 6},
  dolmus: {mdl: 'stwg', ad: 'Dolmuş', yil: 1986, kasa: 1, kamu: 1, L: 4.95, W: 1.92, H: 2.12, bn: .75, hb: 1.0, cam: [1.12, 1.82], pit: .98, wf: 1.62, wr: -1.38, r: .34, kp: [.75], renk: ['#f2c80f', '#eac21a'], serit: ['#1d3fa0'], levha: 'DOLMUŞ', hiz: 34, ivme: 6},
  servis: {ad: 'Leylek servis', yil: 1992, kasa: 1, kamu: 1, L: 7.1, W: 2.25, H: 2.72, bn: .32, hb: 1.15, cam: [1.3, 2.3], pit: 1.22, wf: 2.3, wr: -1.9, r: .4, kp: [1.7], renk: ['#f6f6f2'], serit: ['#e07a1f', '#1d5fa8'], levha: 'OKUL TAŞITI', hiz: 32, ivme: 5},
  otobus: {mdl: 'obus', ad: 'Belediye otobüsü', yil: 1990, kasa: 1, kamu: 1, L: 11.4, W: 2.5, H: 3.02, bn: .14, hb: 1.2, cam: [1.32, 2.5], pit: 1.5, wf: 3.55, wr: -2.75, r: .5, kp: [4.1, -.3, -3.9], renk: ['#f0e9d2', '#e8e4d8'], serit: ['#2f7d46', '#c0392b', '#1d5fa8'], hat: 1, hiz: 28, ivme: 3.6},
});
const lblC = {};
function label(txt, w, h, bg, fg) { const k = txt + bg + fg; let m = lblC[k]; if (!m) { const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.font = `800 ${Math.round(c.height * .72)}px "Saira Condensed",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, c.height / 2 + 2, 244); m = lblC[k] = new T.MeshBasicMaterial({map: new T.CanvasTexture(c)}); } return new T.Mesh(new T.PlaneGeometry(w, h), m); }
function makeVan(type, color, o) {
  const t = TYPES[type], {L, W, H, bn, hb, wf, wr, r} = t, P = [], pick = a => a[Math.floor(Math.random() * a.length)], col = color || pick(t.renk), st = pick(t.serit), yb = r * .8, dk = new T.Color(col).multiplyScalar(.6).getStyle(), [c0, c1] = t.cam;
  const s = new T.Shape(); s.moveTo(-L / 2, yb); s.lineTo(L / 2 - .05, yb); s.lineTo(L / 2, yb + .15); s.lineTo(L / 2, hb); s.lineTo(L / 2 - bn, H - .1); s.lineTo(L / 2 - bn - .25, H); s.lineTo(-L / 2 + .18, H); s.lineTo(-L / 2, H - .22); s.lineTo(-L / 2, yb);
  P.push([ext(s, W, .06), col, {}]);
  const zf = -(L / 2 - bn - .45), zr = L / 2 - .35, len = zr - zf, zc = (zf + zr) / 2; // yan cam bandı (araba -Z'ye bakar)
  for (const sd of [-1, 1]) { P.push([new T.BoxGeometry(.03, c1 - c0, len), BODYC.glass, {p: [sd * (W / 2 + .004), (c0 + c1) / 2, zc]}], [new T.BoxGeometry(.035, .16, L - .3), st, {p: [sd * (W / 2 + .006), c0 - .22, 0]}], [new T.BoxGeometry(.035, .05, L - .3), dk, {p: [sd * (W / 2 + .006), yb + .22, 0]}]);
    const n = Math.max(2, Math.round(len / t.pit)); for (let k = 0; k <= n; k++) P.push([new T.BoxGeometry(.04, c1 - c0 + .04, k == 0 || k == n ? .12 : .07), col, {p: [sd * (W / 2 + .008), (c0 + c1) / 2, zf + k * len / n]}]);
    for (const z of [-wf, -wr]) P.push([new T.CylinderGeometry(r + .09, r + .09, .06, 18, 1, false, 0, PI), BODYC.dark, {r: [0, 0, PI / 2], p: [sd * (W / 2 - .01), r, z]}]); }
  for (const kz of t.kp) { const kw = t.hat ? 1.25 : .95; P.push([new T.BoxGeometry(.04, c1 - yb - .25, kw), BODYC.glass, {p: [W / 2 + .012, (c1 + yb + .25) / 2, -kz]}], [new T.BoxGeometry(.045, c1 - yb - .2, .05), BODYC.black, {p: [W / 2 + .014, (c1 + yb + .25) / 2, -kz]}], [new T.BoxGeometry(.045, .06, kw + .1), BODYC.black, {p: [W / 2 + .014, c1 + .02, -kz]}]); } // sağ yan kapılar
  const zs = y => -(L / 2 - bn * Math.max(0, Math.min(1, (y - hb) / (H - .1 - hb)))) - .068; // ön yüzün (pah dahil) o yükseklikteki konumu
  { const zt = zs(H - .2) - .004, zb = zs(hb + .08) - .004, a = [-(W / 2 - .12), hb + .08, zb], b = [W / 2 - .12, hb + .08, zb], c = [W / 2 - .16, H - .2, zt], d = [-(W / 2 - .16), H - .2, zt]; P.push([quad(a, b, c, d), BODYC.glass, {}]); // ön cam
    P.push([new T.BoxGeometry(.05, .04, .5), BODYC.black, {p: [-.3, hb + .16, zb - .02], r: [.9, 0, .5]}], [new T.BoxGeometry(.05, .04, .5), BODYC.black, {p: [.35, hb + .16, zb - .02], r: [.9, 0, .5]}]);
    P.push([new T.BoxGeometry(W - .5, c1 - c0 - .1, .03), BODYC.glass, {p: [0, (c0 + c1) / 2 + .03, L / 2 + .062]}]); } // arka cam
  for (const [z, sg] of [[-L / 2 - .03, -1], [L / 2 + .03, 1]]) { P.push([new T.BoxGeometry(W + .04, .2, .14), BODYC.black, {p: [0, yb + .12, z]}], [new T.BoxGeometry(.52, .12, .02), BODYC.plate, {p: [0, yb + .14, z + sg * .075]}]);
    for (const sd of [-1, 1]) { if (sg < 0) P.push([new T.BoxGeometry(.26, .17, .04), BODYC.head, {p: [sd * (W / 2 - .28), hb - .32, z - .045]}], [new T.BoxGeometry(.12, .1, .04), BODYC.amber, {p: [sd * (W / 2 - .09), hb - .32, z - .045]}]);
      else P.push([new T.BoxGeometry(.14, .42, .04), BODYC.tail, {p: [sd * (W / 2 - .14), hb - .2, z + .045]}], [new T.BoxGeometry(.14, .12, .045), BODYC.amber, {p: [sd * (W / 2 - .14), hb + .1, z + .045]}]); } }
  P.push([new T.BoxGeometry(W * .55, .12, .03), BODYC.black, {p: [0, hb - .32, -L / 2 - .072]}]); // ızgara
  for (const sd of [-1, 1]) P.push([new T.BoxGeometry(.05, .26, .16), BODYC.black, {p: [sd * (W / 2 + .16), c0 + .3, -(L / 2 - bn - .25)]}], [new T.BoxGeometry(.2, .03, .03), BODYC.black, {p: [sd * (W / 2 + .08), c0 + .3, -(L / 2 - bn - .25)]}]);
  if (t.hat) P.push([new T.BoxGeometry(2.2, .22, 1.6), '#d9d6cc', {p: [0, H + .1, 1.5]}], [new T.BoxGeometry(1.1, .08, 1.1), '#c9c6bc', {p: [0, H + .04, -2.5]}]); // klima + tavan kapağı
  const g = new T.Group(); g.add(new T.Mesh(merge(P), MAT));
  const wp = [[new T.CylinderGeometry(r, r, .26, 18), BODYC.rubber, {r: [0, 0, PI / 2]}], [new T.CylinderGeometry(r * .58, r * .58, .27, 16), '#b9bcbf', {r: [0, 0, PI / 2]}], [new T.CylinderGeometry(r * .22, r * .3, .3, 10), '#8a8e92', {r: [0, 0, PI / 2]}]], wg = merge(wp), wheels = [];
  for (const [x, z] of [[-1, -wf], [1, -wf], [-1, -wr], [1, -wr]]) { const m = new T.Mesh(wg, MAT); m.position.set(x * (W / 2 - .16), r, z); g.add(m); wheels.push(m); }
  if (t.levha && !t.hat) { const big = t.levha.length > 8; for (const [z, ry] of [[-(L / 2 - bn - .7), 0], [L / 2 - .5, PI]]) { const m = label(t.levha, big ? 1.5 : .95, .2, big ? '#f2c80f' : '#1d3fa0', big ? '#111111' : '#ffffff'); m.position.set(0, H + .13, z); m.rotation.y = ry + PI; g.add(m); const bk = label(t.levha, big ? 1.5 : .95, .2, big ? '#f2c80f' : '#1d3fa0', big ? '#111111' : '#ffffff'); bk.position.set(0, H + .13, z + .01); bk.rotation.y = ry; g.add(bk); } }
  if (t.hat) { const no = String(1 + Math.floor(Math.random() * 97)), m = label(no + '  MERKEZ', 1.7, .26, '#141414', '#ffb21a'); m.position.set(0, H - .34, zs(H - .34) - .012); m.rotation.y = PI; g.add(m); }
  g.userData = {type, ad: t.ad, wheels, r, color: col, siren: null};
  return g;
}
const COLORS = ['#e8e4d8', '#c8202a', '#1d3f73', '#f0c419', '#2e5d3a', '#7a1f24', '#d9d0b8', '#5a6a7a', '#8a5a2a', '#f2f2f2', '#2a2a2e', '#b04a1a', '#3a7ab0', '#a8a89a', '#5e8a5a'];
const BODYC = {glass: '#1f2a33', chrome: '#d8dadc', black: '#1a1a1a', rubber: '#141414', head: '#fffbe6', tail: '#c4141a', amber: '#f29a1a', plate: '#f4f4f0', blue: '#1d3fa0', dark: '#0e0e0e'};
function ext(shape, depth, bevel = .04) { const g = new T.ExtrudeGeometry(shape, {depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 10}); g.rotateY(PI / 2); g.translate(-(depth - bevel * 2) / 2, 0, 0); return g; }
// X ekseni: araba +X'e değil -Z'ye bakar; ext sonrası şekil x → -z
function quad(a, b, c, d) { const g = new T.BufferGeometry(), p = [...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c]; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }
function make(type, color, o = {}) {
  if (modelsReady && TYPES[type] && MODELS[TYPES[type].mdl]) return makeModel(type, color, o);
  if (TYPES[type] && TYPES[type].kasa) return makeVan(type, o.taksi || o.polis ? null : color, o);
  const t = TYPES[type] || TYPES.atmaca, {L, W, belt, hf, ht, Xa, Xb, Xc, Xd, R, wf, wr, r} = t, P = [];
  const col = o.polis ? '#f4f4f2' : o.taksi ? '#f2c80f' : color || COLORS[Math.floor(Math.random() * COLORS.length)], dk = new T.Color(col).multiplyScalar(.55).getStyle();
  const yb = r + .03; // gövde alt hattı
  // ---- alt gövde (çamurluk kavisli)
  const s = new T.Shape(); s.moveTo(-L / 2, yb + .02); s.lineTo(wr - r - .1, yb); s.absarc(wr, r, r + .09, PI, 0, true); s.lineTo(wf - r - .09, yb); s.absarc(wf, r, r + .09, PI, 0, true);
  s.lineTo(L / 2 - .02, yb + .02); s.lineTo(L / 2, hf - .1); s.quadraticCurveTo(L / 2, hf, L / 2 - .12, hf); s.lineTo(Xa + .05, belt); s.lineTo(Xd - .02, belt); s.lineTo(-L / 2 + .12, ht); s.quadraticCurveTo(-L / 2, ht, -L / 2, ht - .12); s.closePath();
  P.push([ext(s, W, .05), col]);
  // ---- cam ev: koyu cam çekirdek + gövde renkli tavan ve direkler
  const c = new T.Shape(); c.moveTo(Xa, belt - .02); c.lineTo(Xb, R - .02); c.lineTo(Xc, R - .02); c.lineTo(Xd, belt - .02); c.closePath(); P.push([ext(c, W - .2, .02), BODYC.glass]);
  const rf = new T.Shape(); rf.moveTo(Xb - .02, R - .05); rf.lineTo(Xc + .02, R - .05); rf.lineTo(Xc, R + .01); rf.lineTo(Xb, R + .01); rf.closePath(); P.push([ext(rf, W - .16, .03), col]);
  const hw = (W - .2) / 2 + .012, ang = (x0, y0, x1, y1) => Math.atan2(y1 - y0, x1 - x0);
  for (const sd of [-1, 1]) { // A, B, C direkleri (yan yüzde)
    // A ve C direkleri: eğimli kutu (x-z düzleminde dönmüş)
    for (const [x0, x1] of [[Xa, Xb], [Xd, Xc]]) { const l = Math.hypot(x1 - x0, R - belt), a = Math.atan2(x1 - x0, R - belt); P.push([new T.BoxGeometry(.03, l, .08), col, {p: [sd * hw, (belt + R) / 2, -(x0 + x1) / 2], r: [-a, 0, 0]}]); }
    if (t.kapi == 4) { const xm = (Xb + Xc) / 2 - .05; P.push([new T.BoxGeometry(.03, R - belt, .09), col, {p: [sd * hw, (belt + R) / 2, -xm]}]); }
    // kapı çizgileri, kollar, ayna, yan sinyal, marşpiyel
    const dl = t.kapi == 4 ? [Xa - .02, (Xb + Xc) / 2 - .05, Xd + .1] : [Xa - .02, Xd + .25];
    for (const x of dl) P.push([new T.BoxGeometry(.012, belt - yb - .06, .012), BODYC.dark, {p: [sd * (W / 2 + .004), (belt + yb) / 2, -x]}]);
    P.push([new T.BoxGeometry(.012, .012, Math.abs(dl[dl.length - 1] - dl[0])), BODYC.dark, {p: [sd * (W / 2 + .004), belt - .03, -(dl[0] + dl[dl.length - 1]) / 2]}]);
    for (let i = 0; i < dl.length - 1; i++) P.push([new T.BoxGeometry(.03, .03, .13), t.tampon == 'krom' ? BODYC.chrome : BODYC.black, {p: [sd * (W / 2 + .015), belt - .1, -(dl[i + 1] + .14)]}]);
    P.push([new T.BoxGeometry(.13, .08, .05), t.tampon == 'krom' ? BODYC.chrome : BODYC.black, {p: [sd * (W / 2 + .07), belt + .1, -(Xa - .12)]}], [new T.BoxGeometry(.05, .03, .02), BODYC.black, {p: [sd * (W / 2 + .02), belt + .06, -(Xa - .1)]}]);
    P.push([new T.BoxGeometry(.02, .07, L - 2 * r - .7), t.tampon == 'krom' ? BODYC.chrome : BODYC.black, {p: [sd * (W / 2 + .006), yb + .07, -(wf + wr) / 2]}]);
    P.push([new T.BoxGeometry(.02, .035, .07), BODYC.amber, {p: [sd * (W / 2 + .006), (hf + yb) / 2 + .05, -(L / 2 - .3)]}]);
  }
  // ---- ön yüz: ızgara, farlar, sinyaller, tampon, plaka
  const fz = -L / 2 - .058, fy = (yb + hf) / 2 + .04, chr = t.tampon == 'krom';
  const gW = t.izgara == 0 ? 0 : t.izgara == 3 ? W * .3 : W * .5, gH = t.izgara == 3 ? .07 : .14;
  if (gW) { P.push([new T.BoxGeometry(gW + .04, gH + .04, .02), t.izgara >= 3 ? BODYC.black : BODYC.chrome, {p: [0, fy, fz - .005]}], [new T.BoxGeometry(gW, gH, .025), BODYC.dark, {p: [0, fy, fz - .01]}]);
    for (let i = 1; i < 5; i++) P.push([new T.BoxGeometry(gW, .008, .03), t.izgara >= 3 ? '#2a2a2a' : BODYC.chrome, {p: [0, fy - gH / 2 + i * gH / 5, fz - .012]}]); }
  for (const sd of [-1, 1]) {
    const hx = sd * (gW ? gW / 2 + .17 : W / 2 - .25);
    if (t.far == 'yuvarlak') P.push([new T.CylinderGeometry(.085, .085, .04, 16), BODYC.chrome, {p: [sd * (W / 2 - .25), fy + .04, fz + .01], r: [PI / 2, 0, 0]}], [new T.CylinderGeometry(.07, .07, .045, 16), BODYC.head, {p: [sd * (W / 2 - .25), fy + .04, fz], r: [PI / 2, 0, 0]}]);
    else if (t.far == 'cift') for (const k of [0, 1]) P.push([new T.CylinderGeometry(.075, .075, .04, 14), BODYC.chrome, {p: [hx + sd * k * .17 - sd * .08, fy, fz], r: [PI / 2, 0, 0]}], [new T.CylinderGeometry(.06, .06, .045, 14), BODYC.head, {p: [hx + sd * k * .17 - sd * .08, fy, fz - .005], r: [PI / 2, 0, 0]}]);
    else if (t.far == 'kare') P.push([new T.BoxGeometry(.26, .16, .03), BODYC.chrome, {p: [hx, fy, fz]}], [new T.BoxGeometry(.23, .13, .035), BODYC.head, {p: [hx, fy, fz - .005]}]);
    else P.push([new T.BoxGeometry(.34, .12, .03), BODYC.black, {p: [hx + sd * .03, fy + .02, fz]}], [new T.BoxGeometry(.24, .09, .035), BODYC.head, {p: [hx, fy + .02, fz - .005]}], [new T.BoxGeometry(.08, .09, .035), BODYC.amber, {p: [hx + sd * .17, fy + .02, fz - .005]}]);
    if (t.far != 'serit') P.push([new T.BoxGeometry(.1, .05, .03), BODYC.amber, {p: [sd * (W / 2 - .22), yb + .12, fz - .02]}]);
    // stoplar
    const sy = (yb + ht) / 2 + .05;
    P.push([new T.BoxGeometry(t.yil > 1984 ? .4 : .24, .13, .03), BODYC.tail, {p: [sd * (W / 2 - (t.yil > 1984 ? .25 : .2)), sy, L / 2 + .058]}], [new T.BoxGeometry(.08, .13, .035), BODYC.amber, {p: [sd * (W / 2 - (t.yil > 1984 ? .5 : .38)), sy, L / 2 + .058]}], [new T.BoxGeometry(.06, .05, .035), '#f0f0f0', {p: [sd * (W / 2 - (t.yil > 1984 ? .6 : .46)), sy - .04, L / 2 + .06]}]);
  }
  const bc = chr ? BODYC.chrome : t.tampon == 'renkli' ? dk : BODYC.black;
  P.push([new T.BoxGeometry(W + .06, .11, .1), bc, {p: [0, yb + .07, -L / 2 - .02]}], [new T.BoxGeometry(W + .06, .11, .1), bc, {p: [0, yb + .07, L / 2 + .02]}]);
  if (chr) P.push([new T.BoxGeometry(.06, .16, .06), BODYC.rubber, {p: [-.3, yb + .07, -L / 2 - .06]}], [new T.BoxGeometry(.06, .16, .06), BODYC.rubber, {p: [.3, yb + .07, -L / 2 - .06]}]);
  for (const z of [-L / 2 - .075, L / 2 + .075]) { const sg = Math.sign(z); P.push([new T.BoxGeometry(.52, .11, .01), BODYC.plate, {p: [0, z < 0 ? yb + .2 : sy0(t, yb) - .1, z]}], [new T.BoxGeometry(.05, .11, .012), BODYC.blue, {p: [-.235, z < 0 ? yb + .2 : sy0(t, yb) - .1, z]}]);
    for (let i = 0; i < 6; i++) P.push([new T.BoxGeometry(.035, .06, .012), '#111', {p: [-.16 + i * .065 + (i > 1 ? .03 : 0) + (i > 3 ? .03 : 0), z < 0 ? yb + .2 : sy0(t, yb) - .1, z + sg * .002]}]); }
  // silecekler, anten, egzoz
  for (const sd of [-.25, .25]) P.push([new T.BoxGeometry(.4, .015, .02), BODYC.black, {p: [sd * W, belt + .03, -(Xa - .05)], r: [0, 0, .15]}]);
  P.push([new T.CylinderGeometry(.03, .03, .2, 8), '#3a3a3a', {p: [W / 2 - .35, yb - .02, L / 2 + .02], r: [PI / 2, 0, 0]}]);
  if (o.taksi) P.push([new T.BoxGeometry(.5, .13, .22), '#f6d21a', {p: [0, R + .09, -(Xb + Xc) / 2]}], [new T.BoxGeometry(.4, .08, .23), '#111', {p: [0, R + .09, -(Xb + Xc) / 2]}]);
  if (o.polis) { P.push([new T.BoxGeometry(1.0, .1, .22), '#222', {p: [0, R + .07, -(Xb + Xc) / 2]}]);
    for (const sd of [-1, 1]) P.push([new T.BoxGeometry(.01, .16, L * .75), '#1d3fa0', {p: [sd * (W / 2 + .006), (belt + yb) / 2, 0]}]); }
  // ---- tekerlekler: lastik, jant kapağı, bijon
  const g = new T.Group(), body = new T.Mesh(merge(P), MAT); g.add(body);
  const wp = [[new T.CylinderGeometry(r, r, .19, 18), BODYC.rubber, {r: [0, 0, PI / 2]}], [new T.CylinderGeometry(r * .62, r * .62, .2, 16), BODYC.chrome, {r: [0, 0, PI / 2]}], [new T.CylinderGeometry(r * .3, r * .38, .23, 12), '#9a9ea2', {r: [0, 0, PI / 2]}]];
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2; wp.push([new T.BoxGeometry(.24, .025, .025), '#707478', {p: [0, Math.sin(a) * r * .45, Math.cos(a) * r * .45]}]); }
  const wg = merge(wp), wheels = [];
  for (const [x, z] of [[-1, -wf], [1, -wf], [-1, -wr], [1, -wr]]) { const m = new T.Mesh(wg, MAT); m.position.set(x * (W / 2 - .12), r, z); g.add(m); wheels.push(m); }
  let siren = null;
  if (o.polis) { siren = []; for (const [x, c] of [[-.27, '#2a5cff'], [.27, '#ff2030']]) { const m = new T.Mesh(new T.BoxGeometry(.42, .11, .2), new T.MeshBasicMaterial({color: c})); m.position.set(x, R + .08, -(Xb + Xc) / 2); g.add(m); siren.push(m); }
    for (const sd of [-1, 1]) g.add(new T.Mesh(merge([[new T.BoxGeometry(.012, .1, .9), '#1d3fa0', {p: [sd * (W / 2 + .008), belt - .2, -.3]}]]), MAT)); }
  g.userData = {type, ad: t.ad, wheels, r, color: col, siren};
  return g;
}
function sy0(t, yb) { return (yb + t.ht) / 2 + .05; }
// --- gerçekçi gövdeler: models/arac.json (Sketchfab CC-BY modellerinden sadeleştirilmiş; bkz. models/ATIF.txt). Boya parçası ayrı ağ, renk malzemeden gelir.
const MODELS = {}; let modelsReady = false;
const ENV = (() => { const face = k => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); // küçük işlemsel gök küpü: boya ve camdaki yansımalar için
    if (k == 2) g.fillStyle = '#7fb2e6'; else if (k == 3) g.fillStyle = '#5b5d5f'; else { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#7fb2e6'); gr.addColorStop(.46, '#d6e6f2'); gr.addColorStop(.5, '#b9b4a8'); gr.addColorStop(.56, '#77726a'); gr.addColorStop(1, '#5b5d5f'); g.fillStyle = gr; }
    g.fillRect(0, 0, 64, 64); if (k < 2 || k > 3) { g.fillStyle = 'rgba(70,66,60,.55)'; for (let i = 0; i < 6; i++) { const w = 6 + (i * 7 + k * 3) % 9, h = 4 + (i * 5 + k) % 9; g.fillRect((i * 11 + k * 5) % 58, 32 - h, w, h); } } return c; };
  const t = new T.CubeTexture([0, 1, 2, 3, 4, 5].map(face)); t.needsUpdate = true; return t; })();
const glassM = new T.MeshStandardMaterial({color: '#0e151b', metalness: .9, roughness: .08, envMap: ENV, envMapIntensity: 1.1}), partM = new T.MeshStandardMaterial({vertexColors: true, metalness: .25, roughness: .45, envMap: ENV, envMapIntensity: .5}), paintMs = new Map();
const paintM = (c, toz = 0) => { const key = c + toz; let m = paintMs.get(key); if (!m) { m = new T.MeshStandardMaterial({color: c, metalness: .38, roughness: .34 + toz * .12, envMap: ENV, envMapIntensity: .75 - toz * .2}); // boya: alt panellerde gölge + toz, yaşa göre matlaşma
    m.onBeforeCompile = sh => { sh.vertexShader = 'varying float vCy;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCy = position.y;');
      sh.fragmentShader = 'varying float vCy;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb *= mix(.66, 1., smoothstep(.12, .62, vCy)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.47, .43, .37), ${(toz * .2).toFixed(2)} * (1. - smoothstep(.15, .95, vCy)) + ${(toz * .05).toFixed(2)});`); };
    m.customProgramCacheKey = () => 'boya' + toz; paintMs.set(key, m); } return m; };
const HARF = 'ABCDEFGHJKLMNPRSTUVYZ', plakaC = []; // kurgusal plaka: il kodu + rastgele harf/rakam; gerçek kişiyle ilgisi yoktur
function plaka() { if (plakaC.length >= 40) return plakaC[Math.floor(Math.random() * 40)]; const c = document.createElement('canvas'); c.width = 208; c.height = 44; const g = c.getContext('2d'), R = n => Math.floor(Math.random() * n), L = () => HARF[R(HARF.length)];
  g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 208, 44); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 205, 41); g.fillStyle = '#1a3f9c'; g.fillRect(3, 3, 20, 38); g.fillStyle = '#fff'; g.font = '700 11px Arial,sans-serif'; g.textAlign = 'center'; g.fillText('TR', 13, 37);
  g.fillStyle = '#111'; g.font = '700 30px Arial,sans-serif'; g.textBaseline = 'middle'; g.fillText(String(1 + R(81)).padStart(2, '0') + ' ' + L() + L() + (R(2) ? L() : '') + ' ' + String(10 + R(990)), 114, 23);
  const t = new T.CanvasTexture(c); t.anisotropy = 4; const m = new T.MeshLambertMaterial({map: t}); plakaC.push(m); return m; }
const plakaG = new T.PlaneGeometry(.5, .106);
function loadModels(base) { return fetch(base + 'arac.json?v=3').then(r => r.json()).then(d => { const J = d.m, bs = atob(d.b), U = new Uint8Array(bs.length); for (let i = 0; i < bs.length; i++) U[i] = bs.charCodeAt(i); const B = U.buffer;
  for (const k in J) { const m = J[k], parts = m.parts.map(p => { const g = new T.BufferGeometry(), P = new Int16Array(B, p.o, p.n * 3), N = new Int8Array(B, p.o + p.n * 6, p.n * 3), C = new Uint8Array(B, p.o + p.n * 9, p.n * 3), F = new Float32Array(p.n * 3);
      for (let i = 0; i < F.length; i++) F[i] = P[i] / 1000;
      g.setAttribute('position', new T.BufferAttribute(F, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(N), 3, true)); if (p.k != 'p' && p.k != 'g') g.setAttribute('color', new T.BufferAttribute(new Uint8Array(C), 3, true));
      g.setIndex(new T.BufferAttribute(new Uint16Array(B.slice(p.oi, p.oi + p.ni * 2)), 1)); g.computeBoundingBox(); g.userData.keep = true; return {k: p.k, g, p: p.p}; });
    MODELS[k] = {W: m.W, H: m.H, L: m.L, parts}; }
  modelsReady = true; return MODELS; }); }
function model(key, color, toz = 0) { const M = MODELS[key]; if (!M) return null; const g = new T.Group(), wheels = []; let r = .3;
  for (const p of M.parts) { const me = new T.Mesh(p.g, p.k == 'p' ? paintM(color, toz) : p.k == 'g' ? glassM : partM); me.castShadow = true;
    if (p.k == 'w') { me.position.set(p.p[0], p.p[1], p.p[2]); wheels.push(me); r = (p.g.boundingBox.max.y - p.g.boundingBox.min.y) / 2; } g.add(me); }
  { const xs = wheels.map(w => Math.abs(w.position.x)), ok = wheels.length == 4 && Math.max(...xs) < Math.min(...xs) * 1.2 && wheels.every(w => Math.abs(w.position.y - r) < .12); if (!ok) wheels.length = 0; } // tekerlek ayrımı bozuk modelde (parçalar gövde çıkarsa) döndürme yok: araba takla atmış görünmesin
  g.userData = {wheels, r, model: key}; return g; }
function makeModel(type, color, o) { const t = TYPES[type], M = MODELS[t.mdl], k = t.kasa && t.H && !t.hat ? t.H / M.H : t.L / M.L, rk = Array.isArray(t.renk) ? t.renk[Math.floor(Math.random() * t.renk.length)] : t.renk; if (t.kamu) o = {}; const col = o.polis ? '#f4f4f2' : o.taksi ? '#f2c80f' : color || rk || COLORS[Math.floor(Math.random() * COLORS.length)];
  const g = new T.Group(), b = model(t.mdl, col, Math.random() < .45 ? 0 : Math.random() < .6 ? 1 : 2), H = M.H * k; b.scale.setScalar(k); g.add(b);
  { const pm = plaka(), zl = M.L * k / 2 + .012, py = t.hat ? .62 : .4; for (const sg of [-1, 1]) { const m = new T.Mesh(plakaG, pm); m.position.set(0, py, sg * zl); if (sg < 0) m.rotation.y = PI; g.add(m); } }
  if (o.taksi) { const m = label('TAKSİ', .62, .17, '#f6d21a', '#111111'); m.position.set(0, H + .1, -.1); m.rotation.y = PI; g.add(m); const m2 = m.clone(); m2.rotation.y = 0; m2.position.z = -.08; g.add(m2); }
  if (t.levha && !t.hat) for (const ry of [PI, 0]) { const big = t.levha.length > 8, m = label(t.levha, big ? 1.5 : .95, .2, big ? '#f2c80f' : '#1d3fa0', big ? '#111111' : '#ffffff'); m.position.set(0, H + .12, ry ? -t.L * .28 : t.L * .3); m.rotation.y = ry; g.add(m); }
  if (t.hat) { const m = label(String(1 + Math.floor(Math.random() * 97)) + '  MERKEZ', 1.7, .26, '#141414', '#ffb21a'); m.position.set(0, H - .2, -t.L / 2 - .02); m.rotation.y = PI; g.add(m); }
  let siren = null; if (o.polis) { siren = []; for (const [x, c] of [[-.27, '#2a5cff'], [.27, '#ff2030']]) { const m = new T.Mesh(new T.BoxGeometry(.42, .11, .2), new T.MeshBasicMaterial({color: c})); m.position.set(x, H + .05, .1); g.add(m); siren.push(m); }
    for (const sx of [-1, 1]) { const m = label('POLİS', 1.5, .2, '#1d3fa0', '#ffffff'); m.position.set(sx * (M.W * k / 2 + .012), H * .5, 0); m.rotation.y = sx * PI / 2; g.add(m); } }
  g.userData = {type, ad: t.ad, wheels: b.userData.wheels, r: b.userData.r, color: col, siren, model: t.mdl}; return g; }
window.Cars = {make, TYPES, COLORS, loadModels, model, MODELS, get ready() { return modelsReady; }};
})();
