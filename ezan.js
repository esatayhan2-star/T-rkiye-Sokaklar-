// Ezan: gerçek namaz vakitleri (Diyanet yöntemine yakın, çevrimdışı) + camilerden 3B konumlu ses.
// Ezan oyun saatinden bağımsızdır: cihazın gerçek saatine (Türkiye saati, UTC+3) ve oyuncunun
// haritadaki konumuna göre okunur; oyunda gece olsa bile. Gece de sesli okunur (kullanıcı kararı).
// Ses kaydı: Wikimedia Commons "Beautiful adhan.ogg", Adam-synagda, CC0.
(function () {
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const sin = d => Math.sin(d * D2R), cos = d => Math.cos(d * D2R), tan = d => Math.tan(d * D2R);
  const asin = x => Math.asin(x) * R2D, acos = x => Math.acos(Math.max(-1, Math.min(1, x))) * R2D, atan2 = (y, x) => Math.atan2(y, x) * R2D, acot = x => Math.atan(1 / x) * R2D;
  const fixA = a => a - 360 * Math.floor(a / 360), fixH = a => a - 24 * Math.floor(a / 24);
  // Diyanet: imsak 18°, yatsı 17°, ikindi asr-ı evvel (gölge = boy), temkinler (dk)
  const CFG = {fajr: 18, isha: 17, asr: 1, tz: 3, off: {sunrise: -7, dhuhr: 5, asr: 4, maghrib: 7, fajr: 0, isha: 0},
    sabahSonra: 60, sabahGunesOncesi: 30}; // olağan düzen (Ramazan ve kış düzeni dışında): sabah ezanı imsak + ~60 dk (en geç güneşten 30 dk önce)
  const julian = (y, m, d) => { if (m <= 2) { y--; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; };
  function sunPos(jd) {
    const D = jd - 2451545, g = fixA(357.529 + 0.98560028 * D), q = fixA(280.459 + 0.98564736 * D), L = fixA(q + 1.915 * sin(g) + 0.02 * sin(2 * g)), e = 23.439 - 0.00000036 * D;
    const RA = atan2(cos(e) * sin(L), cos(L)) / 15; return {decl: asin(sin(e) * sin(L)), eqt: q / 15 - fixH(RA)};
  }
  // y, m, d: Türkiye'deki yerel tarih → her vakit, yerel gece yarısından itibaren dakika
  function times(lat, lon, y, m, d) {
    const jd = julian(y, m, d) - lon / (15 * 24);
    const mid = t => fixH(12 - sunPos(jd + t).eqt);
    const ang = (a, t, ccw) => { const dc = sunPos(jd + t).decl, T = acos((-sin(a) - sin(dc) * sin(lat)) / (cos(dc) * cos(lat))) / 15, n = mid(t); return n + (ccw ? -T : T); };
    const asr = (f, t) => { const dc = sunPos(jd + t).decl; return ang(-acot(f + tan(Math.abs(lat - dc))), t); };
    let t = {fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18, isha: 18};
    for (let it = 0; it < 2; it++) { const p = k => t[k] / 24;
      t = {fajr: ang(CFG.fajr, p('fajr'), 1), sunrise: ang(0.833, p('sunrise'), 1), dhuhr: mid(p('dhuhr')), asr: asr(CFG.asr, p('asr')), maghrib: ang(0.833, p('maghrib')), isha: ang(CFG.isha, p('isha'))}; }
    const o = {}; for (const k in t) o[k] = Math.round((t[k] + CFG.tz - lon / 15) * 60 + (CFG.off[k] || 0));
    return o;
  }
  // Hicri takvim (tablo usulü; Diyanet ilanından ±1 gün sapabilir)
  function hijri(y, m, d) {
    const jd = Math.floor(julian(y, m, d) + 0.5); let l = jd - 1948440 + 10632; const n = Math.floor((l - 1) / 10631); l = l - 10631 * n + 354;
    const j = Math.floor((10985 - l) / 5316) * Math.floor(50 * l / 17719) + Math.floor(l / 5670) * Math.floor(43 * l / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor(17719 * j / 50) - Math.floor(j / 16) * Math.floor(15238 * j / 43) + 29;
    const hm = Math.floor(24 * l / 709), hd = l - Math.floor(709 * hm / 24); return {y: 30 * n + j - 30, m: hm, d: hd};
  }
  const NAMES = {sabah: 'Sabah', ogle: 'Öğle', ikindi: 'İkindi', aksam: 'Akşam', yatsi: 'Yatsı'};
  // Diyanet'in ilan ettiği Ramazan aralıkları (ilk oruç günü, son oruç günü); bilinmeyen yıllarda tablo usulü − 1 gün
  const RAMAZAN = {2025: ['2025-03-01', '2025-03-29'], 2026: ['2026-02-19', '2026-03-19'], 2027: ['2027-02-08', '2027-03-08']};
  function isRamazan(y, m, d) {
    const s = y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'), r = RAMAZAN[y];
    if (r) return s >= r[0] && s <= r[1];
    const p = new Date(Date.UTC(y, m - 1, d - 1)); return hijri(p.getUTCFullYear(), p.getUTCMonth() + 1, p.getUTCDate()).m == 9;
  }
  // ---- sabah ezanı düzeni (data/sabah_ezani.json; kaynaklar dosyada)
  // Ramazan'da ve il müftülüklerinin her yıl ilan ettiği "kış düzeni"nde (kasım başı → Ramazan Bayramı sabahı) sabah ezanı imsak vaktinde okunur,
  // cemaatle namaz ezandan 30 dk sonra kılınır. Yılın geri kalanında ezan imsaktan sonra okunur (olağan düzen).
  let SE = null; fetch('data/sabah_ezani.json').then(r => r.json()).then(j => { SE = j; cache = {}; }).catch(() => {});
  const pipLL = (ring, lon, lat) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > lat) != (b[1] > lat) && lon < (b[0] - a[0]) * (lat - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const inReg = (g, lon, lat) => !(lon < g.kutu[0] || lon > g.kutu[2] || lat < g.kutu[1] || lat > g.kutu[3]) && g.halkalar.some(r => pipLL(r, lon, lat));
  const iso = (y, m, d) => y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  const bayramC = {};
  function bayram(y) { // y yılının ilk yarısında biten Ramazan'ın bayram günü ('YYYY-AA-GG'); yoksa null
    if (y in bayramC) return bayramC[y]; let last = null;
    for (let t = Date.UTC(y, 0, 1); t < Date.UTC(y, 6, 1); t += 864e5) { const D = new Date(t); if (isRamazan(y, D.getUTCMonth() + 1, D.getUTCDate())) last = t; }
    return bayramC[y] = last == null ? null : new Date(last + 864e5).toISOString().slice(0, 10);
  }
  function kisDuzeni(lat, lon, y, m, d) { // -> {uygula, bolge, kesinlik, bas, bit}
    if (!SE) return {uygula: false, bolge: null, kesinlik: 'veri yok'};
    const s = iso(y, m, d), Y0 = m >= 7 ? y : y - 1; // kış mevsiminin başladığı yıl
    const g = SE.bolgeler.find(b => inReg(b, lon, lat)) || (lon < SE.varsayilan.batiSinir ? SE.varsayilan : {ad: SE.varsayilan.ad, uygula: false, kesinlik: 'tahmini'});
    if (g.uygula === false) return {uygula: false, bolge: g.ad, kesinlik: g.kesinlik || 'kaynaklı'};
    const R = bayram(Y0 + 1), kuralBit = R && R >= (Y0 + 1) + '-02-01' && R <= (Y0 + 1) + '-04-30' ? R : (Y0 + 1) + '-03-01'; // Ramazan şubat–nisanda bitiyorsa bayram sabahına, yoksa 1 Mart'a kadar
    const dn = g.donem && g.donem[Y0], bas = dn ? dn[0] : Y0 + '-' + g.bas, bit = dn && dn[1] ? dn[1] : kuralBit;
    return {uygula: s >= bas && s < bit, bolge: g.ad, kesinlik: dn ? 'kaynaklı' : (g.kesinlik || 'tahmini'), bas, bit};
  }
  function vakitler(lat, lon, y, m, d) {
    const t = times(lat, lon, y, m, d), ram = isRamazan(y, m, d), kis = kisDuzeni(lat, lon, y, m, d);
    const sabah = ram || kis.uygula ? t.fajr : Math.max(t.fajr, Math.min(t.fajr + CFG.sabahSonra, t.sunrise - CFG.sabahGunesOncesi));
    return {imsak: t.fajr, gunes: t.sunrise, ramazan: ram, kis, ezan: {sabah, ogle: t.dhuhr, ikindi: t.asr, aksam: t.maghrib, yatsi: t.isha}};
  }

  // ---------- ses
  let ctx = null, buf = null, loading = false, master, comp, verb, shift = 0, vol = +(localStorage.getItem('ezanVol') ?? 100);
  const nodes = new Map(); // cami anahtarı → {src, g, lp, pn, send}
  function unlock() { if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC();
      comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 6; comp.connect(ctx.destination);
      master = ctx.createGain(); master.gain.value = vol / 100; master.connect(comp);
      // şehir yankısı: sentetik dürtü yanıtı (2,8 sn)
      verb = ctx.createConvolver(); const L = Math.floor(ctx.sampleRate * 2.8), ir = ctx.createBuffer(2, L, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); for (let i = 0; i < L; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2) * (i < ctx.sampleRate * 0.03 ? i / (ctx.sampleRate * 0.03) : 1); }
      verb.buffer = ir; verb.connect(master); }
    if (ctx.state == 'suspended') ctx.resume(); } // ses dosyası açılışta değil, vakte yakın inilir (yükleme hızı)
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, unlock, {passive: true});
  function load() { if (buf || loading || !ctx) return; loading = true;
    fetch('sound/ezan.mp3').then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => { buf = b; }).catch(() => { loading = false; }); }
  const hash = (x, z) => { let h = Math.imul(Math.round(x) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.round(z), 0xc2b2ae35); h ^= h >>> 13; return ((h >>> 0) % 1000) / 1000; };
  function stop(k, n) { try { n.g.gain.setTargetAtTime(0, ctx.currentTime, 0.4); n.src.stop(ctx.currentTime + 2); } catch (e) {} nodes.delete(k); }
  function stopAll() { for (const [k, n] of nodes) stop(k, n); }

  let cache = {key: '', v: null}, state = {aktif: null, kalan: 0}, mq = [], mqSig = '', acc = 0;
  // cami listesi: karolardaki minare ve cami noktaları, 70 m içinde birleştirilmiş (dünya koordinatı)
  function gather(tiles) {
    let sig = ''; for (const [k, t] of tiles) sig += k + ':' + (t.mosq ? t.mosq.length : 0) + ',';
    if (sig == mqSig) return mq; mqSig = sig; const out = [];
    for (const t of tiles.values()) for (const p of t.mosq || []) { if (!out.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 70)) out.push([p[0], p[1]]); }
    return mq = out;
  }
  // her karede çağrılır: P = oyuncu (dünya koordinatı), cam = three.js kamerası, OX/OZ = sahne kayması
  function update(dt, o) {
    acc += dt; if (acc < 0.25) return; acc = 0;
    const lat = o.lat, lon = o.lon, now = Date.now() + shift, L = new Date(now + CFG.tz * 3600e3);
    const y = L.getUTCFullYear(), mo = L.getUTCMonth() + 1, d = L.getUTCDate(), key = y + '-' + mo + '-' + d + '@' + lat.toFixed(2) + ',' + lon.toFixed(2);
    if (cache.key != key) cache = {key, v: vakitler(lat, lon, y, mo, d), dayStart: Date.UTC(y, mo - 1, d) - CFG.tz * 3600e3};
    const dur = buf ? buf.duration : 153; let akt = null, el = 0;
    let soon = false;
    for (const k in cache.v.ezan) { const st = cache.dayStart + cache.v.ezan[k] * 60e3, e = (now - st) / 1000; if (e >= -900 && e < dur + 2.5) soon = true; if (e >= -2 && e < dur + 2.5) { akt = k; el = e; break; } }
    if (soon) load(); // vakte 15 dk kala ya da okunurken indir
    state = {aktif: akt, gecen: el, vakit: cache.v};
    if (!akt || !ctx || !buf || vol <= 0) { if (nodes.size) stopAll(); return; }
    const ms = gather(o.tiles), lx = o.cam.position.x, lz = o.cam.position.z, px = lx + o.OX, pz = lz + o.OZ;
    const near = ms.map(m => [m, Math.hypot(m[0] - px, m[1] - pz)]).filter(e => e[1] < 2600).sort((a, b) => a[1] - b[1]).slice(0, 6);
    const want = new Set(near.map(e => e[0][0].toFixed(0) + '_' + e[0][1].toFixed(0)));
    for (const [k, n] of nodes) if (!want.has(k)) stop(k, n);
    const Ls = ctx.listener, fw = new THREE.Vector3(0, 0, -1).applyQuaternion(o.cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(o.cam.quaternion), T = ctx.currentTime;
    if (Ls.positionX) { Ls.positionX.setTargetAtTime(lx, T, 0.05); Ls.positionY.setTargetAtTime(o.cam.position.y, T, 0.05); Ls.positionZ.setTargetAtTime(lz, T, 0.05);
      Ls.forwardX.setTargetAtTime(fw.x, T, 0.05); Ls.forwardY.setTargetAtTime(fw.y, T, 0.05); Ls.forwardZ.setTargetAtTime(fw.z, T, 0.05); Ls.upX.setTargetAtTime(up.x, T, 0.05); Ls.upY.setTargetAtTime(up.y, T, 0.05); Ls.upZ.setTargetAtTime(up.z, T, 0.05); }
    else { Ls.setPosition(lx, o.cam.position.y, lz); Ls.setOrientation(fw.x, fw.y, fw.z, up.x, up.y, up.z); }
    for (const [m, dist] of near) {
      const k = m[0].toFixed(0) + '_' + m[1].toFixed(0), delay = 0.3 + hash(m[0], m[1]) * 1.7, off = el - delay; let n = nodes.get(k);
      if (!n) { if (off >= dur - 0.5) continue;
        const src = ctx.createBufferSource(); src.buffer = buf;
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 220; // hoparlör rengi
        const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 2600; pk.Q.value = 0.9; pk.gain.value = 4;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
        const pn = ctx.createPanner(); pn.panningModel = 'equalpower'; pn.distanceModel = 'inverse'; pn.refDistance = 45; pn.rolloffFactor = 1; pn.maxDistance = 1e5;
        const g = ctx.createGain(); g.gain.value = 0; const send = ctx.createGain();
        src.connect(hp); hp.connect(pk); pk.connect(lp); lp.connect(pn); pn.connect(g); g.connect(master); lp.connect(send); send.connect(verb);
        if (off >= 0) src.start(T, off); else src.start(T - off);
        g.gain.setTargetAtTime(1, T, 0.5); n = {src, g, lp, pn, send}; nodes.set(k, n); }
      const mx = m[0] - o.OX, mz = m[1] - o.OZ, my = 28;
      if (n.pn.positionX) { n.pn.positionX.setTargetAtTime(mx, T, 0.05); n.pn.positionY.setTargetAtTime(my, T, 0.05); n.pn.positionZ.setTargetAtTime(mz, T, 0.05); } else n.pn.setPosition(mx, my, mz);
      n.lp.frequency.setTargetAtTime(1100 + 7000 * Math.exp(-dist / 900), T, 0.2); // uzakta tizler kaybolur
      n.send.gain.setTargetAtTime(Math.min(0.5, 0.02 + dist / 4000) * 45 / Math.max(45, dist * 0.6), T, 0.2); // yankı: uzaklıkla oransal, ama mesafeyle kısılır
    }
  }
  function setVol(v) { vol = Math.max(0, Math.min(100, v)); localStorage.setItem('ezanVol', vol); if (master) master.gain.setTargetAtTime(vol / 100, ctx.currentTime, 0.1); if (vol <= 0 && ctx) stopAll(); }
  const fmt = mn => String(Math.floor(mn / 60) % 24).padStart(2, '0') + ':' + String(((mn % 60) + 60) % 60).padStart(2, '0');
  window.Ezan = {times, hijri, isRamazan, vakitler, kisDuzeni, bayram, update, setVol, unlock, fmt, NAMES, CFG,
    get vol() { return vol; }, get state() { return state; }, get playing() { return nodes.size; },
    get _dbg() { return {ctx, master, buf, n: nodes.size, mosques: mq.length}; },
    _shift(ms) { shift = ms; stopAll(); }}; // test için: saati kaydır
})();
