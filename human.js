// İnsan modeli — eklemli iskelet (kalça, diz, ayak bileği, omuz, dirsek, bilek, boyun), yüz (göz akı, iris, gözbebeği, göz kapağı,
// kaş, burun, dudaklar, kulak), saç / sakal / başörtüsü, güncel sokak kıyafetleri. Ölçüler metre, yüz -Z yönüne bakar, kök ayak tabanında.
(function () {
const T = THREE, PI = Math.PI;
const MAT = new T.MeshLambertMaterial({vertexColors: true});
// parça birleştirici: [geo, renk, {p:[x,y,z], r:[rx,ry,rz], s:[sx,sy,sz]}]
function merge(parts) {
  const P = [], N = [], C = [];
  for (const [g0, c, o = {}] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    if (o.s) g.scale(o.s[0], o.s[1], o.s[2]);
    if (o.r) { if (o.r[0]) g.rotateX(o.r[0]); if (o.r[2]) g.rotateZ(o.r[2]); if (o.r[1]) g.rotateY(o.r[1]); }
    if (o.p) g.translate(o.p[0], o.p[1], o.p[2]);
    const col = new T.Color(c), p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); }
    for (let i = 0; i < p.length / 3; i++) C.push(col.r, col.g, col.b);
    g.dispose();
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.computeBoundingSphere(); return g;
}
const SPH = (r, w = 12, h = 9, t0 = 0, tl = PI, p0 = 0, pl = 2 * PI) => new T.SphereGeometry(r, w, h, p0, pl, t0, tl);
const CYL = (a, b, h, s = 10, open = false) => new T.CylinderGeometry(a, b, h, s, 1, open);
// uzuv: profil [[t, r], ...] (t: 0 eklem, 1 uç), aşağı (-y) uzanır, uçları yuvarlak; [t0,t1] aralığı alınabilir (kıyafet/ten ayrımı)
function lathe(len, prof, t0 = 0, t1 = 1, k = 1, seg = 12) {
  const R = t => { for (let i = 1; i < prof.length; i++) if (t <= prof[i][0]) { const [a, ra] = prof[i - 1], [b, rb] = prof[i], u = (t - a) / (b - a || 1), s = u * u * (3 - 2 * u); return (ra + (rb - ra) * s) * k; } return prof[prof.length - 1][1] * k; };
  const pts = [], n = 10;
  if (t1 >= 1) { const r = R(1); for (let i = 0; i <= 4; i++) { const a = -PI / 2 + i / 4 * PI / 2; pts.push(new T.Vector2(Math.max(1e-4, Math.cos(a) * r), -len + Math.sin(a) * r * .8)); } }
  else pts.push(new T.Vector2(1e-4, -len * t1), new T.Vector2(R(t1), -len * t1));
  for (let i = 1; i < n; i++) { const t = t1 - (t1 - t0) * i / n; pts.push(new T.Vector2(R(t), -len * t)); }
  if (t0 <= 0) { const r = R(0); for (let i = 0; i <= 4; i++) { const a = i / 4 * PI / 2; pts.push(new T.Vector2(Math.max(1e-4, Math.cos(a) * r), Math.sin(a) * r * .8)); } }
  else pts.push(new T.Vector2(R(t0), -len * t0), new T.Vector2(1e-4, -len * t0));
  return new T.LatheGeometry(pts, seg);
}
// baş: tek küreden biçimlendirilmiş kafatası + çene hattı + elmacık + çene ucu (dikişsiz)
function headGeo(fem) {
  const g = new T.SphereGeometry(1, 28, 22), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const jaw = Math.max(0, -y - .1) / .9; // 0 üst, 1 çene altı
    let wx = 1 - jaw * jaw * (fem ? .5 : .42); // V çene
    if (y > -.2 && y < .35 && z < 0) wx += .05 * Math.cos((y - .07) * 6) * Math.max(0, -z); // elmacık
    x *= wx; if (z < 0) { z *= .9 - jaw * .1; if (y < -.55 && Math.abs(x) < .35) z -= (1 - Math.abs(x) / .35) * .1 * (fem ? .8 : 1); } else z *= 1.06 + Math.max(0, y) * .06; // yüz düzlüğü, çene ucu, arka kafa
    if (z < -.6 && y > .05 && y < .35) z += .06 * Math.max(0, 1 - Math.abs(Math.abs(x) - .37) / .2); // göz çukuru
    if (z < -.6 && y > .38 && y < .52) z -= .03; // kaş kemeri
    p.setXYZ(i, x * .094, y * .12 + (y < 0 ? y * y * -.01 : 0), z * .105); }
  g.computeVertexNormals(); return g;
}
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
// ---------- palet (Türkiye sokaklarından güncel görünüm)
const SKIN = ['#f1d3b8', '#e8c3a0', '#ddb08a', '#d09c74', '#c08a60', '#a8744d', '#8a5a3a'];
const HAIR = ['#14110f', '#1c1612', '#2a1e16', '#3b2a1d', '#4e3726', '#6b4a30', '#8c6a45'];
const EYES = ['#3a2414', '#2a1a0f', '#4f3317', '#6a5426', '#47603a', '#4a5f6e'];
const JEANS = ['#2f4a72', '#3c5b88', '#24344e', '#4a6894', '#1d2533', '#5d6f85'];
const PANTS = ['#1d1f22', '#2b2d31', '#3e4248', '#7a6c55', '#b3a283', '#545a47', '#6b6f75'];
const TOPS = ['#f2f2ef', '#1c1c1e', '#2a3550', '#8c1d22', '#3f5f45', '#c9c2b2', '#6b7480', '#d8a640', '#9a5b3c', '#4e6a8a', '#e0dad0', '#5a4a6a'];
const JACK = ['#1a1c1f', '#2a2622', '#3b4a3a', '#22303f', '#5b4a3a', '#4a4e54', '#6d2a2a', '#283a5a', '#8a7a62'];
const COATS = ['#2c2c33', '#3d4250', '#5a4f45', '#7b6a55', '#1f2a3a', '#4a3d4a', '#6a5a4a', '#b5a58a'];
const SCARF = ['#7a1f3d', '#2a4d6b', '#c9b18a', '#4a5d3a', '#8a5a7a', '#1f1f24', '#b88a6a', '#5a6a8a', '#d6c6b0', '#6a2a2a', '#3a6a6a'];
const SHOES = [['#f4f4f2', '#d8d8d4'], ['#1a1a1a', '#e8e8e4'], ['#2a2a2c', '#2a2a2c'], ['#3a2618', '#20140c'], ['#d9d2c4', '#8a7a6a'], ['#9aa4ae', '#f0f0ee']];

function make(o = {}) {
  const rnd = o.rnd || Math.random;
  const fem = o.fem != null ? o.fem : rnd() < .5;
  const old = o.old != null ? o.old : rnd() < .15;
  const H = o.h || (fem ? 1.58 + rnd() * .12 : 1.68 + rnd() * .14), s = H / 1.75;
  const skin = o.skin || pick(SKIN, rnd), skinD = new T.Color(skin).multiplyScalar(.82).getStyle(), lip = new T.Color(skin).lerp(new T.Color(fem ? '#a8464e' : '#8a4a44'), fem ? .55 : .4).getStyle();
  const hair = o.hair || (old ? pick(['#8e8a85', '#a9a6a1', '#c8c6c2', '#6e6a66'], rnd) : pick(HAIR, rnd)), eye = o.eye || pick(EYES, rnd);
  const hijab = o.hijab != null ? o.hijab : fem && rnd() < .38;
  const style = o.style || (fem ? (hijab ? pick(['coat', 'coat', 'jeansTop', 'jacket'], rnd) : pick(['jeansTop', 'jacket', 'coat', 'skirt', 'hoodie', 'tshirt'], rnd)) : pick(['tshirt', 'tshirt', 'jacket', 'hoodie', 'shirt', 'puffer', 'suit'], rnd));
  const top = o.top || pick(TOPS, rnd), jack = o.jacket || pick(style == 'coat' ? COATS : JACK, rnd);
  const legs = o.pants || (style == 'suit' ? jack : rnd() < .6 ? pick(JEANS, rnd) : pick(PANTS, rnd));
  const [shoe, sole] = o.shoes || (style == 'suit' ? ['#151515', '#151515'] : pick(SHOES, rnd));
  const scarf = pick(SCARF, rnd);
  const beard = !fem && (o.beard != null ? o.beard : rnd() < .35), mous = !fem && !beard && rnd() < .3;
  const hairStyle = o.hairStyle || (fem ? pick(['long', 'pony', 'bun', 'long', 'bob'], rnd) : old && rnd() < .4 ? 'bald' : pick(['short', 'short', 'fade', 'curly', 'side'], rnd));
  const sleeve = style == 'tshirt' ? .5 : 1; // üst kol kumaş oranı
  const torsoCol = ['jacket', 'puffer', 'coat', 'hoodie', 'suit'].includes(style) ? jack : top, armCol = torsoCol;
  const bulk = style == 'puffer' ? 1.18 : style == 'coat' || style == 'jacket' || style == 'suit' ? 1.07 : style == 'hoodie' ? 1.08 : 1.02;

  const J = {}; const G = new T.Group(); G.scale.setScalar(s);
  const node = (name, parent, x, y, z, geo) => { const g = new T.Group(); g.position.set(x, y, z); if (geo) { const m = new T.Mesh(geo, MAT); g.add(m); } parent.add(g); J[name] = g; return g; };
  // ---- kalça / pelvis
  const pelvisProf = fem ? [[0, .125], [.45, .175], [.8, .15], [1, .09]] : [[0, .13], [.45, .158], [.8, .14], [1, .085]];
  const coatHip = style == 'coat' || style == 'skirt';
  const hipParts = [[lathe(.2, pelvisProf, 0, 1, 1.03), coatHip && style == 'coat' ? jack : legs, {p: [0, .08, 0], s: [1, 1, .7]}],
    [CYL(.142 * (fem ? 1.04 : 1), .145, .035, 16), style == 'coat' ? jack : '#2a2420', {p: [0, .075, 0], s: [1, 1, .72]}]]; // kemer
  if (style == 'coat') hipParts.push([lathe(.5, [[0, .158], [.5, .19], [1, .225]], 0, .999, 1, 16), jack, {p: [0, .07, 0], s: [1.05, 1, .82]}]);
  if (style == 'skirt') hipParts.push([lathe(.46, [[0, .15], [.6, .19], [1, .23]], 0, .999, 1, 16), legs, {p: [0, .07, 0], s: [1.05, 1, .82]}]);
  if (style == 'puffer' || style == 'jacket' || style == 'hoodie') hipParts.push([lathe(.12, [[0, .155], [1, .17]], 0, .999, bulk, 16), jack, {p: [0, .1, 0], s: [1.08, 1, .7]}]);
  const hips = node('hips', G, 0, .95, 0, merge(hipParts));
  // ---- bacaklar
  const thighP = fem ? [[0, .088], [.25, .082], [.75, .058], [1, .049]] : [[0, .085], [.3, .08], [.75, .058], [1, .05]];
  const shinP = [[0, .05], [.22, .058], [.55, .046], [.88, .033], [1, .032]];
  const shorts = style == 'tshirt' && !fem && rnd() < .2;
  for (const sd of [-1, 1]) {
    const L = sd < 0 ? 'L' : 'R';
    const tp = shorts ? [[lathe(.44, thighP, 0, .5, 1.12), legs], [lathe(.44, thighP, .5, 1, 1), skin]] : [[lathe(.44, thighP, 0, 1, 1.08), legs]];
        const th = node('thigh' + L, hips, sd * .092, -.035, 0, merge(tp.map(([g, c]) => [g, c, {s: [1, 1, 1.06]}])));
    const sp = [[SPH(.052, 10, 8), shorts ? skin : legs, {p: [0, 0, -.006]}]];
    if (shorts) sp.push([lathe(.42, shinP, 0, 1, 1), skin, {s: [1, 1, 1.08]}]);
    else sp.push([lathe(.42, shinP, 0, .93, style == 'suit' ? 1.15 : 1.12), legs, {s: [1, 1, 1.08]}], [lathe(.42, shinP, .93, 1, 1), shoe == '#151515' ? '#222' : skin]);
        const kn = node('knee' + L, th, 0, -.44, 0, merge(sp));
    // ayakkabı: topuk-burun, taban
    const ft = merge([[SPH(.05, 10, 8), shoe, {p: [0, -.028, -.055], s: [1, .78, 2.5]}], [SPH(.042, 10, 8), shoe, {p: [0, -.02, .012], s: [1.05, 1, 1.2]}],
      [new T.BoxGeometry(.088, .024, .25), sole, {p: [0, -.07, -.05]}], [SPH(.045, 8, 6), shoe, {p: [0, -.045, .03], s: [.95, .7, .8]}], [CYL(.04, .045, .04, 10), shoe, {p: [0, .005, 0]}]]);
    node('ankle' + L, kn, 0, -.42, 0, ft);
  }
  // ---- gövde
  const torsoP = fem ? [[0, .118], [.15, .118], [.5, .14], [.74, .15], [.83, .135], [.91, .095], [1, .05]] : [[0, .128], [.2, .134], [.5, .158], [.74, .172], [.83, .155], [.91, .1], [1, .05]];
  const tParts = [[lathe(.47, torsoP, 0, 1, bulk, 16), torsoCol, {p: [0, .47, 0], s: [1.13, 1, .64]}]];
  if (fem) for (const sd of [-1, 1]) tParts.push([SPH(.05, 12, 8), torsoCol, {p: [sd * .045, .33, -.062 * bulk], s: [1, .85, .72]}]);
  
  tParts.push([SPH(.11, 10, 8), torsoCol, {p: [0, .3, .045], s: [1.35 * bulk, .9, .5]}]); // kürek kemikleri
  if (style == 'jacket' || style == 'coat' || style == 'suit' || style == 'puffer') { // açık ön: içteki üst + fermuar/düğmeler
    tParts.push([new T.BoxGeometry(.075, .36, .02), style == 'suit' ? '#f2f2f0' : top, {p: [0, .29, -.112 * bulk]}]);
    if (style == 'suit') tParts.push([new T.BoxGeometry(.022, .3, .012), pick(['#6a1a24', '#1d2a4a', '#3a3a3a'], rnd), {p: [0, .27, -.122 * bulk]}]);
    for (const sd of [-1, 1]) tParts.push([new T.BoxGeometry(.05, .3, .018), jack, {p: [sd * .05, .3, -.118 * bulk], r: [0, 0, sd * .12]}]); // yaka
    if (style == 'puffer') for (let i = 0; i < 4; i++) tParts.push([CYL(.17 * bulk, .17 * bulk, .012, 16, true), new T.Color(jack).multiplyScalar(.75).getStyle(), {p: [0, .08 + i * .1, 0], s: [1.13, 1, .65]}]);
  }
  if (style == 'hoodie') { tParts.push([SPH(.11, 12, 8, 0, PI * .55), jack, {p: [0, .43, .07], r: [-.9, 0, 0], s: [1.1, 1, .8]}], [new T.BoxGeometry(.2, .1, .02), new T.Color(jack).multiplyScalar(.85).getStyle(), {p: [0, .12, -.1]}]);
    for (const sd of [-1, 1]) tParts.push([CYL(.004, .004, .14, 4), '#eee', {p: [sd * .035, .34, -.112]}]); }
  if (style == 'shirt') for (let i = 0; i < 5; i++) tParts.push([SPH(.006, 6, 4), '#eee', {p: [0, .08 + i * .08, -.098]}]);
  if (style == 'tshirt' || style == 'shirt' || style == 'jeansTop') tParts.push([CYL(.06, .068, .025, 12, true), torsoCol, {p: [0, .465, 0], s: [1.1, 1, .9]}]);
  if (o.backpack != null ? o.backpack : rnd() < .2) tParts.push([new T.BoxGeometry(.28, .36, .13), pick(['#1a1a1a', '#2a3a5a', '#5a2a2a', '#3a4a3a'], rnd), {p: [0, .27, .17]}], [new T.BoxGeometry(.24, .14, .05), '#222', {p: [0, .18, .245]}]);
  const spine = node('spine', hips, 0, .08, 0, merge(tParts));
  // ---- boyun ve baş
  const neckParts = [[CYL(.046, .054, .14, 12), skin, {p: [0, .06, 0]}]];
  if (hijab) neckParts.push([lathe(.17, [[0, .068], [.5, .1], [1, .165]], 0, .999, 1, 16), scarf, {p: [0, .15, .005], s: [1.1, 1, .78]}]);
  const neck = node('neck', spine, 0, .43, 0, merge(neckParts));
  const hp = [];
  hp.push([headGeo(fem), skin, {p: [0, .1, .006]}]); // kafatası
      for (const sd of [-1, 1]) {
    hp.push([SPH(.022, 8, 6), skinD, {p: [sd * .097, .1, .005], s: [.45, 1.25, .9]}], [SPH(.012, 6, 4), skinD, {p: [sd * .1, .1, .004], s: [.4, 1, .8]}]); // kulak
    // göz: akı, iris, gözbebeği, parıltı, üst kapak, alt kapak
    const ex = sd * .034, ey = .114, ez = -.085;
    hp.push([SPH(.0135, 12, 10), '#f4f1ea', {p: [ex, ey, ez], s: [1.15, 1, 1]}]);
    hp.push([new T.CircleGeometry(.0068, 14), eye, {p: [ex, ey, ez - .0128], r: [0, PI, 0]}]);
    hp.push([new T.CircleGeometry(.0034, 10), '#050505', {p: [ex, ey, ez - .0133], r: [0, PI, 0]}]);
    hp.push([new T.CircleGeometry(.0013, 6), '#ffffff', {p: [ex + .0025, ey + .0028, ez - .0136], r: [0, PI, 0]}]);
    hp.push([SPH(.0148, 12, 6, 0, PI * .3), skin, {p: [ex, ey + .001, ez + .0005], r: [-.5, 0, 0], s: [1.15, 1, 1]}]);
    hp.push([SPH(.0142, 12, 4, PI * .74, PI * .26), skin, {p: [ex, ey, ez], s: [1.15, 1, 1]}]);
    hp.push([new T.BoxGeometry(.03, .0022, .003), '#1a1410', {p: [ex, ey + .0075, ez - .0118], r: [-.4, 0, sd * -.08]}]); // kirpik çizgisi
    // kaş: üç parçalı kavisli
    const bc = old ? '#8a8580' : new T.Color(hair).multiplyScalar(fem ? .9 : .8).getStyle(), bt = fem ? .0032 : .0048;
    hp.push([new T.BoxGeometry(.016, bt, .006), bc, {p: [sd * .019, .133, -.1], r: [0, sd * .15, sd * .05]}]);
    hp.push([new T.BoxGeometry(.016, bt * .95, .006), bc, {p: [sd * .034, .136, -.098], r: [0, sd * .3, 0]}]);
    hp.push([new T.BoxGeometry(.014, bt * .8, .006), bc, {p: [sd * .048, .133, -.091], r: [0, sd * .55, sd * -.25]}]);
    hp.push([SPH(.0062, 8, 6), skin, {p: [sd * .0105, .067, -.1], s: [1, .8, 1]}]); // burun kanadı
  }
  hp.push([SPH(.016, 10, 8), skin, {p: [0, .09, -.1], r: [-.3, 0, 0], s: [.55, 1.9, .85]}], [SPH(.0095, 10, 8), skin, {p: [0, .07, -.106], s: [1.05, .9, 1]}]); // burun sırtı ve ucu
  hp.push([SPH(.019, 12, 6), lip, {p: [0, .047, -.091], s: [1.05, .3, .45]}], [SPH(.018, 12, 6), lip, {p: [0, .039, -.089], s: [.95, .38, .45]}], [new T.BoxGeometry(.04, .0022, .004), '#3a1e1c', {p: [0, .0428, -.1035]}]); // dudaklar, ağız çizgisi
  // saç
  const hairCap = (t, k = 1.06, tilt = .5) => [SPH(.096 * k, 18, 10, 0, PI * t), hair, {p: [0, .1, .006], r: [tilt, 0, 0], s: [1.04, 1.2, 1.12]}];
  if (hijab) {
    hp.push([SPH(.1, 18, 12, 0, PI * .92, 3 * PI / 2 + .95, 2 * PI - 1.9), scarf, {p: [0, .1, .006], s: [1.08, 1.22, 1.16]}]);
    hp.push([SPH(.1, 18, 4, 0, PI * .28), scarf, {p: [0, .1, .006], s: [1.08, 1.22, 1.16]}]);
    hp.push([CYL(.11, .14, .12, 16, true), scarf, {p: [0, -.005, .015], s: [1, 1, .95]}]);
  } else if (hairStyle != 'bald') {
    if (hairStyle == 'fade') hp.push(hairCap(.38, 1.05, .2), [SPH(.096, 16, 8, PI * .3, PI * .3), new T.Color(hair).lerp(new T.Color(skin), .5).getStyle(), {p: [0, .1, .006], s: [1.04, 1.2, 1.12]}]);
    else if (hairStyle == 'curly') { hp.push(hairCap(.5, 1.1, .45)); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; hp.push([SPH(.03, 6, 5), hair, {p: [Math.cos(a) * .065, .19 + Math.sin(i * 1.7) * .01, Math.sin(a) * .06 + .01]}]); } }
    else if (hairStyle == 'side') hp.push(hairCap(.48, 1.07, .45), [SPH(.05, 10, 6), hair, {p: [.03, .2, -.05], s: [1.5, .5, 1]}]);
    else hp.push(hairCap(fem ? .56 : .46, fem ? 1.09 : 1.08, fem ? .55 : .42));
    if (fem) {
      if (hairStyle == 'long') hp.push([new T.CylinderGeometry(.1, .118, .3, 18, 1, true, PI + .75, 2 * PI - 1.5), hair, {p: [0, -.01, .02], s: [1, 1, .95]}], [new T.CylinderGeometry(.09, .1, .3, 18, 1, true, PI + .75, 2 * PI - 1.5), new T.Color(hair).multiplyScalar(.8).getStyle(), {p: [0, -.01, .02], s: [1, 1, .95]}]);
      if (hairStyle == 'bob') hp.push([new T.CylinderGeometry(.1, .112, .13, 18, 1, true, PI + .8, 2 * PI - 1.6), hair, {p: [0, .045, .018], s: [1, 1, .98]}]);
      if (hairStyle == 'pony') hp.push([SPH(.03, 8, 6), hair, {p: [0, .16, .1]}], [lathe(.22, [[0, .028], [.4, .034], [1, .012]], 0, 1, 1, 8), hair, {p: [0, .15, .125], r: [.25, 0, 0]}]);
      if (hairStyle == 'bun') hp.push([SPH(.045, 10, 8), hair, {p: [0, .2, .07]}]);
      hp.push([SPH(.1, 16, 6, PI * .12, PI * .22, 3 * PI / 2 - .9, 1.8), hair, {p: [0, .1, .006], s: [1.0, 1.2, 1.08], r: [-.25, 0, 0]}]); // perçem/alın hattı
    }
  }
  if (beard) hp.push([SPH(.075, 14, 8, PI * .5, PI * .5), hair, {p: [0, .055, -.026], s: [1.07, 1.05, 1.18]}], [new T.BoxGeometry(.05, .009, .012), hair, {p: [0, .055, -.103]}]);
  if (mous) hp.push([new T.BoxGeometry(.046, .01, .012), hair, {p: [0, .056, -.101]}]);
  if (o.glasses || rnd() < .14) { const gc = pick(['#151515', '#3a2a1a', '#8a8a8a'], rnd); for (const sd of [-1, 1]) hp.push([new T.TorusGeometry(.017, .0022, 4, 14), gc, {p: [sd * .034, .112, -.105], s: [1.1, .85, 1]}], [new T.BoxGeometry(.003, .003, .1), gc, {p: [sd * .085, .115, -.055]}]); hp.push([new T.BoxGeometry(.016, .003, .003), gc, {p: [0, .114, -.107]}]); }
  const head = node('head', neck, 0, .115, 0, merge(hp));
  // ---- kollar
  const uaP = [[0, .056], [.3, .052], [.65, .044], [1, .04]], faP = [[0, .042], [.3, .041], [.8, .03], [1, .027]];
  const longSleeve = sleeve >= 1 && style != 'tshirt';
  for (const sd of [-1, 1]) {
    const L = sd < 0 ? 'L' : 'R';
    const ua = [[SPH(.05 * bulk, 10, 8), armCol, {p: [0, -.03, 0], s: [1, .9, .95]}]];
    if (sleeve < 1) ua.push([lathe(.29, uaP, 0, sleeve, 1.1), armCol], [lathe(.29, uaP, sleeve, 1, 1), skin]);
    else ua.push([lathe(.29, uaP, 0, 1, 1.12 * bulk), armCol]);
    const sh = node('sh' + L, spine, sd * .18, .37, 0, merge(ua));
    const fa = [[SPH(.043 * (longSleeve ? 1.12 * bulk : 1), 10, 8), longSleeve ? armCol : skin]];
    if (longSleeve) fa.push([lathe(.25, faP, 0, .9, 1.13 * bulk), armCol], [CYL(.034 * bulk, .034 * bulk, .025, 10), style == 'shirt' || style == 'suit' ? '#f0f0ee' : new T.Color(armCol).multiplyScalar(.85).getStyle(), {p: [0, -.225, 0]}], [lathe(.25, faP, .9, 1, 1), skin]);
    else fa.push([lathe(.25, faP, 0, 1, 1), skin]);
    const el = node('el' + L, sh, 0, -.29, 0, merge(fa));
    // el: avuç, dört parmak (eklem çizgili), başparmak
    const hd = [[SPH(.045, 10, 8), skin, {p: [0, -.045, 0], s: [.42, 1.05, .95]}]];
    for (let i = 0; i < 4; i++) { const z = -.024 + i * .016, ln = [.06, .068, .064, .052][i]; hd.push([lathe(ln, [[0, .0085], [1, .0068]], 0, 1, 1, 6), skin, {p: [sd * -.004, -.085, z * .85], r: [0, 0, sd * .25]}]); }
    hd.push([lathe(.055, [[0, .011], [1, .008]], 0, 1, 1, 6), skin, {p: [sd * -.005, -.03, -.035], r: [.55, 0, sd * .25]}]);
    if (o.watch || rnd() < .25) hd.push([CYL(.031, .031, .016, 10), pick(['#1a1a1a', '#c0c0c0', '#8a6a3a'], rnd), {p: [0, .008, 0]}]);
    const wr = node('wr' + L, el, 0, -.25, 0, merge(hd));
    if (L == 'R' && o.bag !== false && rnd() < .14) wr.add(new T.Mesh(merge([[new T.BoxGeometry(.08, .3, .22), pick(['#e8e2d4', '#c94a3a', '#2a5a8a', '#f0f0ec'], rnd), {p: [0, -.26, 0]}], [new T.TorusGeometry(.04, .005, 4, 10, PI), '#ddd', {p: [0, -.11, 0], r: [0, PI / 2, 0]}]]), MAT));
    if (L == 'L' && fem && rnd() < .45) sh.add(new T.Mesh(merge([[new T.BoxGeometry(.07, .2, .26), pick(['#2a1a12', '#8a5a3a', '#111', '#a83a3a', '#d8c8a8'], rnd), {p: [-.07, -.3, .02], s: [1, 1, 1]}], [new T.BoxGeometry(.006, .32, .015), '#2a1a12', {p: [-.04, -.12, .02]}]]), MAT));
  }
  const phone = o.phone != null ? o.phone : rnd() < .13;
  if (phone) J.wrR.add(new T.Mesh(merge([[new T.BoxGeometry(.075, .15, .009), '#111', {p: [0, -.09, -.03], r: [.2, 0, 0]}], [new T.BoxGeometry(.065, .135, .002), '#2a4a6a', {p: [-.005, -.09, -.036], r: [.2, 0, 0]}]]), MAT));
  const H0 = .95;
  const h = {g: G, J, ph: rnd() * 10, t: rnd() * 10, phone, old, fem, H: H * 1, stoop: old ? .14 : 0, look: 0};
  pose(h, 0, 0); return h;
}
// yürüme / koşma döngüsü: v (m/s)
function pose(h, dt, v) {
  const J = h.J; h.t += dt;
  const walk = Math.min(1, v / 1.1), run = Math.max(0, Math.min(1, (v - 2.6) / 2)), stride = 1.3 + run * 1.3;
  h.ph += dt * v / stride * PI * 2; const p = h.ph, sn = Math.sin(p), cs = Math.cos(p);
  const A = .38 * walk + .32 * run;
  J.thighL.rotation.x = sn * A + run * .1; J.thighR.rotation.x = -sn * A + run * .1;
  const kb = .75 * walk + .85 * run;
  J.kneeL.rotation.x = -(.06 + Math.max(0, cs) * kb + run * .25); J.kneeR.rotation.x = -(.06 + Math.max(0, -cs) * kb + run * .25);
  J.ankleL.rotation.x = -(J.thighL.rotation.x + J.kneeL.rotation.x) * .55; J.ankleR.rotation.x = -(J.thighR.rotation.x + J.kneeR.rotation.x) * .55;
  const breathe = Math.sin(h.t * 1.6) * (1 - walk) * .012;
  J.hips.position.y = .95 - Math.abs(sn) * .022 * walk - run * .05 + Math.abs(cs) * run * .05 - h.stoop * .03;
  J.hips.rotation.y = -sn * .07 * walk; J.hips.rotation.z = sn * .025 * walk;
  J.spine.rotation.y = sn * .11 * walk; J.spine.rotation.x = -run * .2 - h.stoop + breathe; J.spine.rotation.z = -sn * .02 * walk;
  J.neck.rotation.x = run * .12 + h.stoop * .6; J.head.rotation.x = (h.phone ? .38 : 0) - h.stoop * .2 + breathe * .5; J.head.rotation.y = h.look + Math.sin(h.t * .37) * .12 * (1 - run);
  const AA = A * .85 + run * .2;
  J.shL.rotation.x = -sn * AA; J.shR.rotation.x = sn * AA; J.shL.rotation.z = -.07 - run * .05; J.shR.rotation.z = .07 + run * .05;
  J.elL.rotation.x = .12 + walk * .12 + run * 1.25 + Math.max(0, sn) * .3 * walk; J.elR.rotation.x = .12 + walk * .12 + run * 1.25 + Math.max(0, -sn) * .3 * walk;
  J.wrL.rotation.x = J.wrR.rotation.x = .05;
  if (h.phone && run < .3) { J.shR.rotation.x = .35; J.shR.rotation.z = .12; J.elR.rotation.x = 1.45; J.wrR.rotation.x = .1; J.wrR.rotation.y = -.4; }
}
window.Human = {make, pose, MAT, merge, lathe};
})();
