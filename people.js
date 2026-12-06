// Fotoğraf insanlar: ön / yan / arka fotoğraftan 2.5B görsel gövde (visual hull) + yürüyen bacaklar, sallanan kollar
(function () {
const T = THREE, PI = Math.PI;
const LIST = [], READY = [];
const NS = 18, STEP = 4; // halka bölümü, satır adımı (px, 512 yükseklikte)

const V0 = {hue: 0, tint: [1, 1, 1, 0], hair: [1, 1, 1, 0]};
function pmat(X, hd, V) { V = V || V0;
  const mat = new T.MeshLambertMaterial({map: X[0], emissive: '#ffffff', emissiveIntensity: .42});
  mat.onBeforeCompile = sh => {
    sh.uniforms.uNE = {value: new T.Vector4(Math.min(hd.neck - .05, hd.H * .815), hd.eye ? hd.eye.y + .035 : 9, hd.armX || 9, hd.handY || 0)}; const mo = hd.mo || {cx: 0, y: 0, hw: .05}; sh.uniforms.uMo = {value: new T.Vector4(mo.cx, mo.y, mo.hw, V.mo || 0)}; sh.uniforms.uFc = {value: new T.Vector4(V.fc ? V.fc[0] : 0, V.fc ? V.fc[1] : 0, V.fc ? V.fc[2] : 0, V.be || 0)}; sh.uniforms.uTint = {value: new T.Vector4(V.tint[0], V.tint[1], V.tint[2], V.tint[3])}; sh.uniforms.uHair = {value: new T.Vector4(V.hair[0], V.hair[1], V.hair[2], V.hair[3])}; sh.uniforms.uHue = {value: V.hue};
    sh.uniforms.tS = {value: X[1]}; sh.uniforms.tB = {value: X[2]};
    sh.vertexShader = 'attribute vec2 uvS; attribute vec2 uvB; attribute vec3 wt; varying vec2 vUvS; varying vec2 vUvB; varying vec3 vWt; varying vec3 vViewL; varying vec3 vNrmL; varying float vPy; varying float vPx;\n' + sh.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvUvS = uvS; vUvB = uvB; vWt = wt; vNrmL = normal; vPy = position.y; vPx = position.x;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n{ vec4 wpp = modelMatrix * vec4(transformed, 1.0); vec3 camW = -transpose(mat3(viewMatrix)) * viewMatrix[3].xyz; vViewL = transpose(mat3(modelMatrix)) * (camW - wpp.xyz); }');
    // bakışa bağlı doku: kameranın yönüne en yakın çekim yönündeki fotoğraf ağır basar; yüzey o yönden görünmüyorsa ağırlık düşer
    sh.fragmentShader = 'uniform sampler2D tS; uniform sampler2D tB; varying vec2 vUvS; varying vec2 vUvB; varying vec3 vWt; varying vec3 vViewL; varying vec3 vNrmL; varying float vPy; varying float vPx; uniform vec4 uNE; uniform vec4 uMo; uniform vec4 uFc; uniform vec4 uTint; uniform vec4 uHair; uniform float uHue;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 Vh = normalize(vViewL.xz + vec2(1e-5)); vec3 Nn = normalize(vNrmL);
        vec3 wv = pow(vec3(max(Vh.y, 0.0), abs(Vh.x), max(-Vh.y, 0.0)), vec3(12.0));
        vec3 vis = vec3(smoothstep(0.0, 0.55, Nn.z), smoothstep(0.2, 0.7, abs(Nn.x)), smoothstep(0.0, 0.55, -Nn.z));
        // yüzey yönü ağır basar: her nokta kendisine bakan fotoğraftan boyanır (çapraz açıda çift yüz olmasın); bakış yönü yalnız eşitliği bozar
        vec3 wn = pow(vec3(max(Nn.z, 0.0), abs(Nn.x), max(-Nn.z, 0.0)), vec3(6.0));
        vec3 w = wn * (0.25 + wv) * vis + vWt * 0.02; w /= (w.x + w.y + w.z);
        vec4 texelColor = texture2D(map, vUv) * w.x + texture2D(tS, vUvS) * w.y + texture2D(tB, vUvB) * w.z;
        { vec3 c = texelColor.rgb; float lum = dot(c, vec3(.299, .587, .114)); // çeşitleme: ten dışındaki giysi pikselleri renk döner, saç tonu değişir
          bool warm = c.r > .2 && c.r > c.g * 1.04 && c.g > c.b && c.r - c.b > .04;
          bool zone = vPy > uNE.x || (abs(vPx - uMo.x) > uNE.z && vPy < uNE.w && vPy > uNE.w * .8); bool skin = warm && zone; // ten yalnız baş-boyun ve ellerde aranır (kahverengi pantolon ten sayılmasın)
          if (!skin && vPy < uNE.x) { const vec3 k = vec3(.57735); float ca = cos(uHue); vec3 c2 = c * ca + cross(k, c) * sin(uHue) + k * dot(k, c) * (1. - ca); c = clamp(mix(c2, lum * uTint.rgb * 1.7, uTint.a), 0., 1.); }
          else if (!skin && vPy > uNE.y && lum < .4) c = mix(c, (lum + .04) * uHair.rgb * 1.5, uHair.a);
          if (skin && Nn.z > .15 && vPy > uNE.x) { float dx = abs(vPx - uMo.x) / uMo.z; // bıyık ve sakal: yüz dokusuna işlenir
            float m = uMo.w * (1. - smoothstep(.3, .52, dx)) * (1. - smoothstep(.004, .011, abs(vPy - uMo.y + dx * .014)));
            m = max(m, uFc.w * (1. - smoothstep(.6, .95, dx)) * smoothstep(uNE.x + .05, uNE.x + .075, vPy) * (1. - smoothstep(uMo.y - .05, uMo.y - .028, vPy) * (1. - smoothstep(.5, .8, dx))) * step(vPy, uMo.y + .01));
            c = mix(c, uFc.rgb * (.55 + lum), m * .8); }
          texelColor.rgb = c; }
        texelColor = mapTexelToLinear(texelColor); diffuseColor *= texelColor;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= texelColor.rgb;');
  };
  mat.customProgramCacheKey = () => 'photoPerson4';
  return mat; }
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
  const sd = m.yon || (toe >= 0 ? 1 : -1); // yan fotoğrafın baktığı yön: people.json 'yon' (1 sağa, -1 sola) yoksa ayak ucundan tahmin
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
    for (let k = 0; k <= NS; k++) { const th = k / NS * PI * 2, sn = Math.sin(th), cs = Math.cos(th), e = R.y < neckY ? 1.15 : .82; // kafa yuvarlak (köşede ön ve yan yüz yan yana düşmesin)
      const px = cx + hw * Math.sign(sn) * Math.pow(Math.abs(sn), e), pz = zm + (cs > 0 ? zf : zb) * Math.sign(cs) * Math.pow(Math.abs(cs), e);
      pts.push([px, Y(R.y), pz, th]); }
    return {pts, cx, zm, y: Y(R.y)};
  }
  // dokular: her köşe üç fotoğrafın üçüne de izdüşürülür, ağırlıklar açıya göre yumuşak geçer (dikiş yok)
  const uvF = p => [(p[0] / sc + cf) / F.w, 1 - (groundY - p[1] / sc) / HP];
  const uvB = p => [(cb - p[0] / sc) / B.w, 1 - (groundY - p[1] / sc) / HP];
  const uvS = p => [(zc + sd * p[2] / sc) / S.w, 1 - (groundY - p[1] / sc) / HP];
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const wOf = (c, hd) => { const a = hd ? .05 : .3, b = hd ? .5 : .78, wf = ss(a, b, c), wb = ss(a, b, -c); return [wf, Math.max(0, 1 - wf - wb), wb]; };
  const headRow = fr => { const y = Math.round(top + (neckY - top) * fr), q = wide(F, f.al, y), sx = ext(S, s.al, Math.min(S.h - 1, Math.round(y * S.h / HP))); if (!q) return null;
    const hw = (q[1] - q[0]) / 2 * sc; let zf = hw * .92, zb = hw * .92; if (sx) { const a = (sx[0] - zc) * sd * sc, c = (sx[1] - zc) * sd * sc; zf = Math.max(hw * .3, Math.min(hw * 1.7, Math.max(a, c))); zb = Math.max(hw * .3, Math.min(hw * 1.7, -Math.min(a, c))); }
    return {y: Y(y), cx: ((q[0] + q[1]) / 2 - cf) * sc, hw, zf, zb}; };
  const parts = {};
  const P = k => parts[k] || (parts[k] = {pos: [], nor: [], uv: [], us: [], ub: [], wt: [], idx: []});
  const kneeY = H * .29, hipY = H * .52, shY = H * .815;
  const vert = (g, p, n, c, hd) => { const i = g.pos.length / 3; g.pos.push(p[0], p[1], p[2]); g.nor.push(n[0], n[1], n[2]);
    g.uv.push(...uvF(p)); g.us.push(...uvS(p)); g.ub.push(...uvB(p)); g.wt.push(...wOf(c, hd)); return i; };
  for (const t of tracks) {
    if (t.rows.length < 2 && !t.rows[0].main) continue;
    // dikey yumuşatma (satır gürültüsü → yatay çizgi olmasın)
    const R0 = t.rows.map(R => Object.assign({}, R));
    for (let i = 1; i < t.rows.length - 1; i++) { const a = R0[i - 1], c = R0[i + 1], R = t.rows[i];
      if (R.y > HP * .9) continue; // ayaklar keskin kalsın
      R.x0 = (a.x0 + 2 * R0[i].x0 + c.x0) / 4; R.x1 = (a.x1 + 2 * R0[i].x1 + c.x1) / 4;
      if (a.sx && c.sx && R0[i].sx) R.sx = [(a.sx[0] + 2 * R0[i].sx[0] + c.sx[0]) / 4, (a.sx[1] + 2 * R0[i].sx[1] + c.sx[1]) / 4]; }
    const allLeg = t.rows.every(R => R.ext || R.y > lastMain), mx = t.rows.reduce((a, R) => a + (R.x0 + R.x1) / 2, 0) / t.rows.length - cf;
    const kind = allLeg ? 'leg' : t.rows.some(R => R.main) ? 'main' : 'arm';
    const side = mx < 0 ? 'R' : 'L'; // ön fotoğrafta sol taraf kişinin sağı
    const span = (t.rows[t.rows.length - 1].y - t.rows[0].y) / HP;
    const rings = t.rows.map(R => ring(R, kind == 'main' && !R.main ? (R.y > lastMain ? 'leg' : 'arm') : kind));
    const keyOf = rg => kind == 'leg' ? (rg.y > kneeY ? 'thigh' : 'shin') + side : kind == 'arm' && span > .12 ? 'arm' + side : 'body';
    const nrm = (i, k) => { const A = rings[i].pts, a = A[(k + 1) % NS], c = A[(k + NS - 1) % NS], up = rings[Math.max(0, i - 1)].pts[k], dn = rings[Math.min(rings.length - 1, i + 1)].pts[k];
      const tx = [a[0] - c[0], a[1] - c[1], a[2] - c[2]], ty = [up[0] - dn[0], up[1] - dn[1], up[2] - dn[2]];
      let n = [ty[1] * tx[2] - ty[2] * tx[1], ty[2] * tx[0] - ty[0] * tx[2], ty[0] * tx[1] - ty[1] * tx[0]];
      const o = [A[k][0] - rings[i].cx, 0, A[k][2] - rings[i].zm]; if (n[0] * o[0] + n[2] * o[2] < 0) n = n.map(v => -v);
      const l = Math.hypot(...n) || 1; return n.map(v => v / l); };
    // parçalara böl: aynı anahtarlı ardışık halkalar; her parça bir sonrakinin ilk halkasını da alır (boşluk yok)
    const segs = []; for (let i = 0; i < rings.length; i++) { const k = keyOf(rings[i]); if (!segs.length || segs[segs.length - 1].k != k) segs.push({k, ii: []}); segs[segs.length - 1].ii.push(i); }
    segs.forEach((sg, si) => { if (si < segs.length - 1) sg.ii.push(segs[si + 1].ii[0]); });
    segs.forEach((sg, si) => {
      const g = P(sg.k), base = [];
      for (const i of sg.ii) { const hd = t.rows[i].y < neckY, row = [];
        for (let k = 0; k <= NS; k++) row.push(vert(g, rings[i].pts[k], nrm(i, k % NS), Math.cos(rings[i].pts[k][3]), hd));
        base.push(row); }
      for (let r = 0; r < base.length - 1; r++) for (let k = 0; k < NS; k++) { const a = base[r][k], b2 = base[r][k + 1], c = base[r + 1][k + 1], d = base[r + 1][k]; g.idx.push(a, c, b2, a, d, c); }
      const cap = (i, row, up) => { const R = rings[i], hd = t.rows[i].y < neckY, n = [0, up, 0], cv = vert(g, [R.cx, R.y, R.zm], n, 0, hd);
        const rr = []; for (let k = 0; k <= NS; k++) rr.push(vert(g, R.pts[k], n, Math.cos(R.pts[k][3]), hd));
        for (let k = 0; k < NS; k++) up > 0 ? g.idx.push(cv, rr[k + 1], rr[k]) : g.idx.push(cv, rr[k], rr[k + 1]); };
      if (si == 0) cap(sg.ii[0], base[0], 1);
      if (si == segs.length - 1) cap(sg.ii[sg.ii.length - 1], base[base.length - 1], -1);
    });
  }
  const head = {neck: Y(neckY), eye: headRow(.47), mo: headRow(.7), cap: headRow(.2), H};
  const mat = pmat([f.tex, s.tex, b.tex], head);
  const mats = mat;
  const geos = {};
  for (const k in parts) { const A = parts[k], g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(A.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(A.nor, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(A.uv, 2)); g.setAttribute('uvS', new T.Float32BufferAttribute(A.us, 2)); g.setAttribute('uvB', new T.Float32BufferAttribute(A.ub, 2)); g.setAttribute('wt', new T.Float32BufferAttribute(A.wt, 3));
    g.setIndex(A.idx); g.computeBoundingSphere(); geos[k] = g; }
  // pivotlar: kalça (bacak izinin üst merkezi x'inde), diz, omuz
  const pivX = k => { const g = geos[k]; if (!g) return 0; const p = g.attributes.position.array; let s = 0, n = 0; for (let i = 0; i < p.length; i += 3) if (p[i + 1] > (k.startsWith('arm') ? shY - .25 : 0)) { s += p[i]; n++; } return n ? s / n : 0; };
  { let mx = 9, my = 9; for (const k of ['armL', 'armR']) if (geos[k]) { const p = geos[k].attributes.position.array; for (let q = 0; q < p.length; q += 3) { mx = Math.min(mx, Math.abs(p[q])); my = Math.min(my, p[q + 1]); } }
    if (mx < 9) { head.armX = mx * .97; head.handY = my + .14; } else { head.armX = .19 * H / 1.7; head.handY = H * .53; } } // el bölgesi: kolun alt ucu
  return {m, geos, mats, head, tex: [f.tex, s.tex, b.tex], H, hr, kneeY, hipY, shY, lx: {L: pivX(geos.thighL ? 'thighL' : 'shinL'), R: pivX(geos.thighR ? 'thighR' : 'shinR')}, ax: {L: pivX('armL'), R: pivX('armR')}};
}

// gövde kurulumu sıraya alınır: her 120 ms'de bir kişi (oyun takılmasın)
const BQ = []; let bTimer = 0;
function pumpB() { if (bTimer || !BQ.length) return; bTimer = setTimeout(() => { bTimer = 0; const [m, imgs] = BQ.shift(); try { READY.push(build(m, imgs)); } catch (e) { console.warn('people', m.id, e); } pumpB(); }, 120); }
async function load(base) {
  let list = []; try { list = await (await fetch(base + 'people.json', {cache: 'no-cache'})).json(); } catch (e) { return; }
  // çok sayıda kişi olunca hepsini değil rastgele bir alt küme kur (bellek)
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  list = list.slice(0, 30);
  for (const m of list) {
    const imgs = {}; let left = 3;
    for (const v of ['on', 'yan', 'arka']) { const im = new Image(); im.onload = () => { imgs[v] = im; if (--left == 0) { BQ.push([m, imgs]); pumpB(); } }; im.src = base + m.v[v][0]; }
    LIST.push(m);
  }
}
function pick(o = {}) {
  const c = READY.filter(t => o.kid == null || (t.H < 1.45) == o.kid); if (!c.length) return null;
  // kırsal kişiler (köylü, çiftçi) köyde sık, şehirde seyrek; meslek kıyafetliler şehirde
  const wt = t => { const m = t.m || {}, k = m.bolge == 'kirsal'; return o.rural ? (k ? 4 : m.meslek_kiyafeti && m.profil != 'insaat' ? .3 : 1) : (k ? .2 : 1); };
  let s = 0; for (const t of c) s += wt(t); let r = Math.random() * s; for (const t of c) { r -= wt(t); if (r <= 0) return t; } return c[c.length - 1];
}
// çeşitleme katmanları: aynı kimlikten farklı görünüşler (giysi rengi, saç tonu, gözlük, şapka, bıyık)
const ERKEK = new Set([1, 3, 6, 8, 10, 14, 16, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29]), ORTULU = new Set([0, 4, 5, 7, 11, 13, 15, 16, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29]), BIYIK = new Set([3, 8, 10, 14]);
const rnd = n => { let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const TINTS = [[.25, .32, .5], [.5, .2, .2], [.3, .42, .3], [.55, .5, .42], [.2, .2, .22], [.6, .6, .62], [.45, .3, .5], [.6, .45, .25]];
const HAIRS = [[.75, .75, .76], [.5, .36, .22], [.18, .15, .13], [.62, .5, .3], [.42, .2, .12]], CAPS = ['#2b3a55', '#5a2626', '#3c3c3c', '#6a5a3a', '#284a34', '#d8d4c8'];
function variant(tp, k) { if (!k) return tp; tp.vars = tp.vars || []; if (tp.vars[k]) return tp.vars[k];
  const id = tp.m ? tp.m.id : 0, r = j => rnd(id * 17 + k * 5 + j), is = tp.m && tp.m.meslek_kiyafeti, bare = !ORTULU.has(id), kid = tp.H < 1.45, t = TINTS[r(1) * TINTS.length | 0], hc = HAIRS[r(2) * HAIRS.length | 0];
  const V = {hue: is ? 0 : (r(3) < .5 ? 1 : -1) * (.9 + r(4) * 2.2), tint: [t[0], t[1], t[2], is ? 0 : .25 + r(5) * .45], hair: [hc[0], hc[1], hc[2], bare && !kid ? .35 + r(6) * .3 : 0]};
  if (BIYIK.has(id) && tp.head.mo) { const q = r(10), d = HAIRS[2 + (r(11) * 3 | 0)]; V.fc = tp.m.yas == 'yasli' ? [.5, .5, .5] : [.1 + d[0] * .12, .08 + d[1] * .1, .07 + d[2] * .08]; V.mo = 0; V.be = 0; } // bıyık / sakal: yüz hattı verisi gelene kadar kapalı (konumu tutmuyor)
  const v = Object.create(tp); v.base = tp; v.vk = k; v.mats = pmat(tp.tex, tp.head, V);
  v.acc = {gl: tp.head.eye && r(7) < .45, cap: bare && !kid && ERKEK.has(id) && tp.head.cap && r(8) < .35 ? CAPS[r(9) * CAPS.length | 0] : null};
  
  return tp.vars[k] = v; }
const ACM = {}, acm = c => ACM[c] || (ACM[c] = new T.MeshLambertMaterial({color: c})), GLG = new T.TorusGeometry(1, .075, 4, 16), BXG = new T.BoxGeometry(1, 1, 1), CPG = new T.SphereGeometry(1, 12, 6, 0, PI * 2, 0, PI / 2);
function addAcc(root, tp) { const a = tp.acc, hd = tp.head, put = (g, m, x, y, z, sx, sy, sz, rz) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); if (rz) o.rotation.z = rz; o.userData.shared = true; root.add(o); return o; };
  if (a.gl) { const e = hd.eye, R = e.hw * .3, z = e.zf * .93 + .006, m = acm('#15161a'); for (const s of [-1, 1]) { put(GLG, m, e.cx + s * e.hw * .43, e.y, z, R, R * .8, R); put(BXG, m, e.cx + s * e.hw * .98, e.y, z * .45, .004, .005, z * .9); } put(BXG, m, e.cx, e.y + R * .2, z, e.hw * .2, .006, .006); }
  if (a.cap) { const c = hd.cap, m = acm(a.cap), zc = (c.zf - c.zb) / 2, rz = (c.zf + c.zb) / 2 * 1.1, hh = tp.H - c.y + .012; put(CPG, m, c.cx, c.y, zc, c.hw * 1.1, hh, rz); put(BXG, m, c.cx, c.y + .006, zc + rz + .035, c.hw * 1.5, .012, .1); } }
// yumuşak temas gölgesi (paylaşımlı)
const SHG = new T.PlaneGeometry(.95, .75), SHM = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.5, 'rgba(0,0,0,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new T.MeshBasicMaterial({map: new T.CanvasTexture(c), transparent: true, depthWrite: false}); })();
function make(tp) {
  const G = new T.Group(), root = new T.Group(); root.rotation.y = PI; G.add(root); // -Z'ye baksın
  const mesh = k => { const x = new T.Mesh(tp.geos[k], tp.mats); x.userData.shared = true; return x; };
  if (tp.geos.body) root.add(mesh('body')); if (tp.acc) addAcc(root, tp);
  const sh = new T.Mesh(SHG, SHM); sh.rotation.x = -PI / 2; sh.position.y = .012; sh.scale.setScalar(tp.H / 1.7); sh.userData.shared = true; sh.renderOrder = -1; G.add(sh);
  const J = {};
  for (const sd of ['L', 'R']) {
    const hip = new T.Group(); hip.position.set(tp.lx[sd], tp.hipY, 0); root.add(hip); J['hip' + sd] = hip;
    const knee = new T.Group(); knee.position.set(0, tp.kneeY - tp.hipY, 0); hip.add(knee); J['knee' + sd] = knee;
    if (tp.geos['thigh' + sd]) { const x = mesh('thigh' + sd); x.position.set(-tp.lx[sd], -tp.hipY, 0); hip.add(x); }
    if (tp.geos['shin' + sd]) { const x = mesh('shin' + sd); x.position.set(-tp.lx[sd], -tp.kneeY, 0); knee.add(x); }
    if (tp.geos['arm' + sd]) { const sh = new T.Group(); sh.position.set(tp.ax[sd], tp.shY, 0); root.add(sh); J['sh' + sd] = sh; const x = mesh('arm' + sd); x.position.set(-tp.ax[sd], -tp.shY, 0); sh.add(x); }
  }
  const h = {g: G, root, J, photo: true, tp, ph: Math.random() * 10, t: 0, kid: tp.H < 1.45, old: tp.m && tp.m.yas == 'yasli', prof: tp.m && tp.m.profil, H: tp.H, look: 0};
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
  const AK = A * (1.05 + .55 * run); if (J.shL) J.shL.rotation.x = sn * AK; if (J.shR) J.shR.rotation.x = -sn * AK; // kollar bacakların tersine; koşarken daha geniş
  h.root.position.y = -Math.abs(sn) * .018 * walk; h.root.rotation.z = sn * .02 * walk;
}
window.People = {load, make, pose, pick, variant, READY, LIST};
})();
