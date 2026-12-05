// Fotoğraf insanlar: ön / yan / arka fotoğraftan 2.5B görsel gövde (visual hull) + yürüyen bacaklar, sallanan kollar
(function () {
const T = THREE, PI = Math.PI;
const LIST = [], READY = [];
const NS = 18, STEP = 4; // halka bölümü, satır adımı (px, 512 yükseklikte)

function pixels(img) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height);
  return {c, x, d, w: c.width, h: c.height};
}
// saydam pikselleri en yakın dolu renkle doldur (kenarda arka plan rengi sızmasın), sonra opak doku
function bleedTex(P) {
  const {w, h} = P, a = P.d.data, n = w * h, al = new Uint8Array(n);
  for (let i = 0; i < n; i++) al[i] = a[i * 4 + 3];
  let cur = new Uint8Array(n); for (let i = 0; i < n; i++) cur[i] = al[i] > 235 ? 1 : 0;
  for (let e = 0; e < 2; e++) { const c2 = cur.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!cur[i]) continue; if (x == 0 || y == 0 || x == w - 1 || y == h - 1 || !cur[i - 1] || !cur[i + 1] || !cur[i - w] || !cur[i + w]) c2[i] = 0; } cur = c2; }
  // satır içi en yakın dolu piksel rengi (dikey sızma yok)
  const rowOk = new Uint8Array(h);
  for (let y = 0; y < h; y++) { const o = y * w; let L = -1; const nl = new Int32Array(w).fill(-1);
    for (let x = 0; x < w; x++) { if (cur[o + x]) L = x; nl[x] = L; }
    let R = -1;
    for (let x = w - 1; x >= 0; x--) { if (cur[o + x]) { R = x; continue; } const l = nl[x]; let src = -1;
      if (l >= 0 && (R < 0 || x - l <= R - x)) src = l; else if (R >= 0) src = R;
      if (src >= 0) { const i = (o + x) * 4, j = (o + src) * 4; a[i] = a[j]; a[i + 1] = a[j + 1]; a[i + 2] = a[j + 2]; } }
    rowOk[y] = L >= 0 ? 1 : 0; }
  // boş satırlar: en yakın dolu satırı kopyala
  for (let y = 0; y < h; y++) if (!rowOk[y]) { let d = 1, src = -1; while (d < h) { if (y - d >= 0 && rowOk[y - d]) { src = y - d; break; } if (y + d < h && rowOk[y + d]) { src = y + d; break; } d++; }
    if (src >= 0) a.copyWithin(y * w * 4, src * w * 4, src * w * 4 + w * 4); }
  for (let i = 0; i < n; i++) a[i * 4 + 3] = 255;
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(P.d, 0, 0);
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return {tex: t, al};
}
function runsAt(al, w, y, minw = 2) {
  const out = []; let s = -1; const o = y * w;
  for (let x = 0; x <= w; x++) { const on = x < w && al[o + x] > 110; if (on && s < 0) s = x; else if (!on && s >= 0) { if (x - s >= minw) out.push([s, x]); s = -1; } }
  // 2px'den küçük boşlukları birleştir
  for (let i = out.length - 1; i > 0; i--) if (out[i][0] - out[i - 1][1] <= 2) { out[i - 1][1] = out[i][1]; out.splice(i, 1); }
  return out;
}
const med = a => { const b = a.filter(v => isFinite(v)).sort((p, q) => p - q); return b.length ? b[b.length >> 1] : 0; };

function build(m, imgs) {
  const F = pixels(imgs.on), S = pixels(imgs.yan), B = pixels(imgs.arka);
  const f = bleedTex(F), s = bleedTex(S), b = bleedTex(B);
  const HP = F.h; // 512
  const wide = (P, al, y) => { const r = runsAt(al, P.w, y); let best = null; for (const q of r) if (!best || q[1] - q[0] > best[1] - best[0]) best = q; return best; };
  const ext = (P, al, y) => { const r = runsAt(al, P.w, y); return r.length ? [r[0][0], r[r.length - 1][1]] : null; };
  // eksenler: gövde (yüksekliğin %35-%60'ı) merkezleri
  const cf = med([...Array(40)].map((_, i) => { const q = wide(F, f.al, Math.round(HP * (.4 + i * .005))); return q ? (q[0] + q[1]) / 2 : NaN; }));
  const cb = med([...Array(40)].map((_, i) => { const q = wide(B, b.al, Math.round(B.h * (.4 + i * .005))); return q ? (q[0] + q[1]) / 2 : NaN; }));
  const zc = med([...Array(40)].map((_, i) => { const q = ext(S, s.al, Math.round(S.h * (.4 + i * .005))); return q ? (q[0] + q[1]) / 2 : NaN; }));
  // yan görünüş hangi yöne bakıyor: ayak ucu (en alt satırlar) bilekten hangi yöne taşıyor
  let toe = 0; { const a = ext(S, s.al, Math.round(S.h * .985)), k = ext(S, s.al, Math.round(S.h * .9)); if (a && k) toe = (a[1] - k[1]) - (k[0] - a[0]); }
  const sd = toe >= 0 ? 1 : -1;
  // kafa oranı (çocuk / yetişkin): üst %30'da en dar boyun satırı
  let top = 0; while (top < HP && !runsAt(f.al, F.w, top).length) top++;
  let neckY = top, nw = 1e9, headW = 0;
  for (let y = top + 10; y < HP * .3; y++) { const q = wide(F, f.al, y); if (!q) continue; const w = q[1] - q[0]; if (y < HP * .14) headW = Math.max(headW, w); if (y > top + 30 && w < nw) { nw = w; neckY = y; } if (w > headW * 1.9 && y > top + 30) break; }
  const hr = (neckY - top) / (HP - top);
  const H = m.h || (hr < .1 || hr > .24 ? 1.64 : Math.max(1.08, Math.min(1.84, 1.72 - (hr - .135) * 8.5)));
  // satırlar
  const rows = []; for (let y = top + 1; y < HP - 4; y += STEP) rows.push(y); rows.push(HP - 4);
  // ana gövde: ekseni içeren koşu; bacak bölgesi = eksen içeren son satırın altı
  let lastMain = 0;
  lastMain = HP; for (const y of rows) { if (y < HP * .35) continue; const r = runsAt(f.al, F.w, y); if (!r.some(q => q[0] <= cf && q[1] >= cf)) { lastMain = y - 1; break; } }
  // izler (track): satırdan satıra tek-tek eşleşen koşular
  const tracks = []; let act = [];
  for (const y of rows) {
    let r = runsAt(f.al, F.w, y).filter(q => q[1] - q[0] >= 2); const nxt = [];
    if (y > lastMain) { const r2 = []; for (const q of r) { if (q[0] < cf - 1 && q[1] > cf + 1) { r2.push([q[0], Math.floor(cf)], [Math.ceil(cf), q[1]]); } else r2.push(q); } r = r2; }
    const ov = (a, c) => a[0] < c[1] && c[0] < a[1];
    for (const q of r) {
      const ts = act.filter(t => ov(t.last, q));
      let t = null;
      if (ts.length == 1 && r.filter(q2 => ov(ts[0].last, q2)).length == 1) t = ts[0];
      if (!t) { t = {rows: []}; tracks.push(t);
        // yeni iz: yukarı doğru biraz uzat (önceki iz ile arada boşluk kalmasın; bacaklar gövdenin içine girsin)
        const up = y > lastMain && y < HP * .7 ? 4 : 1;
        for (let u = up; u >= 1; u--) { const yy = y - u * STEP; if (yy <= top) continue; const sxx = ext(S, s.al, Math.min(S.h - 1, Math.round(yy * S.h / HP)));
          t.rows.push({y: yy, x0: q[0] + (up > 1 ? 1 : 0), x1: q[1] - (up > 1 ? 1 : 0), main: false, sx: sxx, ext: 1}); } }
      const sx = ext(S, s.al, Math.min(S.h - 1, Math.round(y * S.h / HP)));
      t.rows.push({y, x0: q[0], x1: q[1], main: q[0] <= cf && q[1] >= cf && y <= lastMain, sx}); t.last = q; nxt.push(t);
    }
    act = nxt;
  }
  // kesit
  const sc = H / (HP - top), groundY = HP - 1;
  const Y = y => (groundY - y) * sc;
  function ring(R, kind) {
    const cx = ((R.x0 + R.x1) / 2 - cf) * sc, hw = Math.max(.004, (R.x1 - R.x0) / 2 * sc);
    let zf, zb, zm = 0;
    if (R.sx && kind != 'arm') {
      const a = (R.sx[0] - zc) * sd, c = (R.sx[1] - zc) * sd, lo = Math.min(a, c) * sc, hi = Math.max(a, c) * sc;
      if (kind == 'main') { zf = hi; zb = -lo; } else { zm = (lo + hi) / 2; zf = zb = (hi - lo) / 2; }
      const lim = kind == 'leg' && R.y > HP * .93 ? 4 : 1.7;
      zf = Math.max(hw * .3, Math.min(hw * lim, zf)); zb = Math.max(hw * .3, Math.min(hw * lim, zb));
      if (kind == 'leg') { zm = Math.max(-.05, Math.min(.06, zm)); zf = Math.min(zf, .14); zb = Math.min(zb, .1); }
    } else { zf = zb = hw * .92; }
    const pts = [];
    for (let k = 0; k <= NS; k++) { const th = k / NS * PI * 2, sn = Math.sin(th), cs = Math.cos(th), e = .78;
      const px = cx + hw * Math.sign(sn) * Math.pow(Math.abs(sn), e), pz = zm + (cs > 0 ? zf : zb) * Math.sign(cs) * Math.pow(Math.abs(cs), e);
      pts.push([px, Y(R.y), pz, th]); }
    return {pts, cx, zm, y: Y(R.y)};
  }
  // bölge → doku: ön (z+), arka, yan
  const uvOf = (reg, p) => {
    if (reg == 0) return [(p[0] / sc + cf) / F.w, p[1] / sc / HP * 0 + (groundY - p[1] / sc) / HP];
    if (reg == 2) return [(cb - p[0] / sc) / B.w, (groundY - p[1] / sc) / HP];
    return [(zc + sd * p[2] / sc) / S.w, (groundY - p[1] / sc) / HP];
  };
  const regOf = (th, hd) => { const c = Math.cos(th), e = hd ? .45 : .62; return c > e ? 0 : c < -e ? 2 : 1; };
  // parça geometrileri: gövde (statik), bacak üst/alt L/R, kol L/R
  const parts = {};
  const P = k => parts[k] || (parts[k] = [[], [], []].map(() => ({pos: [], nor: [], uv: []})));
  const kneeY = H * .29, hipY = H * .52, shY = H * .815;
  for (const t of tracks) {
    if (t.rows.length < 2 && !t.rows[0].main) continue;
    const allLeg = t.rows.every(R => R.ext || R.y > lastMain), mx = t.rows.reduce((a, R) => a + (R.x0 + R.x1) / 2, 0) / t.rows.length - cf;
    const kind = allLeg ? 'leg' : t.rows.some(R => R.main) ? 'main' : 'arm';
    const side = mx < 0 ? 'R' : 'L'; // ön fotoğrafta sol taraf kişinin sağı
    const span = (t.rows[t.rows.length - 1].y - t.rows[0].y) / HP;
    const rings = t.rows.map(R => ring(R, kind == 'main' && !R.main ? (R.y > lastMain ? 'leg' : 'arm') : kind));
    const keyOf = rg => kind == 'leg' ? (rg.y > kneeY ? 'thigh' : 'shin') + side : kind == 'arm' && span > .12 ? 'arm' + side : 'body';
    // normaller: halka ve satır komşularından
    const nrm = (i, k) => { const A = rings[i].pts, a = A[(k + 1) % NS], c = A[(k + NS - 1) % NS], up = rings[Math.max(0, i - 1)].pts[k], dn = rings[Math.min(rings.length - 1, i + 1)].pts[k];
      const tx = [a[0] - c[0], a[1] - c[1], a[2] - c[2]], ty = [up[0] - dn[0], up[1] - dn[1], up[2] - dn[2]];
      let n = [ty[1] * tx[2] - ty[2] * tx[1], ty[2] * tx[0] - ty[0] * tx[2], ty[0] * tx[1] - ty[1] * tx[0]];
      const o = [A[k][0] - rings[i].cx, 0, A[k][2] - rings[i].zm]; if (n[0] * o[0] + n[2] * o[2] < 0) n = n.map(v => -v);
      const l = Math.hypot(...n) || 1; return n.map(v => v / l); };
    const emit = (key, reg, p, n) => { const g = P(key)[reg], uv = uvOf(reg, p); g.pos.push(p[0], p[1], p[2]); g.nor.push(...n); g.uv.push(uv[0], 1 - uv[1]); };
    for (let i = 0; i < rings.length - 1; i++) {
      const A = rings[i], C = rings[i + 1]; let key = keyOf(A);
      if (kind == 'leg' && keyOf(A) != keyOf(C)) key = keyOf(A); // diz halkası: üst parçaya
      for (let k = 0; k < NS; k++) {
        const reg = regOf((k + .5) / NS * PI * 2, t.rows[i].y < neckY), q = [[i, k, A.pts[k]], [i, k + 1, A.pts[k + 1]], [i + 1, k + 1, C.pts[k + 1]], [i + 1, k, C.pts[k]]];
        const nn = q.map(([ii, kk]) => nrm(ii, kk % NS));
        for (const j of [0, 2, 1, 0, 3, 2]) emit(key, reg, q[j][2], nn[j]);
      }
    }
    // kapaklar (üst / alt)
    for (const [i, up] of [[0, 1], [rings.length - 1, -1]]) { const R = rings[i], key = keyOf(R), c = [R.cx, R.y, R.zm];
      for (let k = 0; k < NS; k++) { const reg = regOf((k + .5) / NS * PI * 2, t.rows[i].y < neckY), a = R.pts[k], d = R.pts[k + 1], n = [0, up, 0];
        if (up > 0) { emit(key, reg, c, n); emit(key, reg, d, n); emit(key, reg, a, n); } else { emit(key, reg, c, n); emit(key, reg, a, n); emit(key, reg, d, n); } } }
    if (kind == 'leg') { t.side = side; }
  }
  const mats = [f, s, b].map(x => new T.MeshLambertMaterial({map: x.tex, emissive: '#ffffff', emissiveMap: x.tex, emissiveIntensity: .42}));
  const geos = {};
  for (const k in parts) { const g = new T.BufferGeometry(), A = parts[k], pos = [], nor = [], uv = []; let o = 0;
    A.forEach((r, i) => { g.addGroup(o, r.pos.length / 3, i); o += r.pos.length / 3; pos.push(...r.pos); nor.push(...r.nor); uv.push(...r.uv); });
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeBoundingSphere(); geos[k] = g; }
  // pivotlar: kalça (bacak izinin üst merkezi x'inde), diz, omuz
  const pivX = k => { const g = geos[k]; if (!g) return 0; const p = g.attributes.position.array; let s = 0, n = 0; for (let i = 0; i < p.length; i += 3) if (p[i + 1] > (k.startsWith('arm') ? shY - .25 : 0)) { s += p[i]; n++; } return n ? s / n : 0; };
  return {m, geos, mats, H, hr, kneeY, hipY, shY, lx: {L: pivX(geos.thighL ? 'thighL' : 'shinL'), R: pivX(geos.thighR ? 'thighR' : 'shinR')}, ax: {L: pivX('armL'), R: pivX('armR')}};
}

async function load(base) {
  let list = []; try { list = await (await fetch(base + 'people.json', {cache: 'no-cache'})).json(); } catch (e) { return; }
  // çok sayıda kişi olunca hepsini değil rastgele bir alt küme kur (bellek)
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  list = list.slice(0, 30);
  for (const m of list) {
    const imgs = {}; let left = 3;
    for (const v of ['on', 'yan', 'arka']) { const im = new Image(); im.onload = () => { imgs[v] = im; if (--left == 0) { try { const t = build(m, imgs); READY.push(t); } catch (e) { console.warn('people', m.id, e); } } }; im.src = base + m.v[v][0]; }
    LIST.push(m);
  }
}
function pick(o = {}) {
  const c = READY.filter(t => o.kid == null || (t.H < 1.45) == o.kid); return c.length ? c[Math.floor(Math.random() * c.length)] : null;
}
function make(tp) {
  const G = new T.Group(), root = new T.Group(); root.rotation.y = PI; G.add(root); // -Z'ye baksın
  const mesh = k => { const x = new T.Mesh(tp.geos[k], tp.mats); x.userData.shared = true; return x; };
  if (tp.geos.body) root.add(mesh('body'));
  const J = {};
  for (const sd of ['L', 'R']) {
    const hip = new T.Group(); hip.position.set(tp.lx[sd], tp.hipY, 0); root.add(hip); J['hip' + sd] = hip;
    const knee = new T.Group(); knee.position.set(0, tp.kneeY - tp.hipY, 0); hip.add(knee); J['knee' + sd] = knee;
    if (tp.geos['thigh' + sd]) { const x = mesh('thigh' + sd); x.position.set(-tp.lx[sd], -tp.hipY, 0); hip.add(x); }
    if (tp.geos['shin' + sd]) { const x = mesh('shin' + sd); x.position.set(-tp.lx[sd], -tp.kneeY, 0); knee.add(x); }
    if (tp.geos['arm' + sd]) { const sh = new T.Group(); sh.position.set(tp.ax[sd], tp.shY, 0); root.add(sh); J['sh' + sd] = sh; const x = mesh('arm' + sd); x.position.set(-tp.ax[sd], -tp.shY, 0); sh.add(x); }
  }
  const h = {g: G, root, J, photo: true, tp, ph: Math.random() * 10, t: 0, kid: tp.H < 1.45, old: false, H: tp.H, look: 0};
  pose(h, 0, 0); return h;
}
function pose(h, dt, v) {
  const J = h.J; h.t += dt;
  const walk = Math.min(1, v / 1.1), run = Math.max(0, Math.min(1, (v - 2.6) / 2)), stride = (1.3 + run * 1.3) * h.H / 1.7;
  h.ph += dt * v / stride * PI * 2; const sn = Math.sin(h.ph), cs = Math.cos(h.ph);
  const A = (.34 * walk + .3 * run);
  // root PI döndürülmüş: +x dönüşü ayağı arkaya atar → işaret ters
  J.hipL.rotation.x = -sn * A; J.hipR.rotation.x = sn * A;
  const kb = .6 * walk + .8 * run;
  J.kneeL.rotation.x = Math.max(0, cs) * kb; J.kneeR.rotation.x = Math.max(0, -cs) * kb;
  if (J.shL) J.shL.rotation.x = sn * A * .7; if (J.shR) J.shR.rotation.x = -sn * A * .7;
  h.root.position.y = -Math.abs(sn) * .018 * walk; h.root.rotation.z = sn * .02 * walk;
}
window.People = {load, make, pose, pick, READY, LIST};
})();
