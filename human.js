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

// çiçekli kumaş (yaşlı teyzelerin elbisesi) — kanvas doku
const FLORAL = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#1e2440'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 70; i++) { const x = Math.random() * 128, y = Math.random() * 128, r = 2 + Math.random() * 3, col = ['#c86a7a', '#e0a0a8', '#9a4a5a', '#d8c8b0', '#7a8aa8'][i % 5];
    g.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7, r * .55, 0, 7); g.fill(); } g.fillStyle = '#e8d070'; g.beginPath(); g.arc(x, y, r * .3, 0, 7); g.fill();
    g.strokeStyle = '#3a5a3a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + r * 2.2, y + r); g.stroke(); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 2); return new T.MeshLambertMaterial({map: t}); })();
// ---------- fotoğraf yüzler: kullanıcının yapay zekâ ile ürettiği yüz sayfalarından kesilen başlar.
// Fotoğrafın kendi siluetine göre (her satırın sol-sağ sınırı) kabartmalı bir baş örülür: önde fotoğraf, arkada saç rengi.
const FACES = [];
function photoHead(img, HM = .275) {
  const W = img.naturalWidth, Hp = img.naturalHeight, cv = document.createElement('canvas'); cv.width = W; cv.height = Hp; const g = cv.getContext('2d'); g.drawImage(img, 0, 0); const A = g.getImageData(0, 0, W, Hp).data;
  const NX = 26, NY = 34, rowsE = [];
  for (let j = 0; j <= NY; j++) { const py = Math.min(Hp - 1, Math.round(j / NY * (Hp - 1))); let xl = -1, xr = -1; for (let x = 0; x < W; x++) if (A[(py * W + x) * 4 + 3] > 120) { if (xl < 0) xl = x; xr = x; } rowsE.push(xl < 0 ? null : [xl, xr + 1, py]); }
  const mk = back => { const P = [], U = [], I = [], idx = [];
    for (let j = 0; j <= NY; j++) { const r = rowsE[j]; idx.push([]); if (!r) continue; const [xl, xr, py] = r, hw = (xr - xl) / 2 / Hp * HM;
      const v = py / Hp, depth = hw * (v < .2 ? .9 + v * .5 : 1) * (back ? 1.25 : 1.12);
      for (let i = 0; i <= NX; i++) { const px = xl + (xr - xl) * i / NX, t = (i / NX) * 2 - 1, ct = Math.sqrt(Math.max(0, 1 - t * t));
        let z = (back ? 1 : -1) * depth * ct; if (!back) { const nx = (px - W / 2) / Hp * HM; z -= .03 * Math.exp(-((nx / .018) ** 2) - (((v - .6) / .07) ** 2)); z -= .008 * Math.exp(-((nx / .03) ** 2) - (((v - .78) / .05) ** 2)); }
        idx[j].push(P.length / 3); P.push((px - W / 2) / Hp * HM, (1 - v) * HM, z + .01); U.push(px / W, 1 - py / Hp); } }
    for (let j = 0; j < NY; j++) { if (!idx[j].length || !idx[j + 1].length) continue; for (let i = 0; i < NX; i++) { const a = idx[j][i], b = idx[j][i + 1], c = idx[j + 1][i], d = idx[j + 1][i + 1]; if (back) I.push(a, b, c, b, d, c); else I.push(a, c, b, b, c, d); } }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals(); return geo; };
  return [mk(false), mk(true)];
}
async function loadFaces(base) {
  let list = []; try { list = await (await fetch(base + 'faces.json', {cache: 'no-cache'})).json(); } catch (e) { return; }
  for (const m of list) { const img = new Image(); img.onload = () => { try { const [fg, bg] = photoHead(img); const tex = new T.Texture(img); tex.needsUpdate = true; tex.anisotropy = 4;
    const gray = (() => { const c = new T.Color(m.hair), hsl = {}; c.getHSL(hsl); return hsl.s < .14 && hsl.l > .42; })();
    FACES.push(Object.assign(m, {fg, bg, fmat: new T.MeshLambertMaterial({map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .5, side: T.DoubleSide}), bmat: new T.MeshLambertMaterial({color: new T.Color(m.hair).multiplyScalar(.85)}), gray})); } catch (e) {} }; img.src = base + m.f; }
}
function pickFace(o = {}) { const c = FACES.filter(f => (o.fem == null || (f.sex == 'k') == o.fem) && (o.age == null || (o.age == 'old') == (f.age == 'yasli' || f.gray)) && ((o.age == 'kid') == (f.age == 'cocuk'))); return c.length ? c[Math.floor(Math.random() * c.length)] : null; }
function make(o = {}) {
  const rnd = o.rnd || Math.random;
  if (o.face) { o = Object.assign({}, o); o.fem = o.face.sex == 'k'; o.hijab = false; o.beard = false; o.glasses = false; if (o.face.age == 'yasli' || o.face.gray) o.age = 'old'; if (o.face.age == 'cocuk') o.age = 'kid'; if (!o.age) o.age = 'adult'; }
  const fem = o.fem != null ? o.fem : rnd() < .5;
  const age = o.age || (o.old ? 'old' : o.old === false ? 'adult' : rnd() < .13 ? 'kid' : rnd() < .17 ? 'old' : 'adult'), kid = age == 'kid', old = age == 'old';
  const H = o.h || (kid ? 1.12 + rnd() * .3 : fem ? 1.58 + rnd() * .12 : 1.68 + rnd() * .14), s = H / 1.75;
  const skin = o.skin || (o.face ? new T.Color(o.face.skin).lerp(new T.Color('#c08a68'), .15).getStyle() : pick(SKIN, rnd)), skinD = new T.Color(skin).multiplyScalar(.82).getStyle(), lip = new T.Color(skin).lerp(new T.Color(fem ? '#a8464e' : '#8a4a44'), fem ? .55 : .4).getStyle();
  const hair = o.hair || (old ? pick(['#8e8a85', '#a9a6a1', '#c8c6c2', '#6e6a66'], rnd) : pick(HAIR, rnd)), eye = o.eye || pick(EYES, rnd);
  const hijab = o.hijab != null ? o.hijab : fem && !kid && rnd() < .36;
  const style = o.style || (kid ? pick(fem ? ['knit', 'hoodie', 'tshirt', 'puffer'] : ['hoodie', 'hoodie', 'tshirt', 'puffer'], rnd)
    : old ? (fem ? (hijab ? 'coat' : pick(['dress', 'dress', 'coat', 'cardigan'], rnd)) : pick(['cardigan', 'cardigan', 'jacket', 'suit'], rnd))
    : fem ? (hijab ? pick(['coat', 'coat', 'jeansTop', 'jacket', 'knit'], rnd) : pick(['tshirt', 'jeansTop', 'jacket', 'coat', 'skirt', 'hoodie', 'knit'], rnd)) : pick(['tshirt', 'tshirt', 'jacket', 'hoodie', 'shirt', 'puffer', 'suit', 'knit'], rnd));
  const wide = o.wide != null ? o.wide : (fem || kid) && !old && rnd() < .55, cargo = kid && !fem && rnd() < .6, cane = o.cane != null ? o.cane : old && rnd() < .55;
  const top = o.top || (style == 'knit' ? pick(['#ece6d8', '#e4dccb', '#c9c2b4', '#8a8a86', '#d8c2a8', '#6a2a2a'], rnd) : style == 'cardigan' ? pick(['#5a6a7a', '#7a6a5a', '#6a7a6a'], rnd) : style == 'tshirt' && rnd() < .5 ? pick(['#151515', '#f4f4f2'], rnd) : pick(TOPS, rnd));
  const jack = o.jacket || (style == 'cardigan' ? pick(['#2a2a2c', '#3a2e28', '#5a1e26', '#3a3a46', '#4a4038'], rnd) : style == 'hoodie' && kid ? pick(['#3d6a45', '#2a4a7a', '#a03030', '#6a6a70'], rnd) : pick(style == 'coat' ? COATS : JACK, rnd));
  const legs = o.pants || (style == 'suit' ? jack : old ? pick(['#3a2a22', '#4a4038', '#2a2a2e', '#5a5048'], rnd) : cargo ? pick(['#1d1d1f', '#4a5040', '#6a6050'], rnd) : wide ? pick(['#8aa0bc', '#7a92b0', '#9ab0c8', '#4a6894'], rnd) : rnd() < .6 ? pick(JEANS, rnd) : pick(PANTS, rnd));
  const [shoe, sole] = o.shoes || (style == 'suit' || old ? ['#151515', '#151515'] : kid || rnd() < .4 ? ['#f4f4f2', '#e2e2de'] : pick(SHOES, rnd));
  const scarf = pick(SCARF, rnd);
  const beard = !fem && !kid && (o.beard != null ? o.beard : rnd() < (old ? .15 : .4)), mous = !o.face && !fem && !kid && !beard && rnd() < (old ? .7 : .25);
  const hairStyle = o.hairStyle || (fem ? (old ? pick(['bun', 'bun', 'bob'], rnd) : pick(['long', 'wavy', 'pony', 'wavy', 'bun', 'bob'], rnd)) : old ? pick(['side', 'bald', 'short'], rnd) : pick(['short', 'curly', 'fade', 'curly', 'side'], rnd));
  const sleeve = style == 'tshirt' ? .5 : 1; // üst kol kumaş oranı
  const torsoCol = ['jacket', 'puffer', 'coat', 'hoodie', 'suit', 'cardigan'].includes(style) ? jack : top, armCol = torsoCol, dress = style == 'dress';
  const tCol = dress ? '#1e2440' : torsoCol, aCol = dress ? '#1e2440' : armCol;
  const bulk = style == 'puffer' ? 1.18 : style == 'coat' || style == 'jacket' || style == 'suit' ? 1.07 : style == 'hoodie' || style == 'knit' || style == 'cardigan' ? 1.08 : 1.02;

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
  if (dress) { const sk = lathe(.66, [[0, .155], [.5, .2], [1, .25]], 0, .999, 1, 18); sk.scale(1.05, 1, .85); sk.translate(0, .08, 0); hips.add(new T.Mesh(sk, FLORAL)); }
  // ---- bacaklar
  const thighP = fem ? [[0, .088], [.25, .082], [.75, .058], [1, .049]] : [[0, .085], [.3, .08], [.75, .058], [1, .05]];
  const shinP = [[0, .05], [.22, .058], [.55, .046], [.88, .033], [1, .032]];
  const shorts = style == 'tshirt' && !fem && rnd() < .2;
  for (const sd of [-1, 1]) {
    const L = sd < 0 ? 'L' : 'R';
    const tp = shorts ? [[lathe(.44, thighP, 0, .5, 1.12), legs], [lathe(.44, thighP, .5, 1, 1), skin]] : [[lathe(.44, wide ? [[0, .09], [.5, .084], [1, .075]] : thighP, 0, 1, wide ? 1.12 : 1.08), dress ? '#6a5a50' : legs]];
    if (cargo) tp.push([new T.BoxGeometry(.03, .12, .1), new T.Color(legs).multiplyScalar(.8).getStyle(), {p: [sd * .085, -.25, 0]}], [new T.BoxGeometry(.034, .02, .1), new T.Color(legs).multiplyScalar(.7).getStyle(), {p: [sd * .087, -.19, 0]}]);
        const th = node('thigh' + L, hips, sd * .092, -.035, 0, merge(tp.map(([g, c]) => [g, c, {s: [1, 1, 1.06]}])));
    const sp = [[SPH(.052, 10, 8), shorts ? skin : legs, {p: [0, 0, -.006]}]];
    if (shorts) sp.push([lathe(.42, shinP, 0, 1, 1), skin, {s: [1, 1, 1.08]}]);
    else if (dress) sp.push([lathe(.42, shinP, 0, 1, 1.02), '#8a7468', {s: [1, 1, 1.08]}]);
    else if (wide) sp.push([lathe(.43, [[0, .075], [.5, .088], [1, .1]], 0, 1, 1, 14), legs, {s: [1, 1, 1.05]}]);
    else sp.push([lathe(.42, shinP, 0, .93, style == 'suit' ? 1.15 : 1.12), legs, {s: [1, 1, 1.08]}], [lathe(.42, shinP, .93, 1, 1), shoe == '#151515' ? '#222' : skin]);
        const kn = node('knee' + L, th, 0, -.44, 0, merge(sp));
    // ayakkabı: topuk-burun, taban
    const ft = merge([[SPH(.05, 10, 8), shoe, {p: [0, -.028, -.055], s: [1, .78, 2.5]}], [SPH(.042, 10, 8), shoe, {p: [0, -.02, .012], s: [1.05, 1, 1.2]}],
      [new T.BoxGeometry(.088, .024, .25), sole, {p: [0, -.07, -.05]}], [SPH(.045, 8, 6), shoe, {p: [0, -.045, .03], s: [.95, .7, .8]}], [CYL(.04, .045, .04, 10), shoe, {p: [0, .005, 0]}]]);
    node('ankle' + L, kn, 0, -.42, 0, ft);
  }
  // ---- gövde
  const torsoP = fem ? [[0, .118], [.15, .118], [.5, .14], [.72, .15], [.8, .14], [.87, .1], [.94, .06], [1, .045]] : [[0, .128], [.2, .134], [.5, .158], [.72, .172], [.8, .162], [.87, .115], [.94, .065], [1, .048]];
  const tParts = [[lathe(.46, torsoP, 0, .999, bulk, 16), tCol, {p: [0, .46, 0], s: [1.13, 1, .64]}]];
  if (fem && !kid) for (const sd of [-1, 1]) tParts.push([SPH(.046, 12, 8), tCol, {p: [sd * .045, .33, -.056 * bulk], s: [1.05, .8, .62]}]);
  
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
  if (style == 'knit') { const rib = new T.Color(top).multiplyScalar(.9).getStyle(); tParts.push([CYL(.14 * bulk, .14 * bulk, .05, 16, true), rib, {p: [0, .02, 0], s: [1.13, 1, .66]}]); for (let i = 0; i < 6; i++) tParts.push([new T.BoxGeometry(.012, .36, .012), rib, {p: [-.05 + i * .02, .24, -.098 * bulk]}]); tParts.push([CYL(.065, .072, .03, 12, true), rib, {p: [0, .46, 0], s: [1.1, 1, .9]}]); }
  if (style == 'cardigan') { const pl = pick(['#4a5a7a', '#7a5a4a', '#5a6a5a'], rnd); tParts.push([new T.BoxGeometry(.08, .38, .02), pl, {p: [0, .28, -.113 * bulk]}], [new T.BoxGeometry(.01, .38, .022), '#c8c0b0', {p: [.02, .28, -.114 * bulk]}], [new T.BoxGeometry(.08, .01, .022), '#c8c0b0', {p: [0, .2, -.114 * bulk]}], [new T.BoxGeometry(.08, .01, .022), '#c8c0b0', {p: [0, .32, -.114 * bulk]}]);
    for (const sd of [-1, 1]) tParts.push([new T.BoxGeometry(.035, .1, .03), pl, {p: [sd * .045, .44, -.08], r: [.3, 0, sd * .4]}], [new T.BoxGeometry(.03, .36, .02), jack, {p: [sd * .055, .27, -.116 * bulk]}]);
    for (let i = 0; i < 5; i++) tParts.push([CYL(.008, .008, .006, 8), '#1a1410', {p: [.045, .06 + i * .07, -.127 * bulk], r: [PI / 2, 0, 0]}]);
    for (const sd of [-1, 1]) tParts.push([new T.BoxGeometry(.08, .07, .012), new T.Color(jack).multiplyScalar(.85).getStyle(), {p: [sd * .085, .08, -.11 * bulk]}]); }
  const vest = dress && rnd() < .7 ? pick(['#6a1e2a', '#3a2a40', '#4a3a2a', '#2a3a4a'], rnd) : null;
  if (vest) { tParts.push([lathe(.4, [[0, .14], [.6, .155], [1, .14]], 0, .999, 1.1, 16), vest, {p: [0, .43, 0], s: [1.13, 1, .66]}]); for (let i = 0; i < 4; i++) tParts.push([CYL(.007, .007, .006, 8), '#2a1a14', {p: [.02, .1 + i * .08, -.112], r: [PI / 2, 0, 0]}]); }
  if (fem && !hijab && !kid && rnd() < .5) J.earring = true;
  const spine = node('spine', hips, 0, .08, 0, merge(tParts));
  if (dress) { const tg = lathe(.47, torsoP, 0, 1, 1.06, 16); tg.scale(1.13, 1, .64); tg.translate(0, .47, 0); spine.add(new T.Mesh(tg, FLORAL)); }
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
    else hp.push(hairCap(fem ? .56 : .46, fem ? 1.09 : 1.08, fem ? .55 : .42)); if (hairStyle == 'wavy') hp.push(hairCap(.6, 1.12, .6));
    if (fem) {
      if (hairStyle == 'long') hp.push([new T.CylinderGeometry(.1, .118, .3, 18, 1, true, PI + .75, 2 * PI - 1.5), hair, {p: [0, -.01, .02], s: [1, 1, .95]}], [new T.CylinderGeometry(.09, .1, .3, 18, 1, true, PI + .75, 2 * PI - 1.5), new T.Color(hair).multiplyScalar(.8).getStyle(), {p: [0, -.01, .02], s: [1, 1, .95]}]);
      if (hairStyle == 'bob') hp.push([new T.CylinderGeometry(.1, .112, .13, 18, 1, true, PI + .8, 2 * PI - 1.6), hair, {p: [0, .045, .018], s: [1, 1, .98]}]);
      if (hairStyle == 'pony') hp.push([SPH(.03, 8, 6), hair, {p: [0, .16, .1]}], [lathe(.22, [[0, .028], [.4, .034], [1, .012]], 0, 1, 1, 8), hair, {p: [0, .15, .125], r: [.25, 0, 0]}]);
      if (hairStyle == 'bun') hp.push([SPH(.045, 10, 8), hair, {p: [0, old ? .16 : .2, old ? .1 : .07]}]);
      hp.push([SPH(.1, 16, 6, PI * .12, PI * .22, 3 * PI / 2 - .9, 1.8), hair, {p: [0, .1, .006], s: [1.0, 1.2, 1.08], r: [-.25, 0, 0]}]); // perçem/alın hattı
    }
  }
  if (beard) hp.push([SPH(.075, 14, 8, PI * .5, PI * .5), hair, {p: [0, .055, -.026], s: [1.07, 1.05, 1.18]}], [new T.BoxGeometry(.05, .009, .012), hair, {p: [0, .055, -.103]}]);
  if (mous) hp.push([new T.BoxGeometry(.046, .01, .012), hair, {p: [0, .056, -.101]}]);
  if (o.glasses || rnd() < .14) { const gc = pick(['#151515', '#3a2a1a', '#8a8a8a'], rnd); for (const sd of [-1, 1]) hp.push([new T.TorusGeometry(.017, .0022, 4, 14), gc, {p: [sd * .034, .112, -.105], s: [1.1, .85, 1]}], [new T.BoxGeometry(.003, .003, .1), gc, {p: [sd * .085, .115, -.055]}]); hp.push([new T.BoxGeometry(.016, .003, .003), gc, {p: [0, .114, -.107]}]); }
  if (J.earring) for (const sd of [-1, 1]) hp.push([new T.TorusGeometry(.011, .0018, 4, 12), '#d4b04a', {p: [sd * .1, .07, -.005], r: [0, PI / 2, 0]}]);
  if (hairStyle == 'wavy' && !hijab) for (let i = 0; i < 9; i++) { const a = PI * .15 + i / 8 * PI * .7, x = Math.cos(a) * .1, z = Math.sin(a) * .09 + .01; hp.push([lathe(.36 + (i % 3) * .03, [[0, .03], [.3, .036], [.6, .028], [.85, .033], [1, .018]], 0, 1, 1, 8), hair, {p: [x * 1.05, .1, z], r: [-.15 * Math.sign(z), 0, -x * 1.2]}]); }
  if (hairStyle == 'curly') for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; hp.push([SPH(.028, 6, 5), hair, {p: [Math.cos(a) * .08, .17 + (i % 3) * .015, Math.sin(a) * .075 + .01]}]); }
  let head; if (o.face) { head = node('head', neck, 0, .115, 0, null); const ph = new T.Group(); ph.position.set(0, -.005, .005); ph.add(new T.Mesh(o.face.fg, o.face.fmat), new T.Mesh(o.face.bg, o.face.bmat)); head.add(ph); }
  else head = node('head', neck, 0, .115, 0, merge(hp)); if (kid) head.scale.setScalar(1.22);
  // ---- kollar
  const uaP = [[0, .056], [.3, .052], [.65, .044], [1, .04]], faP = [[0, .042], [.3, .041], [.8, .03], [1, .027]];
  const longSleeve = sleeve >= 1 && style != 'tshirt';
  for (const sd of [-1, 1]) {
    const L = sd < 0 ? 'L' : 'R';
    const ua = [[SPH(.05 * bulk, 10, 8), aCol, {p: [0, -.03, 0], s: [1, .9, .95]}]];
    if (sleeve < 1) ua.push([lathe(.29, uaP, 0, sleeve, 1.1), armCol], [lathe(.29, uaP, sleeve, 1, 1), skin]);
    else ua.push([lathe(.29, uaP, 0, 1, 1.12 * bulk), aCol]);
    const sh = node('sh' + L, spine, sd * .18, .37, 0, merge(ua));
    const fa = [[SPH(.043 * (longSleeve ? 1.12 * bulk : 1), 10, 8), longSleeve ? aCol : skin]];
    if (longSleeve) fa.push([lathe(.25, faP, 0, .9, 1.13 * bulk), aCol], [CYL(.034 * bulk, .034 * bulk, .025, 10), style == 'shirt' || style == 'suit' ? '#f0f0ee' : new T.Color(aCol).multiplyScalar(.85).getStyle(), {p: [0, -.225, 0]}], [lathe(.25, faP, .9, 1, 1), skin]);
    else fa.push([lathe(.25, faP, 0, 1, 1), skin]);
    if (dress) { const ug = lathe(.29, uaP, 0, .999, 1.22, 10); sh.add(new T.Mesh(ug, FLORAL)); }
    const el = node('el' + L, sh, 0, -.29, 0, merge(fa));
    if (dress) { const fg = lathe(.25, faP, 0, .9, 1.24, 10); el.add(new T.Mesh(fg, FLORAL)); }
    // el: avuç, dört parmak (eklem çizgili), başparmak
    const hd = [[SPH(.045, 10, 8), skin, {p: [0, -.045, 0], s: [.42, 1.05, .95]}]];
    for (let i = 0; i < 4; i++) { const z = -.024 + i * .016, ln = [.06, .068, .064, .052][i]; hd.push([lathe(ln, [[0, .0085], [1, .0068]], 0, 1, 1, 6), skin, {p: [sd * -.004, -.085, z * .85], r: [0, 0, sd * .25]}]); }
    hd.push([lathe(.055, [[0, .011], [1, .008]], 0, 1, 1, 6), skin, {p: [sd * -.005, -.03, -.035], r: [.55, 0, sd * .25]}]);
    if (o.watch || rnd() < .25) hd.push([CYL(.031, .031, .016, 10), pick(['#1a1a1a', '#c0c0c0', '#8a6a3a'], rnd), {p: [0, .008, 0]}]);
    const wr = node('wr' + L, el, 0, -.25, 0, merge(hd));
    if (L == 'R' && o.bag !== false && rnd() < .14) wr.add(new T.Mesh(merge([[new T.BoxGeometry(.08, .3, .22), pick(['#e8e2d4', '#c94a3a', '#2a5a8a', '#f0f0ec'], rnd), {p: [0, -.26, 0]}], [new T.TorusGeometry(.04, .005, 4, 10, PI), '#ddd', {p: [0, -.11, 0], r: [0, PI / 2, 0]}]]), MAT));
    if (L == 'L' && fem && rnd() < .45) sh.add(new T.Mesh(merge([[new T.BoxGeometry(.07, .2, .26), pick(['#2a1a12', '#8a5a3a', '#111', '#a83a3a', '#d8c8a8'], rnd), {p: [-.07, -.3, .02], s: [1, 1, 1]}], [new T.BoxGeometry(.006, .32, .015), '#2a1a12', {p: [-.04, -.12, .02]}]]), MAT));
  }
  if (cane) J.wrR.add(new T.Mesh(merge([[CYL(.011, .011, .84, 8), '#5a3218', {p: [0, -.44, -.02]}], [new T.TorusGeometry(.04, .011, 6, 10, PI), '#5a3218', {p: [0, -.03, -.05], r: [0, PI / 2, 0]}], [CYL(.013, .013, .02, 8), '#111', {p: [0, -.86, -.02]}]]), MAT));
  const phone = !cane && !kid && (o.phone != null ? o.phone : rnd() < .13);
  if (phone) J.wrR.add(new T.Mesh(merge([[new T.BoxGeometry(.075, .15, .009), '#111', {p: [0, -.09, -.03], r: [.2, 0, 0]}], [new T.BoxGeometry(.065, .135, .002), '#2a4a6a', {p: [-.005, -.09, -.036], r: [.2, 0, 0]}]]), MAT));
  const H0 = .95;
  const h = {g: G, J, ph: rnd() * 10, t: rnd() * 10, phone, old, kid, cane, fem, H: H * 1, stoop: old ? .14 : 0, look: 0};
  pose(h, 0, 0); return h;
}
// yürüme / koşma döngüsü: v (m/s)
function pose(h, dt, v) {
  if (h.photo) return window.People.pose(h, dt, v);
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
  if (h.cane) { J.shR.rotation.x = .18 + sn * .1; J.shR.rotation.z = .12; J.elR.rotation.x = .35; J.wrR.rotation.x = -.15; }
  if (h.phone && run < .3) { J.shR.rotation.x = .35; J.shR.rotation.z = .12; J.elR.rotation.x = 1.45; J.wrR.rotation.x = .1; J.wrR.rotation.y = -.4; }
}
window.Human = {make, pose, MAT, merge, lathe, FLORAL, loadFaces, pickFace, FACES};
})();
