// Klasik araba modelleri — 70'ler, 80'ler ve 90'lar Türkiye sokaklarının ruhunu taşıyan, marka/logo içermeyen özgün tasarımlar.
// Yan profil çıkarımı (extrude) + cam ev, krom/plastik tampon, far, stop, ızgara, ayna, kapı çizgileri, plaka, jant kapağı.
(function () {
const T = THREE, PI = Math.PI, merge = Human.merge;
const MAT = new T.MeshLambertMaterial({vertexColors: true});
// tip: L uzunluk, W genişlik, belt bel çizgisi, hf kaput ön yüksekliği, ht bagaj arka yüksekliği, Xa..Xd cam ev (öne +), R tavan, wf/wr aks konumu, r tekerlek
const TYPES = {
  kirlangic: {ad: 'Kırlangıç', yil: 1977, L: 3.05, W: 1.4, belt: .8, hf: .66, ht: .82, Xa: .62, Xb: .25, Xc: -.52, Xd: -.95, R: 1.32, wf: 1.0, wr: -.88, r: .27, kapi: 2, far: 'yuvarlak', tampon: 'krom', izgara: 0, fiyat: 0, hiz: 32, ivme: 7},
  atmaca: {ad: 'Atmaca', yil: 1972, L: 4.25, W: 1.64, belt: .93, hf: .86, ht: .93, Xa: .58, Xb: .08, Xc: -.98, Xd: -1.35, R: 1.38, wf: 1.36, wr: -1.18, r: .3, kapi: 4, far: 'cift', tampon: 'krom', izgara: 1, fiyat: 15000, hiz: 40, ivme: 9},
  ceylan: {ad: 'Ceylan', yil: 1976, L: 4.35, W: 1.63, belt: .9, hf: .8, ht: .86, Xa: .62, Xb: .1, Xc: -.78, Xd: -1.58, R: 1.38, wf: 1.4, wr: -1.12, r: .3, kapi: 4, far: 'kare', tampon: 'krom', izgara: 2, fiyat: 22000, hiz: 42, ivme: 9.5},
  marti: {ad: 'Martı', yil: 1990, L: 3.68, W: 1.56, belt: .92, hf: .78, ht: .95, Xa: .62, Xb: .05, Xc: -1.55, Xd: -1.75, R: 1.44, wf: 1.18, wr: -1.18, r: .29, kapi: 4, far: 'serit', tampon: 'plastik', izgara: 3, fiyat: 30000, hiz: 46, ivme: 10.5},
  yaban: {ad: 'Yaban', yil: 1987, L: 4.3, W: 1.7, belt: .92, hf: .8, ht: .92, Xa: .65, Xb: .02, Xc: -.95, Xd: -1.42, R: 1.4, wf: 1.38, wr: -1.15, r: .3, kapi: 4, far: 'serit', tampon: 'plastik', izgara: 4, fiyat: 45000, hiz: 50, ivme: 11.5},
  turna: {ad: 'Turna', yil: 1985, L: 4.4, W: 1.68, belt: .93, hf: .82, ht: 1.0, Xa: .66, Xb: .05, Xc: -2.0, Xd: -2.12, R: 1.43, wf: 1.4, wr: -1.18, r: .3, kapi: 4, far: 'serit', tampon: 'plastik', izgara: 4, fiyat: 52000, hiz: 50, ivme: 11},
  dogu: {ad: 'Doğu', yil: 1995, L: 4.45, W: 1.72, belt: .95, hf: .8, ht: .98, Xa: .75, Xb: .05, Xc: -1.0, Xd: -1.55, R: 1.42, wf: 1.42, wr: -1.2, r: .31, kapi: 4, far: 'serit', tampon: 'renkli', izgara: 5, fiyat: 85000, hiz: 58, ivme: 13},
};
const COLORS = ['#e8e4d8', '#c8202a', '#1d3f73', '#f0c419', '#2e5d3a', '#7a1f24', '#d9d0b8', '#5a6a7a', '#8a5a2a', '#f2f2f2', '#2a2a2e', '#b04a1a', '#3a7ab0', '#a8a89a', '#5e8a5a'];
const BODYC = {glass: '#1f2a33', chrome: '#d8dadc', black: '#1a1a1a', rubber: '#141414', head: '#fffbe6', tail: '#c4141a', amber: '#f29a1a', plate: '#f4f4f0', blue: '#1d3fa0', dark: '#0e0e0e'};
function ext(shape, depth, bevel = .04) { const g = new T.ExtrudeGeometry(shape, {depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 10}); g.rotateY(PI / 2); g.translate(-(depth - bevel * 2) / 2, 0, 0); return g; }
// X ekseni: araba +X'e değil -Z'ye bakar; ext sonrası şekil x → -z
function quad(a, b, c, d) { const g = new T.BufferGeometry(), p = [...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c]; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }
function make(type, color, o = {}) {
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
window.Cars = {make, TYPES, COLORS};
})();
