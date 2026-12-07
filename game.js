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
const PARKLAR = [['Tophane Parkı', [[40.186649, 29.057214], [40.186482, 29.057722], [40.186505, 29.057958], [40.186882, 29.057933], [40.187068, 29.058423], [40.187234, 29.058573], [40.187557, 29.058402], [40.187867, 29.058096], [40.188023, 29.05777], [40.187995, 29.057368], [40.187694, 29.057143], [40.187461, 29.057373]]]]; let PARKW = null; /* adı bilinen parklar: içindeyken gösterge park adını yazar (karo verisinde park adı yok; liste elle) */
const parkAd = (x, z) => { if (!PARKW) PARKW = PARKLAR.map(p => [p[0], p[1].map(e => [MX(e[1]), MZ(e[0])])]); for (const p of PARKW) { const q = p[1]; let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > z) != (q[j][1] > z) && x < (q[j][0] - q[i][0]) * (z - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; if (c) return p[0]; } return null; };
const NAMES = {1: 'Otoyol', 2: 'Devlet yolu', 3: 'Ana cadde', 4: 'Cadde', 5: 'Cadde', 6: 'Yol', 7: 'Sokak', 8: 'Sokak', 9: 'Servis yolu'};
// ---------- projeksiyon (Mercator × cos39°: Türkiye boyunca ±%4 ölçek hatası)
const RE = 6378137 * Math.cos(39 * Math.PI / 180);
const MX = lon => lon * Math.PI / 180 * RE;
const MZ = lat => -Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * RE;
const VYX = MX(29.0586), VYZ = MZ(40.1881), UCWX = MX(29.06194), UCWZ = MZ(40.18389);
const iMX = x => x / RE * 180 / Math.PI;
const iMZ = z => (2 * Math.atan(Math.exp(-z / RE)) - Math.PI / 2) * 180 / Math.PI;
const tileOf = (lon, lat, z) => { const n = 2 ** z, s = Math.sin(lat * Math.PI / 180); return [Math.floor((lon + 180) / 360 * n), Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n)]; };
let OX = 0, OZ = 0; // kayan başlangıç noktası (dünya metresi)
// ---------- three
const MOBILE = matchMedia('(pointer:coarse)').matches;
const R = new THREE.WebGLRenderer({antialias: !MOBILE, powerPreference: 'high-performance'});
R.setPixelRatio(Math.min(MOBILE ? 1.75 : 2, devicePixelRatio));
R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); showErr('Grafik belleği doldu. Sayfayı yenile.'); }); $('g').appendChild(R.domElement);
if (/[?&]ton=1/.test(location.search)) { R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.1; } // G1 denemesi: filmik ton eşleme yalnız ton=1 ile (sRGB hattı kurulmadan renkleri soldruyor)
const S = new THREE.Scene(); if (/[?&]dbg=1/.test(location.search)) { window.__R = R; window.__S = S; } const SKY = new THREE.Color('#c9dcea'); S.background = SKY; S.fog = new THREE.Fog(SKY, 260, 1700); // G1: sis rengi = ufuk pusu
// G1: gökyüzü kubbesi: ufukta açık puslu, tepede koyu mavi; güneş çevresinde sıcak hale
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(3600, 24, 12), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {sd: {value: new THREE.Vector3(210, 420, 105).normalize()}},
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying vec3 vD; uniform vec3 sd; void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0); vec3 c = mix(vec3(.79, .86, .92), vec3(.30, .55, .86), pow(h, .42)); float s = max(dot(d, sd), 0.0); c += vec3(1.0, .86, .6) * (pow(s, 48.0) * .35 + pow(s, 900.0) * 2.0); c = mix(c, vec3(.79, .86, .92), smoothstep(.06, -.02, d.y)); gl_FragColor = vec4(c, 1.0); }'}));
skyDome.frustumCulled = false; skyDome.renderOrder = -10; S.add(skyDome); setInterval(() => { if (typeof cam != 'undefined' && cam) skyDome.position.copy(cam.position); }, 100);
const cam = new THREE.PerspectiveCamera(62, 1, 0.5, 4000);
S.add(new THREE.HemisphereLight('#e8f4ff', '#6b6150', MOBILE ? 0.8 : 0.62));
const sun = new THREE.DirectionalLight('#fff1d6', MOBILE ? 0.8 : 1.0); sun.position.set(300, 500, 150); S.add(sun);
window.__qaVersion = 182;
const BCH = [], _bv = new THREE.Vector3(); setInterval(() => { for (let i = BCH.length - 1; i >= 0; i--) { const im = BCH[i]; if (!im.parent || !im.parent.parent) { if (im.userData.att || !im.parent) BCH.splice(i, 1); continue; } im.userData.att = 1; /* karo hâlâ kuruluyorken (sahneye eklenmeden) listeden düşmesin: balkonlar kalıcı kayboluyordu */ _bv.set(im.userData.bc[0], 0, im.userData.bc[1]); im.parent.localToWorld(_bv); } }, 350); /* v143: görünürlük artık chunkVis'te (yakın tam model, uzak sade model, görüş dışı gizli) */ // balkon parçaları: uzaktakiler gizli // QA: denenen yapının sürümü
// güneş gölgesi: oyuncuyu izleyen tek gölge haritası (mobilde kapalı); ACES ton eşleme
const SHADOWS = !MOBILE && !/[?&]noshadow=1/.test(location.search);
if (!MOBILE && !/[?&]noshadow=1/.test(location.search)) { R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -170; sc.right = sc.top = 170; sc.near = 10; sc.far = 900; sc.updateProjectionMatrix(); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.35; S.add(sun.target);
  setInterval(() => { const c = typeof cam != 'undefined' && cam ? cam.position : null; if (!c) return; const x = Math.round(c.x / 10) * 10, z = Math.round(c.z / 10) * 10; sun.target.position.set(x, 0, z); sun.target.position.y = Math.max(0, c.y - 30); sun.position.set(x + 210, sun.target.position.y + 420, z + 105);
    S.traverse(o => { if (o.isMesh && !o.userData.sh) { o.userData.sh = 1; const m = o.material; if (m && !m.transparent && !(m.isMeshBasicMaterial)) { o.castShadow = true; o.receiveShadow = true; } } }); }, 300); }

function resize() { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const ground = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), new THREE.MeshLambertMaterial({color: '#7f8652'}));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; S.add(ground);
// ---------- dokular
const PHOTO = {}, REDRAW = [], MAXANI = R.capabilities.getMaxAnisotropy();
function loadPhoto(k, url) { return new Promise(res => { const im = new Image(); im.onload = () => { PHOTO[k] = im; res(); }; im.onerror = res; im.src = url; }); }
function ctex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAXANI; REDRAW.push([c, f, t]); return t; }
const noise = (g, w, h, b, n) => { for (let i = 0; i < n; i++) { const v = b + Math.random() * 25; g.fillStyle = `rgb(${v},${v},${v + 2})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
const asph = (g, w, h) => { if (PHOTO.asph) { const s = 128; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) g.drawImage(PHOTO.asph, x, y, s, s); g.fillStyle = 'rgba(40,40,44,.25)'; g.fillRect(0, 0, w, h); return; } g.fillStyle = '#3e3f42'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(20,20,22,.05)' : 'rgba(110,108,104,.04)'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 10 + Math.random() * 40, 10 + Math.random() * 60, Math.random() * 3, 0, 7); g.fill(); }
  { const id = g.getImageData(0, 0, w, h), d = id.data; for (let i = 0, n = w * h / 3; i < n; i++) { const p = ((Math.random() * w | 0) + (Math.random() * h | 0) * w) * 4, v = (45 + Math.random() * 45) * .55; d[p] = d[p] * .45 + v; d[p + 1] = d[p + 1] * .45 + v; d[p + 2] = d[p + 2] * .45 + v + 1.6; } g.putImageData(id, 0, 0); } // tane dokusu: tek seferde piksel verisiyle (eskiden 87 bin ayrı fillRect)
  g.strokeStyle = 'rgba(15,15,15,.45)'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { let x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - .5) * 16; y += Math.random() * 14; g.lineTo(x, y); } g.stroke(); }
  };
const wear = (g, x, y, ww, hh) => { const X = Math.floor(x), Y = Math.floor(y), W = Math.ceil(ww) + 1, Hh = Math.ceil(hh) + 1, id = g.getImageData(X, Y, W, Hh), d = id.data; // çizgi aşınması: tek seferde piksel verisiyle (eskiden binlerce fillRect)
  for (let i = 0, n = ww * hh / 26; i < n; i++) { const px = Math.random() * ww | 0, py = Math.random() * hh | 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const p = ((py + b) * W + px + a) * 4; d[p] = d[p] * .55 + 27.9; d[p + 1] = d[p + 1] * .55 + 28.4; d[p + 2] = d[p + 2] * .55 + 29.7; } }
  g.putImageData(id, X, Y); };
const LN = (g, x, y, ww, hh, c) => { g.fillStyle = c || '#e9e7df'; g.fillRect(x, y, ww, hh); wear(g, x, y, ww, hh); };
// G2: yol yıpranması — yama, çatlak, rögar kapağı, teker izi, kenar oluğu kiri (çizgilerden önce)
const yipr = (g, w, h, lanes) => { let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = 'rgba(20,20,22,.10)'; for (let l = 0; l < lanes; l++) { const cx = w * (l + .5) / lanes; g.fillRect(cx - w * .16 / lanes * 2 - 7, 0, 14, h); g.fillRect(cx + w * .16 / lanes * 2 - 7, 0, 14, h); }
  for (let k = 0; k < 4; k++) { const x = 18 + R() * (w - 90), y = R() * (h - 140), ww = 34 + R() * 50, hh = 50 + R() * 90; g.fillStyle = k % 2 ? 'rgba(18,18,20,.30)' : 'rgba(120,120,122,.16)'; g.fillRect(x, y, ww, hh); g.strokeStyle = 'rgba(10,10,10,.35)'; g.lineWidth = 1.2; g.strokeRect(x, y, ww, hh); }
  g.strokeStyle = 'rgba(12,12,14,.55)'; g.lineWidth = 1.1; for (let k = 0; k < 7; k++) { let x = 14 + R() * (w - 28), y = R() * h; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 7; q++) { x += (R() - .5) * 26; y += 10 + R() * 22; g.lineTo(x, y); } g.stroke(); }
  for (let k = 0; k < 2; k++) { const x = w * (.3 + k * .38) + R() * 14, y = h * (.2 + k * .5) + R() * 40; g.fillStyle = 'rgba(28,28,30,.5)'; g.fillRect(x - 15, y - 15, 30, 30); g.fillStyle = '#4a4b4d'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.strokeStyle = '#232425'; g.lineWidth = 2; g.stroke(); g.lineWidth = 1; for (let q = -8; q <= 8; q += 4) { g.beginPath(); g.moveTo(x - 8, y + q); g.lineTo(x + 8, y + q); g.stroke(); } }
  for (let k = 0; k < 5; k++) { const x = 30 + R() * (w - 60), y = R() * h, r = 5 + R() * 9; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(8,8,10,.4)'); gr.addColorStop(1, 'rgba(8,8,10,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (const x of [0, w - 5]) { g.fillStyle = 'rgba(15,14,12,.38)'; g.fillRect(x, 0, 5, h); } for (let k = 0; k < 3; k++) { const y = h * (.15 + k * .33); g.fillStyle = '#2b2c2e'; g.fillRect(1, y, 9, 20); g.fillStyle = '#0c0c0d'; for (let q = 2; q < 20; q += 4) g.fillRect(2, y + q, 7, 2); } };
const tTwo = ctex(256, 1024, (g, w, h) => { asph(g, w, h); yipr(g, w, h, 2); LN(g, 6, 0, 5, h); LN(g, w - 11, 0, 5, h); LN(g, w / 2 - 3, 0, 6, h * .45); });
const tOne = ctex(256, 1024, (g, w, h) => { asph(g, w, h); yipr(g, w, h, 3); LN(g, 6, 0, 5, h); LN(g, w - 11, 0, 5, h); LN(g, w / 3 - 2, 0, 5, h * .4); LN(g, 2 * w / 3 - 2, 0, 5, h * .4); });
const tMot = ctex(256, 1024, (g, w, h) => { asph(g, w, h); yipr(g, w, h, 4); LN(g, 8, 0, 7, h); LN(g, w - 15, 0, 7, h); LN(g, w / 4 - 2, 0, 5, h * .4); LN(g, 3 * w / 4 - 2, 0, 5, h * .4); LN(g, w / 2 - 2, 0, 5, h * .4); });
const tPlain = ctex(128, 128, asph);
const tWalk = ctex(256, 256, (g, w, h) => { if (PHOTO.pav) { g.filter = 'grayscale(.82) brightness(1.22) contrast(.9)'; g.drawImage(PHOTO.pav, 0, 0, w, h); g.filter = 'none'; return; } g.fillStyle = '#6f6b66'; g.fillRect(0, 0, w, h); // kilit parke taşı
  for (let y = 0; y < h; y += 16) for (let x = -16; x < w; x += 32) { const o = (y / 16) % 2 ? 16 : 0, v = 150 + Math.random() * 30, r = Math.random() < .12; g.fillStyle = r ? `rgb(${v - 10},${v - 60},${v - 70})` : `rgb(${v},${v - 4},${v - 10})`; g.fillRect(x + o + 1, y + 1, 30, 14); }
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .12})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
const tKerb = ctex(64, 256, (g, w, h) => { if (PHOTO.kerb) { g.drawImage(PHOTO.kerb, 0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) { g.fillStyle = '#7e7a73'; g.fillRect(0, y, w, 2); } return; } g.fillStyle = '#c9c6bf'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) { g.fillStyle = '#8e8a83'; g.fillRect(0, y, w, 2); } for (let i = 0; i < 800; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .15})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
const tTrack = ctex(128, 256, (g, w, h) => { g.fillStyle = '#7d766c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = 90 + Math.random() * 70; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  for (let y = 4; y < h; y += 26) { g.fillStyle = '#6b6560'; g.fillRect(14, y, w - 28, 12); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(14, y + 10, w - 28, 2); }
  for (const x of [38, 86]) { g.fillStyle = '#4a4b4d'; g.fillRect(x - 3, 0, 8, h); g.fillStyle = '#c9ccd0'; g.fillRect(x - 1, 0, 4, h); } });
const tTram = ctex(128, 256, (g, w, h) => { asph(g, w, h); for (const x of [36, 88]) { g.fillStyle = '#26272a'; g.fillRect(x - 3, 0, 9, h); g.fillStyle = '#a7abb0'; g.fillRect(x - 1, 0, 3, h); } });
const tRunway = ctex(256, 1024, (g, w, h) => { asph(g, w, h); LN(g, 10, 0, 6, h); LN(g, w - 16, 0, 6, h); LN(g, w / 2 - 3, 0, 6, h * .5); for (let x = 30; x < w / 2 - 20; x += 18) { LN(g, x, h * .6, 10, h * .3); LN(g, w - x - 10, h * .6, 10, h * .3); } });
const tTaxi = ctex(128, 512, (g, w, h) => { asph(g, w, h); LN(g, w / 2 - 3, 0, 6, h, '#f2c200'); LN(g, 4, 0, 3, h, '#f2c200'); LN(g, w - 7, 0, 3, h, '#f2c200'); });
const tTramR = ctex(128, 256, (g, w, h) => { g.fillStyle = '#9c3a30'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = Math.random(); g.fillStyle = v < .5 ? 'rgba(60,20,16,.18)' : 'rgba(210,120,100,.14)'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 1 + Math.random() * 2); } g.fillStyle = '#e4c21f'; g.fillRect(3, 0, 5, h); g.fillRect(w - 8, 0, 5, h); for (const x of [40, 84]) { g.fillStyle = '#3a1c18'; g.fillRect(x - 3, 0, 9, h); g.fillStyle = '#a7abb0'; g.fillRect(x - 1, 0, 3, h); } }); /* V-5: Bursa merkezinde hemzemin tramvay şeridi kırmızı, sarı kenar çizgili */
const railMats = {tramR: new THREE.MeshLambertMaterial({map: tTramR, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3}), track: new THREE.MeshLambertMaterial({map: tTrack, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}), tram: new THREE.MeshLambertMaterial({map: tTram, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3}),
  runway: new THREE.MeshLambertMaterial({map: tRunway, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1}), taxi: new THREE.MeshLambertMaterial({map: tTaxi, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1})};
const txtMat = (txt, bg, fg, w = 512, h = 128, font = '800 64px "Saira Condensed",system-ui,sans-serif') => { const t = ctex(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 3); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return new THREE.MeshLambertMaterial({map: t, side: THREE.DoubleSide}); };
const durakMat = (m => (m.side = THREE.FrontSide, m))(txtMat('OTOBÜS DURAĞI', '#1d4f91', '#ffffff')), camDMat = new THREE.MeshLambertMaterial({color: 0x9fc4dc, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false}), hatMat = new THREE.MeshLambertMaterial({map: ctex(128, 256, g => { g.fillStyle = '#f4f5f6'; g.fillRect(0, 0, 128, 256); g.fillStyle = '#1d4f91'; g.fillRect(0, 0, 128, 44); g.fillStyle = '#fff'; g.font = '800 26px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('HATLAR', 64, 32); g.textAlign = 'left'; ['14', '26', '38', '51', '93'].forEach((n, i) => { g.fillStyle = ['#d0102a', '#1d4f91', '#1f8a4c', '#c77a10', '#6b3fa0'][i]; g.fillRect(10, 56 + i * 38, 40, 28); g.fillStyle = '#fff'; g.font = '800 20px system-ui,sans-serif'; g.fillText(n, 18, 77 + i * 38); g.fillStyle = '#8b9096'; g.fillRect(58, 62 + i * 38, 58, 5); g.fillRect(58, 73 + i * 38, 40, 5); }); })}), metroMat = txtMat('M', '#d0102a', '#ffffff', 128, 128, '900 104px Arial,sans-serif'), stMats = new Map();
const stationMat = n => { let m = stMats.get(n); if (!m) { if (stMats.size > 100) stMats.clear(); const sh = n.length > 22 ? n.slice(0, 21) + '…' : n; m = txtMat(sh, '#0f2f4f', '#ffffff'); stMats.set(n, m); } return m; };
const kerbMat = new THREE.MeshLambertMaterial({map: tKerb}), medGrass = new THREE.MeshLambertMaterial({color: '#5d8a3e'});
const win = (g, x, y, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(x - 5, y - 5, w + 10, h + 10); g.fillStyle = '#2b3946'; g.fillRect(x, y, w, h); g.fillStyle = '#5d7488'; g.fillRect(x + 3, y + 3, w / 2 - 5, h - 6); g.fillStyle = '#f4f4f0'; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x - 5, y + h + 5, w + 10, 5); };
const facade = (style) => { const t = ctex(1024, 512, (g, w, h) => { // 4 cephe aksı × 2 kat (14 m × 6 m): her pencere ayrı — perde, panjur, klima, çamaşır, sıva lekesi
  let sd = 7 + style * 131; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 260; k++) { const a = R() * .035; g.fillStyle = R() < .5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 2})`; g.fillRect(R() * w, R() * h, 20 + R() * 120, 10 + R() * 70); } // sıva ton farkları
  for (let f = 0; f < 2; f++) for (let b = 0; b < 4; b++) { g.save(); g.translate(b * 256, f * 256); g.scale(2, 2); const X = 0, alt = b & 1, q = R(), q2 = R();
    g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 118, 128, 10); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 117, 128, 1.5); // kat döşemesi hattı
    let wx = 34, wy = 26, ww = 60, wh = 72, has = 1;
    if (style == 1 && !alt) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(10, 8, 108, 112); win(g, 22, 18, 40, 92); win(g, 72, 30, 36, 60); // balkon: kapı + pencere, korkuluk
      if (q < .4) { g.fillStyle = ['#c9d6e2', '#e6d9c0', '#d8b7b0'][Math.floor(q2 * 3)]; g.fillRect(75, 33, 30, 54); }
      g.fillStyle = '#e9e9e4'; g.fillRect(4, 84, 120, 6); g.fillRect(4, 118, 120, 8); for (let k = 0; k < 13; k++) g.fillRect(6 + k * 9, 88, 3, 32);
      if (q > .55) { g.strokeStyle = '#777'; g.lineWidth = .7; g.beginPath(); g.moveTo(8, 74); g.lineTo(120, 74); g.stroke(); for (let k = 0; k < 4; k++) { g.fillStyle = ['#e8e8f0', '#c0392b', '#2e6fb5', '#f2e3b0', '#5c8a4a'][Math.floor(R() * 5)]; g.fillRect(14 + k * 26 + R() * 6, 74, 12 + R() * 8, 9 + R() * 8); } } // çamaşır ipi
      has = 0; }
    else if (style == 2) { wx = 18; wy = 30; ww = 92; wh = 62; win(g, wx, wy, ww, wh); g.fillStyle = '#f4f4f0'; g.fillRect(wx + ww * .25 - 1, wy, 2, wh); g.fillRect(wx + ww * .75 - 1, wy, 2, wh); }
    else { win(g, wx, wy, ww, wh); if (style == 0 || q2 < .5) { g.fillStyle = '#8a5a3a'; g.fillRect(28, 102, 72, 7); g.fillStyle = q < .7 ? '#4f9a3c' : '#b5524a'; g.fillRect(32, 94, 64, 9); } }
    if (has) { // perde / stor / panjur
      if (q < .3) { g.fillStyle = ['rgba(240,236,224,.9)', 'rgba(214,200,176,.9)', 'rgba(196,208,220,.9)'][Math.floor(q2 * 3)]; g.fillRect(wx + 2, wy + 2, ww * .3, wh - 4); g.fillRect(wx + ww * .7 - 2, wy + 2, ww * .3, wh - 4); }
      else if (q < .5) { g.fillStyle = 'rgba(236,234,226,.95)'; g.fillRect(wx + 1, wy + 1, ww - 2, wh * (.3 + q2 * .5)); g.fillStyle = 'rgba(0,0,0,.12)'; for (let y = wy + 4; y < wy + wh * (.3 + q2 * .5); y += 4) g.fillRect(wx + 1, y, ww - 2, .8); }
      else if (q < .62) { g.fillStyle = 'rgba(255,214,140,.55)'; g.fillRect(wx + 3, wy + 3, ww - 6, wh - 6); }
      g.fillStyle = 'rgba(60,50,40,.10)'; g.fillRect(wx + 4 + q2 * 20, wy + wh + 10, 5, 14 + q * 14); g.fillRect(wx + ww - 14, wy + wh + 10, 4, 8 + q2 * 16); } // denizlik altı akıntı izi
    if (style == 2 && q > .45) { g.fillStyle = '#e4e4e0'; g.fillRect(84, 98, 34, 20); g.fillStyle = '#b9b9b4'; g.fillRect(84, 116, 34, 2); g.fillStyle = '#8f9498'; g.beginPath(); g.arc(101, 108, 7, 0, 7); g.fill(); g.fillStyle = '#c9cdd0'; g.beginPath(); g.arc(101, 108, 2, 0, 7); g.fill(); g.fillStyle = 'rgba(70,60,50,.12)'; g.fillRect(98, 118, 3, 10); } // klima dış ünitesi
    else if (style != 1 && q2 > .8) { g.fillStyle = '#cfcfca'; g.beginPath(); g.ellipse(106, 18, 11, 9, 0, 0, 7); g.fill(); g.fillStyle = '#9a9a96'; g.beginPath(); g.ellipse(106, 18, 3, 2.5, 0, 0, 7); g.fill(); } // çanak anten
    g.restore(); }
}); t.repeat.set(.5, .5); return t; };
const shopTex = ctex(256, 128, (g, w, h) => { g.fillStyle = '#d9d4cc'; g.fillRect(0, 0, w, h);
  for (let b = 0; b < 2; b++) { const X = b * 128;
    if (b == 0) { g.fillStyle = '#9aa0a4'; g.fillRect(X + 8, 34, 112, 94); g.fillStyle = '#7f858a'; for (let y = 36; y < 128; y += 6) g.fillRect(X + 8, y, 112, 2); }
    else { g.fillStyle = '#26333d'; g.fillRect(X + 8, 34, 112, 94); g.fillStyle = '#4f6575'; g.fillRect(X + 14, 40, 60, 84); g.fillStyle = '#ccc'; g.fillRect(X + 78, 34, 4, 94); }
    const cols = ['#c0392b', '#2d6fb5', '#2e8b57']; for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#f2efe8' : cols[b]; g.fillRect(X + 4 + k * 15, 10, 15, 22); }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X + 4, 32, 120, 4); }
});
const gfTex = ctex(2048, 256, (g, w, h) => { // zemin kat atlası: 8 aks × (7 m × 3,6 m). 0 kepenk, 1–5 dükkân, 6 apartman girişi, 7 konut zemin katı
  const F = '"Saira Condensed",system-ui,sans-serif', base = X => { g.fillStyle = '#e8e3da'; g.fillRect(X, 0, 256, h); g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(X, 0, 256, 6); g.fillStyle = '#a7a199'; g.fillRect(X, h - 14, 256, 14); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(X, h - 15, 256, 2); };
  const sign = (X, bg, fg, t) => { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X + 10, 62, 236, 4); g.fillStyle = bg; g.fillRect(X + 10, 18, 236, 44); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(X + 10, 18, 236, 4); g.fillStyle = fg; g.font = '800 34px ' + F; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, X + 128, 42); };
  const glass = (x, y, ww, hh) => { const gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, '#7f97a8'); gr.addColorStop(.45, '#4c6272'); gr.addColorStop(1, '#2c3a45'); g.fillStyle = gr; g.fillRect(x, y, ww, hh); g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(x + ww * .15, y); g.lineTo(x + ww * .45, y); g.lineTo(x + ww * .2, y + hh); g.lineTo(x, y + hh); g.lineTo(x, y + hh * .6); g.fill(); };
  const shop = (X, bg, fg, t, goods, left) => { base(X); sign(X, bg, fg, t); g.fillStyle = '#2a2f33'; g.fillRect(X + 12, 68, 232, 174); const dx = left ? X + 18 : X + 172, wx = left ? X + 90 : X + 18;
    glass(wx, 74, 148, 146); g.fillStyle = '#2a2f33'; g.fillRect(wx + 72, 74, 4, 146); g.fillStyle = '#5b6064'; g.fillRect(wx - 6, 220, 160, 22); // vitrin + alt parapet
    for (let k = 0; k < 7; k++) { g.fillStyle = goods[k % goods.length]; g.globalAlpha = .75; g.fillRect(wx + 6 + k * 20, 196 - (k * 37 % 3) * 9, 16, 24 + (k * 37 % 3) * 9); } g.globalAlpha = 1;
    glass(dx, 74, 66, 168); g.strokeStyle = '#c9cdd0'; g.lineWidth = 4; g.strokeRect(dx + 2, 76, 62, 164); g.fillStyle = '#e8e8e8'; g.fillRect(left ? dx + 54 : dx + 8, 150, 4, 26); };
  base(0); sign(0, '#6b7075', '#e9e9e9', 'KİRALIK'); g.fillStyle = '#9aa0a4'; g.fillRect(12, 68, 232, 174); g.fillStyle = '#7b8186'; for (let y = 70; y < 242; y += 7) g.fillRect(12, y, 232, 2); g.fillStyle = '#5d6266'; g.fillRect(12, 236, 232, 6);
  shop(256, '#b3261e', '#ffffff', 'BAKKAL', ['#d9a441', '#c0392b', '#3d7ab8', '#e6e2d6'], 0); shop(512, '#8a5a2b', '#fff3d6', 'FIRIN', ['#d8a55a', '#c98a3c', '#e2c08a'], 1);
  shop(768, '#f4f4f0', '#c81e1e', 'ECZANE', ['#ffffff', '#9fd0c0', '#d6e6f2'], 0); shop(1024, '#5a3d7a', '#ffffff', 'KUAFÖR', ['#d9c7e8', '#f0e6d2'], 1); shop(1280, '#2f7d46', '#ffffff', 'MANAV', ['#e2572b', '#f0b429', '#6fae3c', '#c0392b'], 0);
  { const X = 1536; base(X); g.fillStyle = '#8d8d8a'; g.fillRect(X + 62, 62, 132, 12); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(X + 66, 74, 124, 6); g.fillStyle = '#33383d'; g.fillRect(X + 78, 80, 100, 162); glass(X + 84, 86, 42, 150); glass(X + 130, 86, 42, 150); // apartman girişi: saçak + çift kanat demir-cam kapı
    g.fillStyle = '#23272b'; for (let k = 0; k < 3; k++) { g.fillRect(X + 84, 120 + k * 40, 42, 3); g.fillRect(X + 130, 120 + k * 40, 42, 3); } g.fillStyle = '#d7d2c4'; g.fillRect(X + 124, 150, 3, 22); g.fillRect(X + 129, 150, 3, 22);
    g.fillStyle = '#c9c5bb'; g.fillRect(X + 66, 242, 124, 14); g.fillStyle = '#55595c'; g.fillRect(X + 188, 140, 14, 24); g.fillStyle = '#9fb3c0'; g.fillRect(X + 191, 143, 8, 6); g.fillStyle = '#1f4f8f'; g.fillRect(X + 106, 44, 44, 14); g.fillStyle = '#f2d98a'; g.fillRect(X + 48, 96, 10, 14); }
  { const X = 1792; base(X); g.fillStyle = '#bdb6aa'; g.fillRect(X, h - 54, 256, 40); g.fillStyle = 'rgba(0,0,0,.12)'; for (let x = 0; x < 256; x += 42) g.fillRect(X + x, h - 54, 2, 40); g.fillRect(X, h - 55, 256, 2); // konut zemin katı: taş süpürgelik + demir parmaklıklı pencere
    g.fillStyle = '#f4f4f0'; g.fillRect(X + 80, 60, 96, 106); glass(X + 86, 66, 84, 94); g.fillStyle = '#f4f4f0'; g.fillRect(X + 126, 66, 4, 94); g.fillStyle = '#2b2f33'; for (let k = 0; k < 8; k++) g.fillRect(X + 88 + k * 11, 66, 2, 94); g.fillRect(X + 86, 96, 84, 2); g.fillRect(X + 86, 130, 84, 2); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(X + 76, 166, 104, 5); }
});
const gelinTex = ctex(256, 256, (g, w, h) => { /* V-19 gelinlikçi vitrini (Altıparmak): yazısız tabela, aydınlık vitrin, mankenlerde beyaz elbise biçimleri */
  g.fillStyle = '#e8e3da'; g.fillRect(0, 0, w, h); g.fillStyle = '#a7a199'; g.fillRect(0, h - 14, w, 14); g.fillStyle = '#f6f1e4'; g.fillRect(10, 18, 236, 44); g.fillStyle = '#b89a55'; g.fillRect(10, 18, 236, 3); g.fillRect(10, 59, 236, 3); g.strokeStyle = '#b89a55'; g.lineWidth = 2; g.beginPath(); for (let x = 30; x < 226; x += 2) { const y = 40 + Math.sin((x - 30) / 14) * 8; x == 30 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
  g.fillStyle = '#2a2f33'; g.fillRect(12, 68, 232, 174); const gr = g.createLinearGradient(0, 74, 0, 236); gr.addColorStop(0, '#fff4d2'); gr.addColorStop(.6, '#e9d7ae'); gr.addColorStop(1, '#b7a57f'); g.fillStyle = gr; g.fillRect(18, 74, 220, 162); g.fillStyle = '#8b7a5c'; g.fillRect(18, 222, 220, 14);
  for (const [cx, sc] of [[58, 1], [112, .92], [166, 1]]) { const by = 224, t = by - 118 * sc; g.fillStyle = '#6d5f49'; g.fillRect(cx - 1.5, by - 6, 3, 8); g.fillRect(cx - 9, by, 18, 3); g.fillStyle = '#fbfbf7'; g.beginPath(); g.moveTo(cx - 7 * sc, t + 34 * sc); g.quadraticCurveTo(cx - 30 * sc, by - 30 * sc, cx - 26 * sc, by - 4); g.lineTo(cx + 26 * sc, by - 4); g.quadraticCurveTo(cx + 30 * sc, by - 30 * sc, cx + 7 * sc, t + 34 * sc); g.closePath(); g.fill(); g.beginPath(); g.moveTo(cx - 10 * sc, t + 8 * sc); g.lineTo(cx + 10 * sc, t + 8 * sc); g.lineTo(cx + 7 * sc, t + 36 * sc); g.lineTo(cx - 7 * sc, t + 36 * sc); g.closePath(); g.fill(); g.fillStyle = '#d9cdb8'; g.fillRect(cx - 2.5 * sc, t, 5 * sc, 9 * sc); g.strokeStyle = 'rgba(160,150,130,.5)'; g.lineWidth = 1; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(cx + k * 2.5 * sc, t + 36 * sc); g.lineTo(cx + k * 9 * sc, by - 5); g.stroke(); } }
  g.fillStyle = '#2a2f33'; g.fillRect(194, 74, 4, 162); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(40, 74); g.lineTo(90, 74); g.lineTo(50, 236); g.lineTo(18, 236); g.lineTo(18, 170); g.fill(); g.fillStyle = '#c9cdd0'; g.fillRect(202, 150, 3, 24); });
const grassTex = new THREE.Texture(); grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.anisotropy = MAXANI;
Promise.all([loadPhoto('asph', 'tex/clean_asphalt.jpg'), loadPhoto('pav', 'tex/interlocking_concrete_pavers.jpg'), loadPhoto('kerb', 'tex/concrete_pavement.jpg'), loadPhoto('grass', 'tex/leafy_grass.jpg')]).then(() => {
  for (const [c, f, t] of REDRAW) { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); f(g, c.width, c.height); t.needsUpdate = true; }
  if (PHOTO.grass) { terrTexR.image = PHOTO.grass; terrTexR.needsUpdate = true; } if (PHOTO.kerb) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.filter = 'grayscale(.75) brightness(1.3) contrast(.85)'; g.drawImage(PHOTO.kerb, 0, 0, 512, 512); terrTexU.image = c; terrTexU.needsUpdate = true; } // şehir zemini: açık gri beton parke
  if (PHOTO.grass) { grassTex.image = PHOTO.grass; grassTex.needsUpdate = true; grassMat.map = grassTex; grassMat.needsUpdate = true; medGrass.map = grassTex; medGrass.color.set(AREA_COL.p).lerp(new THREE.Color('#ffffff'), .55); medGrass.needsUpdate = true; /* v153: refüj çimi de ada çimiyle aynı dokuda */ } });
const roadMats = [tTwo, tOne, tMot, tPlain].map((t, i) => new THREE.MeshLambertMaterial({map: t, polygonOffset: true, polygonOffsetFactor: -1 - i * 0.2, polygonOffsetUnits: -2}));
const walkMat = new THREE.MeshLambertMaterial({map: tWalk});
const stoneTex = ctex(256, 256, (g, w, h) => { g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, w, h); // kesme taş + kemerli pencereler (cami cephesi)
  for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(120,105,85,.35)'; g.fillRect(0, y, w, 1.5); for (let x = (y / 16 % 2) * 20; x < w; x += 40) g.fillRect(x, y, 1.5, 16); }
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(90,80,60,${Math.random() * .08})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  const arch = (x, y, ww, hh, c) => { g.fillStyle = '#c9bea8'; g.beginPath(); g.moveTo(x - 4, y + hh + 4); g.lineTo(x - 4, y + ww / 2); g.arc(x + ww / 2, y + ww / 2, ww / 2 + 4, Math.PI, 0); g.lineTo(x + ww + 4, y + hh + 4); g.fill();
    g.fillStyle = c; g.beginPath(); g.moveTo(x, y + hh); g.lineTo(x, y + ww / 2); g.arc(x + ww / 2, y + ww / 2, ww / 2, Math.PI, 0); g.lineTo(x + ww, y + hh); g.fill(); g.strokeStyle = 'rgba(200,200,190,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + ww / 2, y + 4); g.lineTo(x + ww / 2, y + hh); g.moveTo(x, y + hh * .55); g.lineTo(x + ww, y + hh * .55); g.stroke(); };
  for (const X of [40, 168]) { arch(X, 150, 48, 80, '#2b3640'); arch(X + 8, 40, 32, 60, '#33414d'); }
  g.fillStyle = '#d8cfbc'; g.fillRect(0, 128, w, 6); });
const wallMats = [0, 1, 2].map(s => new THREE.MeshLambertMaterial({map: facade(s), vertexColors: true})).concat([new THREE.MeshLambertMaterial({map: shopTex, vertexColors: true}), new THREE.MeshLambertMaterial({map: stoneTex, vertexColors: true}), new THREE.MeshLambertMaterial({map: gfTex, vertexColors: true}), new THREE.MeshLambertMaterial({vertexColors: true}), new THREE.MeshLambertMaterial({map: gelinTex, vertexColors: true})]); // 6: düz (dokusuz) yüzey, 7: gelinlikçi vitrini
const roofMat = new THREE.MeshLambertMaterial({vertexColors: true});
roofMat.onBeforeCompile = sh => { // çatı yüzeyi: dünya konumundan işlemsel doku — kırmızı tonlarda alaturka kiremit sıraları, grilerde membran / çakıl + ek yerleri
  sh.vertexShader = 'varying vec3 vRw;varying vec3 vRn;varying float vRd;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRw = position; vRn = normal; vRd = -(modelViewMatrix * vec4(position, 1.)).z;');
  sh.fragmentShader = 'varying vec3 vRw;varying vec3 vRn;varying float vRd;\nfloat rh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat rn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(rh(i), rh(i + vec2(1., 0.)), f.x), mix(rh(i + vec2(0., 1.)), rh(i + vec2(1., 1.)), f.x), f.y); }\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { float fd = 1. - smoothstep(45., 150., vRd); vec2 w = vRw.xz; { vec2 dn = vRn.xz; float dl = length(dn); if (dl > .12) { dn /= dl; w = vec2(dot(vRw.xz, vec2(-dn.y, dn.x)), dot(vRw.xz, dn) / max(.3, vRn.y / length(vRn))); } } float red = smoothstep(.1, .22, vColor.r - vColor.b), big = rn(w * .09);
      float row = fract(w.y / .4), rid = floor(w.y / .4), cl = fract(w.x / .24 + rid * .5), tv = rh(vec2(floor(w.x / .24 + rid * .5), rid));
      float tile = (.74 + .34 * row) * (1. - .16 * smoothstep(.34, .5, abs(cl - .5))) * (.9 + .2 * tv);
      float seam = 1. - .22 * step(.985, fract(w.x / 1.1)) - .1 * step(.99, fract(w.y / 6.)); float mem = (.9 + .2 * rn(w * 7.)) * seam;
      float pat = mix(mem, tile, red); diffuseColor.rgb *= mix(1., pat, fd) * (.88 + .24 * big); }`); };
roofMat.customProgramCacheKey = () => 'roof4';
const cableMat = new THREE.LineBasicMaterial({color: '#2a2a2a'});
const areaMat = new THREE.MeshLambertMaterial({vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2}), grassMat = new THREE.MeshLambertMaterial({vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2});
const urbanMat = new THREE.MeshLambertMaterial({color: '#8d8a83'});
const crownMat = new THREE.MeshLambertMaterial({color: '#4c8a37'}), trunkMat = new THREE.MeshLambertMaterial({color: '#6b4a2f'});
const crownGeo = new THREE.IcosahedronGeometry(2.4, 0); crownGeo.translate(0, 4.6, 0);
const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 3, 5); trunkGeo.translate(0, 1.5, 0);
[crownGeo, trunkGeo].forEach(g => g.userData.keep = true);
const AREA_COL = {c: '#5e7448', r: '#9b9d9a', w: '#3f8fd2', p: '#76b34f', f: '#4a8a3d', n: '#3d6e36', m: '#45803a', g: '#cdb874'};
// ---------- veri
// harita dosyaları cihazda saklanır (Cache API): bir kez inen bölge bir daha internetten beklenmez
const CN = 'ts-harita', HAS_CACHE = typeof caches != 'undefined';
const isG = fid => ('' + fid)[0] == 'g'; // 'g12' = 12 numaralı harita dosyasının yükseklik eki (köprü/tünel/rampa profilleri)
const furl = fid => 'data/' + (isG(fid) ? 'g/' + ('' + fid).slice(1) : 'p/' + fid) + '.txt';
const fkey = fid => furl(fid) + '?s=' + (INDEX && (isG(fid) ? INDEX.g && INDEX.g[('' + fid).slice(1)] : INDEX.sz[fid]) || 0);
const inflight = new Map(), dlProg = new Map(); // aynı dosya aynı anda iki kez inmesin; indirme oranı (yükleme çubuğu için)
function fetchFile(fid, keepText = true) {
  const f = inflight.get(fid); if (f) return keepText ? f.catch(() => {}).then(() => fetchFile0(fid, true)) : f.then(() => ''); // inmekte olanı bekle, sonra önbellekten oku
  const p = fetchFile0(fid, keepText).finally(() => inflight.delete(fid)); inflight.set(fid, p); return p;
}
async function fetchFile0(fid, keepText) {
  const url = furl(fid);
  if (HAS_CACHE) { try { const c = await caches.open(CN), hit = await c.match(fkey(fid)); if (hit) return keepText ? hit.text() : ''; const t = await rawText(fid); await c.put(fkey(fid), new Response(t)).catch(() => {}); return t; } catch (e) { if (typeof e == 'number') throw e; } }
  return rawText(fid);
}
// Paketli yayın (Claude bağlantısı): INDEX.pk = {dosya: [paket, başlangıç, uzunluk]} varsa birkaç bölge tek dosyada durur; yoksa her bölge kendi dosyasından iner
const packs = new Map();
function packText(name) { let p = packs.get(name); if (!p) { p = fetch('data/pk/' + name + '.txt').then(r => { if (!r.ok) throw r.status; return r.text(); }); packs.set(name, p); p.catch(() => packs.delete(name)); if (packs.size > 3) packs.delete(packs.keys().next().value); } return p; }
async function rawText(fid) { const k = INDEX && INDEX.pk && INDEX.pk[fid];
  if (k) { dlProg.set(fid, .3); const t = await packText(k[0]); dlProg.set(fid, 1); return t.substr(k[1], k[2]); }
  const r = await fetch(furl(fid)); if (!r.ok) throw r.status; return readText(r, fid); }
async function readText(r, fid) { // parça parça oku, inen oranı say (sunucu gzip'le gönderse de akış açılmış metni verir; metin ≈ ham JSON × 0,47)
  if (!r.body || !r.body.getReader) return r.text();
  const exp = Math.max(1, (INDEX && INDEX.sz[fid] || 2e6) * .47), rd = r.body.getReader(), parts = []; let n = 0; dlProg.set(fid, 0);
  try { for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); n += value.length; dlProg.set(fid, Math.min(.99, n / exp)); } } finally { dlProg.set(fid, 1); }
  const u = new Uint8Array(n); let o = 0; for (const p of parts) { u.set(p, o); o += p.length; } return new TextDecoder().decode(u);
}
const prefetching = new Set(), prefQueue = [];
function prefetch(fid) { if (!HAS_CACHE || pending.has(fid) || prefetching.has(fid) || prefQueue.includes(fid)) return; prefQueue.push(fid); pumpPrefetch(); }
function pumpPrefetch() { while (prefetching.size < 2 && prefQueue.length) { const fid = prefQueue.shift(); prefetching.add(fid); if (INDEX.g && INDEX.g[fid] != null) fetchFile('g' + fid, false).catch(() => {}); fetchFile(fid, false).catch(() => {}).finally(() => { prefetching.delete(fid); pumpPrefetch(); }); } }
async function unpack(b64) { // gzip + base64 metin olarak saklanan JSON
  const bin = atob(b64.trim()), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
}
async function loadBin(fid) {
  const hasG = INDEX && INDEX.g && INDEX.g[fid] != null, gp = hasG ? fetchFile('g' + fid).then(unpack).catch(() => null) : null; // yükseklik eki aynı anda iner; inemezse yollar eskisi gibi zeminde kalır
  const j = await unpack(await fetchFile(fid)), G = gp && await gp;
  if (G) for (const bk in G) for (const tk in G[bk]) { const T = j[bk] && j[bk][tk]; if (T) { T.rz = G[bk][tk].r; T.lz = G[bk][tk].l; } }
  return j;
}
let CEM = [], CEMG = new Map(), CEMT = new Map(); // bilinen cemevleri (OSM + Wikidata): ızgara ve karo dizinleri
fetch('data/cemevi.json').then(r => r.json()).then(j => { CEM = j.map(e => ({x: MX(e[1]), z: MZ(e[0]), n: e[2], k: tileOf(e[1], e[0], 14).join('_')}));
  for (const c of CEM) { const g = Math.floor(c.x / 500) + '_' + Math.floor(c.z / 500); if (!CEMG.has(g)) CEMG.set(g, []); CEMG.get(g).push(c); if (!CEMT.has(c.k)) CEMT.set(c.k, []); CEMT.get(c.k).push(c); } }).catch(() => {});
const cemNear = (x, z, r) => { let b = null, bd = r; const gx = Math.floor(x / 500), gz = Math.floor(z / 500);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const c of CEMG.get((gx + i) + '_' + (gz + j)) || []) { const d = Math.hypot(c.x - x, c.z - z); if (d < bd) { bd = d; b = c; } } return b; };
let REL = []; // araştırılmış önemli dini yapılar: minare/şerefe sayısı, kubbe çapı ve yüksekliği
fetch('data/rel.json').then(r => r.json()).then(j => { REL = j.map(e => ({x: MX(e[1]), z: MZ(e[0]), t: e[2], m: e[3], se: e[4], dd: e[5], dh: e[6], semi: e[7], mh: e[8], n: e[9]})); }).catch(() => {});
let INDEX = null; const bundles = new Map(), pending = new Map();
{ const ver = (/[?&]v=(\d+)/.exec((document.currentScript || {}).src || '') || [])[1] || '0'; // sürüm: bu betiğin adresindeki ?v=
  if ('serviceWorker' in navigator && (location.protocol == 'https:' || location.hostname == 'localhost')) { const reg = () => setTimeout(() => navigator.serviceWorker.register('sw.js?v=' + ver).catch(() => {}), 3000); document.readyState == 'complete' ? reg() : addEventListener('load', reg); } }
fetch('data/index.json').then(r => { if (!r.ok) throw new Error('dizin ' + r.status); return r.json(); }).then(j => { INDEX = j; $('lst').textContent = 'Hazır: ' + Object.keys(j.sz).length + ' harita dosyası (' + Math.round(Object.values(j.sz).reduce((a, b) => a + b, 0) / 1e6) + ' MB). Türkiye\'nin tamamı.'; $('prog').firstChild.style.width = '100%'; })
  .catch(e => showErr('Veri dizini yüklenemedi: ' + e.message));
async function downloadAll(btn) {
  if (!INDEX || !HAS_CACHE) { btn.textContent = 'Bu tarayıcı desteklemiyor'; return; }
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
  const c = await caches.open(CN), keep = new Set(Object.keys(INDEX.sz).map(fkey).concat(Object.keys(INDEX.g || {}).map(f => fkey('g' + f))));
  for (const r of await c.keys()) { const u = new URL(r.url); if (!keep.has(u.pathname.replace(/^.*?data\//, 'data/') + u.search)) c.delete(r); } // eski sürüm dosyalarını sil
  const ids = Object.keys(INDEX.sz), tot = ids.reduce((a, f) => a + INDEX.sz[f], 0); let done = 0, i = 0, fail = 0;
  const work = async () => { while (i < ids.length) { const f = ids[i++]; try { await fetchFile(f, false); if (INDEX.g && INDEX.g[f] != null) await fetchFile('g' + f, false).catch(() => {}); } catch (e) { fail++; } done += INDEX.sz[f]; btn.textContent = '⬇ İndiriliyor… %' + Math.floor(done / tot * 100); } };
  await Promise.all([work(), work(), work()]);
  btn.textContent = fail ? '⚠ ' + fail + ' dosya inemedi, tekrar dene' : '✔ Türkiye haritası cihazda — bölgeler artık anında açılır'; btn.disabled = !fail;
}
function getBundle(k) {
  if (bundles.has(k)) return bundles.get(k);
  if (!INDEX) return null;
  if (!(k in INDEX.t)) { bundles.set(k, {}); return bundles.get(k); }
  const fid = INDEX.t[k];
  if (!pending.has(fid)) pending.set(fid, loadBin(fid)
    .then(j => { for (const kk in j) { const e = j[kk]._e; if (e) for (let i = 1; i < e.length; i++) e[i] += e[i - 1]; bundles.set(kk, j[kk]); } pending.delete(fid); dlProg.delete(fid); })
    .catch(() => { setTimeout(() => pending.delete(fid), 8000); }));
  return null;
}
// ---------- karolar
const RAILREG = new Map(), RAILREB = new Set(); // R1b: karo → dünya koordinatında ray çizgileri (dolgu binalar komşu karonun rayını da görsün)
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
let curAx = 0, curAz = 0, lastH = 0, hTx = NaN, hTy = NaN, hE = null;
// N2: elle modellenen alanlarda arazi düzlenir (yastık): r0 içinde sabit kot, r1'e kadar yumuşak geçiş; kot = (sx, sz) noktasının doğal yüksekliği
const PADS = []; let hOK = true;
// V-21 Gökdere vadisi (Setbaşı–Irgandı): eksen boyunca arazi oyulur (taban 9, ağız 25 birim yarı genişlik; uçlarda sıfıra iner)
const GKD_LL = [[40.17990, 29.06850], [40.18040, 29.06900], [40.18075, 29.06940], [40.18099, 29.06963], [40.18135, 29.07000], [40.18165, 29.07045], [40.181925, 29.07085], [40.18225, 29.07125], [40.18258, 29.07168]], GKD_D = 13, GKD_R0 = 9, GKD_R1 = 25;
let GKD = null; const gkdQ = [0, 0, 0, 0]; // son sorgu: [oyma, eksene uzaklık, eksen boyu konum, toplam boy]
function gkd(x, z) { if (!GKD) { const P = GKD_LL.map(q => [MX(q[1]), MZ(q[0])]); let L = 0; const C = P.map((q, i) => i ? (L += Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1])) : 0); GKD = {P, C, L, x0: Math.min(...P.map(q => q[0])) - GKD_R1, x1: Math.max(...P.map(q => q[0])) + GKD_R1, z0: Math.min(...P.map(q => q[1])) - GKD_R1, z1: Math.max(...P.map(q => q[1])) + GKD_R1}; }
  const G = GKD; if (x < G.x0 || x > G.x1 || z < G.z0 || z > G.z1) { gkdQ[0] = 0; gkdQ[1] = 1e9; return 0; } let bd = 1e9, bs = 0; const P = G.P;
  for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); if (d < bd) { bd = d; bs = G.C[i] + Math.sqrt(l2) * t; } }
  gkdQ[1] = bd; gkdQ[2] = bs; gkdQ[3] = G.L; if (bd >= GKD_R1) { gkdQ[0] = 0; return 0; } let k = Math.min(1, (GKD_R1 - bd) / (GKD_R1 - GKD_R0)); k = k * k * (3 - 2 * k); let e = Math.min(1, bs / 70, (G.L - bs) / 70); e = Math.max(0, e); e = e * e * (3 - 2 * e); return gkdQ[0] = GKD_D * k * e; }
function H(x, z) { let n = Hn(x, z) - gkd(x, z);
  for (const p of PADS) { const d = Math.hypot(x - p.x, z - p.z); if (d >= p.r1) continue; if (p.y == null) { const s = Hn(p.sx, p.sz); if (!hOK) continue; p.y = s; }
    let k = Math.min(1, (p.r1 - d) / (p.r1 - p.r0)); k = k * k * (3 - 2 * k); n += (p.y - n) * k; }
  return n; }
function Hn(x, z) { hOK = true;
  const fx = (x / TWOPI_RE + 0.5) * 4096, fy = (z / TWOPI_RE + 0.5) * 4096, tx = Math.floor(fx), ty = Math.floor(fy);
  let e; if (tx === hTx && ty === hTy && hE) e = hE; else { const B = bundles.get(tx + '_' + ty); e = B && B._e; if (!e) { hOK = false; return lastH; } hOK = true; hTx = tx; hTy = ty; hE = e; } // son ızgara hatırlanır: her çağrıda metin anahtarı üretilmez
  const gx = (fx - tx) * 32, gy = (fy - ty) * 32, i = Math.min(31, Math.floor(gx)), j = Math.min(31, Math.floor(gy)), u = gx - i, v = gy - j;
  const a = e[j * 33 + i], b = e[j * 33 + i + 1], c = e[(j + 1) * 33 + i], d = e[(j + 1) * 33 + i + 1];
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
const hl = (x, z) => H(x + curAx, z + curAz);
function densify(pts, step) { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; }
// arazi: fotoğraf dokulu zemin (şehirde beton parke, kırda çim); köşe renkleri dokuyu hafifçe boyar
const mkGround = () => { const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 2, 2); const t = new THREE.Texture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAXANI; t.needsUpdate = true; return t; };
const terrTexU = mkGround(), terrTexR = mkGround(), ULUO = new THREE.Color('#1f4a2a');
const terrMat = new THREE.MeshLambertMaterial({vertexColors: true, map: terrTexR}), terrMatU = new THREE.MeshLambertMaterial({vertexColors: true, map: terrTexU});
// bağlama göre zemin: karo maskesi (bina ve yol çevresi = parke, boş parsel = çim); gerekiyorsa arazi kesimi de aynı gölgelendiricide
function groundMat(mask, cut, sx, sz) { const k = terrMatU.clone();
  k.onBeforeCompile = sh => { sh.uniforms.tGm = {value: mask}; sh.uniforms.tGr = {value: terrTexR}; sh.uniforms.tGmS = {value: new THREE.Vector2(sx, sz)}; if (cut) sh.uniforms.tCut = {value: cut};
    sh.vertexShader = 'varying vec2 vGm;uniform vec2 tGmS;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGm = position.xz * tGmS;');
    sh.fragmentShader = 'varying vec2 vGm;uniform sampler2D tGm;uniform sampler2D tGr;' + (cut ? 'uniform sampler2D tCut;' : '') + '\n' + sh.fragmentShader.replace('void main() {', 'void main() {' + (cut ? '\nif (texture2D(tCut, vGm).r > .5) discard;' : ''))
      .replace('#include <map_fragment>', 'vec4 tp = mapTexelToLinear(texture2D(map, vUv)); vec4 tg = mapTexelToLinear(texture2D(tGr, vUv * .3333)); vec4 tg2 = texture2D(tGr, vUv * .047);\nfloat gl = dot(tg.rgb, vec3(.33)); float gm0 = texture2D(tGm, vGm).r, gmn = gm0; for (int k = 0; k < 8; k++) { float a = float(k) * .7854; gmn = min(gmn, texture2D(tGm, vGm + vec2(cos(a), sin(a)) * (k - (k / 2) * 2 == 0 ? .0059 : .0034)).r); }\nfloat gmr = gm0 + (gl - .32) * .22 + (tg2.g - .4) * .12 + smoothstep(.1, .2, gmn) * .5;\nvec3 gcol = tg.rgb * vec3(.84, .97, .66) * mix(.8, 1.14, smoothstep(.25, .6, tg2.g));\nvec3 soil = vec3(.31, .25, .17) * (.55 + gl * 1.5);\nvec3 gc = mix(gcol, soil, smoothstep(.2, .3, gmr));\ngc = mix(gc, vec3(.62, .61, .58) * (.85 + tp.g * .3), smoothstep(.37, .385, gmr));\ngc = mix(gc, tp.rgb, smoothstep(.45, .465, gmr));\ndiffuseColor.rgb *= gc;'); };
  k.customProgramCacheKey = () => 'gm4' + (cut ? 1 : 0); return k; }
const SAND = new THREE.Color('#d9c89a');
const seaTex = ctex(256, 256, (g, w, h) => { g.fillStyle = '#2f78b5'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.25})`; g.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 2); } }); seaTex.repeat.set(30, 30);
const seaMat = new THREE.MeshLambertMaterial({map: seaTex, polygonOffset: true, polygonOffsetFactor: 1});
let chevMat = null;
const railMat = new THREE.MeshLambertMaterial({map: ctex(64, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#2f4a3a'; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 8, w, 8); for (let x = 4; x < w; x += 16) g.fillRect(x, 0, 5, h); }), alphaTest: .5, side: THREE.DoubleSide}); railMat.map.repeat.set(1, 1); // VD1: koyu yeşil dikey çubuklu demir korkuluk
const kerbPMat = new THREE.MeshLambertMaterial({map: ctex(64, 8, (g, w, h) => { g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f7d46'; g.fillRect(0, 0, w / 2, h); }), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}); // VD2: yeşil/beyaz boyalı bordür şeridi
const bridgeMat = new THREE.MeshLambertMaterial({color: '#9aa0a6', side: THREE.DoubleSide}), fasMat = new THREE.MeshLambertMaterial({color: '#b9b6ae', side: THREE.DoubleSide}), dripMat = new THREE.MeshLambertMaterial({color: '#55585c', side: THREE.DoubleSide});
const tConc = ctex(256, 256, (g, w, h) => { g.fillStyle = '#a9a8a2'; g.fillRect(0, 0, w, h); // brüt beton: kalıp izleri, derzler, akıntı lekeleri
  for (let i = 0; i < 2600; i++) { const v = 150 + Math.random() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v - 4},.25)`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2); }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(70,70,66,${.04 + Math.random() * .07})`; const x = Math.random() * w; g.fillRect(x, 0, 2 + Math.random() * 5, 40 + Math.random() * 150); }
  g.fillStyle = 'rgba(60,60,58,.55)'; g.fillRect(0, 0, 2, h); g.fillRect(w / 2, 0, 1, h); g.fillStyle = 'rgba(60,60,58,.35)'; g.fillRect(0, h / 2, w, 1); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(3, 0, 1, h); });
const wallCMat = new THREE.MeshLambertMaterial({map: tConc, side: THREE.DoubleSide}), tunMat = new THREE.MeshLambertMaterial({map: tConc, color: '#b9bcc0', side: THREE.DoubleSide}), tunLight = new THREE.MeshBasicMaterial({color: '#fff3c4', side: THREE.DoubleSide});
const fillMat = new THREE.MeshLambertMaterial({map: tConc, color: '#c9c9c4', side: THREE.DoubleSide});
const TUN_H = 4.9, TUN_S = 0.4; // tünel iç yüksekliği ve tavan döşemesi kalınlığı (toplam 5,3 m: üstteki yolun 0,4 m altında kalır)
// boyuna profil: z = [kip, d0, v0, d1, v1, ...] (dm) -> d metresindeki değer (m)
function prof(z, d) { d *= 10; const n = z.length; if (d <= z[1]) return z[2] / 10; if (d >= z[n - 2]) return z[n - 1] / 10; let i = 1; while (z[i + 2] < d) i += 2; return (z[i + 1] + (z[i + 3] - z[i + 1]) * (d - z[i]) / (z[i + 2] - z[i] || 1)) / 10; }
// arazi kesimi: alt geçit rampası / yarma gibi zeminin altına inen yolların üstündeki arazi ve zemin kaplamaları çizilmez (karo başına maske dokusu)
const cutMats = new WeakMap();
function cutMat(m, tex, sx, sz) { let c = cutMats.get(tex); if (!c) cutMats.set(tex, c = new Map()); let k = c.get(m); if (k) return k; k = m.clone();
  k.onBeforeCompile = sh => { sh.uniforms.tCut = {value: tex}; sh.uniforms.tCutS = {value: new THREE.Vector2(sx, sz)};
    sh.vertexShader = 'varying vec2 vCut;uniform vec2 tCutS;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = position.xz * tCutS;');
    sh.fragmentShader = 'varying vec2 vCut;uniform sampler2D tCut;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (texture2D(tCut, vCut).r > .5) discard;'); };
  k.customProgramCacheKey = () => 'cut'; c.set(m, k); return k; }
const pillarGeo = new THREE.CylinderGeometry(1.2, 1.4, 1, 8); pillarGeo.translate(0, 0.5, 0); pillarGeo.userData.keep = true;
// ---------- sokak donatıları (game.js içine buildTile'dan önce eklenir)
const propMat = new THREE.MeshLambertMaterial({vertexColors: true});
// trafik lambası döngüsü (s): K-G ekseni 0–14 yeşil, 14–17 sarı, sonra kırmızı; D-B ekseni 17–31 yeşil, 31–34 sarı
const SIG_C = 34, SIG_COL = ['#ff2a1a', '#ffb000', '#22e05a'].map(c => new THREE.MeshBasicMaterial({color: c})), glowGeo = new THREE.SphereGeometry(.13, 10, 8), juncGrid = new Map();
const sigAxis = (dx, dz) => Math.abs(dz) >= Math.abs(dx) ? 0 : 1; // 0: kuzey-güney, 1: doğu-batı
function sigState(j, ax, tm) { const t = ((tm + j.off) % SIG_C + SIG_C) % SIG_C; if (ax == 0) return t < 14 ? 2 : t < 17 ? 1 : 0; return t < 17 ? 0 : t < 31 ? 2 : 1; } // 2 yeşil 1 sarı 0 kırmızı
function protoUV(parts, k) { const g = proto(parts), p = g.attributes.position.array, n = g.attributes.normal.array, uv = []; k = k || 3; // dünya konumundan doku koordinatı (taş duvar, basamak)
  for (let i = 0; i < p.length; i += 9) { const ny = Math.abs(n[i + 1] + n[i + 4] + n[i + 7]) / 3, nx = Math.abs(n[i] + n[i + 3] + n[i + 6]), nz = Math.abs(n[i + 2] + n[i + 5] + n[i + 8]); for (let j = 0; j < 9; j += 3) { const x = p[i + j], y = p[i + j + 1], z = p[i + j + 2]; if (ny > .7) uv.push(x / k, z / k); else if (nx > nz) uv.push(z / k, y / k); else uv.push(x / k, y / k); } }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; }
function proto(parts) { // parts: [geo, renk, x, y, z, rx?]
  const P = [], N = [], C = [];
  for (const [g0, c, x, y, z, rx, rz, ry] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z);
    const col = new THREE.Color(c), p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); }
    for (let i = 0; i < p.length / 3; i++) C.push(col.r, col.g, col.b);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), CY = (r1, r2, h, s) => new THREE.CylinderGeometry(r1, r2, h, s || 8), SP = (r) => new THREE.SphereGeometry(r, 8, 6), CO = (r, h, s) => new THREE.ConeGeometry(r, h, s || 8);
function ped(w, h, c, c2) { return [[BX(w + .8, .35, w + .8), c2, 0, .18, 0], [BX(w + .3, .3, w + .3), c2, 0, .5, 0], [BX(w, h - 1, w), c, 0, .65 + (h - 1) / 2, 0], [BX(w + .3, .35, w + .3), c2, 0, h - .18, 0], [BX(w * .55, .7, .04), '#4a3c28', 0, h * .55, w / 2 + .02]]; }
function man(y, c, x = 0, z = 0, k = 1) { // ayakta insan figürü, ~2.4m * k
  const s = 1.2 * k; return [[CY(.11 * s, .1 * s, .85 * s), c, x - .13 * s, y + .43 * s, z], [CY(.11 * s, .1 * s, .85 * s), c, x + .13 * s, y + .43 * s, z], [BX(.36 * s, .12 * s, .2 * s), c, x - .13 * s, y + .05 * s, z + .05 * s], [BX(.36 * s, .12 * s, .2 * s), c, x + .13 * s, y + .05 * s, z + .05 * s],
    [CY(.24 * s, .3 * s, .75 * s, 10), c, x, y + 1.0 * s, z], [CY(.22 * s, .26 * s, .3 * s, 10), c, x, y + 1.5 * s, z], [CY(.3 * s, .26 * s, .12 * s, 10), c, x, y + 1.62 * s, z],
    [CY(.075 * s, .065 * s, .72 * s), c, x - .34 * s, y + 1.3 * s, z, 0, .08], [CY(.075 * s, .065 * s, .72 * s), c, x + .34 * s, y + 1.3 * s, z, 0, -.08], [SP(.07 * s), c, x - .37 * s, y + .93 * s, z], [SP(.07 * s), c, x + .37 * s, y + .93 * s, z],
    [CY(.06 * s, .07 * s, .12 * s), c, x, y + 1.74 * s, z], [SP(.13 * s), c, x, y + 1.9 * s, z], [CY(.14 * s, .13 * s, .06 * s), c, x, y + 2.0 * s, z]]; }
function horse(y, c) { // atlı heykel: at + binici
  return [[CY(.42, .45, 2.1, 10), c, 0, y + 1.55, 0, 0, Math.PI / 2], [SP(.47), c, 1.0, y + 1.55, 0], [SP(.5), c, -1.0, y + 1.55, 0],
    [CY(.07, .1, 1.45), c, .85, y + .72, .22, 0, -.15], [CY(.07, .1, 1.45), c, .85, y + .82, -.22, 0, .5], [CY(.07, .1, 1.45), c, -.9, y + .72, .22], [CY(.07, .1, 1.45), c, -.9, y + .72, -.22],
    [CY(.2, .3, 1.1, 8), c, 1.5, y + 2.2, 0, 0, -.7], [BX(.75, .28, .26), c, 2.0, y + 2.6, 0, 0, -.5], [BX(.16, .7, .06), c, 1.5, y + 2.35, 0, 0, -.7], [CY(.06, .12, 1.1), c, -1.55, y + 1.1, 0, 0, -.25],
    [CY(.2, .26, .75, 10), c, -.1, y + 2.4, 0], [CY(.08, .08, .8), c, 0, y + 1.75, .36, 0, .3], [CY(.08, .08, .8), c, 0, y + 1.75, -.36, 0, .3], [CY(.06, .06, .65), c, .25, y + 2.45, .3, 0, -1.0], [CY(.06, .06, .65), c, .2, y + 2.4, -.3, 0, -.7],
    [SP(.15), c, -.1, y + 2.98, 0], [CY(.17, .16, .07), c, -.1, y + 3.1, 0]]; }
const IC = (r) => new THREE.IcosahedronGeometry(r, 1);
const frond = () => { const P = [], I = [], N = 7, L = 3.3; // palmiye yaprağı: uca doğru sarkan ve incelen, ortadan kırık (V kesit) şerit
  for (let i = 0; i <= N; i++) { const t = i / N, x = L * t * (1 - .12 * t * t), y = .35 * Math.sin(t * 2.2) - 1.5 * t * t * t, w = .12 + .42 * Math.sin(Math.PI * Math.min(1, t * 1.15 + .08)); P.push(x, y - w * .35, -w, x, y, 0, x, y - w * .35, w); if (i) { const a = (i - 1) * 3, b = i * 3; I.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2, a, a + 1, b, a + 1, b + 1, b, a + 1, a + 2, b + 1, a + 2, b + 2, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const q = g.toNonIndexed(); q.computeVertexNormals(); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); return q; };
const leafy = (cs, y, R) => [[IC(R), cs[0], 0, y, 0], [IC(R * .75), cs[1], R * .6, y - R * .3, R * .25], [IC(R * .7), cs[2], -R * .55, y - R * .15, -R * .3], [IC(R * .65), cs[1], R * .1, y + R * .55, -R * .2], [IC(R * .6), cs[2], -R * .2, y - R * .2, R * .6], [IC(R * .55), cs[0], R * .3, y - R * .1, -R * .65]];
const TREE = {
  broad: proto([[CY(.16, .3, 3.6, 8), '#5e4632', 0, 1.8, 0], [CY(.07, .13, 2.2, 5), '#5e4632', .65, 4.1, 0, 0, -.6], [CY(.07, .13, 2.1, 5), '#5e4632', -.55, 4.2, .2, 0, .6], [CY(.06, .11, 2, 5), '#5e4632', 0, 4.3, -.5, -.5], [CY(.06, .1, 1.8, 5), '#5e4632', .1, 4.3, .5, .5]]),
  plane: proto([[CY(.22, .38, 4.4, 8), '#a39478', 0, 2.2, 0], [CY(.1, .17, 2.8, 5), '#a39478', .9, 5, 0, 0, -.6], [CY(.1, .17, 2.8, 5), '#a39478', -.9, 5, .1, 0, .6], [CY(.09, .15, 2.6, 5), '#a39478', 0, 5.1, -.8, -.6], [CY(.09, .15, 2.6, 5), '#a39478', .1, 5.1, .8, .6]]),
  linden: proto([[CY(.15, .26, 3, 8), '#4f3d2d', 0, 1.5, 0], [CY(.06, .11, 1.8, 5), '#4f3d2d', .45, 3.5, 0, 0, -.5], [CY(.06, .11, 1.8, 5), '#4f3d2d', -.45, 3.5, .1, 0, .5]]),
  stonepine: proto([[CY(.18, .3, 6.5, 7), '#6a4b33', .3, 3.25, 0, 0, -.06], [CY(.08, .12, 2.2, 5), '#6a4b33', 1.2, 6.6, 0, 0, -.8], [CY(.08, .12, 2.2, 5), '#6a4b33', -.6, 6.6, .4, 0, .8],
    [CY(2.9, 2.2, 1.1, 11), '#2f5527', .4, 7.4, 0], [CY(2.3, 2.9, .7, 11), '#3a6330', .4, 8.2, 0], [IC(1.3), '#2c4f25', 2.2, 7.3, .8], [IC(1.3), '#36602d', -1.4, 7.4, -1], [IC(1.1), '#2c4f25', .5, 7.5, 2.2]]),
  ...Object.fromEntries([0, 1, 2].map(v => { const rnd = (k => () => (k = (k * 16807 + 11) % 2147483647) / 2147483647)(977 + v * 131), P = [[CY(.14, .46, 9.6, 8), '#4a3a2c', 0, 4.8, 0]]; let y = 2.1 + rnd() * .5; const n = 6 + (v % 2); /* V-16b Atlas sediri, 3 çeşit: kısa gövde; en alttaki katlar en geniş ve hafif sarkık, yukarı doğru düzensiz küçülen ince yatay katlar (yarıçap ±%25, aralık değişken, yana kaçık), üstü düze yakın */
    for (let i = 0; i < n; i++) { const f = i / (n - 1), r = (3.9 - f * 3.0) * (.78 + rnd() * .44), ox = (rnd() - .5) * (1.5 - f), oz = (rnd() - .5) * (1.5 - f), c = ['#2a4a43', '#32544a', '#26443d', '#375a4f'][(i + v) % 4], dr = i < 2 ? .62 : .38; P.push([CY(r * (i < 2 ? .7 : .86), r, dr, 9), c, ox, y, oz], [CY(r * .25, r * (i < 2 ? .7 : .86), .12, 9), '#3b5f53', ox, y + dr / 2 + .06, oz]); if (rnd() < .5 && i < n - 2) { const a = rnd() * 6.28, r2 = r * .5; P.push([CY(r2 * .85, r2, .2, 7), c, ox + Math.cos(a) * r * .55, y + .45, oz + Math.sin(a) * r * .55]); } y += .95 + rnd() * .75; }
    P.push([CO(.6, 1.1, 7), '#32544a', 0, Math.min(10.6, y + .2), 0]); return ['cedar' + (v || ''), proto(P)]; })),
  conifer: proto([[CY(.06, .26, 9.2, 7), '#4e3828', 0, 4.6, 0], [CO(1.5, 3, 8), '#1f3a22', 0, 3.6, 0], [CO(1.15, 2.8, 8), '#21402a', 0, 5.4, 0], [CO(.8, 2.6, 8), '#234329', 0, 7.2, 0], [CO(.42, 2, 7), '#27492d', 0, 8.9, 0]]), // gövde + koyu iç koniler (dallar kart)
  cypress: proto([[CY(.13, .2, 1.2, 6), '#5a3f2b', 0, .6, 0], [CY(.62, .5, 2.6, 9), '#1f3b22', 0, 2.3, 0], [CO(.62, 6.6, 9), '#223f24', 0, 6.9, 0]]),
  palm: proto([...[0, 1, 2, 3, 4, 5, 6].map(i => [CY(.2 - i * .008, .25 - i * .008 + (i ? 0 : .12), 1, 8), i % 2 ? '#7c6649' : '#8a7356', .012 * i * i, .5 + i, 0, 0, -.024 * i]), [SP(.42), '#6f5a3e', .5, 7.1, 0], [SP(.16), '#b9742c', .78, 6.85, .1], [SP(.15), '#a8662a', .3, 6.85, -.22],
    ...[...Array(14).keys()].map(i => [frond(), ['#3f7d32', '#4d8f3a', '#356b2b'][i % 3], .5, 7.2 + (i % 2) * .12, 0, 0, i % 2 ? .12 : .55, i * 0.449 + (i % 2) * .2])]),
};
for (const g of Object.values(TREE)) g.userData.keep = true;
// yaprak kümeleri: saydam yaprak dokulu kartlar (top ağaç yerine); normal dışa-yukarı bakar, ışık yumuşak düşer
const leafTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.fillStyle = 'rgb(150,190,120)'; for (let i = 0; i < 26; i++) { const a = rn() * 6.283, r = Math.sqrt(rn()) * 78; g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 22 + rn() * 14, 0, 6.283); g.fill(); }
  for (let i = 0; i < 300; i++) { const a = rn() * 6.283, r = Math.sqrt(rn()) * 108, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, l = 178 + rn() * 50 | 0; g.save(); g.translate(x, y); g.rotate(rn() * 6.283); g.fillStyle = `rgb(${l * .78 | 0},${l},${l * .62 | 0})`; g.beginPath(); g.ellipse(0, 0, 12 + rn() * 8, 6 + rn() * 4, 0, 0, 6.283); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; })();
const leafMat = new THREE.MeshLambertMaterial({map: leafTex, alphaTest: .5, side: THREE.DoubleSide, vertexColors: true}), leafDepth = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: leafTex, alphaTest: .5});
function foliage(cy, rx, ry, n, size, cols, seed) { const P = [], N = [], C = [], U = []; let sd = seed; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const a = rn() * 6.283, u = rn() * 2 - 1, rr = Math.cbrt(.25 + rn() * .75), sq = Math.sqrt(1 - u * u), cx = Math.cos(a) * sq * rx * rr, cyy = cy + u * ry * rr, cz = Math.sin(a) * sq * rx * rr, s = size * (.75 + rn() * .5);
    e.set(rn() * 6.283, rn() * 6.283, rn() * 6.283); q.setFromEuler(e); const col = new THREE.Color(cols[i % cols.length]).multiplyScalar(.8 + rn() * .35 - (u < -.3 ? .15 : 0)), nn = new THREE.Vector3(cx, (cyy - cy) + ry * .7, cz).normalize();
    for (const [qx, qy] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { v.set(qx * s / 2, qy * s / 2, 0).applyQuaternion(q); P.push(cx + v.x, cyy + v.y, cz + v.z); N.push(nn.x, nn.y, nn.z); C.push(col.r, col.g, col.b); U.push((qx + 1) / 2, (qy + 1) / 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.userData.keep = true; return g; }
function coneFol(y0, y1, r0, r1, n, size, cols, seed, droop) { const P = [], N = [], C = [], U = []; let sd = seed; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const t = rn(), a = rn() * 6.283, r = (r0 + (r1 - r0) * t) * (.55 + rn() * .5), cx = Math.cos(a) * r, cz = Math.sin(a) * r, cy = y0 + (y1 - y0) * t, s = size * (.7 + rn() * .5) * (1 - t * .45);
    e.set(droop + rn() * .5, -a + Math.PI / 2 + (rn() - .5) * .8, (rn() - .5) * .6, 'YXZ'); q.setFromEuler(e); const col = new THREE.Color(cols[i % cols.length]).multiplyScalar(.75 + rn() * .4), nn = new THREE.Vector3(cx, r * .9 + .3, cz).normalize();
    for (const [qx, qy] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { v.set(qx * s / 2, qy * s / 2, 0).applyQuaternion(q); P.push(cx + v.x, cy + v.y, cz + v.z); N.push(nn.x, nn.y, nn.z); C.push(col.r, col.g, col.b); U.push((qx + 1) / 2, (qy + 1) / 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.userData.keep = true; return g; }
const BALCG = proto([[BX(2.9, .14, 1.08), '#c4c2bc', 0, 0, .54], [BX(2.9, .03, 1.1), '#77756f', 0, -.085, .55], [BX(2.9, .62, .08), '#ffffff', 0, .38, 1.04], [BX(.08, .62, 1.0), '#f2f2f0', -1.41, .38, .54], [BX(.08, .62, 1.0), '#f2f2f0', 1.41, .38, .54], [BX(2.9, .04, .12), '#d9d7d0', 0, .71, 1.04], [BX(2.94, .05, .05), '#3c3f42', 0, 1.02, 1.05], [BX(.05, .05, 1.0), '#3c3f42', -1.43, 1.02, .55], [BX(.05, .05, 1.0), '#3c3f42', 1.43, 1.02, .55], [BX(.04, .3, .04), '#3c3f42', -1.43, .86, 1.05], [BX(.04, .3, .04), '#3c3f42', 1.43, .86, 1.05], [BX(.04, .3, .04), '#3c3f42', 0, .86, 1.05]]); BALCG.userData.keep = true; // balkon (dolu parapet): döşeme + alt gölge + üç yanı parapet + harpuşta + boru korkuluk
const BALCL = proto([[BX(2.9, .78, 1.08), '#f0f0ee', 0, .3, .54]]), BALCL2 = proto([[BX(2.9, .14, 1.08), '#c4c2bc', 0, 0, .54], [BX(2.94, .06, .06), '#24272a', 0, 1.02, 1.05]]); // v143: uzak balkonun sade hali (12-24 üçgen)
const BALCG2 = proto([[BX(2.9, .14, 1.08), '#c4c2bc', 0, 0, .54], [BX(2.9, .03, 1.1), '#77756f', 0, -.085, .55], [BX(2.94, .05, .05), '#24272a', 0, 1.02, 1.05], [BX(2.94, .04, .04), '#24272a', 0, .16, 1.05], [BX(.05, .05, 1.0), '#24272a', -1.43, 1.02, .55], [BX(.05, .05, 1.0), '#24272a', 1.43, 1.02, .55], [BX(.04, .04, 1.0), '#24272a', -1.43, .16, .55], [BX(.04, .04, 1.0), '#24272a', 1.43, .16, .55],
  ...[-1.43, -1.07, -.72, -.36, 0, .36, .72, 1.07, 1.43].map(x => [BX(.03, .86, .03), '#24272a', x, .59, 1.05]), ...[.2, .55, .9].flatMap(z => [[BX(.03, .86, .03), '#24272a', -1.43, .59, z], [BX(.03, .86, .03), '#24272a', 1.43, .59, z]])]); BALCG2.userData.keep = true; // G5b: demir parmaklıklı balkon
const FOL = {broad: foliage(5.4, 2.6, 2.1, 46, 2.3, ['#4a7f33', '#5a9140', '#3f6f2b'], 11), plane: foliage(6.9, 3.4, 2.6, 60, 2.7, ['#56883a', '#6a9a44', '#4a7a32'], 23), linden: foliage(4.9, 2.0, 2.5, 44, 2.0, ['#3f6f2e', '#4b7d35', '#3b6829'], 37),
  conifer: coneFol(2.0, 9.4, 2.3, .3, 120, 2.1, ['#22452a', '#2b5231', '#1d3b24', '#315a36'], 51, .75), cypress: coneFol(1.8, 9.4, .62, .1, 60, .8, ['#1f3d23', '#27482a', '#1b351f'], 67, .2),
  stonepine: (() => { const g = foliage(7.9, 3.1, .95, 64, 2.1, ['#2f5527', '#3a6330', '#2c4f25', '#44703a'], 83); g.translate(.4, 0, 0); return g; })()};
leafMat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n  if (1.0 / gl_FragCoord.w < 8.0) discard;'); }; // F3: kameraya 3 m'den yakın yapraklar çizilmez (taç içinde kalan kamera)
function instanceF(grp, geo, list, part) { if (!list.length) return; if (!part && list.length > 24) { for (const b of chunkBy(list, 0, 2)) chunkReg(grp, instanceF(grp, geo, b.L, 1), b, 1); return; } const im = new THREE.InstancedMesh(geo, leafMat, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  list.forEach((t, i) => { e.set(0, t[3] || 0, 0); q.setFromEuler(e); const k = t[4] || 1; s.set(k, k, k); v.set(t[0], t[1], t[2]); m.compose(v, q, s); im.setMatrixAt(i, m); }); im.customDepthMaterial = leafDepth; im.castShadow = !MOBILE; im.userData.sh = 1; grp.add(im); return im; } // yaprak gölge düşürür ama almaz (kendi kendini karartmasın)
function minaretProto(n) { // Osmanlı minaresi: kaide, 16 köşeli gövde, n şerefe, kurşun külah, alem
  const H = 22 + n * 9, P = [[BX(2.6, 4, 2.6), '#e6dfcf', 0, 2, 0], [CY(1.6, 1.85, 1.2, 8), '#ddd5c3', 0, 4.6, 0], [CY(1.05, 1.25, H - 5, 16), '#efe9dc', 0, 5.2 + (H - 5) / 2, 0]];
  for (let i = 0; i < n; i++) { const y = 5.2 + (H - 5) * (0.55 + i * 0.4 / n); P.push([CO(1.75, 1.1, 16), '#e2dbcb', 0, y - .55, 0, Math.PI], [CY(1.8, 1.8, .14, 16), '#d8d0bf', 0, y, 0], [CY(1.78, 1.78, .9, 16, true), '#cfc7b6', 0, y + .5, 0], [CY(1.82, 1.82, .08, 16), '#a9a090', 0, y + .95, 0]); }
  P.push([CY(.9, 1.0, 3.2, 16), '#efe9dc', 0, 5.2 + H - 5 + 1.6, 0], [CO(1.05, 6.5, 16), '#7f8b94', 0, 5.2 + H - 5 + 3.2 + 3.25, 0], [CY(.04, .04, 1.6), '#d4a83a', 0, 5.2 + H + 6.5, 0], [SP(.13), '#d4a83a', 0, 5.2 + H + 6.1, 0], [new THREE.TorusGeometry(.22, .045, 5, 10, Math.PI * 1.4), '#d4a83a', 0, 5.2 + H + 7.1, 0]);
  return proto(P);
}
const mosqueMats = new Map();
const mosqueSign = n => { let m = mosqueMats.get(n); if (!m) { if (mosqueMats.size > 80) mosqueMats.clear(); const sh = n.length > 26 ? n.slice(0, 25) + '…' : n; m = txtMat(sh, '#14532d', '#f3d27a', 768, 128, '700 62px Georgia,serif'); mosqueMats.set(n, m); } return m; };
const cemSign = n => { const k = 'cem' + n; let m = mosqueMats.get(k); if (!m) { const sh = n.length > 26 ? n.slice(0, 25) + '…' : n; m = txtMat(sh, '#5a1f1a', '#f3e3c0', 768, 128, '700 62px Georgia,serif'); mosqueMats.set(k, m); } return m; };
const relSign = (n, c) => { const k = c + n; let m = mosqueMats.get(k); if (!m) { const sh = n.length > 26 ? n.slice(0, 25) + '…' : n; m = txtMat(sh, c == 45 ? '#3b2f5c' : '#1e3a5f', '#f1e6c8', 768, 128, '700 62px Georgia,serif'); mosqueMats.set(k, m); } return m; };
const PROTO = {
  lamp: proto([[CY(.07, .11, 7), '#5d6166', 0, 3.5, 0], [BX(1.6, .08, .08), '#5d6166', .75, 7, 0], [BX(.55, .14, .28), '#e9e6d8', 1.45, 6.9, 0]]),
  signal: proto([[CY(.08, .08, 3.4), '#3a3d40', 0, 1.7, 0], [BX(.36, 1.05, .3), '#1d1f21', 0, 3.75, 0], [SP(.11), '#3a1412', 0, 4.08, .16], [SP(.11), '#3a2c08', 0, 3.75, .16], [SP(.11), '#0e2a14', 0, 3.42, .16]]),
  bollard: proto([[CY(.1, .11, .9), '#44484c', 0, .45, 0], [CY(.112, .112, .1), '#f2f2f2', 0, .75, 0]]),
  bus: proto([[BX(3.7, .1, 1.6), '#c9ccd0', 0, 2.55, 0], [BX(3.7, .16, .08), '#5d6268', 0, 2.47, .76], [BX(3.7, .06, .06), '#5d6268', 0, 2.3, -.7], [BX(3.7, .06, .06), '#5d6268', 0, .4, -.7], [BX(.07, 2.5, .07), '#5d6268', -1.8, 1.25, -.7], [BX(.07, 2.5, .07), '#5d6268', 1.8, 1.25, -.7], [BX(.05, 1.9, .05), '#5d6268', -.6, 1.35, -.7], [BX(.05, 1.9, .05), '#5d6268', .6, 1.35, -.7], [BX(.07, 2.5, .07), '#5d6268', -1.8, 1.25, .7], [BX(.06, .06, 1.4), '#5d6268', -1.8, 2.3, 0], [BX(.06, .06, 1.4), '#5d6268', -1.8, .4, 0],
    [BX(2.2, .06, .38), '#8a6a45', -.2, .5, -.42], [BX(2.2, .3, .05), '#8a6a45', -.2, .8, -.6], [BX(.06, .5, .34), '#5d6268', -1.2, .25, -.42], [BX(.06, .5, .34), '#5d6268', .8, .25, -.42], [BX(.07, 2.3, .07), '#5d6268', 1.8, 1.15, .7], [BX(.74, 1.3, .05), '#e9ecef', 1.4, 1.5, .7]]),
  stop: proto([[CY(.04, .04, 2.3), '#9aa0a5', 0, 1.15, 0], [CY(.38, .38, .04, 8), '#d01f25', 0, 2.5, .03, Math.PI / 2], [BX(.5, .1, .05), '#ffffff', 0, 2.5, .06]]),
  sign: proto([[CY(.04, .04, 2.3), '#9aa0a5', 0, 1.15, 0], [CY(.34, .34, .04, 16), '#d01f25', 0, 2.55, .03, Math.PI / 2], [CY(.26, .26, .05, 16), '#ffffff', 0, 2.55, .04, Math.PI / 2]]),
  board: proto([[BX(.25, 4.5, .25), '#6d7277', -2.2, 2.25, 0], [BX(.25, 4.5, .25), '#6d7277', 2.2, 2.25, 0], [BX(6.4, 3.2, .3), '#f4f4f4', 0, 5.6, 0]]),
  boardFace: proto([[BX(6, 2.8, .05), '#ffffff', 0, 5.6, .18]]),
  monument: proto([...ped(3.2, 2.6, '#cfc8b8', '#b9b2a4'), ...man(2.6, '#4a3c28')]),
  bust: proto([[BX(1.1, .25, 1.1), '#b9b2a4', 0, .12, 0], [BX(.75, 1.5, .75), '#cfc8b8', 0, 1, 0], [BX(.9, .12, .9), '#b9b2a4', 0, 1.8, 0], [CY(.42, .5, .55, 10), '#4a3c28', 0, 2.13, 0], [CY(.1, .12, .18), '#4a3c28', 0, 2.48, 0], [SP(.24), '#4a3c28', 0, 2.72, 0], [BX(.2, .12, .5), '#4a3c28', 0, 2.0, .2]]),
  obelisk: proto([[BX(4, .4, 4), '#b9b2a4', 0, .2, 0], [BX(3, .4, 3), '#b9b2a4', 0, .6, 0], [BX(2, 1.4, 2), '#cfc8b8', 0, 1.5, 0], [CY(.55, .85, 9, 4), '#e8e2d4', 0, 6.7, 0, 0, 0], [CO(.62, 1.2, 4), '#e8e2d4', 0, 11.8, 0], [BX(1.2, .8, .05), '#4a3c28', 0, 1.6, 1.01]]),
  horse: proto([...ped(4.2, 3.2, '#cfc8b8', '#b9b2a4'), ...horse(3.2, '#4a3c28')]),
  plaque: proto([[BX(1.4, .25, .7), '#b9b2a4', 0, .12, 0], [BX(1, 1.2, .25), '#8d8576', 0, .85, 0], [BX(.7, .45, .03), '#4a3c28', 0, 1, .14]]),
  memorial: proto([[BX(7, .4, 4), '#b9b2a4', 0, .2, 0], [BX(6, 3.2, .8), '#cfc8b8', 0, 2, -.8], [BX(6.4, .3, 1), '#b9b2a4', 0, 3.75, -.8], ...man(.4, '#4a3c28', -1.3, .4), ...man(.4, '#4a3c28', 1.3, .4), ...man(.4, '#4a3c28', 0, .6, 1.1)]),
  cumhuriyet: proto([[BX(14, .6, 14), '#b9b2a4', 0, .3, 0], [BX(11, .8, 11), '#cfc8b8', 0, 1, 0], ...[[-1, 0], [1, 0], [0, -1], [0, 1]].flatMap(([a, b]) => [[BX(a ? 1.2 : 7, 7, b ? 1.2 : 7), '#d9d3c4', a * 3, 4.9, b * 3]]), [BX(7.4, 1, 7.4), '#cfc8b8', 0, 8.9, 0], [BX(5, .5, 5), '#b9b2a4', 0, 9.6, 0],
    ...man(1.4, '#4a3c28', 0, 4.4, 1.3), ...man(1.4, '#4a3c28', -1.4, 4.4), ...man(1.4, '#4a3c28', 1.4, 4.4), ...man(1.4, '#4a3c28', 0, -4.4), ...man(1.4, '#4a3c28', -1.4, -4.4, .95), ...man(1.4, '#4a3c28', 1.4, -4.4, .95), ...man(1.4, '#4a3c28', 4.4, 0), ...man(1.4, '#4a3c28', -4.4, 0)]),
  fountain: proto([[CY(2, 2.1, .6, 16), '#c9c2b2', 0, .3, 0], [CY(1.8, 1.8, .05, 16), '#3d5a58', 0, .58, 0], [CY(.25, .35, 1.6), '#c9c2b2', 0, .8, 0], [CY(.7, .3, .25, 12), '#c9c2b2', 0, 1.65, 0]]),
  bench: proto([[BX(1.7, .07, .45), '#8a5d34', 0, .45, 0], [BX(1.7, .4, .06), '#8a5d34', 0, .75, -.21], [BX(.07, .45, .45), '#3c3f42', -.75, .22, 0], [BX(.07, .45, .45), '#3c3f42', .75, .22, 0]]),
  bin: proto([[CY(.26, .22, .9), '#3e7d4a', 0, .45, 0], [CY(.28, .28, .06), '#2b2d2f', 0, .92, 0]]),
  planter: proto([[BX(1.5, .55, .6), '#a8a297', 0, .275, 0], [BX(1.38, .08, .48), '#4a3a28', 0, .56, 0], [BX(1.3, .32, .42), '#3f8a3a', 0, .74, 0], [BX(.3, .16, .3), '#d8486a', -.4, .9, 0], [BX(.3, .16, .3), '#e8c23a', .1, .92, 0], [BX(.28, .16, .28), '#d8486a', .48, .9, 0]]),
  hydrant: proto([[CY(.13, .15, .65), '#d22b2b', 0, .32, 0], [SP(.13), '#d22b2b', 0, .66, 0], [BX(.36, .09, .09), '#d22b2b', 0, .45, 0]]),
  minaret: minaretProto(1), minaret2: minaretProto(2), minaret3: minaretProto(3),
  delin: proto([[CY(.035, .06, .75), '#ff6a00', 0, .38, 0], [CY(.045, .045, .08), '#ffffff', 0, .55, 0], [CY(.045, .045, .08), '#ffffff', 0, .66, 0], [CY(.13, .13, .05), '#222', 0, .02, 0]]),
  jersey: proto([[BX(2, .3, .6), '#ffffff', 0, .15, 0], [BX(2, .55, .25), '#ffffff', 0, .55, 0]]),
  rail: proto([[BX(.1, .75, .1), '#8b9196', 0, .38, 0], [BX(4, .3, .05), '#b5bbc0', 0, .62, .07]]),
  wall: proto([[BX(2, 1.8, .3), '#d8cdb4', 0, .9, 0]]),
  fence: proto([[BX(2, .05, .05), '#3b5a3a', 0, 1.4, 0], [BX(2, .05, .05), '#3b5a3a', 0, .2, 0], [BX(.05, 1.4, .05), '#3b5a3a', -.95, .7, 0], [BX(.03, 1.2, .03), '#3b5a3a', -.5, .7, 0], [BX(.03, 1.2, .03), '#3b5a3a', 0, .7, 0], [BX(.03, 1.2, .03), '#3b5a3a', .5, .7, 0]]),
  hedge: proto([[BX(2, 1.1, .8), '#3f7a34', 0, .55, 0]]),
  atm: proto([[BX(.9, 1.8, .7), '#d7dade', 0, .9, 0], [BX(.92, .25, .72), '#1f5fa8', 0, 1.9, 0], [BX(.5, .35, .04), '#1a2a36', 0, 1.35, .36], [BX(.55, .06, .25), '#44484c', 0, 1.05, .45], [BX(.25, .03, .05), '#111', 0, .85, .36]]),
  cemwall: proto([[BX(2, 1.6, .35), '#d9d2c2', 0, .8, 0], [BX(2, .12, .45), '#b8b0a0', 0, 1.65, 0]]),
  grave: proto([[BX(.7, .12, 1.7), '#cfcac0', 0, .06, 0], [BX(.55, .9, .1), '#ebe8e1', 0, .55, -.75], [BX(.3, .7, .1), '#ebe8e1', 0, .45, .78], [BX(.6, .06, 1.5), '#5e7a46', 0, .14, 0]]),
  grave2: proto([[BX(.8, .3, 1.8), '#bdb7ab', 0, .15, 0], [CY(.18, .2, 1.3, 8), '#e8e5de', 0, .95, -.78], [SP(.2), '#e8e5de', 0, 1.65, -.78]]),
  catpole: proto([[CY(.09, .12, 6.5, 6), '#7b8086', 0, 3.25, 0], [BX(.06, .06, 2.6), '#7b8086', 0, 6.1, 1.2], [BX(.04, .25, .04), '#555', 0, 5.9, 2.4]]),
  mentry: proto([[BX(2.2, .9, .06), '#b8bcc0', 0, .45, -2], [BX(.06, .9, 4), '#b8bcc0', -1.1, .45, 0], [BX(.06, .9, 4), '#b8bcc0', 1.1, .45, 0], [BX(2.1, .05, 3.9), '#2a2c2e', 0, .03, 0], [CY(.07, .07, 3.4), '#55595e', 1.5, 1.7, 2.1], [BX(.7, .7, .12), '#d0102a', 1.5, 3.5, 2.1]]),
  msign: proto([[BX(.18, 2.6, .18), '#3e444a', -1.6, 1.3, 0], [BX(.18, 2.6, .18), '#3e444a', 1.6, 1.3, 0], [BX(3.6, .9, .12), '#14532d', 0, 2.6, 0]]),
  totem: proto([[BX(.3, 3.4, .3), '#3e444a', 0, 1.7, 0], [BX(2.8, .8, .14), '#0f2f4f', 0, 3.5, 0]]),
  platepost: proto([[CY(.035, .035, 2.8), '#6c7176', 0, 1.4, 0]]),
  cat: proto([[BX(.42, .18, .16), '#e0a060', 0, .2, 0], [BX(.15, .14, .14), '#e0a060', .25, .3, 0], [CO(.04, .07, 4), '#e0a060', .28, .4, .04], [CO(.04, .07, 4), '#e0a060', .28, .4, -.04], [BX(.04, .04, .3), '#e0a060', -.22, .32, 0, -.9], [BX(.04, .12, .04), '#e0a060', .15, .06, .05], [BX(.04, .12, .04), '#e0a060', -.15, .06, .05], [BX(.04, .12, .04), '#e0a060', .15, .06, -.05], [BX(.04, .12, .04), '#e0a060', -.15, .06, -.05]]),
  dog: proto([[BX(.7, .3, .26), '#b98b55', 0, .5, 0], [BX(.26, .24, .22), '#b98b55', .44, .66, 0], [BX(.14, .1, .12), '#8a6440', .6, .6, 0], [BX(.07, .35, .07), '#b98b55', .26, .18, .09], [BX(.07, .35, .07), '#b98b55', -.26, .18, .09], [BX(.07, .35, .07), '#b98b55', .26, .18, -.09], [BX(.07, .35, .07), '#b98b55', -.26, .18, -.09], [BX(.25, .05, .05), '#b98b55', -.45, .66, 0]]),
  pigeon: proto([[SP(.09), '#8d9199', 0, .1, 0], [SP(.055), '#6f7480', .09, .17, 0], [BX(.12, .02, .07), '#8d9199', -.11, .1, 0]]),
};
const RAND_COLORS = ['#e63946', '#1d6fb8', '#2a9d8f', '#f4a261', '#8e44ad', '#2c3e50', '#d35400', '#16a085', '#c0392b', '#f1c40f'];
const SIGN_DEF = {1: ['MARKET', '#d7262e', '#fff'], 2: ['FIRIN', '#7a4a22', '#ffe7b0'], 3: ['ECZANE', '#ffffff', '#d7262e'], 4: ['KAFE', '#2f5d3a', '#fff'], 5: ['LOKANTA', '#b03a2e', '#fff3d6'], 6: ['BANKA', '#123a6b', '#fff'], 7: ['KUAFÖR', '#5b2a6e', '#fff'], 8: ['GİYİM', '#222', '#fff'], 9: ['KASAP', '#8b1a1a', '#fff'], 10: ['AKARYAKIT', '#0d5aa7', '#fff'], 11: ['DÜKKAN', '#2e6f9e', '#fff']};
const signTex = {}, plateTex = new Map();
function getSignMat(c) {
  if (signTex[c]) return signTex[c];
  const [txt, bg, fg] = SIGN_DEF[c];
  const t = ctex(512, 96, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = fg; g.font = '800 60px "Saira Condensed",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (c == 3) { g.fillStyle = '#d7262e'; g.fillRect(24, 14, 68, 68); g.fillStyle = '#fff'; g.font = '800 62px serif'; g.fillText('E', 58, 50); g.fillStyle = fg; g.font = '800 60px "Saira Condensed",system-ui,sans-serif'; g.fillText(txt, w / 2 + 40, h / 2 + 2); }
    else g.fillText(txt, w / 2, h / 2 + 2); });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return signTex[c] = new THREE.MeshLambertMaterial({map: t, side: THREE.DoubleSide});
}
function getPlateMat(name) {
  let m = plateTex.get(name); if (m) return m;
  const short = name.replace(/ Caddesi$/, ' Cd.').replace(/ Sokağı$/, ' Sk.').replace(/ Sokak$/, ' Sk.').replace(/ Bulvarı$/, ' Blv.').replace(/ Mahallesi$/, ' Mah.');
  const t = ctex(512, 128, (g, w, h) => { g.fillStyle = '#123f8c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#fff'; let fs = 64; g.font = `700 ${fs}px "Saira Condensed",system-ui,sans-serif`; while (g.measureText(short).width > w - 40 && fs > 26) { fs -= 4; g.font = `700 ${fs}px "Saira Condensed",system-ui,sans-serif`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(short, w / 2, h / 2 + 3); });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  m = new THREE.MeshLambertMaterial({map: t, side: THREE.DoubleSide}); if (plateTex.size > 400) plateTex.clear(); plateTex.set(name, m); return m;
}
const zebraMat = new THREE.MeshLambertMaterial({color: '#f4f4f4', polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4});
const domeGeo = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); domeGeo.userData.keep = true;
const domeMat = new THREE.MeshLambertMaterial({color: '#8996a0'}), domeMatI = new THREE.MeshLambertMaterial({color: '#ffffff'});
const coneGeo = new THREE.ConeGeometry(1, 1, 16); coneGeo.translate(0, 0.5, 0); coneGeo.userData.keep = true;
const nameTex = new Map();
function getNameMat(name) { let m = nameTex.get(name); if (m) return m;
  const t = ctex(512, 128, (g, w, h) => { g.fillStyle = '#5b4a30'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a75a'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#f1d98c';
    let fs = 60; g.font = `700 ${fs}px Georgia,serif`; while (g.measureText(name).width > w - 40 && fs > 22) { fs -= 4; g.font = `700 ${fs}px Georgia,serif`; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, w / 2, h / 2 + 2); });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; m = new THREE.MeshLambertMaterial({map: t, side: THREE.DoubleSide}); if (nameTex.size > 200) nameTex.clear(); nameTex.set(name, m); return m; }
const signGeo = new THREE.PlaneGeometry(1, 1), plateGeo = new THREE.PlaneGeometry(1.1, 0.28);
for (const g of [signGeo, plateGeo, ...Object.values(PROTO)]) g.userData.keep = true;
// v143 F6: karo içi parçalama. Ağaçlar ve küçük ayrıntılar 256 m'lik hücrelere bölünür; uzak ve görüş dışı hücreler çizilmez (chunkVis)
function chunkBy(list, ix, iz) { const B = new Map(); list.forEach((t, i) => { const k = (t[ix] >> 8) + '_' + (t[iz] >> 8); let b = B.get(k); if (!b) B.set(k, b = {L: [], I: [], x: 0, z: 0, r: 0}); b.L.push(t); b.I.push(i); b.x += t[ix]; b.z += t[iz]; }); for (const b of B.values()) { b.x /= b.L.length; b.z /= b.L.length; for (const t of b.L) b.r = Math.max(b.r, Math.hypot(t[ix] - b.x, t[iz] - b.z)); } return [...B.values()]; }
function chunkReg(grp, o, b, far, lod, near) { if (!o) return; o.frustumCulled = false; if (lod) o.visible = false; (grp.userData.chk = grp.userData.chk || []).push([o, b.x, b.z, b.r + 12, far, lod || 0, near || CHK_NEAR]); }
const TLOD = {}, CHK_NEAR = MOBILE ? 150 : 230;
function treeLod(k) { // ağacın sade hali: gerçek modelin yükseklik dilimlerindeki yarıçap ve renginden üretilen 6 kenarlı döner gövde (~70 üçgen yerine 300-400)
  if (TLOD[k]) return TLOD[k]; const NB = 7, V = []; for (const g of [TREE[k], FOL[k]]) { if (!g) continue; const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) V.push([p.getX(i), p.getY(i), p.getZ(i), c ? c.getX(i) : .3, c ? c.getY(i) : .5, c ? c.getZ(i) : .25]); }
  let y1 = 0; for (const v of V) y1 = Math.max(y1, v[1]); const B = []; for (let i = 0; i <= NB; i++) B.push({y: y1 * i / NB, r: [], c: [0, 0, 0], n: 0});
  for (const v of V) { const b = B[Math.max(0, Math.min(NB, Math.round(v[1] / y1 * NB)))]; b.r.push(Math.hypot(v[0], v[2])); b.c[0] += v[3]; b.c[1] += v[4]; b.c[2] += v[5]; b.n++; }
  let lr = .15, lc = [.3, .25, .2]; for (const b of B) { if (b.n) { b.r.sort((x, y) => x - y); lr = b.r[Math.floor(b.r.length * .8)]; lc = b.c.map(x => x / b.n); } b.R = lr; b.C = lc; } B[NB].R = Math.min(B[NB].R, B[NB - 1].R * .35);
  const P = [], C = [], S = 6; for (let i = 0; i < NB; i++) { const a = B[i], b = B[i + 1]; for (let j = 0; j < S; j++) { const t0 = j / S * 6.2832, t1 = (j + 1) / S * 6.2832, q = (r, t, y) => [Math.cos(t) * r, y, Math.sin(t) * r];
      const A0 = q(a.R, t0, a.y), A1 = q(a.R, t1, a.y), B0 = q(b.R, t0, b.y), B1 = q(b.R, t1, b.y), sh = .86 + .14 * Math.cos(t0 + .5); for (const [v, cc] of [[A0, a.C], [B0, b.C], [B1, b.C], [A0, a.C], [B1, b.C], [A1, a.C]]) { P.push(v[0], v[1], v[2]); C.push(cc[0] * sh, cc[1] * sh, cc[2] * sh); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return TLOD[k] = g; }
const CHK_LIM = MOBILE ? [380, 560, 900, 380] : [620, 950, 1500, 560]; const chkF = new THREE.Vector3();
let chkN = 0;
function chunkVis() { if (typeof cam == 'undefined' || !cam) return; cam.getWorldDirection(chkF); const down = chkF.y < -.6, fl = Math.hypot(chkF.x, chkF.z) || 1, fx = chkF.x / fl, fz = chkF.z / fl, cx = cam.position.x, cz = cam.position.z, ex = Math.max(0, cam.position.y - 60) * 2;
  for (const t of tiles.values()) { const C = t.grp && t.grp.userData.chk; if (!C) continue; const gx = t.grp.position.x, gz = t.grp.position.z;
    for (const c of C) { const dx = gx + c[1] - cx, dz = gz + c[2] - cz, d = Math.hypot(dx, dz) - c[3]; let v = d < CHK_LIM[c[4]] + ex; if (v && d > 150 && !down) { const pr = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx); v = pr > -c[3] && lat - c[3] < (pr + c[3]) * 2 + 60; } if (c[5]) v = v && (c[5] == 1 ? d < c[6] : d >= c[6]); c[0].visible = v; if (v && SHADOWS) { const o = c[0]; if (d >= 240) { if (o.castShadow) { o.castShadow = false; o.userData.csw = 1; } } else if (o.userData.csw) { o.castShadow = true; o.userData.csw = 0; } } } } }
function instance(grp, geo, list, colors, part) { // list: [x,y,z,rotY,scale]
  if (!list.length) return; if (!part && list.length > 24) { for (const b of chunkBy(list, 0, 2)) chunkReg(grp, instance(grp, geo, b.L, colors && b.I.map(i => colors[i]), 1), b, 1); return; } const im = new THREE.InstancedMesh(geo, propMat, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  list.forEach((t, i) => { e.set(0, t[3] || 0, 0); q.setFromEuler(e); const k = t[4] || 1; s.set(k, k, k); v.set(t[0], t[1], t[2]); m.compose(v, q, s); im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color(colors ? colors[i] : '#ffffff')); /* her örnekte renk: r128 aynı malzemede renkli/renksiz örnekli ağları karıştırınca çöküyor */ });
  grp.add(im); return im;
}

// ---------- elle modellenmiş önemli camiler (ölçüler: Vikipedi/Wikidata ve genel mimari bilgiler; u = kıble ekseni, v = yan eksen, m)
const HAND = [
  {n: 'Sultanahmet Camii', lat: 41.00539, lon: 28.97682, q: 151, hall: [53, 51, 24], D: 23.5, H: 43, semi: 4, turrets: 4, court: [56, 53], pdomes: 30, mins: [[1, 1, 64, 3], [1, -1, 64, 3], [-1, 1, 64, 3], [-1, -1, 64, 3], [-3.1, 1, 64, 2], [-3.1, -1, 64, 2]]},
  {n: 'Ayasofya', lat: 41.00833, lon: 28.98, q: 112, hall: [77, 71, 30], D: 31.87, H: 55.6, semi: 2, exedra: 1, buttress: 1, col: '#d9a77c', lead: '#8c949a', mins: [[1.05, 1.05, 60, 1], [1.05, -1.05, 60, 1], [-1.05, 1.05, 60, 1], [-1.05, -1.05, 60, 1]]},
  {n: 'Selimiye Camii', lat: 41.67806, lon: 26.55944, q: 145, hall: [48, 60, 22], D: 31.2, H: 43.28, semi: 0, cornerSemi: 1, turrets: 8, court: [44, 60], pdomes: 18, mins: [[1, 1, 71, 3], [1, -1, 71, 3], [-1, 1, 71, 3], [-1, -1, 71, 3]]},
  {n: 'Yeni Cami', lat: 41.01687, lon: 28.97214, q: 151, hall: [41, 41, 20], D: 17.5, H: 36, semi: 4, turrets: 4, court: [40, 40], pdomes: 24, mins: [[-1, 1, 64, 3], [-1, -1, 64, 3]]},
  {n: 'Çamlıca Camii', lat: 41.0343, lon: 29.0704, q: 155, hall: [72, 72, 30], D: 34, H: 72, semi: 4, turrets: 4, court: [80, 72], pdomes: 30, mins: [[1, 1, 107, 3], [1, -1, 107, 3], [-1, 1, 107, 3], [-1, -1, 107, 3], [-3.2, 1, 90, 2], [-3.2, -1, 90, 2]]},
  {n: 'Kocatepe Camii', lat: 39.91667, lon: 32.86056, q: 160, hall: [64, 64, 22], D: 25.5, H: 48.5, semi: 4, turrets: 4, court: [50, 64], pdomes: 20, mins: [[1, 1, 88, 3], [1, -1, 88, 3], [-1, 1, 88, 3], [-1, -1, 88, 3]]},
  {n: 'Fatih Camii', lat: 41.01972, lon: 28.94972, q: 151, hall: [56, 64, 22], D: 26, H: 44, semi: 4, turrets: 4, court: [58, 64], pdomes: 18, mins: [[-1, 1, 60, 2], [-1, -1, 60, 2]]},
  {n: 'Şehzade Camii', lat: 41.01379, lon: 28.95718, q: 151, hall: [38, 38, 18], D: 19, H: 37, semi: 4, turrets: 4, court: [38, 38], pdomes: 16, mins: [[-1, 1, 56, 2], [-1, -1, 56, 2]]},
  {n: 'Mihrimah Sultan Camii', lat: 41.02917, lon: 28.93583, q: 151, hall: [26, 26, 27], D: 20, H: 37, semi: 0, turrets: 4, tallTurrets: 1, court: [32, 40], pdomes: 7, mins: [[-1, 1, 51, 1]]},
  {n: 'Ortaköy Camii', lat: 41.04733, lon: 29.02681, q: 160, hall: [18, 18, 14], D: 12, H: 25, semi: 0, mins: [[-1, 1, 40, 1], [-1, -1, 40, 1]]},
  {n: 'Bursa Ulu Camii', lat: 40.183925, lon: 29.06188, q: 173.5, hall: [60.5, 70.5, 12], grid: [4, 5], gridD: 11.5, lead: '#8a8f94', ribs: 8, plaza: [13, 4.5, 16, 16], drumC: '#b0a898', lantern: [1, 2], park: [-92, -51, -3, 17], parkT: 1, mins: [], minsLL: [[40.1842366, 29.0622243, 45, 2], [40.1841671, 29.0614701, 39, 1]], pad: [125, 200, 40.18352, 29.0619]}, // N2: OSM yolu 26434413 (taban izi, yön 173.5°), minare düğümleri 11809341704/5,
  {n: 'Sabancı Merkez Camii', lat: 36.99139, lon: 35.33417, q: 172, hall: [70, 70, 26], D: 32, H: 54, semi: 4, turrets: 4, court: [60, 70], pdomes: 26, mins: [[1, 1, 99, 3], [1, -1, 99, 3], [-1, 1, 99, 3], [-1, -1, 99, 3], [-3, 1, 75, 2], [-3, -1, 75, 2]]},
  {n: 'Eyüp Sultan Camii', lat: 41.04795, lon: 28.93379, q: 151, hall: [32, 32, 18], D: 17.5, H: 31, semi: 0, turrets: 4, court: [35, 45], pdomes: 14, mins: [[-1, 1, 52, 2], [-1, -1, 52, 2]]},
  {n: 'Üç Şerefeli Cami', lat: 41.67806, lon: 26.5535, q: 145, hall: [26, 64, 16], D: 24, H: 28, semi: 0, side: 1, court: [40, 64], pdomes: 22, mins: [[-2.5, 1, 67, 3], [-2.5, -1, 55, 2], [-1, 1, 45, 1], [-1, -1, 45, 1]]},
  {n: 'Yeşil Camii', lat: 40.18219, lon: 29.07461, q: 155, hall: [40, 30, 14], grid: [2, 1], gridD: 11, col: '#efe8d6', ys: 1, clr: 36, mins: [[-1, 1, 19, 1]]}, // V-30: tek, kısa minare
  {n: 'Yeşil Türbe', lat: 40.18153, lon: 29.07422, q: 155, hall: [21, 21, 14], oct: 10.5, D: 15, H: 25, semi: 0, col: '#3aa6a0', mins: []}, // sekizgen, turkuaz çinili gövde, kurşun kubbe
  {n: 'Emir Sultan Camii', lat: 40.18075, lon: 29.08225, q: 155, hall: [20, 20, 14], D: 16.5, H: 26, semi: 0, turrets: 4, court: [30, 34], pdomes: 12, mins: [[-1, 1, 38, 1], [-1, -1, 38, 1]]},
].filter(m => m.n != 'Yeşil Türbe' || /[?&]noyesil=1/.test(location.search)).map(m => ({...m, x: MX(m.lon), z: MZ(m.lat)})); // V-30: Yeşil Türbe artık OSM sekizgeni üzerinde el modeli (eski kayıt 48 m batıdaydı)
for (const m of HAND) if (m.pad) PADS.push({x: m.x, z: m.z, r0: m.pad[0], r1: m.pad[1], sx: MX(m.pad[3]), sz: MZ(m.pad[2]), y: null});
const ashlarTex = ctex(512, 512, (g, w, h) => { g.fillStyle = '#a89c84'; g.fillRect(0, 0, w, h); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; // kesme taş (küfeki / açık bej kireçtaşı): sıra sıra, şaşırtmalı bloklar
  for (let y = 0, r = 0; y < h; y += 32, r++) { let x = -(r % 2) * 46 - rnd() * 30; while (x < w) { const bw = 62 + rnd() * 58, v = 222 + rnd() * 22, t = rnd() * 10; g.fillStyle = `rgb(${v | 0},${v - 9 - t | 0},${v - 30 - t * 1.6 | 0})`; g.fillRect(x + 1, y + 1, bw - 2, 30);
      g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 1, y + 1, bw - 2, 2); g.fillStyle = 'rgba(70,55,35,.14)'; g.fillRect(x + 1, y + 28, bw - 2, 3); if (rnd() < .3) { g.fillStyle = `rgba(110,90,60,${.05 + rnd() * .1})`; g.fillRect(x + 1 + rnd() * bw * .5, y + 1, bw * .4, 30); } x += bw; } }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '60,45,25' : '255,250,235'},${rnd() * .07})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }), ashlarMat = new THREE.MeshLambertMaterial({map: ashlarTex, vertexColors: true, side: THREE.DoubleSide});
const HANS = [{n: 'Koza Han', lat: 40.18444, lon: 29.06361, portal: [-3, -34]}].map(m => ({...m, x: MX(m.lon), z: MZ(m.lat)})); // avlulu hanlar: OSM taban izi + avlu deliği üzerine elle model
const archG = (st, hh, d) => { const a = st / 2 - .38, ys = hh * .42, ya = hh - .75, s = new THREE.Shape(); s.moveTo(-st / 2, 0); s.lineTo(-a, 0); s.lineTo(-a, ys); s.quadraticCurveTo(-a * .9, ya * .93, 0, ya); s.quadraticCurveTo(a * .9, ya * .93, a, ys); s.lineTo(a, 0); s.lineTo(st / 2, 0); s.lineTo(st / 2, hh); s.lineTo(-st / 2, hh); s.lineTo(-st / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, {depth: d || .45, bevelEnabled: false, curveSegments: 6}); g.translate(0, 0, -(d || .45) / 2); return g; };
const hipG = (Lr, Dr, hh) => { const a = Lr / 2, b = Dr / 2, r = Math.max(0, a - b), V = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b], [-r, hh, 0], [r, hh, 0]], F = [[3, 2, 5], [3, 5, 4], [1, 0, 4], [1, 4, 5], [0, 3, 4], [2, 1, 5]], P = []; for (const f of F) for (const i of f) P.push(...V[i]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }; // kırma çatı
const archFill = (w, hh) => { const a = w / 2, ys = hh * .6, s = new THREE.Shape(); s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(a, ys); s.quadraticCurveTo(a * .9, hh * .95, 0, hh); s.quadraticCurveTo(-a * .9, hh * .95, -a, ys); s.lineTo(-a, 0); return new THREE.ExtrudeGeometry(s, {depth: .2, bevelEnabled: false, curveSegments: 6}); };
function handMosque(m, ax, az, MQ, minarets, polys, TX) {
  const b = m.q * Math.PI / 180, dx = Math.sin(b), dz = -Math.cos(b), ry = -Math.atan2(dz, dx), cx = m.x - ax, cz = m.z - az;
  const W2 = (u, v) => [cx + u * dx - v * dz, cz + u * dz + v * dx], base = hl(cx, cz), stone = m.col || '#e6dfcf', lead = m.lead || '#7f8b94', gold = '#d4a83a';
  const [L, Wd, h] = m.hall, top = base + h, face = (eu, ev) => Math.atan2(eu * dx - ev * dz, eu * dz + ev * dx);
  const box = (u, v, l, w, y0, y1, c) => { const [px, pz] = W2(u, v); MQ.push([BX(l, y1 - y0, w), c || stone, px, (y0 + y1) / 2, pz, 0, 0, ry]); };
  const dome = (u, v, R, y, c, drum, win) => { const [px, pz] = W2(u, v); if (drum) { MQ.push([CY(R * 1.04, R * 1.08, drum, 20), m.drumC || stone, px, y + drum / 2, pz]); if (win) for (let k = 0; k < win; k++) { const a = k / win * Math.PI * 2; MQ.push([BX(.15, Math.min(drum * .6, R * .3), Math.max(.4, R * .14)), '#2e3a44', px + Math.cos(a) * R * 1.06, y + drum * .5, pz + Math.sin(a) * R * 1.06, 0, 0, -a]); } }
    const yt = y + (drum || 0); MQ.push([new THREE.SphereGeometry(R, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), c || lead, px, yt, pz]); if (m.ribs && R > 2.5) for (let k = 0; k < m.ribs; k++) MQ.push([new THREE.TorusGeometry(R + .01, .07, 4, 8, Math.PI / 2), '#787d82', px, yt, pz, 0, 0, k / m.ribs * Math.PI * 2]); MQ.push([CY(.05, .05, R * .25 + .6), gold, px, yt + R + R * .12 + .3, pz], [SP(Math.max(.12, R * .02)), gold, px, yt + R + .15, pz]); };
  const semiD = (u, v, R, y, eu, ev) => { const [px, pz] = W2(u, v); MQ.push([new THREE.SphereGeometry(R, 16, 8, 0, Math.PI, 0, Math.PI / 2), lead, px, y, pz, 0, 0, face(eu, ev)]); };
  // ana gövde
  if (m.oct) { MQ.push([CY(m.oct, m.oct, h + 2, 8), stone, cx, base - 2 + (h + 2) / 2, cz, 0, 0, ry + Math.PI / 8], [CY(m.oct + .3, m.oct + .3, .8, 8), '#d5ccb8', cx, top - .2, cz, 0, 0, ry + Math.PI / 8], [BX(.6, 5, 3.2), '#e9e4d6', ...(p => [p[0], base + 2.5, p[1]])(W2(-m.oct * .93, 0)), 0, 0, ry]); }
  const tq = (A, B, y0, y1, sc, col) => { if (!TX) return; const l = Math.hypot(B[0] - A[0], B[1] - A[1]), c = col || [1, 1, 1]; TX.p.push(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y0, A[1], B[0], y1, B[1], A[0], y1, A[1]); TX.u.push(0, y0 / sc, l / sc, y0 / sc, l / sc, y1 / sc, 0, y0 / sc, l / sc, y1 / sc, 0, y1 / sc); for (let k = 0; k < 6; k++) TX.c.push(c[0], c[1], c[2]); };
  const ash = TX && !m.col && !m.oct;
  if (ash) { const e = .04, C = [W2(-L / 2 - e, -Wd / 2 - e), W2(L / 2 + e, -Wd / 2 - e), W2(L / 2 + e, Wd / 2 + e), W2(-L / 2 - e, Wd / 2 + e)]; for (let k = 0; k < 4; k++) tq(C[k], C[(k + 1) % 4], base - 2, top - .6, 7.5); }
  if (TX && m.plaza) { const [pn, ps, pw_, pe] = m.plaza.length ? m.plaza : [m.plaza, m.plaza, m.plaza, m.plaza], C = [W2(-L / 2 - pn, -Wd / 2 - pe), W2(L / 2 + ps, -Wd / 2 - pe), W2(L / 2 + ps, Wd / 2 + pw_), W2(-L / 2 - pn, Wd / 2 + pw_)], y = base + .13, sc = 5, col = [.72, .7, .66]; // taş döşeli meydan
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) for (const q of [C[i], C[j], C[k]]) { TX.p.push(q[0], y, q[1]); TX.u.push(q[0] / sc, q[1] / sc); TX.c.push(col[0], col[1], col[2]); } for (let k = 0; k < 4; k++) tq(C[k], C[(k + 1) % 4], y - .6, y, sc, [.6, .58, .54]); }
  if (m.oct) {} else {   box(0, 0, L, Wd, base - 2, top); box(0, 0, L + .6, Wd + .6, top - .6, top + .2, '#d5ccb8');
    // cephe: kesme taş payandalar, iki sıra pencere (altta dikdörtgen, üstte kemerli), taç kapı
    const dk = '#27313a', pil = '#d8cfbb', frame = '#f1ece0';
    for (const [len, along] of [[L, 1], [Wd, 0]]) { const nb = Math.max(2, Math.round(len / 7)), st = len / nb;
      for (const sg of [1, -1]) { const off = sg * ((along ? Wd : L) / 2);
        for (let k = 0; k <= nb; k++) { const t = -len / 2 + k * st; along ? box(t, off + sg * .25, 1, .7, base - 2, top - .6, pil) : box(off + sg * .25, t, .7, 1, base - 2, top - .6, pil); }
        for (let k = 0; k < nb; k++) { const t = -len / 2 + (k + .5) * st; if (!along && sg < 0 && Math.abs(t) < 4) continue; // taç kapının yeri
          [[base + 1.8, 2.3, 1.5], [base + h * .56, Math.min(3.4, h * .3), 1.5]].forEach(([y0, hh, ww], row) => { const P = (d, tt) => along ? W2(tt === undefined ? t : tt, off + sg * d) : W2(off + sg * d, tt === undefined ? t : tt), fr = along ? face(0, sg) : face(sg, 0), bar = '#6e6a60';
            if (row) { const [x1, z1] = P(-.08), [x2, z2] = P(.06); MQ.push([archFill(ww + .6, hh + .5), frame, x1, y0 - .25, z1, 0, 0, fr], [archFill(ww, hh), '#1c252d', x2, y0, z2, 0, 0, fr]); } // üst sıra: sivri kemerli, koyu camlı
            else { if (along) { box(t, off + sg * .06, ww + .5, .2, y0 - .25, y0 + hh + .25, frame); box(t, off + sg * .14, ww, .2, y0, y0 + hh, dk); } else { box(off + sg * .06, t, .2, ww + .5, y0 - .25, y0 + hh + .25, frame); box(off + sg * .14, t, .2, ww, y0, y0 + hh, dk); } }
            for (let g = 1; g <= 3; g++) { const tt = t - ww / 2 + g * ww / 4, yh = row ? hh * (g == 2 ? .93 : .78) : hh; along ? box(tt, off + sg * .3, .05, .05, y0, y0 + yh, bar) : box(off + sg * .3, tt, .05, .05, y0, y0 + yh, bar); } // demir şebeke
            for (let g = 1; g <= (row ? 3 : 4); g++) { const yy = y0 + g * hh * (row ? .6 : 1) / (row ? 3.4 : 5); along ? box(t, off + sg * .3, ww, .05, yy - .025, yy + .025, bar) : box(off + sg * .3, t, .05, ww, yy - .025, yy + .025, bar); } }); } } }
    { const ph = h * .96, fr = face(-1, 0), PP = d => W2(-L / 2 - d, 0), lay = (d, w, hh, c, y) => { const [x, z] = PP(d); MQ.push([archFill(w, hh), c, x, base + (y || 0), z, 0, 0, fr]); }; // taç kapı: kademeli sivri kemerli niş, ahşap çift kanat
      box(-L / 2 - .8, 0, 1.8, 9.4, base - 2, base + ph, m.ys ? '#f4eedf' : '#cfc6b0'); box(-L / 2 - .85, 0, 1.9, 9.9, base + ph, base + ph + .35, '#d8cfbb');
      if (m.ys) { lay(1.5, 6.9, ph * .88, '#55b0e4'); lay(1.56, 6.3, ph * .84, '#f8f0dc'); lay(1.62, 5.3, ph * .78, '#e3d9c0'); lay(1.68, 4.5, ph * .72, '#6cc4f0'); lay(1.74, 3.9, ph * .68, '#cdbf9c'); /* V-30: oyma mermer taç kapı, turkuaz çini kuşak */ } else { lay(1.5, 6.6, ph * .86, '#d9cfb4'); lay(1.42, 5.6, ph * .8, '#c3b795'); lay(1.34, 4.7, ph * .74, '#a99c7a'); lay(1.26, 3.9, ph * .68, '#8d8163'); } // niş kademeleri (koyulaşarak derinlik)
      const dh = Math.min(4.4, ph * .4); box(-L / 2 - 1.75, 0, .12, 3.5, base, base + dh + .5, '#cfc4a8'); box(-L / 2 - 1.86, -.82, .12, 1.56, base, base + dh, '#5d3d22'); box(-L / 2 - 1.86, .82, .12, 1.56, base, base + dh, '#553720'); box(-L / 2 - 1.93, 0, .06, .08, base, base + dh, '#2c1c10');
      for (const sv of [-.82, .82]) for (const yy of [.28, .62]) box(-L / 2 - 1.93, sv, .05, 1.1, base + dh * yy, base + dh * yy + dh * .22, '#6f4a2b'); box(-L / 2 - 1.8, 0, .1, 3.3, base + dh + .55, base + dh + 1.25, '#3f4b3c'); box(-L / 2 - 1.86, 0, .05, 2.8, base + dh + .72, base + dh + 1.08, '#c9a84f'); } }
  if (m.park) { const [u0, u1, v0, v1] = m.park, uc = (u0 + u1) / 2, vc = (v0 + v1) / 2, pl = u1 - u0, pw = Math.abs(v1 - v0), yb = base + .16, PW = m.parkT ? (a, c) => W2(c, a) : W2, rp = m.parkT ? ry + Math.PI / 2 : ry; // Havuzlu Park: uzun fıskiyeli havuz, taş yollar, çiçek tarhları, banklar, lambalar
    const pb = (u, v, l, w, y0, y1, c) => { const [px, pz] = PW(u, v); MQ.push([BX(l, y1 - y0, w), c, px, yb + (y0 + y1) / 2, pz, 0, 0, rp]); };
    pb(uc, vc, pl, pw, -6, 0, '#b9b2a4'); pb(uc, vc, pl * .7 + .8, 5.8, 0, .45, '#77726a'); pb(uc, vc, pl * .7, 5, .3, .47, '#3b565c'); /* v158: koyu taş havuz, donuk su */
    { const [px, pz] = PW(uc, vc); MQ.push([CY(1.7, 1.9, .7, 8), '#8a857c', px, yb + .7, pz], [CY(1.45, 1.45, .1, 8), '#3b565c', px, yb + 1.06, pz], [CY(.22, .3, 1.5, 8), '#9a958c', px, yb + 1.7, pz], [CY(.85, .35, .22, 8), '#9a958c', px, yb + 2.5, pz]); } /* v158: fıskiye külahları yerine sekizgen taş çeşme */
    for (const sv of [-1, 1]) { for (let k = 0; k < 4; k++) { const u = u0 + (k + .5) * pl / 4, v = vc + sv * (pw / 2 - 3.2); pb(u, v, pl / 4 - 3, 3, 0, .25, '#6b4a2f'); pb(u, v, pl / 4 - 3.4, 2.6, .25, .42, '#3f7d34'); pb(u, v, pl / 4 - 3.2, .6, .42, .95, '#2f6b34'); } /* v158: renkli bloklar yerine alçak çit */
      for (let k = 0; k < 3; k++) { const u = u0 + (k + 1) * pl / 4, v = vc + sv * 4.6; pb(u, v, 1.8, .45, .42, .5, '#8a6a45'); pb(u, v + sv * .2, 1.8, .06, .5, .95, '#8a6a45'); pb(u - .75, v, .08, .4, 0, .42, '#3c3f43'); pb(u + .75, v, .08, .4, 0, .42, '#3c3f43'); }
      for (let k = 0; k < 3; k++) { const [px, pz] = PW(u0 + (k + .5) * pl / 3, vc + sv * 7.2); MQ.push([CY(.06, .09, 4, 6), '#2f3336', px, yb + 2, pz], [SP(.24), '#f6edc8', px, yb + 4.15, pz]); } } }
  if (m.pad) { const yb = base + .13, tree = (u, v, s) => { const [px, pz] = W2(u, v); MQ.push([BX(1.6, .05, 1.6), '#3a3d40', px, yb + .03, pz, 0, 0, ry], [CY(.2 * s, .3 * s, 4.6 * s, 7), '#7a6a55', px, yb + 2.3 * s, pz], [SP(2.6 * s), '#4f8f3c', px, yb + 6.2 * s, pz], [SP(2 * s), '#5c9c45', px + 1.3 * s, yb + 5.2 * s, pz + .8 * s], [SP(1.9 * s), '#437f35', px - 1.2 * s, yb + 5.4 * s, pz - .9 * s]); };
    const bench = (u, v, rot) => { const [px, pz] = W2(u, v); MQ.push([BX(1.8, .08, .5), '#8a5d34', px, yb + .46, pz, 0, 0, ry + rot], [BX(1.8, .45, .07), '#8a5d34', px - Math.sin(ry + rot) * .0, yb + .8, pz, 0, 0, ry + rot], [BX(1.6, .44, .4), '#3c3f42', px, yb + .22, pz, 0, 0, ry + rot]); };
    const lamp = (u, v) => { const [px, pz] = W2(u, v); MQ.push([CY(.07, .1, 4.2, 6), '#2f3336', px, yb + 2.1, pz], [BX(.5, .12, .5), '#2f3336', px, yb + 4.25, pz], [SP(.26), '#f6edc8', px, yb + 4.5, pz]); };
    const kiosk = (u, v, c) => { const [px, pz] = W2(u, v); MQ.push([BX(2.4, 2.3, 2), '#e8e2d2', px, yb + 1.15, pz, 0, 0, ry], [BX(3.2, .14, 2.8), c, px, yb + 2.42, pz, 0, 0, ry], [BX(2.42, .9, .06), '#2a2f33', ...(q => [q[0], yb + 1.5, q[1]])(W2(u, v + 1.02)), 0, 0, ry], [BX(2.5, .1, .5), '#b9b2a2', ...(q => [q[0], yb + 1, q[1]])(W2(u, v + 1.2)), 0, 0, ry]); };
    // kuzey duvarı önü (duvar ile Kutucular Boğazı arası 8 m): çınarlar, banklar, lambalar; taç kapı önü açık
    for (const v of [-30, -21, -8.5, 8.5, 23, 31]) tree(-L / 2 - 3.6, v, .9 + (Math.abs(v) % 3) * .06);
    for (const v of [-25.5, -15, 15, 27]) bench(-L / 2 - 1.6, v, Math.PI / 2);
    for (const v of [-34, -12, 12, 34]) lamp(-L / 2 - 4.6, v);
    // batı ve doğu kenarı: lambalar, banklar; doğuda (parka bakan) iki büfe
    for (const sv of [1, -1]) { for (const u of [-18, 0, 18]) lamp(u, sv * (Wd / 2 + 4.4)); for (const u of [-9, 9]) bench(u, sv * (Wd / 2 + 1.5), sv > 0 ? Math.PI : 0); for (const u of [-24, 24]) tree(u, sv * (Wd / 2 + 3.4), .85); }
    kiosk(-L / 2 - 4, -Wd / 2 - 9, '#b3261e'); kiosk(L / 2 - 6, -Wd / 2 - 9.5, '#2f6d46'); }
  polys.push([W2(-L / 2, -Wd / 2), W2(L / 2, -Wd / 2), W2(L / 2, Wd / 2), W2(-L / 2, Wd / 2)]);
  if (m.buttress) for (const sv of [1, -1]) for (const su of [-.33, .33]) box(su * L, sv * (Wd / 2 + 3), 7, 6, base - 2, top + 6);
  if (m.grid) { const [nu, nv] = m.grid, R = m.gridD / 2; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u = -L / 2 + (i + .5) * L / nu, v = -Wd / 2 + (j + .5) * Wd / nv;
      if (m.lantern && m.lantern[0] == i && m.lantern[1] == j) { const [px, pz] = W2(u, v), y = top + .3; // U1: iç şadırvanın üstündeki açık kubbe: camlı fener
        MQ.push([CY(R * 1.04, R * 1.08, 1.4, 20), m.drumC || stone, px, top + .7, pz], [CY(R * .5, R * .98, R * .55, 12), '#8fb3bf', px, y + 1.1 + R * .275, pz], [CY(R * .52, R * .52, .12, 12), '#5d6268', px, y + 1.1 + R * .55, pz], [CO(R * .52, R * .35, 12), '#a9c6cf', px, y + 1.16 + R * .55 + R * .175, pz], [CY(.05, .05, 1), gold, px, y + 1.2 + R * .9 + .5, pz]);
        for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; MQ.push([BX(.08, R * .62, .08), '#5d6268', px + Math.cos(a) * R * .75, y + 1.1 + R * .275, pz + Math.sin(a) * R * .75, 0, 0, -a]); } continue; }
      dome(u, v, R, top, lead, 1.4, 8); }
    box(0, 0, L - .6, Wd - .6, top + .2, top + .32, m.ys ? '#d6cfbd' : '#7d8388'); } // U2: kubbe arası çatı kurşun grisi
  else { const R = m.D / 2, drum = Math.max(R * .25, m.H - h - R);
    if (m.semi >= 2) { const sy = top + Math.max(0, drum * .25); for (const s of [1, -1]) { semiD(s * R * .98, 0, R, sy, s, 0); if (m.exedra) for (const sv of [1, -1]) semiD(s * R * 1.5, sv * R * .55, R * .42, top, s, sv * .5); } }
    if (m.semi >= 4) for (const s of [1, -1]) semiD(0, s * R * .98, R, top + Math.max(0, drum * .25), 0, s);
    if (m.cornerSemi) for (const [su, sv] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) semiD(su * R * .72, sv * R * .72, R * .45, top, su, sv);
    if (m.side) for (const sv of [1, -1]) for (const su of [-.25, .25]) dome(su * L, sv * (R + 6), 5, top - 3, lead, 1.2, 6);
    dome(0, 0, R, top, lead, drum, m.buttress ? 40 : 24);
    const nt = m.turrets || 0; for (let k = 0; k < nt; k++) { const a = nt == 4 ? Math.PI / 4 + k * Math.PI / 2 : k * Math.PI / 4, rr = R * (nt == 4 ? 1.25 : 1.12), u = Math.cos(a) * rr, v = Math.sin(a) * rr, th = m.tallTurrets ? drum + 8 : drum * .8 + 2, [px, pz] = W2(u, v);
      MQ.push([CY(1.5, 1.8, th, 8), stone, px, top + th / 2, pz], [CO(1.7, 3, 8), lead, px, top + th + 1.5, pz], [CY(.04, .04, 1.2), gold, px, top + th + 3.4, pz]); }
    for (const [su, sv] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (m.semi >= 4) dome(su * (L / 2 - L * .12), sv * (Wd / 2 - Wd * .12), Math.min(L, Wd) * .1, top, lead, 1.2, 0); }
  // avlu: revaklı, kubbeli, ortada şadırvan
  if (m.court) { const [CL, CW] = m.court, u0 = -L / 2 - CL, u1 = -L / 2, uc = (u0 + u1) / 2, wt = 2.2, wh = 9;
    box(u0 + wt / 2, 0, wt, CW, base - 1, base + wh); box(uc, CW / 2 - wt / 2, CL, wt, base - 1, base + wh); box(uc, -CW / 2 + wt / 2, CL, wt, base - 1, base + wh);
    polys.push([W2(u0, -CW / 2), W2(u1, -CW / 2), W2(u1, -CW / 2 + wt), W2(u0, -CW / 2 + wt)], [W2(u0, CW / 2 - wt), W2(u1, CW / 2 - wt), W2(u1, CW / 2), W2(u0, CW / 2)], [W2(u0, -CW / 2), W2(u0 + wt, -CW / 2), W2(u0 + wt, CW / 2), W2(u0, CW / 2)]);
    const per = 2 * (CL + CW), n = m.pdomes || 0, rr = Math.min(3.2, per / Math.max(1, n) / 2.3);
    for (let k = 0; k < n; k++) { let d = (k + .5) / n * per, u, v; const inset = wt + rr + .6;
      if (d < CW) { u = u0 + inset; v = -CW / 2 + d; } else if ((d -= CW) < CL) { u = u0 + d; v = CW / 2 - inset; } else if ((d -= CL) < CW) { u = u1 - inset; v = CW / 2 - d; } else { d -= CW; u = u1 - d; v = -CW / 2 + inset; }
      if (Math.abs(v) > CW / 2 - wt || u < u0 + wt || u > u1) continue; box(u, v, rr * 2, rr * 2, base, base + wh - 1.4, '#ece6d8'); dome(u, v, rr, base + wh - 1.4, lead, .5, 0); }
    const [fx, fz] = W2(uc, 0); MQ.push([CY(3.4, 3.6, 2.4, 12), '#e8e2d4', fx, base + 1.2, fz], [CY(4.6, 4.6, .3, 12), '#cfc7b6', fx, base + 4.2, fz], [CO(4.8, 2.6, 12), lead, fx, base + 5.6, fz]);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; MQ.push([CY(.18, .2, 3, 6), '#e8e2d4', fx + Math.cos(a) * 4.2, base + 2.6, fz + Math.sin(a) * 4.2]); } }
  // minareler: [u çarpanı (salon yarı boyu), v çarpanı, yükseklik, şerefe]
  for (const [la, lo, mh, lv] of m.minsLL || []) minarets.push([MX(lo) - ax, MZ(la) - az, mh / (34 + 9 * lv), lv, 1]);
  for (const [su, sv, mh, lv] of m.mins) { const u = Math.abs(su) <= 1.05 ? su * (L / 2 + 2.5) : -L / 2 - (m.court ? m.court[0] : 10) - 2.5, v = sv * (Math.abs(su) <= 1.05 ? Wd / 2 + 2.5 : (m.court ? m.court[1] : Wd) / 2 + 2.5), [px, pz] = W2(u, v); minarets.push([px, pz, mh / (34 + 9 * lv), lv, 1]); if (m.ys) MQ.push([CY(.95, .95, .9, 12), '#55b0e4', px, base + mh * .5, pz]); /* V-30: minarede turkuaz kuşak */ }
}
// Gerçek fotoğraflardan cephe rengi (data/renk_bursa.json: [enlem, boylam, r, g, b]); 45 m içindeki sıradan binalar en yakın fotoğrafın yapı tonunu alır
const FOTOC = {}; fetch('data/renk_bursa.json?v=1').then(r => r.json()).then(j => { for (const f of j) { const x = MX(f[1]), z = MZ(f[0]), k = Math.floor(x / 64) + '_' + Math.floor(z / 64); (FOTOC[k] = FOTOC[k] || []).push([x, z, f[2], f[3], f[4]]); } }).catch(() => {});
// Gerçek fotoğraftan cephe dokusu (data/cephe_bursa.json: [enlem, boylam, dosya, genişlik m, yükseklik m, başlık, yazar, lisans]); fotoğraf noktasına en yakın bina duvarına giydirilir
let CEPHE = [], YAYA = []; const CEPHEP = fetch('overrides/bursa.json?v=2').then(r => r.json()).then(j => { YAYA = (j.y || []).concat([{p: [[40.182083, 29.070726], [40.181767, 29.070971]], n: 'Irgandı Köprüsü'}]); /* V-21 */ CEPHE = j.b.map(f => ({x: MX(f.lon), z: MZ(f.lat), px: MX(f.lon), pz: MZ(f.lat), yaw: f.yaw, dx: Math.sin(f.yaw * Math.PI / 180), dz: -Math.cos(f.yaw * Math.PI / 180), kk: Math.cos(f.lat * Math.PI / 180), o: f})); }).catch(() => {}), cepheMats = {};
const cepheMat = f => cepheMats[f] || (cepheMats[f] = (() => { const t = new THREE.TextureLoader().load('tex/cephe/' + f); t.wrapS = THREE.RepeatWrapping; t.anisotropy = MAXANI; return new THREE.MeshLambertMaterial({map: t, side: THREE.DoubleSide, emissive: new THREE.Color(.3, .3, .3), emissiveMap: t}); })());
function fotoCol(x, z) { let best = null, bd = 45; const cx = Math.floor(x / 64), cz = Math.floor(z / 64);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = FOTOC[(cx + i) + '_' + (cz + j)]; if (a) for (const f of a) { const d = Math.hypot(f[0] - x, f[1] - z); if (d < bd) { bd = d; best = f; } } }
  if (!best) return null; const c = new THREE.Color(best[2] / 255, best[3] / 255, best[4] / 255), h = {}; c.getHSL(h); return c.setHSL(h.h, Math.min(h.s, .45), Math.min(.86, Math.max(.6, h.l + .12))); }
function* buildTileG(key, T) { // üreteç: iş karelere bölünür (btOver() süre dolunca yield), karo ancak bitince sahneye eklenir
  const [ox, oy] = T.o, ax = MX(ox / 1e6), az = MZ(oy / 1e6);
  const grp = new THREE.Group(); grp.userData.ax = ax; grp.userData.az = az; grp.position.set(ax - OX, 0, az - OZ);
  const tile = {grp, segs: [], blds: [], keysS: [], keysB: [], keysJ: [], roads: [], mosq: []}; btTile = tile;
  const nB = (T.b || []).length, urban = nB > 40; curAx = ax; curAz = az;
  // yollar
  const geo = [[], [], [], []].map(() => ({p: [], u: [], i: []})), walk = {p: [], u: [], i: []}, kerb = {p: [], u: [], i: []}, med = {p: [], u: [], i: []}, medG = {p: [], u: [], i: []}, trees = [], walkJobs = [], CEPP = [];
  const nodeCount = new Map(), roadsPts = [], bridgeP = [], deckL = [], RZ = T.rz || null, roadsH = [], cuts = [], geoP = [[], [], [], []].map(() => ({p: [], u: [], i: []}));
  const ST = {wall: {p: [], u: [], i: []}, deck: {p: [], u: [], i: []}, tun: {p: [], u: [], i: []}, lit: {p: [], u: [], i: []}, fill: {p: [], u: [], i: []}, fas: {p: [], u: [], i: []}, drip: {p: [], u: [], i: []}, rail: {p: [], u: [], i: []}, kerbp: {p: [], u: [], i: []}}; // yükseltilmiş / alçaltılmış yolların yapıları
  const roadW = r => { if (r.wo) return r.wo; let w = WID[r[0]] || 6; if (r[2] >= 3) w = Math.max(w, r[2] * 3.4); if (r[2] >= 2 && r[3]) w = Math.max(w, r[2] * 3.5 + 1); return w; };
  // profilli yol parçaları ızgarası: yan yana giden (aynı yükseklikteki) yolların arasına duvar değil dolgu konur; kavşakta duvar yolu kesmez
  const PG = new Map(), pgAdd = (id, pts, bh, hw) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], sg = [id, a[0], a[1], b[0], b[1], bh[i - 1], bh[i], hw];
    for (let gx = Math.floor(Math.min(a[0], b[0]) / 24); gx <= Math.floor(Math.max(a[0], b[0]) / 24); gx++) for (let gz = Math.floor(Math.min(a[1], b[1]) / 24); gz <= Math.floor(Math.max(a[1], b[1]) / 24); gz++) { const k = gx * 100003 + gz; let l = PG.get(k); if (!l) PG.set(k, l = []); l.push(sg); } } };
  const pgNear = (id, x, z, y, ox_, oz_, dx_, dz_) => { const cx = Math.floor(x / 24), cz = Math.floor(z / 24), dl = Math.hypot(dx_, dz_) || 1; let best = null, bg = 8;
    for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gz = cz - 1; gz <= cz + 1; gz++) { const l = PG.get(gx * 100003 + gz); if (l) for (const sg of l) { if (sg[0] == id) continue;
      const ex = sg[3] - sg[1], ez = sg[4] - sg[2], l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - sg[1]) * ex + (z - sg[2]) * ez) / l2)), fx = sg[1] + ex * t, fz = sg[2] + ez * t, d = Math.hypot(fx - x, fz - z), g = d - sg[7];
      if (g >= bg || Math.abs(sg[5] + (sg[6] - sg[5]) * t - y) > 1.3) continue;
      if (g > 0 && (Math.abs(ex * dx_ + ez * dz_) / Math.sqrt(l2) / dl < 0.6 || ((fx - x) * ox_ + (fz - z) * oz_) / d < 0.3)) continue; // dışarıda, koşut ve dış yanda olmalı
      bg = g; best = [g, sg, fx, fz, t, d]; } }
    return best; };
  if (!T._y && YAYA.length) { T._y = 1; T.r = T.r || []; const la1 = oy / 1e6, lo0 = ox / 1e6, kk = 360 / 16384, la0 = la1 - kk * Math.cos(la1 * Math.PI / 180); // N2: karo verisinde olmayan yaya sokakları (OSM) yol olarak eklenir: sınıf 9 (taş döşeli, 4,2 m)
    for (const y of YAYA) { const f = y.p[0]; if (f[1] < lo0 || f[1] >= lo0 + kk || f[0] > la1 || f[0] <= la0) continue; T.n = T.n || []; let ni = -1; { const nm = y.n || 'Yaya yolu'; ni = T.n.indexOf(nm); if (ni < 0) ni = T.n.push(nm) - 1; } if (0) { ni = T.n.indexOf(y.n); if (ni < 0) ni = T.n.push(y.n) - 1; } const r = [9, ni, 1, 0, 0]; let qx = 0, qy = 0;
      for (const q of y.p) { const X = Math.round((q[1] * 1e6 - ox) / 5), Y = Math.round((oy - q[0] * 1e6) / 5); r.push(X - qx, Y - qy); qx = X; qy = Y; } r.yaya = 1; T.r.push(r); } }
  const EC = 16, EG = new Map(), BP = [], BT = [];
    if (QA.nodar != '1') for (const b of T.b || []) { if ((b[0] & 15) == 12) continue; const q = decode(b, 1, ox, oy).map(p => [p[0] - ax, p[1] - az]); if (q.length < 3) continue; BP.push(q); BT.push(b[0] & 15);
    for (let i = 0; i < q.length; i++) { const A = q[i], B = q[(i + 1) % q.length], e = [A[0], A[1], B[0], B[1], BP.length - 1]; for (let cx = Math.floor(Math.min(A[0], B[0]) / EC); cx <= Math.floor(Math.max(A[0], B[0]) / EC); cx++) for (let cz = Math.floor(Math.min(A[1], B[1]) / EC); cz <= Math.floor(Math.max(A[1], B[1]) / EC); cz++) { const k = cx * 4096 + cz; let l = EG.get(k); if (!l) EG.set(k, l = []); l.push(e); } } }
  /* R1d: ekseni cepheye yapışık yol noktası boş tarafa kayar (yalnız konuma bağlı: ortak kavşak düğümü her yolda aynı kayar; karo kenarında sıfıra iner) */
  const nlB = [MX(28.93) - ax, MX(29.022) - ax, Math.min(MZ(40.245), MZ(40.195)) - az, Math.max(MZ(40.245), MZ(40.195)) - az], nlOn = QA.nonil != '1' && nlB[1] > -300 && nlB[0] < 3000 && nlB[3] > -300 && nlB[2] < 3000, nlC = (x, z) => nlOn && x > nlB[0] && x < nlB[1] && z > nlB[2] && z < nlB[3], NLW = []; // V-23: Nilüfer ana arter kuşağı (eski merkezin batısı): geniş yol, bariyer, çift kollu direk, çiçekli kenar, mağaza kutuları
  const fsB = [MX(28.960) - ax, MX(28.995) - ax, Math.min(MZ(40.2240), MZ(40.2150)) - az, Math.max(MZ(40.2240), MZ(40.2150)) - az], fsIn = (x, z) => nlOn && x > fsB[0] && x < fsB[1] && z > fsB[2] && z < fsB[3], fsNm = r => /Fatih Sultan Mehmet/.test(r[1] >= 0 ? T.n[r[1]] : ''); let FSP = null; const fsD = (x, z) => { if (!FSP) { FSP = []; roadsPts.forEach((q, ri) => { if (q && q.length > 1 && fsNm(T.r[ri])) for (const p of densify(q, 10)) if (fsIn(p[0], p[1])) FSP.push(p); }); } let b = 1e9; for (const p of FSP) { const d = Math.abs(p[0] - x) + Math.abs(p[1] - z); if (d < b) b = d; } return b; }; // V-24 FSM Bulvarı: kule + podyum, ağaçlı refüj, yaya üst geçidi, AVM, durak
  const atB = [MX(29.0585) - ax, MX(29.0665) - ax, Math.min(MZ(40.1850), MZ(40.1826)) - az, Math.max(MZ(40.1850), MZ(40.1826)) - az], atOn = QA.noata != '1' && atB[1] > -200 && atB[0] < 3000 && atB[3] > -200 && atB[2] < 3000, atIn = (x, z) => atOn && x > atB[0] && x < atB[1] && z > atB[2] && z < atB[3]; let ATP = null; const atD = (x, z) => { if (!ATP) { ATP = []; roadsPts.forEach((q, ri) => { const r = T.r[ri]; if (q && q.length > 1 && /Atatürk Cad/.test(r[1] >= 0 ? T.n[r[1]] : '')) for (const p of densify(q, 6)) ATP.push(p); }); } let b = 1e9, bp = null; for (const p of ATP) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < b) { b = d; bp = p; } } return [b, bp]; }; // V-25 Ulu Cami / Atatürk Cd: kemerli taş çarşı sırası, taş kaplı erken cumhuriyet yapıları
  const pzB = [MX(29.0587) - ax, MX(29.0607) - ax, Math.min(MZ(40.1851), MZ(40.1837)) - az, Math.max(MZ(40.1851), MZ(40.1837)) - az], pzIn = (x, z) => atOn && x > pzB[0] && x < pzB[1] && z > pzB[2] && z < pzB[3]; // V-25b Cemal Nadir / Ulu Cami meydanı
  const bzB = [MX(29.0612) - ax, MX(29.0650) - ax, Math.min(MZ(40.1857), MZ(40.1837)) - az, Math.max(MZ(40.1857), MZ(40.1837)) - az], bzIn = (x, z) => atOn && QA.nobz != '1' && x > bzB[0] && x < bzB[1] && z > bzB[2] && z < bzB[3]; // V-26 Koza Han / Kapalıçarşı çarşı bölgesi
  const ckB = [MX(29.028) - ax, MX(29.0455) - ax, Math.min(MZ(40.1998), MZ(40.1930)) - az, Math.max(MZ(40.1998), MZ(40.1930)) - az], ckC = (x, z) => QA.nocek != '1' && x > ckB[0] && x < ckB[1] && z > ckB[2] && z < ckB[3]; // V-22: Çekirge Caddesi kuşağı (Kültürpark → Çekirge): yeşil, villa dokusu
  const stC = (x, z) => Math.hypot(x + ax - MX(29.06963), z + az - MZ(40.18099)) < 390 && Math.hypot(x + ax - MX(29.0745), z + az - MZ(40.1819)) > 320; // V-21c: Setbaşı Köprüsü çevresi (~300 m), Yeşil eski mahallesi hariç
  const KAY = {n: 0, top: 0}, NOK = new Set(), kTX = key.split('_').map(Number), kX1 = (((kTX[0] + 1) / 16384) - 0.5) * TWOPI_RE - ax, kZ1 = (((kTX[1] + 1) / 16384) - 0.5) * TWOPI_RE - az;
  const acik = (x, z, R) => { let m = R, q = null; const seen = new Set(); for (let cx = Math.floor((x - R) / EC); cx <= Math.floor((x + R) / EC); cx++) for (let cz = Math.floor((z - R) / EC); cz <= Math.floor((z + R) / EC); cz++) { const l = EG.get(cx * 4096 + cz); if (!l) continue;
    for (const e of l) { const ex = e[2] - e[0], ez = e[3] - e[1], t = Math.max(0, Math.min(1, ((x - e[0]) * ex + (z - e[1]) * ez) / (ex * ex + ez * ez || 1))), fx = e[0] + ex * t, fz = e[1] + ez * t, d = Math.hypot(x - fx, z - fz); if (d < R) seen.add(e[4]); if (d < m) { m = d; q = [fx, fz]; } } }
    for (const bi of seen) if (pip(BP[bi], x, z)) return [-1, null]; return [m, q]; };
  const kay = p => { const T0 = 4.2; if (!EG.size || NOK.has(Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2))) return p; const kf = Math.max(0, Math.min(1, (Math.min(p[0], kX1 - p[0], p[1], kZ1 - p[1]) - 2) / 8)); if (!kf) return p;
    const [d, q] = acik(p[0], p[1], T0); if (d < .05 || !q) return p; const ux = (p[0] - q[0]) / d, uz = (p[1] - q[1]) / d;
    for (let push = Math.min(T0 - d, 4) * kf, it = 0; it < 3 && push > .2; it++, push /= 2) { const nx = p[0] + ux * push, nz = p[1] + uz * push, c = acik(nx, nz, T0)[0]; if (c >= d + push * .6) { KAY.n++; KAY.top += push; return [nx, nz]; } } return p; };
  if (EG.size) (T.r || []).forEach((r, ri) => { if (!(r[0] > 8 || (r[4] & 3) || r.yaya || (RZ && RZ[ri]))) return; for (const p of decode(r, 5, ox, oy)) NOK.add(Math.round((p[0] - ax) * 2) + ',' + Math.round((p[1] - az) * 2)); });
  { const TR = T.r || []; for (let ri = 0; ri < TR.length; ri++) { const r = TR[ri]; if (r.wn) { delete r.wo; delete r.swo; delete r.wn; }
    let raw = decode(r, 5, ox, oy).map(p => [p[0] - ax, p[1] - az]); const nearW = (q, la, lo) => Math.hypot(q[0] + ax - MX(lo), q[1] + az - MZ(la)) < 14, vy = raw.length > 1 && nearW(raw[0], 40.18858, 29.05999) && nearW(raw[raw.length - 1], 40.18738, 29.05889);
    if (raw.length > 1) { const E0 = raw[0], E1 = raw[raw.length - 1]; /* V-4: viyadük koridoru — üç taşıt yolu 5–8 m arayla gider; her biri kendi genişliğinde (2 şerit) çizilir, hemzemin cadde rampa sayılmaz */ if (vy) { r.wo = 4.6; r.vk = 1; } else if (nearW(E0, 40.18868, 29.06036) && nearW(E1, 40.18858, 29.05999)) { r.wo = 4.6; r.vk = 1; } if (r.vk) { T.n = T.n || []; let ni = T.n.indexOf('Çatalfırın Viyadüğü'); if (ni < 0) ni = T.n.push('Çatalfırın Viyadüğü') - 1; r[1] = ni; } else if (nearW(E0, 40.18868, 29.06036) && nearW(E1, 40.18849, 29.05782)) { r.wo = 7; r.zem = 1; r.cep = 1; } else if (nearW(E0, 40.18807, 29.05878) && nearW(E1, 40.18849, 29.06071)) { r.wo = 7.5; r.zem = 1; } }
    if (vy) for (let it = 0; it < 2; it++) { const o = [raw[0]]; for (let i = 0; i < raw.length - 1; i++) { const a = raw[i], b = raw[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(raw[raw.length - 1]); raw = o; } // R2: viyadük kıvrımı yumuşatılır
    let pts = densify(raw, vy ? 4 : 12); if (r.wo || r.zem || r.vk) { for (const p of pts) NOK.add(Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2)); } else if (EG.size && r[0] <= 8) pts = pts.map(kay);
    roadsPts.push(pts);
    for (const p of pts) { const k = Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2); nodeCount.set(k, (nodeCount.get(k) || 0) + 1); }
    const z = RZ && RZ[ri]; let bh = null;
    if (z) { let d = 0; bh = pts.map((q, i) => { if (i) d += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]); return (z[0] & 1 ? 0 : hl(q[0], q[1])) + prof(z, d); }); { const P0 = pts[0], P1 = pts[pts.length - 1], near = (q, la, lo) => Math.hypot(q[0] + ax - MX(lo), q[1] + az - MZ(la)) < 14; // R2: Çatalfırın viyadüğü (Veled-i Saray Camii çevresindeki kıvrım): iki uçta rampa, ortada 6,5 m tabliye
        if (vy) { let D = 0; bh = bh.map((y, i) => { if (i) D += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const g = hl(pts[i][0], pts[i][1]), c = Math.min(6.8, Math.max(5.7, y - g)), t = Math.min(1, D / 62); return g + 2.2 + (c - 2.2) * t * t * (3 - 2 * t); }); z[0] = 1; r.vy = 1; } else if (!r.zem && !(r[4] & 2) && pts.some(q => Math.hypot(q[0] + ax - VYX, q[1] + az - VYZ) < 190) && Math.max(...bh.map((y, i) => y - hl(pts[i][0], pts[i][1]))) > 2) r.vyn = 1; } // V-1b: viyadüğün rampaları da ayaklı döşeme (2,5 m üstü)
      if (!r.vy && !(z[0] & 1)) { // R3: Çatalfırın viyadüğü doğu yaklaşımı — kavşak ve yan sokaklar zeminde; yalnız son 33 m rampa (1,6 → tabliye), ayrılan yollar 28 m'de zemine iner
        const dJ = (q, la, lo) => Math.hypot(q[0] + ax - MX(lo), q[1] + az - MZ(la)), e0 = pts[0], e1 = pts[pts.length - 1], J1 = [40.18875, 29.06066], J2 = [40.18867, 29.06036], JB = [40.18858, 29.05999];
        const s2 = dJ(e0, ...J2) < 8, t2 = dJ(e1, ...J2) < 8, sB = dJ(e0, ...JB) < 8, tB = dJ(e1, ...JB) < 8;
        if (s2 || t2 || dJ(e0, ...J1) < 22 || dJ(e1, ...J1) < 22 || pts.every(q => dJ(q, ...J1) < 150)) { const D = [0]; for (let i = 1; i < pts.length; i++) D.push(D[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const tot = D[D.length - 1] || 1, n1 = pts.length - 1;
          const hB = (s2 && tB) || (t2 && sB) ? 2.2 : 0, sm = t => t * t * (3 - 2 * t);
          const rel = i => hB * sm(s2 ? D[i] / tot : 1 - D[i] / tot); /* V-4: çatal (J2) zeminde; rampa 33 m'de 2,2 m, tabliye 62 m'de tam yüksekliğe çıkar */
          if (hB) bh = pts.map((q, i) => hl(q[0], q[1]) + rel(i)); else { bh = null; RZ[ri] = null; } } }
      if (r.zem && bh) { bh = null; RZ[ri] = null; }
      if (bh) pgAdd(ri, pts, bh, roadW(r) / 2 + 0.3); }
    { const cv = pts.map(q => gkd(q[0] + ax, q[1] + az)); if (Math.max(...cv) > 3 && (r[0] <= 8 || (r[4] & 1) || /Irgand/.test(r[1] >= 0 ? T.n[r[1]] : ''))) { bh = pts.map((q, i) => hl(q[0], q[1]) + cv[i]); r.gk = 1; if (!z) r.gz = [1]; else z[0] |= 1; if (QA.dbg) console.log('ZEB GOKDERE yol', ri, r[1] >= 0 ? T.n[r[1]] : '', 'oyma', cv.map(v => v.toFixed(1)).join(','), 'kot', bh.map(v => v.toFixed(1)).join(',')); pgAdd(ri, pts, bh, roadW(r) / 2 + 0.3); } } // V-21: Gökdere vadisini geçen yol doğal kotta kalır (köprü)
    roadsH.push(bh); if (QA.nokta) { const [la, lo] = QA.nokta.split(',').map(Number), X = MX(lo) - ax, Z = MZ(la) - az; let dm = 1e9; for (const q of pts) dm = Math.min(dm, Math.hypot(q[0] - X, q[1] - Z)); if (dm < 70) console.log('ZEB YOL', ri, 'sınıf', r[0], 'bayrak', r[4], 'profil', z ? JSON.stringify(z).slice(0, 60) : '-', 'uzaklık', dm | 0, 'uçlar', iMZ(pts[0][1] + az).toFixed(5), iMX(pts[0][0] + ax).toFixed(5), iMZ(pts[pts.length - 1][1] + az).toFixed(5), iMX(pts[pts.length - 1][0] + ax).toFixed(5), bh ? 'h ' + (Math.max(...bh) - hl(pts[0][0], pts[0][1])).toFixed(1) : '', QA.nokta.split(',')[2] ? '\n   ' + pts.filter((q, i) => i % 2 == 0 || i == pts.length - 1).map((q, i) => iMZ(q[1] + az).toFixed(5).slice(3) + ',' + iMX(q[0] + ax).toFixed(5).slice(3) + (bh ? ':' + (bh[pts.indexOf(q)] - hl(q[0], q[1])).toFixed(1) : '')).join(' ') : ''); } } }
  let VYP = null; const vyD = (x, z) => { if (!VYP) { VYP = []; (T.r || []).forEach((r, ri) => { if (r.vk) VYP.push(...roadsPts[ri]); }); } let m = 1e9; for (const q of VYP) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < m) m = d; } return m; }; /* V-4: viyadük ve rampasına uzaklık (ağaç tabliyeyi delmesin) */
  const quad = (G, a, b, c, d, u0, u1) => { const o = G.p.length / 3; G.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]); if (u0 == null) G.u.push(0, 0, 1, 0, 1, 1, 0, 1); else G.u.push(u0, a[1] / 4, u1, b[1] / 4, u1, c[1] / 4, u0, d[1] / 4); G.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  // profilli yolun yapısı: köprü tabliyesi + ayak, dolgu duvarı, korkuluk; zeminin altında istinat duvarı ya da tünel tüpü
  const structure = (r, pts, w, bh, z, id) => { const VY = r.vy || r.vyn, n = pts.length, tun = (r[4] & 2) && (z[0] & 1), brg = ((z[0] & 1) || VY) && !tun, hw = w / 2 + 0.3, E = [], flag = [], cu = [0];
    for (let i = 1; i < n; i++) cu.push(cu[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / 4);
    for (let i = 0; i < n; i++) { const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      let sc = 1; if (i > 0 && i < n - 1) { const d1x = p[0] - a[0], d1z = p[1] - a[1], l1 = Math.hypot(d1x, d1z) || 1; sc = 1 / Math.max(0.5, Math.sqrt((1 + (d1x / l1) * dx + (d1z / l1) * dz) / 2)); }
      const nx = -dz * hw * sc, nz = dx * hw * sc, L = [p[0] + nx, p[1] + nz], R = [p[0] - nx, p[1] - nz];
      E.push([L, R, hl(L[0], L[1]), hl(R[0], R[1]), hl(p[0], p[1]), -dz, dx]); }
    for (let i = 1; i < n; i++) { const A = E[i - 1], B = E[i], ya = bh[i - 1], yb = bh[i], da = ya - A[4], db = yb - B[4], hi = Math.max(da, db), lo = Math.min(da, db);
      // 1 açık köprü (altı boş), 2 dolu (dolgu/rampa), 3 yarma (üstü açık), 4 tünel
      const kind = tun ? 4 : lo < -0.25 ? 3 : VY && hi < .6 ? 0 /* V-6: zemindeki yaklaşımda korkuluk/bordür yok, düz kavşak */ : hi > 0.3 ? (brg && lo > (VY ? 2.5 : 4.2) ? 1 : 2) : brg ? (r.gk ? 0 : 5) : 0; flag.push(kind);
      for (const sd of [0, 1]) { const a = A[sd], b = B[sd], ga = A[2 + sd], gb = B[2 + sd];
        if (kind) { const s = sd ? -1 : 1, pdx = pts[i][0] - pts[i - 1][0], pdz = pts[i][1] - pts[i - 1][1], nb = pgNear(id, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (ya + yb) / 2, (A[5] + B[5]) * s, (A[6] + B[6]) * s, pdx, pdz);
          if (nb && (nb[0] <= 0.05 || kind == 1 || kind == 2 || kind == 5)) { // komşu yolun içinde ya da hemen yanında: duvar yok; aradaki boşluk dolgu
            if (nb[0] > 0.05) { const sg = nb[1], e = q => { const ex = sg[3] - sg[1], ez = sg[4] - sg[2], l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((q[0] - sg[1]) * ex + (q[1] - sg[2]) * ez) / l2)), fx = sg[1] + ex * t, fz = sg[2] + ez * t, d = Math.hypot(fx - q[0], fz - q[1]) || 1, k = Math.min(1, sg[7] / d); return [fx + (q[0] - fx) * k, sg[5] + (sg[6] - sg[5]) * t + 0.1, fz + (q[1] - fz) * k]; };
              quad(ST.fill, [a[0], ya + 0.1, a[1]], [b[0], yb + 0.1, b[1]], e(b), e(a), cu[i - 1], cu[i]); }
            continue; } }
        if (kind == 1 || kind == 2 || kind == 5) { // tabliye alnı + korkuluk
          if (nlOn && r[0] <= 3 | r[0] >= 11 && NLW.length < 2600 && nlC(a[0], a[1])) { const s = sd ? -1 : 1; NLW.push([a[0], a[1], b[0], b[1], ya, yb, ga, gb, kind, (A[5] + B[5]) / 2 * s, (A[6] + B[6]) / 2 * s]); }
          const qv = (G, y0, y1, k) => { const o = G.p.length / 3; G.p.push(a[0], ya + y0, a[1], b[0], yb + y0, b[1], b[0], yb + y1, b[1], a[0], ya + y1, a[1]); G.u.push(cu[i - 1] * k, 0, cu[i] * k, 0, cu[i] * k, 1, cu[i - 1] * k, 1); G.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
          if (VY) { qv(ST.rail, .35, 1.3, 5); qv(ST.kerbp, .05, .35, 2); }
          if (VY && kind == 1) { quad(ST.fas, [a[0], ya - 0.75, a[1]], [b[0], yb - 0.75, b[1]], [b[0], yb + 0.35, b[1]], [a[0], ya + 0.35, a[1]], cu[i - 1], cu[i]); quad(ST.drip, [a[0], ya - 0.9, a[1]], [b[0], yb - 0.9, b[1]], [b[0], yb - 0.75, b[1]], [a[0], ya - 0.75, a[1]], cu[i - 1], cu[i]); } // V-1d: açık beton alın + koyu damlalık
          else quad(VY ? ST.fas : ST.wall, [a[0], ya - (kind == 1 ? 0.9 : 0.1), a[1]], [b[0], yb - (kind == 1 ? 0.9 : 0.1), b[1]], [b[0], yb + (VY ? 0.35 : r.gk ? 0.3 : 0.9), b[1]], [a[0], ya + (VY ? 0.35 : r.gk ? 0.3 : 0.9), a[1]], cu[i - 1], cu[i]);
          if (kind == 2) quad(ST.wall, [a[0], Math.min(ga, ya) - 0.4, a[1]], [b[0], Math.min(gb, yb) - 0.4, b[1]], [b[0], yb - 0.1, b[1]], [a[0], ya - 0.1, a[1]], cu[i - 1], cu[i]); } // dolgu duvarı zemine kadar
        else if (kind == 3) { // istinat duvarı: yoldan zemine + üstte korkuluk; dışında beton şerit (arazi kesiminin kenarını örter)
          quad(ST.wall, [a[0], ya - 0.1, a[1]], [b[0], yb - 0.1, b[1]], [b[0], Math.max(gb, yb) + 0.95, b[1]], [a[0], Math.max(ga, ya) + 0.95, a[1]], cu[i - 1], cu[i]);
          const s = sd ? -1 : 1, ax2 = a[0] + A[5] * 1.5 * s, az2 = a[1] + A[6] * 1.5 * s, bx2 = b[0] + B[5] * 1.5 * s, bz2 = b[1] + B[6] * 1.5 * s;
          quad(ST.wall, [a[0], ga + 0.07, a[1]], [b[0], gb + 0.07, b[1]], [bx2, hl(bx2, bz2) + 0.07, bz2], [ax2, hl(ax2, az2) + 0.07, az2], cu[i - 1], cu[i]); }
        else if (kind == 4) { // tünel duvarı; tüp araziden taşıyorsa (ağız) dıştan da görünür
          quad(ST.tun, [a[0], ya - 0.1, a[1]], [b[0], yb - 0.1, b[1]], [b[0], yb + TUN_H + TUN_S, b[1]], [a[0], ya + TUN_H + TUN_S, a[1]], cu[i - 1], cu[i]);
          if (hi > -(TUN_H + TUN_S - 0.1)) { const s = sd ? -1 : 1, ax2 = a[0] + A[5] * 1.5 * s, az2 = a[1] + A[6] * 1.5 * s, bx2 = b[0] + B[5] * 1.5 * s, bz2 = b[1] + B[6] * 1.5 * s;
            quad(ST.wall, [a[0], Math.max(ga, ya + TUN_H + TUN_S) + 0.07, a[1]], [b[0], Math.max(gb, yb + TUN_H + TUN_S) + 0.07, b[1]], [bx2, hl(bx2, bz2) + 0.07, bz2], [ax2, hl(ax2, az2) + 0.07, az2], cu[i - 1], cu[i]); } } }
      if (kind == 1) quad(ST.deck, [A[0][0], ya - 0.9, A[0][1]], [B[0][0], yb - 0.9, B[0][1]], [B[1][0], yb - 0.9, B[1][1]], [A[1][0], ya - 0.9, A[1][1]]); // tabliye altı
      if (kind == 4) { quad(ST.tun, [A[0][0], ya + TUN_H, A[0][1]], [B[0][0], yb + TUN_H, B[0][1]], [B[1][0], yb + TUN_H, B[1][1]], [A[1][0], ya + TUN_H, A[1][1]]); // tavan + üst döşeme + ışık şeridi
        quad(ST.tun, [A[0][0], ya + TUN_H + TUN_S, A[0][1]], [B[0][0], yb + TUN_H + TUN_S, B[0][1]], [B[1][0], yb + TUN_H + TUN_S, B[1][1]], [A[1][0], ya + TUN_H + TUN_S, A[1][1]]);
        const pa = pts[i - 1], pb = pts[i], k = 0.35 / hw; quad(ST.lit, [pa[0] + (A[0][0] - pa[0]) * k, ya + TUN_H - 0.04, pa[1] + (A[0][1] - pa[1]) * k], [pb[0] + (B[0][0] - pb[0]) * k, yb + TUN_H - 0.04, pb[1] + (B[0][1] - pb[1]) * k], [pb[0] + (B[1][0] - pb[0]) * k, yb + TUN_H - 0.04, pb[1] + (B[1][1] - pb[1]) * k], [pa[0] + (A[1][0] - pa[0]) * k, ya + TUN_H - 0.04, pa[1] + (A[1][1] - pa[1]) * k]); }
      if (kind == 3 || (kind == 4 && hi > -(TUN_H + TUN_S + 0.2))) cuts.push([pts[i - 1], pts[i], w + 1.5]);
      if (r.vy && kind == 1 && i % 7 == 3) deckL.push([A[0][0], A[0][1], Math.atan2(-(pts[i][0] - A[0][0]), pts[i][1] - A[0][1]) + Math.PI / 2, ya, pts[i][0], pts[i][1]]);
      if (kind == 1 && i % (r.vy ? 5 : 3) == 0) bridgeP.push(VY ? [pts[i][0], pts[i][1], B[4], yb, r, pts, i, bh] : [pts[i][0], pts[i][1], B[4], yb, r]); }
    // enine kapamalar: köprü ayağı (dolgunun bittiği yer) ve tünel ağzı alnı
    const cross = (i, kind) => { const A = E[i], y = bh[i]; if (kind == 4) quad(ST.wall, [A[0][0], y + TUN_H, A[0][1]], [A[1][0], y + TUN_H, A[1][1]], [A[1][0], Math.max(A[3], y + TUN_H + TUN_S) + 0.95, A[1][1]], [A[0][0], Math.max(A[2], y + TUN_H + TUN_S) + 0.95, A[0][1]]);
      else if (y - A[4] > 0.5) quad(ST.wall, [A[0][0], Math.min(A[2], y) - 0.4, A[0][1]], [A[1][0], Math.min(A[3], y) - 0.4, A[1][1]], [A[1][0], y - 0.1, A[1][1]], [A[0][0], y - 0.1, A[0][1]]); };
    if (z[0] & 2) cross(0, flag[0]); if (z[0] & 4) cross(n - 1, flag[n - 2]);
    for (let i = 1; i < n - 1; i++) { const a = flag[i - 1], b = flag[i]; if ((a == 1) != (b == 1) && (a == 2 || b == 2)) cross(i, 2); if ((a == 4) != (b == 4)) cross(i, 4); }
    return flag; };
  const roadFn = (r, ri) => {
    const cls = r[0], pts = roadsPts[ri], lanes = r[2], ow = r[3];
    const w = roadW(r);
    const mi = r.wo && !r.wn ? (r.wo < 5.5 ? 3 : 0) : cls == 1 || cls == 2 ? 2 : cls == 9 || cls == 8 || w < 5.5 ? 3 : ow ? 1 : 0;
    const y = 0.16 + (16 - cls) * 0.004, sideW = urban && cls >= 3 && cls <= 8 ? (r.swo != null ? r.swo : 2.6) : 0;
    let bh = roadsH[ri], flag = null; const zp = (RZ && RZ[ri]) || r.gz;
    if (bh) flag = structure(r, pts, w, bh, zp, ri);
    if (r.vy && bh) { let last = -99, nc = 0; /* V-4c: tabliye kıvrımının dış kenarında sarı-siyah viraj levhaları */
      for (let i = 4; i < pts.length - 4 && nc < 5; i++) { const a = pts[i - 4], p = pts[i], b = pts[i + 4], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1, d1x = (p[0] - a[0]) / l1, d1z = (p[1] - a[1]) / l1, d2x = (b[0] - p[0]) / l2, d2z = (b[1] - p[1]) / l2, cr = d1x * d2z - d1z * d2x;
        if (Math.abs(cr) < .28 || i - last < 3) continue; last = i; nc++; const sg = cr > 0 ? -1 : 1, x = p[0] - d1z * sg * (w / 2 + .32), z = p[1] + d1x * sg * (w / 2 + .32);
        if (!chevMat) chevMat = new THREE.MeshLambertMaterial({map: ctex(128, 128, (g, W, H) => { g.fillStyle = '#f2c81e'; g.fillRect(0, 0, W, H); g.strokeStyle = '#151515'; g.lineWidth = 22; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(W * .68, H * .1); g.lineTo(W * .3, H * .5); g.lineTo(W * .68, H * .9); g.stroke(); g.lineWidth = 5; g.strokeRect(2, 2, W - 4, H - 4); }), side: THREE.DoubleSide});
        const m = new THREE.Mesh(signGeo, chevMat); m.scale.set(cr > 0 ? -.75 : .75, .75, 1); m.position.set(x, bh[i] + 1.75, z); m.rotation.y = Math.atan2(-d1x, -d1z); grp.add(m);
        const ps = new THREE.Mesh(new THREE.BoxGeometry(.07, 1.4, .07), dripMat); ps.position.set(x, bh[i] + .7, z); grp.add(ps);
        if (nc == 1) { /* V-7: kıvrımın dış korkuluğunda büyük reklam panosunun arkası: 12 × 6 m çelik kafes çerçeve (pano yüzü dışa bakar, boş) */ const q = pts[Math.min(pts.length - 1, i + 3)], bx = q[0] - d1z * sg * (w / 2 + 1.1), bz = q[1] + d1x * sg * (w / 2 + 1.1), by = bh[Math.min(pts.length - 1, i + 3)], ry = Math.atan2(-d1z, d1x), B = [], c = '#4a4f55', ox2 = -d1z * sg, oz2 = d1x * sg;
          const A = (g, col, u, yy, v, rz) => B.push([g, col, bx + d1x * u + ox2 * v, by + yy, bz + d1z * u + oz2 * v, 0, rz || 0, ry]);
          for (const u of [-5.9, -2, 2, 5.9]) A(BX(.22, 8.6, .22), c, u, 3.3, 0); for (const yy of [1.4, 4.4, 7.4]) A(BX(12, .14, .14), c, 0, yy, 0); for (let k = -3; k < 3; k++) for (const [yy, sgn] of [[2.9, 1], [5.9, -1]]) A(BX(3.6, .09, .09), c, k * 2 + 1, yy, 0, sgn * (k % 2 ? 1 : -1) * .98);
          A(BX(12.2, 6.2, .1), '#d9dcd8', 0, 4.4, .22); A(BX(12.5, .2, .9), c, 0, 1.2, -.45); for (const u of [-5.9, 5.9]) A(BX(.12, 3.4, .12), c, u, 2.3, -.9, 0); grp.add(new THREE.Mesh(proto(B), propMat)); tile.vyC = [q[0] + d1z * sg * 9, q[1] - d1x * sg * 9, q[0], q[1]]; } } }
    else if ((r[4] & 1) && !r.gk) { // (yükseklik eki yoksa) köprü: uçlar arasında doğrusal yükseklik, denizin üstünde
      const e0 = hl(pts[0][0], pts[0][1]), e1 = hl(pts[pts.length - 1][0], pts[pts.length - 1][1]), y0 = e0 < 1 ? Math.max(e0, 12) : e0, y1 = e1 < 1 ? Math.max(e1, 12) : e1;
      let L = 0; const cum = pts.map((q, i) => i ? (L += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1])) : 0);
      bh = cum.map(c => { const t = L ? c / L : 0, h = y0 + (y1 - y0) * t; return Math.max(h, hl(pts[0][0], pts[0][1]) < 1 && t > 0 && t < 1 ? 8 : -1e9); });
      for (let i = 0; i < pts.length; i += 4) { const g = hl(pts[i][0], pts[i][1]); if (bh[i] - g > 4) bridgeP.push([pts[i][0], pts[i][1], g, bh[i]]); }
    }
    ribbon((zp ? geoP : geo)[mi], pts, w, y, w * 1.6, bh);
    if (bh && !zp) { const side = {p: [], u: [], i: []}; ribbon(side, pts, w + 0.6, -0.9, 10, bh); addMesh(grp, side, bridgeMat); }
    if (sideW && !bh) walkJobs.push([ri, pts, w, y, sideW]);
    const name = r[1] >= 0 ? T.n[r[1]] : '';
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const fk = flag ? flag[i - 1] : 0; // s[11]: 1 = burada arazi kesik (yarma / sığ tünel), 2 = tünel (üstü kapalı), 4 = kenarı duvarlı
      const s = [a[0] + ax, a[1] + az, b[0] + ax, b[1] + az, w, name, cls, ow, bh ? bh[i - 1] : null, bh ? bh[i] : null, sideW && !bh ? sideW : 0, (fk == 3 ? 1 : 0) | (fk == 4 ? 2 : 0) | (fk ? 4 : 0)];
      tile.segs.push(s); gadd(segGrid, s[0], s[1], s[2], s[3], s, tile.keysS);
    }
    tile.roads.push({pts: pts.map(p => [p[0] + ax, p[1] + az]), w, cls, ow, name, sw: sideW && !bh ? sideW : 0, ys: bh, yaya: r.yaya ? 1 : 0});
    // kavşak diskleri
    pts.forEach((p, e) => { if (e && e < pts.length - 1) return; const k = Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2); if (nodeCount.get(k) > 1) disc((zp ? geoP : geo)[3], p, w / 2 * 1.02, y + 0.002, bh ? bh[e] : null); });
  };
  const DAR = {n: 0, sw: 0, w: 0, pay: 0, taban: 0};
  if (nB && QA.nodar != '1') { /* R1c: yol + kaldırım, iki cephe arasındaki gerçek boşluğa sığar; cephe altına asfalt çizilmez */
    const TR = T.r || []; for (let ri = 0; ri < TR.length; ri++) { const r = TR[ri], pp = roadsPts[ri]; if (r.wn) { delete r.wo; delete r.swo; delete r.wn; }
      if (!pp || r.wo || r[0] > 8 || (r[4] & 3) || roadsH[ri] || r.yaya || (r[3] && r[0] <= 4)) continue; /* bölünmüş ana cadde gidişleri daraltılmaz: refüj bozulur */ const w0 = roadW(r), sw0 = urban && r[0] >= 3 ? 2.6 : 0, need = w0 / 2 + sw0, R = need + .4; let c = 1e9, dar = 0, cb = -1;
      const D = densify(pp, 3); for (const p of D) { let m = 1e9, ins = 0, mb = -1; const seen = new Set();
        for (let cx = Math.floor((p[0] - R) / EC); cx <= Math.floor((p[0] + R) / EC); cx++) for (let cz = Math.floor((p[1] - R) / EC); cz <= Math.floor((p[1] + R) / EC); cz++) { const l = EG.get(cx * 4096 + cz); if (!l) continue;
          for (const e of l) { const ex = e[2] - e[0], ez = e[3] - e[1], t = Math.max(0, Math.min(1, ((p[0] - e[0]) * ex + (p[1] - e[1]) * ez) / (ex * ex + ez * ez || 1))), d = Math.hypot(p[0] - e[0] - ex * t, p[1] - e[1] - ez * t); if (d < R) { if (d < m) { m = d; mb = e[4]; } seen.add(e[4]); } } }
        if (m < R) { for (const bi of seen) if (pip(BP[bi], p[0], p[1])) { ins = 1; break; } if (!ins) { if (m < c) { c = m; cb = mb; } if (m < 3.15) dar++; } } }
      const h = c - .15; if (h >= need) continue; DAR.n++;
      const fw = r[0] <= 2 ? 9 : r[0] <= 4 && dar < 4 && ![5, 9, 10].includes(BT[cb]) ? 6 : r[2] >= 2 && !r[3] ? 4.6 : 3; /* 3.–4. sınıf: tek köşe (< 12 m) için cadde daralmaz, sürekli dar ise ya da sıkıştıran yapı ibadethane ise daralır */
      if (sw0 && h - w0 / 2 >= 1.2) { r.swo = h - w0 / 2; r.wo = w0; DAR.sw++; }
      else if (sw0 && 2 * (h - 1.2) >= fw) { r.swo = 1.2; r.wo = 2 * (h - 1.2); DAR.w++; }
      else if (r[0] >= 5 && 2 * h >= 2.6) { r.swo = 0; r.wo = Math.min(w0, 2 * h); DAR.pay++; }
      else if (2 * h >= fw) { r.swo = 0; r.wo = Math.min(w0, 2 * h); DAR.w++; }
      else { r.swo = sw0 ? (r[0] >= 5 ? 0 : 1.2) : 0; r.wo = Math.min(w0, r[0] >= 5 ? 2.6 : fw); DAR.taban++; }
      r.wn = 1; } }
  { const TR = T.r || []; for (let ri = 0; ri < TR.length; ri++) { roadFn(TR[ri], ri); if ((ri & 15) == 15 && btOver()) { yield; curAx = ax; curAz = az; } } }
  btFrac = .15;
  // arazi kesimi maskesi (yalnız zeminin altına inen yolu olan karolarda)
  let CM = m => m;
  if (cuts.length) { const tk = key.split('_').map(Number), n14 = 2 ** 14, tw = (((tk[0] + 1) / n14) - 0.5) * TWOPI_RE - ax, th = (((tk[1] + 1) / n14) - 0.5) * TWOPI_RE - az, N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.strokeStyle = '#fff'; g.lineCap = 'butt'; g.lineJoin = 'round';
    for (const [a, b, cw] of cuts) { g.lineWidth = cw * N / tw; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, e = 0.6; g.beginPath(); g.moveTo((a[0] - dx / l * e) * N / tw, (a[1] - dz / l * e) * N / th); g.lineTo((b[0] + dx / l * e) * N / tw, (b[1] + dz / l * e) * N / th); g.stroke(); }
    const im = g.getImageData(0, 0, N, N).data, lum = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) lum[i] = im[i * 4];
    const tex = new THREE.DataTexture(lum, N, N, THREE.LuminanceFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; tile.cutTex = tex;
    CM = m => cutMat(m, tex, 1 / tw, 1 / th); }
  geo.forEach((g, i) => addMesh(grp, g, CM(roadMats[i]))); geoP.forEach((g, i) => addMesh(grp, g, roadMats[i]));
  addMesh(grp, ST.fas, fasMat); addMesh(grp, ST.rail, railMat); addMesh(grp, ST.kerbp, kerbPMat); addMesh(grp, ST.drip, dripMat); addMesh(grp, ST.wall, wallCMat); addMesh(grp, ST.deck, bridgeMat); addMesh(grp, ST.tun, tunMat); addMesh(grp, ST.lit, tunLight); addMesh(grp, ST.fill, fillMat);
  if (btOver()) { yield; curAx = ax; curAz = az; }
  { // kaldırımlar: başka yolun üstüne taşan kısımlar kesilir (kavşaklar)
    const RG = new Map(), C = 12, ck = (x, z) => Math.floor(x / C) + ',' + Math.floor(z / C);
    (T.r || []).forEach((r, ri) => { const p = roadsPts[ri], w = tile.roads[ri].w; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], e = w / 2 + 3;
      for (let gx = Math.floor((Math.min(a[0], b[0]) - e) / C); gx <= Math.floor((Math.max(a[0], b[0]) + e) / C); gx++) for (let gz = Math.floor((Math.min(a[1], b[1]) - e) / C); gz <= Math.floor((Math.max(a[1], b[1]) + e) / C); gz++) { const k = gx + ',' + gz; let L = RG.get(k); if (!L) RG.set(k, L = []); L.push([ri, a, b, w]); } } });
    const onOther = (x, z, ri, m) => { for (const [rj, a, b, w] of RG.get(ck(x, z)) || []) { if (rj == ri) continue; const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)); if (Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < w / 2 + m) return true; } return false; };
    for (const [ri, pts, w, y, sideW] of walkJobs) { if (btOver()) { yield; curAx = ax; curAz = az; } const hw = w / 2, yt = y + 0.17;
      for (const sg of [1, -1]) {
        const ok = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
          for (const o of [hw + 0.2, hw + sideW * .5, hw + sideW]) if (onOther(p[0] - dz * o * sg, p[1] + dx * o * sg, ri, 1.2)) return false; return true; });
        let okA = ok, okC = null, sub = null; /* V-4: park cebi — kaldırımdan 2,3 m içeri çekilmiş bordür, cepte paralel park, arkada dar kaldırım */
        if (T.r[ri].cep) { const D = [0]; for (let i = 1; i < pts.length; i++) D.push(D[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); let i0 = -1, i1 = -1; for (let i = 2, st = -1; i < pts.length - 2 && i1 < 0; i++) { const g = ok[i] && ok[i - 1] && vyD(pts[i][0], pts[i][1]) < 40 && D[i] > 95; if (g && st < 0) st = i; if (st >= 0 && (!g || D[i] - D[st] >= 34)) { if (D[i] - D[st] >= 22) { i0 = st; i1 = g ? i : i - 1; } st = -1; } } if (i1 <= i0) { i0 = 1; i1 = 0; } const m = pts[(i0 + i1) >> 1], a = pts[Math.max(0, ((i0 + i1) >> 1) - 1)], dl = Math.hypot(m[0] - a[0], m[1] - a[1]) || 1, ox_ = -(m[1] - a[1]) / dl * 8 * sg, oz_ = (m[0] - a[0]) / dl * 8 * sg;
          if (i0 > 0 && i1 > i0 && vyD(m[0] + ox_, m[1] + oz_) > vyD(m[0] - ox_, m[1] - oz_) && ok.slice(i0, i1 + 1).every(v => v)) { okA = ok.map((v, i) => v && i <= i0); okC = ok.map((v, i) => v && i >= i1); sub = densify(pts.slice(i0, i1 + 1), 3); for (const q of sub) CEPP.push([q[0] - (q[1] - m[1]) * 0, q[1], sg, hw]); if (QA.dbg) console.log('ZEB CEP', iMZ(m[1] + az).toFixed(5), iMX(m[0] + ax).toFixed(5), (D[i1] - D[i0]).toFixed(0)); } }
        strip(kerb, pts, sg * hw, sg * hw, y - 0.02, yt, 3, okA); strip(kerb, pts, sg * hw, sg * (hw + 0.25), yt, yt, 3, okA); strip(walk, pts, sg * (hw + 0.25), sg * (hw + sideW), yt, yt, 4, okA);
        if (sub) { strip(kerb, pts, sg * hw, sg * hw, y - 0.02, yt, 3, okC); strip(kerb, pts, sg * hw, sg * (hw + 0.25), yt, yt, 3, okC); strip(walk, pts, sg * (hw + 0.25), sg * (hw + sideW), yt, yt, 4, okC);
          const bw = 2.3; strip(geo[3], sub, sg * (hw - .05), sg * (hw + bw), y + .004, y + .004, 8); strip(kerb, sub, sg * (hw + bw), sg * (hw + bw), y - 0.02, yt, 3); strip(kerb, sub, sg * (hw + bw), sg * (hw + bw + 0.25), yt, yt, 3); strip(walk, sub, sg * (hw + bw + 0.25), sg * (hw + bw + 1.75), yt, yt, 4);
          for (const [p, q] of [[sub[0], sub[1]], [sub[sub.length - 1], sub[sub.length - 2]]]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, fx = (q[0] - p[0]) / l, fz = (q[1] - p[1]) / l, e = p == sub[0] ? 1 : -1, nx = -fz * sg * e, nz = fx * sg * e, x0 = p[0] + nx * hw, z0 = p[1] + nz * hw, x1 = p[0] + nx * (hw + bw + 1.75), z1 = p[1] + nz * (hw + bw + 1.75), o = kerb.p.length / 3; kerb.p.push(x0, hl(x0, z0) + y - .02, z0, x1, hl(x1, z1) + y - .02, z1, x1, hl(x1, z1) + yt, z1, x0, hl(x0, z0) + yt, z0); kerb.u.push(0, 0, 1, 0, 1, 1, 0, 1); kerb.i.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); }
          for (let i = 1; i < sub.length - 1; i += 2) { const p = sub[i], q = sub[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, fx = (q[0] - p[0]) / l, fz = (q[1] - p[1]) / l, x = p[0] - fz * sg * (hw + 1.1), z = p[1] + fx * sg * (hw + 1.1), h = hash(x * 3 | 0, z * 3 | 0); if (h < .82) (tile.parkS = tile.parkS || []).push([x + ax, z + az, Math.atan2(fx, -fz), h * .49]); } } } }
  }
  if (btOver()) { yield; curAx = ax; curAz = az; } btFrac = .25;
  { // refüj: karşılıklı tek yönlü yol çiftlerinin arası — yükseltilmiş, çimli, araçla geçilemez
    const R = (T.r || []).map((r, i) => ({i, r, pts: roadsPts[i], w: tile.roads[i].w})).filter(o => o.r[3] && o.r[0] <= 7 && !(o.r[4] & 3) && !roadsH[o.i]);
    const bb = o => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of o.pts) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); } return [a, b, c, d]; };
    R.forEach(o => o.bb = bb(o));
    const foot = (pts, x, z) => { let bd = 1e9, f = null; for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), fx = a[0] + dx * t, fz = a[1] + dz * t, d = Math.hypot(fx - x, fz - z); if (d < bd) { bd = d; f = [fx, fz, d, dx / Math.sqrt(l2), dz / Math.sqrt(l2)]; } } return f; };
    const RB = roadsPts.map((pts, k) => { const o = bb({pts}), m = tile.roads[k].w / 2 + 3; return [o[0] - m, o[1] + m, o[2] - m, o[3] + m]; }); // yol sınır kutuları (hızlı eleme)
    const others = (x, z, A, B) => { for (let k = 0; k < roadsPts.length; k++) { if (k == A || k == B) continue; const q = RB[k]; if (x < q[0] || x > q[1] || z < q[2] || z > q[3]) continue; const f = foot(roadsPts[k], x, z); if (f && f[2] < tile.roads[k].w / 2 + 3) return true; } return false; };
    for (let ia = 0; ia < R.length; ia++) for (let ib = ia + 1; ib < R.length; ib++) {
      const A = R[ia], B = R[ib], m = 35; if (A.bb[0] > B.bb[1] + m || B.bb[0] > A.bb[1] + m || A.bb[2] > B.bb[3] + m || B.bb[2] > A.bb[3] + m) continue;
      if (btOver()) { yield; curAx = ax; curAz = az; }
      const P = densify(A.pts, 4); let run = [];
      const flush = () => { if (run.length > 1) { const gap = run.reduce((s, q) => s + q[4], 0) / run.length, G = gap > 1.6 ? medG : med;
          for (let k = 1; k < run.length; k++) { const a0 = [run[k - 1][0], run[k - 1][1]], a1 = [run[k][0], run[k][1]], b0 = [run[k - 1][2], run[k - 1][3]], b1 = [run[k][2], run[k][3]], yt = 0.36; if (vyD((a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2) < 16) continue; /* V-4: rampa/tabliye altında refüj olmaz */ const o = G.p.length / 3;
            for (const q of [a0, a1, b1, b0]) G.p.push(q[0], hl(q[0], q[1]) + yt, q[1]); G.u.push(0, 0, 1, 0, 1, 1, 0, 1); G.i.push(o, o + 2, o + 1, o, o + 3, o + 2, o, o + 1, o + 2, o, o + 2, o + 3);
            for (const [p0, p1] of [[a0, a1], [b1, b0]]) { const o2 = kerb.p.length / 3; kerb.p.push(p0[0], hl(p0[0], p0[1]) + .14, p0[1], p1[0], hl(p1[0], p1[1]) + .14, p1[1], p1[0], hl(p1[0], p1[1]) + yt + .01, p1[1], p0[0], hl(p0[0], p0[1]) + yt + .01, p0[1]); kerb.u.push(0, 0, 1, 0, 1, 1, 0, 1); kerb.i.push(o2, o2 + 1, o2 + 2, o2, o2 + 2, o2 + 3, o2, o2 + 2, o2 + 1, o2, o2 + 3, o2 + 2); }
            const poly = [[a0[0] + ax, a0[1] + az], [a1[0] + ax, a1[1] + az], [b1[0] + ax, b1[1] + az], [b0[0] + ax, b0[1] + az]];
            let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of poly) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
            tile.blds.push(poly); gadd(bldGrid, x0, z0, x1, z1, poly, tile.keysB);
            if (gap > 2.2 && k % 3 == 0 && trees.length < 1500) { const cx = (a0[0] + b0[0]) / 2, cz = (a0[1] + b0[1]) / 2; if (!others(cx, cz, A.i, B.i) && vyD(cx, cz) > 9) trees.push([cx, cz, 0.7 + hash(cx | 0, cz | 0) * .3, 'S']); }
          } } run = []; };
      for (let k = 0; k < P.length; k++) {
        const p = P[k], q = P[Math.min(P.length - 1, k + 1)], r0 = P[Math.max(0, k - 1)]; let dx = q[0] - r0[0], dz = q[1] - r0[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        const f = foot(B.pts, p[0], p[1]); const need = (A.w + B.w) / 2;
        if (!f || f[2] < need + 0.3 || f[2] > need + 30 || dx * f[3] + dz * f[4] > -0.75) { flush(); continue; }
        const nx = (f[0] - p[0]) / f[2], nz = (f[1] - p[1]) / f[2];
        const ea = [p[0] + nx * A.w / 2, p[1] + nz * A.w / 2], eb = [f[0] - nx * B.w / 2, f[1] - nz * B.w / 2];
        if (others((ea[0] + eb[0]) / 2, (ea[1] + eb[1]) / 2, A.i, B.i)) { flush(); continue; }
        run.push([ea[0], ea[1], eb[0], eb[1], f[2] - need]);
      }
      flush();
    }
  }
  if (btOver()) { yield; curAx = ax; curAz = az; }
  addMesh(grp, walk, CM(walkMat)); addMesh(grp, kerb, CM(kerbMat)); addMesh(grp, med, CM(kerbMat)); addMesh(grp, medG, CM(medGrass));
  if (btOver()) { yield; curAx = ax; curAz = az; } btFrac = .32;
  { // arazi: 48x48 ızgara, karo boyunca
    const [tx, ty] = key.split('_').map(Number), n = 2 ** 14, x1 = (((tx + 1) / n) - 0.5) * TWOPI_RE - ax, z1 = (((ty + 1) / n) - 0.5) * TWOPI_RE - az, N = 48;
    const pos = [], col = [], idx = [], tuv = [], TS = urban ? 3 : 9, base = new THREE.Color(urban ? '#e4e1da' : '#c3cc8f'), alt = new THREE.Color(urban ? '#d2cfc8' : '#d8d49a');
    let minH = 1e9; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x1 * i / N, z = z1 * j / N, h = hl(x, z); pos.push(x, h - 0.15, z); minH = Math.min(minH, h); tuv.push((x + ax % TS) / TS, (z + az % TS) / TS);
      const c = base.clone().lerp(alt, hash(i + tx, j + ty)); if (!urban && h > 1800) c.lerp(new THREE.Color('#9a9488'), Math.min(1, (h - 1800) / 800)); if (h > (urban ? 420 : 240) && h < 1350 && Math.hypot(ax - MX(29.12), az - MZ(40.10)) < 45000) c.lerp(ULUO, Math.min(1, (h - (urban ? 420 : 240)) / 100) * Math.min(1, (1350 - h) / 200) * (.86 + hash(i + tx * 3, j + ty * 5) * .14)); /* V-16 Uludağ etekleri: ~1200 m altı koyu yeşil orman */ if (h < 2.5) c.lerp(SAND, Math.min(1, (2.5 - h) / 2)); col.push(c.r, c.g, c.b); }
    const gkC = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; gkd(x1 * (i + .5) / N + ax, z1 * (j + .5) / N + az); if (gkdQ[1] < GKD_R1 + Math.hypot(x1, z1) / N * .75) { gkC.push([i, j]); continue; } idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
    if (gkC.length) { const M = 10, nat = (i, j) => { const x = x1 * i / N, z = z1 * j / N; return hl(x, z) + gkd(x + ax, z + az); }, gcol = new THREE.Color('#5d7a3c'), ecol = new THREE.Color('#6b5a44'); // V-21: vadi çevresindeki arazi hücreleri 10x10 inceltilir (kaba ızgara vadiyi gösteremez)
      for (const [ci, cj] of gkC) { const h00 = nat(ci, cj), h10 = nat(ci + 1, cj), h01 = nat(ci, cj + 1), h11 = nat(ci + 1, cj + 1), o = pos.length / 3;
        for (let v = 0; v <= M; v++) for (let u = 0; u <= M; u++) { const x = x1 * (ci + u / M) / N, z = z1 * (cj + v / M) / N, cv = gkd(x + ax, z + az), h = (h00 * (1 - u / M) + h10 * u / M) * (1 - v / M) + (h01 * (1 - u / M) + h11 * u / M) * v / M - cv; pos.push(x, h - .15, z); tuv.push((x + ax % TS) / TS, (z + az % TS) / TS); const c = base.clone().lerp(alt, hash(ci * M + u + tx, cj * M + v + ty)); if (cv > .3) c.lerp(cv > GKD_D * .8 ? ecol : gcol, Math.min(1, cv / 2)); col.push(c.r, c.g, c.b); }
        for (let v = 0; v < M; v++) for (let u = 0; u < M; u++) { const a = o + v * (M + 1) + u; idx.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tuv, 2)); g.setIndex(idx); g.computeVertexNormals();
    let gmat = CM(terrMat);
    if (urban) { const GN = 512, cv = document.createElement('canvas'); cv.width = cv.height = GN; const c2 = cv.getContext('2d'), kx = GN / x1, kz = GN / z1;
      c2.fillStyle = '#000'; c2.fillRect(0, 0, GN, GN); c2.strokeStyle = c2.fillStyle = '#fff'; c2.lineJoin = c2.lineCap = 'round';
      const inV4 = pts => pts.some(q => { const la = iMZ(q[1] + az), lo = iMX(q[0] + ax); return la > 40.1879 && la < 40.18955 && lo > 29.0569 && lo < 29.0601; }); /* V-4: viyadük koridorunda taş döşeme yalnız kaldırımda */
      const path = pts => { c2.beginPath(); pts.forEach((q, i) => i ? c2.lineTo(q[0] * kx, q[1] * kz) : c2.moveTo(q[0] * kx, q[1] * kz)); };
      roadsPts.forEach((pts, ri) => { if (!pts || pts.length < 2 || !tile.roads[ri]) return; c2.lineWidth = (tile.roads[ri].w + (inV4(pts) ? -1 : 9)) * kx; path(pts); c2.stroke(); });
      for (const m of HAND) if (m.pad) { c2.beginPath(); c2.ellipse((m.x - ax) * kx, (m.z - az) * kz, 165 * kx, 165 * kz, 0, 0, Math.PI * 2); c2.fill(); } // P3/P5: tarihî çarşı alanı baştan sona taş döşeli (çim adacık kalmaz)
      c2.lineWidth = 13 * kx; let nb = 0; for (const b of T.b || []) { const pts = decode(b, 1, ox, oy).map(p => [p[0] - ax, p[1] - az]); if (pts.length < 3) continue; const v4 = inV4(pts) || (QA.noyesil != '1' && Math.hypot(pts[0][0] + ax - MX(29.07488), pts[0][1] + az - MZ(40.18141)) < 22); /* V-30: Yeşil Türbe çevresi çim */ if (v4) c2.lineWidth = 3 * kx; path(pts); c2.closePath(); c2.fill(); c2.stroke(); if (v4) c2.lineWidth = 13 * kx; if ((++nb & 255) == 255 && btOver()) { yield; curAx = ax; curAz = az; } }
      const cb = document.createElement('canvas'); cb.width = cb.height = GN; const c3 = cb.getContext('2d'); c3.filter = 'blur(1.2px)'; c3.drawImage(cv, 0, 0);
      const im = c3.getImageData(0, 0, GN, GN).data, lum = new Uint8Array(GN * GN); for (let i = 0; i < GN * GN; i++) lum[i] = im[i * 4];
      const tex = new THREE.DataTexture(lum, GN, GN, THREE.LuminanceFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; tile.gmTex = tex; tile.gmLum = lum; tile.gmK = [kx, kz, GN];
      gmat = tile.gmMat = groundMat(tex, tile.cutTex || null, 1 / x1, 1 / z1); }
    grp.add(new THREE.Mesh(g, gmat));
    if (minH < 0.3) { const wg = new THREE.PlaneGeometry(Math.abs(x1), Math.abs(z1), 1, 1); wg.rotateX(-Math.PI / 2); wg.translate(x1 / 2, 0.02, z1 / 2); const wm = new THREE.Mesh(wg, seaMat); grp.add(wm); }
  }
  if (btOver()) { yield; curAx = ax; curAz = az; }
  // alanlar + ağaçlar
  const ap = [], ac = [], gp = [], gc = [], cemW = [], graves = [], PLAT = [];
  for (const a of T.a || []) { if (btOver()) { yield; curAx = ax; curAz = az; }
    const pts = decode(a, 1, ox, oy).map(p => [p[0] - ax, p[1] - az]), col = new THREE.Color(AREA_COL[a[0]] || '#999');
    if (a[0] == 'q' || a[0] == 'Q') { if (pts.length >= 3) PLAT.push([pts, a[0] == 'Q', null]); continue; } // tren/metro peronu
    const y = a[0] == 'w' ? 0.09 : 0.06;
    let tri; try { tri = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []); } catch (e) { continue; }
    const wl = a[0] == 'w' ? Math.min(...pts.map(q => hl(q[0], q[1]))) : 0;
    const gr = 'pfnmc'.includes(a[0]), P_ = gr ? gp : ap, C_ = gr ? gc : ac, gcol = gr ? col.clone().lerp(new THREE.Color('#ffffff'), .55) : col;
    const emit = (A, B, C, d) => { const l = Math.max(Math.hypot(A[0] - B[0], A[1] - B[1]), Math.hypot(B[0] - C[0], B[1] - C[1]), Math.hypot(C[0] - A[0], C[1] - A[1]));
      let lim = 9, dm = 6; if (l > 3) { gkd((A[0] + B[0] + C[0]) / 3 + ax, (A[1] + B[1] + C[1]) / 3 + az); if (gkdQ[1] < GKD_R1 + l) { lim = 3; dm = 9; } } /* V-21: vadide çim üçgenleri incelir */ if (a[0] != 'w' && l > lim && d < dm) { const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ab = m(A, B), bc = m(B, C), ca = m(C, A); emit(A, ab, ca, d + 1); emit(ab, B, bc, d + 1); emit(ca, bc, C, d + 1); emit(ab, bc, ca, d + 1); return; }
      for (const q of [A, B, C]) { P_.push(q[0], a[0] == 'w' ? wl + 0.3 : 0.03 + hl(q[0], q[1]), q[1]); C_.push(gcol.r, gcol.g, gcol.b); } };
    if (P_.length < 900000) for (const t of tri) emit(pts[t[0]], pts[t[2]], pts[t[1]], 0);
    if (a[0] == 'c') { // mezarlık: kutsal alan — duvarla çevrili, araçla girilemez
      const poly = pts.map(p => [p[0] + ax, p[1] + az]); poly.cem = 1; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
      tile.blds.push(poly); gadd(bldGrid, x0 + ax, z0 + az, x1 + ax, z1 + az, poly, tile.keysB);
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 2)), r = Math.atan2(-dz, dx); for (let t = 0; t < n && cemW.length < 1500; t++) { const f = (t + .5) / n; cemW.push([p[0] + dx * f, p[1] + dz * f, r]); } }
      const n = Math.min(500, (x1 - x0) * (z1 - z0) / 9); for (let i = 0; i < n * 2 && graves.length < 1200; i++) { const x = x0 + hash(i, ox + 3) * (x1 - x0), z = z0 + hash(oy + 5, i) * (z1 - z0); if (pip(pts, x, z)) graves.push([x, z, hash(i, 7)]); }
      const nt = Math.min(60, (x1 - x0) * (z1 - z0) / 150); for (let i = 0; i < nt * 2 && trees.length < 1500; i++) { const x = x0 + hash(i + 99, ox) * (x1 - x0), z = z0 + hash(oy, i + 99) * (z1 - z0); if (pip(pts, x, z)) trees.push([x, z, 0.8 + hash(i, 3) * .5, 'Z']); }
    }
    if ((a[0] == 'p' || a[0] == 'f' || a[0] == 'n' || a[0] == 'm') && trees.length < 400) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
      const n = Math.min(120, (x1 - x0) * (z1 - z0) / (a[0] == 'p' ? 260 : 120)), tk = a[0] == 'n' ? 'C' : a[0] == 'm' ? 'M' : a[0] == 'f' ? 'F' : 'P';
      for (let i = 0; i < n * 2 && trees.length < 400; i++) { const x = x0 + hash(i, ox) * (x1 - x0), z = z0 + hash(oy, i) * (z1 - z0); if (pip(pts, x, z)) trees.push([x, z, 0.7 + hash(i, i) * 0.6, tk]); }
    }
  }
  if (btOver()) { yield; curAx = ax; curAz = az; } btFrac = .42;
  if (gp.length) { const g = new THREE.BufferGeometry(), uv = []; for (let i = 0; i < gp.length; i += 3) uv.push(gp[i] / 5, gp[i + 2] / 5); g.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, CM(grassMat))); }
  if (ap.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(ac, 3)); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, CM(areaMat))); }
  if (btOver()) { yield; curAx = ax; curAz = az; }
  const PTS = {}; for (const p of T.p || []) PTS[p[0]] = decode(p, 1, ox, oy).map(q => [q[0] - ax, q[1] - az]);
  const LNS = (T.l || []).map(l => [l[0], decode(l, 1, ox, oy).map(q => [q[0] - ax, q[1] - az])]);
  const TRL = LNS.filter(l => (l[0] > 20 ? l[0] - 20 : l[0]) == 10 && l[1].length > 1).map(l => l[1]), trD = (x, z) => { let m = 1e9; for (const q of TRL) for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return m; }; /* tramvay hattına uzaklık */
  { /* V-18: tramvay hattıyla çakışan yol (kırmızı şerit / tramvay yolu) trafik ağından çıkarılır: NPC taşıt bu yola doğmaz, bu yola dönmez */ const TR = LNS.filter(l => (l[0] > 20 ? l[0] - 20 : l[0]) == 10 && l[1].length > 1).map(l => densify(l[1], 3)); if (TR.length) { let nt = 0, bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; for (const t of TR) for (const e of t) { bx0 = Math.min(bx0, e[0]); bx1 = Math.max(bx1, e[0]); bz0 = Math.min(bz0, e[1]); bz1 = Math.max(bz1, e[1]); }
      roadsPts.forEach((q, ri) => { const R = tile.roads[ri]; if (!q || !R || q.length < 2 || !q.some(p => p[0] > bx0 - 4 && p[0] < bx1 + 4 && p[1] > bz0 - 4 && p[1] < bz1 + 4)) return; const d = densify(q, 4); let on = 0; for (const p of d) { let m = 1e9; for (const t of TR) { for (const e of t) { const dd = Math.abs(e[0] - p[0]) + Math.abs(e[1] - p[1]); if (dd < m) m = dd; } } if (m < 2.6) on++; } if (on / d.length > .6) { R.tramOn = 1; nt++; } }); if (QA.dbg) console.log('ZEB TRAMYOL', key, 'tramvayla çakışan yol', nt); } }
  { const RL = []; for (const [k, ps] of LNS) if (ps.length > 1 && [7, 8, 9, 10, 27, 28, 29, 30].includes(k)) RL.push(densify(ps, 3).map(q => [q[0] + ax, q[1] + az])); if (RL.length) { RAILREG.set(key, RL); const n14 = 2 ** 14, W14_ = TWOPI_RE / n14;
      for (const [k2, t2] of tiles) { if (k2 == key || !t2.gen || RAILREB.has(k2 + '|' + key)) continue; const [tx2, ty2] = k2.split('_').map(Number), X0 = ((tx2 / n14) - .5) * TWOPI_RE, Z0 = ((ty2 / n14) - .5) * TWOPI_RE; if (RL.some(L => L.some(q => q[0] >= X0 && q[0] < X0 + W14_ && q[1] >= Z0 && q[1] < Z0 + W14_))) { RAILREB.add(k2 + '|' + key); setTimeout(() => dropTile(k2), 0); } } } } /* bu karonun rayı, daha önce kurulmuş komşu karonun içinden geçiyorsa o karo bir kez yeniden kurulur */
  if (tile.gmLum) { // boş parsel: seyrek ağaç (parke, yol, bina ve işaretli alanların dışında)
    const [kx, kz, GN] = tile.gmK, lum = tile.gmLum, cv = document.createElement('canvas'); cv.width = cv.height = 256; const c2 = cv.getContext('2d'), s = 256 / GN; c2.fillStyle = '#fff';
    for (const a of T.a || []) { const pts = decode(a, 1, ox, oy); if (pts.length < 3) continue; c2.beginPath(); pts.forEach((q, i) => { const X = (q[0] - ax) * kx * s, Z = (q[1] - az) * kz * s; i ? c2.lineTo(X, Z) : c2.moveTo(X, Z); }); c2.fill(); }
    const ar = c2.getImageData(0, 0, 256, 256).data, st = 15; let n = 0;
    const WO = []; (T.r || []).forEach((r, ri) => { if (r.wo) WO.push(roadsPts[ri]); }); const nearWo = (x, z) => { for (const q of WO) for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < 11) return 1; } return 0; }; /* V-4: viyadük koridorunda tabliyeyi delen ağaç olmaz */
    for (let z = st; z < GN / kz - st && n < 450; z += st) for (let x = st; x < GN / kx - st && n < 450; x += st) { const h1 = hash(x + ax | 0, z + az | 0); if (h1 > .5) continue;
      const X = x + (hash(z + az | 0, x + ax | 0) - .5) * 9, Z = z + (hash(x + az | 0, z + ax | 0) - .5) * 9, px = Math.min(GN - 1, X * kx | 0), pz = Math.min(GN - 1, Z * kz | 0);
      if (lum[pz * GN + px] > 6 || ar[((pz * s | 0) * 256 + (px * s | 0)) * 4 + 3] > 0 || hl(X, Z) < 2 || nearWo(X, Z)) continue; trees.push([X, Z, 0.75 + h1 * .9, h1 < .05 ? 'C' : 'P']); n++; }
    tile.gmLum = null; }
  // G3/G5: Bursa merkezinde kaldırımlı caddeler boyunca üretilmiş sokak donatısı: 28 m'de bir aydınlatma direği, arada ızgaralı cadde ağacı, çöp kutusu, bank, saksı (kavşak ağızları ve elle modellenen yapılar boş kalır)
  const KERB = [], inCep = (x, z) => CEPP.some(q => Math.hypot(q[0] - x, q[1] - z) < q[3] + 5.2); if (Math.hypot(ax + 1200 - MX(29.063), az + 1200 - MZ(40.185)) < 4500) { const [tx_, ty_] = key.split('_').map(Number), n14 = 2 ** 14, tb = [((tx_ / n14) - 0.5) * TWOPI_RE - ax, ((ty_ / n14) - 0.5) * TWOPI_RE - az, (((tx_ + 1) / n14) - 0.5) * TWOPI_RE - ax, (((ty_ + 1) / n14) - 0.5) * TWOPI_RE - az]; const hands = HAND.filter(m => Math.abs(m.x - ax) < 4000 && Math.abs(m.z - az) < 4000).map(m => { const b = m.q * Math.PI / 180; return [m.x - ax, m.z - az, Math.sin(b), -Math.cos(b), m]; });
    const inH = (x, z) => hands.some(([hx, hz, dx, dz, m]) => { const rx = x - hx, rz = z - hz, u = rx * dx + rz * dz, v = -rx * dz + rz * dx; return Math.abs(u) < m.hall[0] / 2 + 3 && Math.abs(v) < m.hall[1] / 2 + 3; });
    const ord = roadsPts.map((_, i) => i).sort((i, j) => T.r[i][0] - T.r[j][0]); // ana caddeler önce
    for (let oi = 0; oi < ord.length && KERB.length < 6500; oi++) { const ri = ord[oi], r = T.r[ri], rd = tile.roads[ri], pts = roadsPts[ri]; if (!rd || !rd.sw || r[0] < 3 || r[0] > 8 || roadsH[ri] || (r[4] & 3) || pts.length < 2) continue; if (r[0] == 3 && nlC(pts[0][0], pts[0][1])) continue; /* v151: Nilüfer arterinde eski kaldırım donatısı yok (bariyer + çift kollu direk var) */
      const jd = []; let acc = 0; const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      for (let i = 0; i < pts.length; i++) if (i == 0 || i == pts.length - 1 || (nodeCount.get(Math.round(pts[i][0] * 2) + ',' + Math.round(pts[i][1] * 2)) || 0) > 1) jd.push(cum[i]);
      const pkS = r[0] >= 5 && hash(ri, 7) < .8 ? (hash(ri, 9) < .5 ? 1 : -1) : 0; let seg = 1; for (let s = 9, n = 0; s < acc - 9; s += 7, n++) { if (jd.some(d => Math.abs(d - s) < 11)) continue; while (seg < pts.length - 1 && cum[seg] < s) seg++;
        const a = pts[seg - 1], b = pts[seg], L = cum[seg] - cum[seg - 1] || 1, t = (s - cum[seg - 1]) / L, cx = a[0] + (b[0] - a[0]) * t, cz = a[1] + (b[1] - a[1]) * t, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
        for (const sd of [1, -1]) { const h = hash(ri * 31 + n, sd + 2); let kind = -1, off = rd.w / 2 + .6;
          if (sd == pkS) { if (h < .5) { const x = cx + nx * sd * (rd.w / 2 + .1), z = cz + nz * sd * (rd.w / 2 + .1); if (x >= tb[0] && x < tb[2] && z >= tb[1] && z < tb[3] && !inH(x, z)) (tile.parkS = tile.parkS || []).push([x + ax, z + az, Math.atan2((b[0] - a[0]) * sd, -(b[1] - a[1]) * sd), h]); } continue; } // G6: kaldırıma yarım çıkmış park etmiş araba yuvası (bu yanda donatı yok)
          if (n % 4 == 0) { if ((n / 4 & 1 ? 1 : -1) == sd) kind = 0; } else if (n % 4 == 2) { if (r[0] <= 6 || h < .4) kind = 1; } else if (n % 8 == 1) { if (h < .45) kind = 2; else if (h > .78) kind = 4; } else if (n % 8 == 5 && h < .4) { kind = 3; off = rd.w / 2 + rd.sw - .45; }
          if (kind < 0) continue; const x = cx + nx * sd * off, z = cz + nz * sd * off; if (x < tb[0] || x >= tb[2] || z < tb[1] || z >= tb[3] || inH(x, z) || inCep(x, z)) continue; KERB.push([x, z, -nx * sd, -nz * sd, kind, h]); } } }
    { // v149: başka bir yolun taşıt yoluna (şerit çizgisine) düşen donatı atılır: yol kenarına 0,5 m'den yakın hiçbir şey kalmaz
      const SG = new Map(), C = 40; roadsPts.forEach((pts, ri) => { const rd = tile.roads[ri]; if (!rd || T.r[ri][0] > 8 || (T.r[ri][4] & 2)) return; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], e = [a[0], a[1], b[0], b[1], rd.w / 2 + .5, ri]; for (let gx = Math.floor((Math.min(a[0], b[0]) - 12) / C); gx <= Math.floor((Math.max(a[0], b[0]) + 12) / C); gx++) for (let gz = Math.floor((Math.min(a[1], b[1]) - 12) / C); gz <= Math.floor((Math.max(a[1], b[1]) + 12) / C); gz++) { const kk = gx + ',' + gz; let l = SG.get(kk); if (!l) SG.set(kk, l = []); l.push(e); } } });
      let at = 0; for (let i = KERB.length - 1; i >= 0; i--) { const k = KERB[i], l = SG.get(Math.floor(k[0] / C) + ',' + Math.floor(k[1] / C)); if (!l) continue; for (const e of l) { const dx = e[2] - e[0], dz = e[3] - e[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((k[0] - e[0]) * dx + (k[1] - e[1]) * dz) / L2)); if (Math.hypot(k[0] - e[0] - dx * t, k[1] - e[1] - dz * t) < e[4]) { KERB.splice(i, 1); at++; break; } } }
      if (QA.dbg) console.log('ZEB KERB yol üstü atılan', key, at); }
    if (QA.dbg) console.log('ZEB KERB', key, [0, 1, 2, 3, 4].map(q => KERB.filter(k => k[4] == q).length).join(' '), 'park', (tile.parkS || []).length, 'ağaç', trees.length);
    { let nk = 0; for (const k of KERB) if (k[4] == 1 && nk++ < 1100 && vyD(k[0], k[1]) > 8) trees.push([k[0], k[1], .8 + k[5] * .35, 'S']); } }
 const SGN = {p: [], u: []}, MQ0 = [], MQS = [], MQW = [], MQG = []; /* MQG: soluk gri kireçtaşı (Atatürk Cd) */ /* MQW: sıcak krem kesme taş (Irgandı) */ // MQS: taş dokulu parçalar (ashlarMat)
  { // V-3 Tophane kuzey yamacı: etekte taş istinat duvarı + siyah demir parmaklık, yamaçta sedir/çınar, yeşil korkuluklu merdivenler
    const X0 = MX(29.0568) - ax, X1 = MX(29.0601) - ax, Za = MZ(40.18775) - az, Zb = MZ(40.18895) - az, Z0 = Math.min(Za, Zb), Z1 = Math.max(Za, Zb), W14 = TWOPI_RE / 2 ** 14;
    if (X1 > 0 && X0 < W14 && Z1 > 0 && Z0 < W14) { const inB = (x, z) => x > X0 && x < X1 && z > Z0 && z < Z1 && x >= 0 && x < W14 && z >= 0 && z < W14;
      const rdD = (x, z) => { let m = 1e9; for (let ri = 0; ri < roadsPts.length; ri++) { const q = roadsPts[ri], hw = roadW(T.r[ri]) / 2; for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1]; if (Math.min(a[0], b[0]) > x + 40 || Math.max(a[0], b[0]) < x - 40) continue; const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - hw); } } return m; };
      const CUM = []; { /* V-6: yamaç eteğinde tramvay kaldırımına bitişik 3 katlı cumbalı ev sırası (OSM'de bu adada bina yok; 2026 sokak görüntülerine göre elle) */
        const BPc = (T.b || []).map(b => decode(b, 1, ox, oy).map(q => [q[0] - ax, q[1] - az])).filter(q => q.length > 2 && inB(q[0][0], q[0][1]));
        for (const [k0, ps0] of LNS) { const k = k0 > 20 ? k0 - 20 : k0; if (k != 10 || ps0.length < 2 || CUM.length) continue; const ps = densify(ps0, 1); let need = 0, acc = 0;
          for (let i = 1; i < ps.length - 1 && CUM.length < 12; i++) { const p = ps[i], lo = iMX(p[0] + ax), la = iMZ(p[1] + az); acc += Math.hypot(p[0] - ps[i - 1][0], p[1] - ps[i - 1][1]); if (lo < 29.05705 || lo > 29.05800 || la < 40.1882 || la > 40.1889 || !inB(p[0], p[1]) || acc < need) continue;
            const q = ps[i + 1], a = ps[i - 1], l = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, tx = (q[0] - a[0]) / l, tz = (q[1] - a[1]) / l, sd = hl(p[0] - tz * 9, p[1] + tx * 9) > hl(p[0] + tz * 9, p[1] - tx * 9) ? 1 : -1, nx = -tz * sd, nz = tx * sd;
            const h1 = hash(Math.round(p[0]), Math.round(p[1])), wd = 6.4 + h1 * 2.2, D = 8, off = 1.7 + 2.5 + D / 2, cx = p[0] + nx * off, cz = p[1] + nz * off;
            if (rdD(cx, cz) < 3.5 || rdD(p[0] + nx * 4.3, p[1] + nz * 4.3) < .6 || BPc.some(b => pip(b, cx, cz) || b.some(v => Math.hypot(v[0] - cx, v[1] - cz) < 6))) { need = acc + 2; continue; }
            CUM.push({cx, cz, tx, tz, fx: -nx, fz: -nz, wd, D, y: hl(p[0] + nx * 4.2, p[1] + nz * 4.2), ry: Math.atan2(-tz, tx)}); need = acc + wd + .05; } }
        CUM.forEach((H, hi) => { const {cx, cz, tx, tz, fx, fz, wd, D, y, ry} = H, kose = hi == CUM.length - 1, col = kose ? '#e9e0c8' : ['#8f2f2a', '#d2a23a', '#8a9a84', '#7a5a44', '#ece2c6', '#b0483a', '#c9b06a', '#6f8478'][hi % 8], ah = '#2b2622', cam = '#5d6f7c', pj = kose ? 0 : .8;
          const P = (g, c, u, yy, v, rx) => MQ0.push([g, c, cx + tx * u + fx * v, y + yy, cz + tz * u + fz * v, rx || 0, 0, ry]);
          P(BX(wd, 3.6, D), kose ? '#e3d9bf' : '#d6cfbf', 0, 1.4, 0); P(BX(wd, 5.8, D + pj), col, 0, 6.1, pj / 2); P(BX(wd + .9, .16, D + pj + 1.5), '#5a3a28', 0, 9.08, pj / 2); P(CY(.25, Math.max(wd, D + pj) * .74, 1.9, 4), '#b5553a', 0, 10.1, pj / 2, 0); MQ0[MQ0.length - 1][7] = ry + Math.PI / 4;
          P(BX(wd + .04, .14, .1), kose ? '#6b4a32' : ah, 0, 6.1, D / 2 + pj + .02); if (pj) { P(BX(wd, .1, pj), '#33241a', 0, 3.15, D / 2 + pj / 2); for (let c = 0; c < 5; c++) { const u = -wd / 2 + .35 + c * (wd - .7) / 4; P(BX(.18, .2, .78), '#4a3324', u, 3.0, D / 2 + .38); P(BX(.18, .34, .4), '#4a3324', u, 2.75, D / 2 + .2); } } /* çıkma altı koyu + 5 ahşap payanda */
          const nW = wd > 7.6 ? 3 : 2; for (const fy of [4.75, 7.5]) for (let w = 0; w < nW; w++) { const u = (w - (nW - 1) / 2) * (wd / nW), v = D / 2 + pj; P(BX(1.05, 1.85, .08), kose ? '#6b4a32' : ah, u, fy, v + .02); P(BX(.84, 1.62, .1), cam, u, fy, v + .03); P(BX(.07, 1.62, .13), kose ? '#6b4a32' : ah, u, fy, v + .03); P(BX(1.25, .09, .2), '#efe9da', u, fy - .98, v + .05); if (!kose && hi % 3 == 1) for (const sx of [-1, 1]) P(BX(.3, 1.8, .05), '#2f3a33', u + sx * .7, fy, v + .04); /* bazı evlerde ince koyu kepenk */
            P(BX(1.0, 1.7, .08), ah, u, fy, -D / 2 - .02); P(BX(.8, 1.5, .1), cam, u, fy, -D / 2 - .03); }
          for (const sx of [-1, 1]) if ((sx < 0 && hi == 0) || (sx > 0 && kose)) for (const fy of [4.75, 7.5]) for (const v of [-D / 4, D / 4]) { P(BX(.08, 1.7, 1.0), ah, sx * (wd / 2 + .02), fy, v); P(BX(.1, 1.5, .8), cam, sx * (wd / 2 + .03), fy, v); }
          if (kose) { const na = 3; for (let w = 0; w < na; w++) { const u = (w - (na - 1) / 2) * (wd / na); P(BX(1.5, 2.0, .16), '#2a2622', u, 1.0, D / 2 + .01); P(CY(.75, .75, .16, 14), '#2a2622', u, 2.0, D / 2 + .01, Math.PI / 2); P(BX(.22, 2.6, .2), '#d8ccb0', u - wd / na / 2, 1.3, D / 2 + .06); } P(BX(.22, 2.6, .2), '#d8ccb0', wd / 2 - .11, 1.3, D / 2 + .06);
            P(BX(2.0, .1, .75), '#8d877d', 0, 3.85, D / 2 + .37); P(BX(2.0, .05, .04), '#17191b', 0, 4.8, D / 2 + .73); for (let b = -4; b <= 4; b++) P(BX(.03, .9, .03), '#17191b', b * .24, 4.35, D / 2 + .73); }
          else { const dk = hi % 2 ? -1 : 1, tc = ['#b0483a', '#2f5d50', '#d2a23a', '#2f4a6b', '#7a5a44'][hi % 5]; P(BX(wd * .5, 2.1, .1), '#f0deaa', dk * wd * .17, 1.35, D / 2 + .03); P(BX(wd * .5, .5, .12), '#d8c48c', dk * wd * .17, .55, D / 2 + .035); for (const m of [-.25, 0, .25]) P(BX(.06, 2.1, .13), ah, dk * wd * .17 + m * wd * .5, 1.35, D / 2 + .035); /* ışıklı vitrin, kayıtlar */ if (hi % 3 != 2) MQ0.push([BX(wd * (hi % 2 ? .56 : .86), .06, 1.3), tc, cx + tx * (hi % 2 ? dk * wd * .17 : 0) + fx * (D / 2 + .62), y + 2.42, cz + tz * (hi % 2 ? dk * wd * .17 : 0) + fz * (D / 2 + .62), -.32, 0, ry]); /* tente: tam ya da vitrin boyu, bazılarında yok */ P(BX(wd * .5 + .16, 2.26, .06), ah, dk * wd * .17, 1.35, D / 2 + .01); P(BX(1.0, 2.25, .1), '#5b3b22', -dk * wd * .3, 1.2, D / 2 + .03); P(BX(wd * .86, .5, .14), ['#2f5d50', '#7a2f2a', '#2f4a6b', '#6b5a2f'][hi % 4], 0, 2.85, D / 2 + .06); } });
        if (tile.vyC) { /* V-7: kıvrım altındaki kavşak adası: budanmış şimşir çit, sarı çiçek tarhı, küçük kozalaklılar; 4 lambalı projektör direği; cami bahçesinde alçak çit + çınar */
          const [ix, iz, qx, qz] = tile.vyC, BPm = (T.b || []).map(b => [b[0] & 15, decode(b, 1, ox, oy).map(q => [q[0] - ax, q[1] - az])]).filter(e => e[1].length > 2 && Math.hypot(e[1][0][0] - ix, e[1][0][1] - iz) < 70), nearB = (x, z, m) => BPm.some(e => pip(e[1], x, z) || e[1].some(v => Math.hypot(v[0] - x, v[1] - z) < m)); let nh = 0;
          { let mx = qx + (ix - qx) * .45, mz = qz + (iz - qz) * .45; for (let t = 0; t < 6 && (rdD(mx, mz) < 1.2 || nearB(mx, mz, 1.5)); t++) { mx += (ix - qx) * .08; mz += (iz - qz) * .08; } const y = hl(mx, mz); MQ0.push([CY(.12, .2, 24, 10), '#8d9499', mx, y + 12, mz], [CY(.26, .26, .5, 10), '#6e757a', mx, y + .25, mz], [BX(2.6, .14, .7), '#5d6469', mx, y + 24, mz], [BX(2.6, .14, .7), '#5d6469', mx, y + 23.1, mz]); for (const u of [-.8, .8]) for (const yy of [23.1, 24]) MQ0.push([BX(.7, .55, .5), '#f3f1e4', mx + u, y + yy + .33, mz + .1]); }
          const cm = BPm.filter(e => e[0] == 5).sort((p, q) => Math.hypot(p[1][0][0] - ix, p[1][0][1] - iz) - Math.hypot(q[1][0][0] - ix, q[1][0][1] - iz))[0];
          if (cm) { const P = cm[1], cx = P.reduce((s, v) => s + v[0], 0) / P.length, cz = P.reduce((s, v) => s + v[1], 0) / P.length; let big = null, bd = 0;
            for (let i = 0; i < P.length; i++) { const A0 = P[i], B0 = P[(i + 1) % P.length], off = v => { const d = Math.hypot(v[0] - cx, v[1] - cz) || 1; return [v[0] + (v[0] - cx) / d * 4.2, v[1] + (v[1] - cz) / d * 4.2]; }, A1 = off(A0), B1 = off(B0), L = Math.hypot(B1[0] - A1[0], B1[1] - A1[1]), n = Math.max(1, Math.round(L / 2.1)), ry = Math.atan2(-(B1[1] - A1[1]), B1[0] - A1[0]);
              for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = A1[0] + (B1[0] - A1[0]) * t, z = A1[1] + (B1[1] - A1[1]) * t; if (rdD(x, z) < 1.3 || (k == (n >> 1) && i == 0)) continue; MQ0.push([BX(L / n + .05, .7, .7), '#2f6b34', x, hl(x, z) + .38, z, 0, 0, ry]); const d = rdD(x, z); if (d > bd) { bd = d; big = [x + (x - cx) * .25, z + (z - cz) * .25]; } } }
            if (big && rdD(big[0], big[1]) > 2.5) trees.push([big[0], big[1], 2.1, 'S']); } }
        tile.cumB = CUM.map(H => [H.cx, H.cz]);
        if (QA.dbg) console.log('ZEB CUMBA', CUM.length, CUM.map(H => iMZ(H.cz + az).toFixed(5) + ',' + iMX(H.cx + ax).toFixed(5)).join(' ')); }
      const WP = []; let nw = 0; for (let ri = 0; ri < roadsPts.length && nw < 110; ri++) { const r = T.r[ri]; if (r[0] > 4 || r[0] < 2 || (r[4] & 2)) continue; const q = roadsPts[ri], hw = roadW(r) / 2;
        for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .5) continue; const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, n = Math.max(1, Math.round(L / 3));
          for (let k = 0; k < n; k++) for (const sd of [1, -1]) { const t = (k + .5) / n, off = hw + (r.vy || r.vyn ? 5.5 : 4.2), x = a[0] + (b[0] - a[0]) * t - dz * sd * off, z = a[1] + (b[1] - a[1]) * t + dx * sd * off, x2 = x - dz * sd * 9, z2 = z + dx * sd * 9;
            if (!inB(x, z)) continue; if (hl(x2, z2) - hl(x, z) < .85 || rdD(x, z) < 2.5 || rdD(x2, z2) < 3 || CUM.some(H => Math.hypot(H.cx - x, H.cz - z) < H.wd / 2 + 7)) continue; const y = hl(x, z), ry = Math.atan2(-dz, dx), sl = L / n + .12; nw++; WP.push([x, z, -dz * sd, dx * sd, ry]);
            MQ0.push([BX(sl, 2.3, .55), k % 2 ? '#8d8576' : '#978f80', x, y + .95, z, 0, 0, ry], [BX(sl, .12, .65), '#a9a294', x, y + 2.16, z, 0, 0, ry], [BX(sl, .05, .05), '#17191b', x, y + 3.2, z, 0, 0, ry], [BX(sl, .04, .04), '#17191b', x, y + 2.45, z, 0, 0, ry], [BX(.05, 1.05, .05), '#17191b', x, y + 2.72, z, 0, 0, ry], [BX(.03, .95, .03), '#17191b', x + dx * sl * .25, y + 2.72, z + dz * sl * .25, 0, 0, ry], [BX(.03, .95, .03), '#17191b', x - dx * sl * .25, y + 2.72, z - dz * sl * .25, 0, 0, ry]); } } }
      { let nd = 0; /* V-5: tramvay şeridi kenarı — taşıt tarafında turuncu delinatör, yaya tarafında yuvarlak taş baba */
        for (const [k0, ps0] of LNS) { const k = k0 > 20 ? k0 - 20 : k0; if (k != 10 || ps0.length < 2) continue; const ps = densify(ps0, 4);
          for (let i = 1; i < ps.length - 1 && nd < 160; i++) { const p = ps[i], q = ps[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, fx = (q[0] - p[0]) / l, fz = (q[1] - p[1]) / l; if (!inB(p[0], p[1])) continue;
            for (const sd of [1, -1]) { const x = p[0] - fz * sd * 1.95, z = p[1] + fx * sd * 1.95, d = rdD(x, z), y = hl(x, z) + .2; if (d < -.6 && i % 2 == 0) { nd++; MQ0.push([CY(.045, .055, .78, 6), '#e8571c', x, y + .39, z, 0, 0, 0], [CY(.05, .05, .12, 6), '#f4f1e8', x, y + .6, z, 0, 0, 0], [CY(.1, .12, .05, 6), '#2a2a2a', x, y + .03, z, 0, 0, 0]); }
              else if (d > .25 && d < 3.2 && i % 3 == 0) { nd++; MQ0.push([CY(.15, .18, .5, 8), '#b3ad9f', x, y + .25, z, 0, 0, 0], [SP(.16), '#bdb7a9', x, y + .52, z, 0, 0, 0]); } } } } }
      { // otel (yamaca yaslı beyaz yüksek yapı, çatısında OTEL yazısı) ve etekte 2 katlı kiremitli ev sırası: istinat duvarının yamaç tarafında
        const HX = MX(29.0583) - ax, HZ = MZ(40.1884) - az, used = [], BP = (T.b || []).map(b => decode(b, 1, ox, oy).map(q => [q[0] - ax, q[1] - az])).filter(q => q.length > 2 && inB(q[0][0], q[0][1])), inBld = (x, z, r) => BP.some(q => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * .7, r * .7], [-r * .7, -r * .7], [r * .7, -r * .7], [-r * .7, r * .7]].some(o => pip(q, x + o[0], z + o[1]))); let hb = null, hd = 1e9; for (const w of WP) { const d = Math.hypot(w[0] - HX, w[1] - HZ); if (d < hd) { hd = d; hb = w; } }
        const farEn = (x, z, r) => used.every(u => Math.hypot(u[0] - x, u[1] - z) > r + u[2]);
        if (hb && hd < 90) { const x = hb[0] + hb[2] * 9.5, z = hb[1] + hb[3] * 9.5; if (inB(x, z) && rdD(x, z) > 9 && !inBld(x, z, 9)) { const y = hl(hb[0], hb[1]), ry = hb[4]; used.push([x, z, 12]); MQ0.push([BX(17, 27, 11), '#f1efe8', x, y + 12.5, z, 0, 0, ry], [BX(17.5, .5, 11.5), '#d9d6cc', x, y + 26.2, z, 0, 0, ry], [BX(6, 2.6, 5), '#e6e3da', x, y + 27.6, z, 0, 0, ry]);
            for (let f = 0; f < 8; f++) MQ0.push([BX(15.6, 1.35, .14), '#3d4a55', x - hb[2] * 5.5, y + 3.4 + f * 2.9, z - hb[3] * 5.5, 0, 0, ry], [BX(15.9, .14, .5), '#dcd9d0', x - hb[2] * 5.6, y + 2.6 + f * 2.9, z - hb[3] * 5.6, 0, 0, ry]);
            MQ0.push([BX(5, 2.9, .2), '#5b3b22', x - hb[2] * 5.56, y + 1.45, z - hb[3] * 5.56, 0, 0, ry]);
            { const ux = Math.cos(ry), uz = -Math.sin(ry); for (let f = 0; f < 8; f++) { MQ0.push([BX(15.6, 1.35, .14), '#3d4a55', x + hb[2] * 5.5, y + 3.4 + f * 2.9, z + hb[3] * 5.5, 0, 0, ry], [BX(15.9, .14, .5), '#dcd9d0', x + hb[2] * 5.6, y + 2.6 + f * 2.9, z + hb[3] * 5.6, 0, 0, ry]); for (const sx of [-1, 1]) { MQ0.push([BX(.14, 1.35, 9.6), '#3d4a55', x + ux * sx * 8.5, y + 3.4 + f * 2.9, z + uz * sx * 8.5, 0, 0, ry], [BX(.5, .14, 9.9), '#dcd9d0', x + ux * sx * 8.6, y + 2.6 + f * 2.9, z + uz * sx * 8.6, 0, 0, ry]); for (const v of [-2.4, 0, 2.4]) MQ0.push([BX(.18, 1.35, .12), '#e9e6dd', x + ux * sx * 8.52 + hb[2] * v, y + 3.4 + f * 2.9, z + uz * sx * 8.52 + hb[3] * v, 0, 0, ry]); } for (let m = -3; m <= 3; m++) for (const fs of [1, -1]) MQ0.push([BX(.12, 1.35, .18), '#e9e6dd', x + ux * m * 2.2 + hb[2] * 5.52 * fs, y + 3.4 + f * 2.9, z + uz * m * 2.2 + hb[3] * 5.52 * fs, 0, 0, ry]); } } /* V-6: otelin arka ve yan cepheleri de pencereli; bantlar dikmelerle bölünür */
            const pl = new THREE.Mesh(signGeo, txtMat('OTEL', '#f1efe8', '#b3261e')); pl.scale.set(7, 1.9, 1); pl.position.set(x - hb[2] * 5.6, y + 27.4, z - hb[3] * 5.6); pl.rotation.y = Math.atan2(-hb[2], -hb[3]); grp.add(pl);
            { /* V-12: cami avlusuna 4 ağaç (yol, tabliye ve binadan uzak ilk dört yer) */ const gx = MX(29.05863) - ax, gz = MZ(40.18812) - az; let na = 0; for (const [an, rr] of [[20, 15], [110, 16], [200, 15], [290, 16], [65, 19], [155, 20], [245, 19], [335, 20], [45, 24], [225, 24], [135, 13], [315, 13]]) { if (na >= 4) break; const tx2 = gx + Math.cos(an * Math.PI / 180) * rr, tz2 = gz + Math.sin(an * Math.PI / 180) * rr; if (rdD(tx2, tz2) < 3.6 || inBld(tx2, tz2, 3)) continue; trees.push([tx2, tz2, 1.05 + na * .08, na == 2 ? 'C' : 'P']); na++; } if (QA.dbg) console.log('ZEB AVLU ağaç', na); }
            if (key == '9514_6191' && QA.nomeydan != '1') { /* V-17 Atatürk Cd kuzeyindeki taş meydan (Koza Parkı yanı): ızgara düzeninde çınarlar ve yuvarlak döküm ağaç ızgaraları, banklar, masalı 4 büfe, yaya lambaları; tramvay tarafı kaldırımında siyah süslü korkuluk */
              const CADB0 = [Math.min(MX(29.0625), MX(29.0668)) - ax, Math.max(MX(29.0625), MX(29.0668)) - ax, Math.min(MZ(40.1824), MZ(40.1843)) - az, Math.max(MZ(40.1824), MZ(40.1843)) - az], bx0 = MX(29.06415) - ax, bx1 = MX(29.06490) - ax, za = MZ(40.18338) - az, zb = MZ(40.18378) - az, bz0 = Math.min(za, zb), bz1 = Math.max(za, zb), SB = (T.b || []).map(b => decode(b, 1, ox, oy).map(q => [q[0] - ax, q[1] - az])).filter(q => q.length > 2 && q.some(p => p[0] > bx0 - 25 && p[0] < bx1 + 25 && p[1] > bz0 - 25 && p[1] < bz1 + 25)), inSB = (x, z, m) => SB.some(q => pip(q, x, z) || pip(q, x + m, z) || pip(q, x - m, z) || pip(q, x, z + m) || pip(q, x, z - m));
              let nt = 0, nk = 0, nb = 0, nl = 0, gi = 0; for (let gx = bx0 + 3; gx < bx1; gx += 7.5, gi++) { let gj = 0; for (let gz = bz0 + 3; gz < bz1; gz += 7.5, gj++) { if (rdD(gx, gz) < 2.6 || inSB(gx, gz, 3.5)) continue; const y = hl(gx, gz);
                  if (nk < 4 && (gi * 3 + gj) % 4 == 1 && rdD(gx, gz) > 3.6 && !inSB(gx, gz, 4.5)) { const c = ['#8f2f25', '#2f5f46', '#27496b', '#7a5a22'][nk]; nk++; MQ0.push([BX(2.6, 2.3, 2.2), '#e6dfcd', gx, y + 1.15, gz], [BX(3.6, .14, 3.2), c, gx, y + 2.4, gz], [BX(3.3, .1, 2.9), '#d9d2c0', gx, y + 2.3, gz], [BX(1.9, .85, .06), '#22272b', gx, y + 1.55, gz + 1.11], [BX(2.2, .08, .5), '#b8b0a0', gx, y + 1.1, gz + 1.3], [BX(3.6, .05, 1.2), c, gx, y + 2.2, gz + 2.1, .22], [BX(.8, 1.9, .05), '#5a3b22', gx + 1.31, y + .95, gz - .2, 0, 0, Math.PI / 2]);
                    for (const [tx2, tz2] of [[-2.6, 3.4], [0, 4], [2.6, 3.4]]) { const x = gx + tx2, z = gz + tz2; if (rdD(x, z) < 1.2 || inSB(x, z, 1)) continue; MQ0.push([CY(.42, .42, .04, 10), '#e9e4d6', x, y + .74, z], [CY(.04, .05, .72, 6), '#3a3a3a', x, y + .36, z]); for (let c2 = 0; c2 < 3; c2++) { const an = c2 * 2.1 + tx2, cx = x + Math.cos(an) * .8, cz = z - Math.sin(an) * .8; MQ0.push([BX(.4, .05, .4), '#7a4a2a', cx, y + .45, cz, 0, 0, an], [BX(.05, .45, .4), '#7a4a2a', cx + Math.cos(an) * .2, y + .68, cz - Math.sin(an) * .2, 0, 0, an], [BX(.34, .43, .34), '#4a3324', cx, y + .22, cz, 0, 0, an]); } } continue; }
                  trees.push([gx, gz, 1.05 + hash(gi, gj + 5) * .2, 'L']); nt++; MQ0.push([CY(1.15, 1.15, .05, 18), '#2b2d30', gx, y + .03, gz], [CY(.5, .5, .06, 12), '#4b3c2f', gx, y + .035, gz]);
                  if ((gi + gj) % 2 == 0 && rdD(gx + 3.75, gz) > 1.5 && !inSB(gx + 3.75, gz, 1.5)) { KERB.push([gx + 3.75, gz, 0, 1, 3]); nb++; }
                  if ((gi + gj) % 2 == 1 && rdD(gx + 3.75, gz + 3.75) > 1 && !inSB(gx + 3.75, gz + 3.75, 1)) { const lx = gx + 3.75, lz = gz + 3.75, ly = hl(lx, lz); MQ0.push([CY(.05, .08, 4.2, 8), '#1c1e20', lx, ly + 2.1, lz], [CY(.12, .16, .5, 8), '#1c1e20', lx, ly + .25, lz], [SP(.24), '#f3ecd2', lx, ly + 4.4, lz], [CY(.16, .1, .1, 8), '#1c1e20', lx, ly + 4.66, lz]); nl++; } } }
              const ALB = [Math.min(MX(29.0500), MX(29.0568)) - ax, Math.max(MX(29.0500), MX(29.0568)) - ax, Math.min(MZ(40.1886), MZ(40.1908)) - az, Math.max(MZ(40.1886), MZ(40.1908)) - az], inAl = p => QA.noalt != '1' && p[0] > ALB[0] && p[0] < ALB[1] && p[1] > ALB[2] && p[1] < ALB[3], inK = p => (p[0] > CADB0[0] && p[0] < CADB0[1] && p[1] > CADB0[2] && p[1] < CADB0[3]) || inAl(p);
              let nbb = 0; for (let ri = 0; ri < roadsPts.length; ri++) { const r0 = T.r[ri], q0 = roadsPts[ri]; if (!q0 || r0[0] > 3 || !q0.some(inAl)) continue; const q = densify(q0, 3), hw = roadW(r0) / 2 + .4; /* V-19 Altıparmak: bordür dibinde yuvarlak taş babalar (3 m'de bir) */
                for (let i = 1; i < q.length - 1; i++) { const a = q[i - 1], b = q[i + 1], p = q[i]; if (!inAl(p)) continue; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; for (const sg of [1, -1]) { const x = p[0] - dz * hw * sg, z = p[1] + dx * hw * sg; if (rdD(x, z) < .25 || rdD(x, z) > 1.2 || nbb > 700) continue; const y = hl(x, z); MQ0.push([CY(.13, .16, .5, 8), '#b9b4a8', x, y + .4, z], [SP(.17), '#c6c1b5', x, y + .7, z]); nbb++; } } }
              let nr = 0; for (const [k0, ps0] of LNS) { const k = k0 > 20 ? k0 - 20 : k0; if (k != 10 || ps0.length < 2 || !ps0.some(inK)) continue; const q = densify(ps0, 2), hw = 2.25;
                for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i]; if (!inK(a)) continue; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, sg = rdD(mx - dz * 6, mz + dx * 6) > rdD(mx + dz * 6, mz - dx * 6) ? 1 : -1; let off = 1.9; while (off < 4.6 && rdD(mx - dz * off * sg, mz + dx * off * sg) < .3) off += .3; if (off >= 4.6) continue; const x = mx - dz * off * sg, z = mz + dx * off * sg; /* dış yan: caddeden uzak (kaldırım) tarafı; yan sokak ve yaya geçidinde boşluk; iki hat yan yanaysa içteki atlanır */
                  const y = hl(x, z), ry = Math.atan2(-dz, dx); MQ0.push([BX(L + .02, .05, .05), '#131517', x, y + 1.02, z, 0, 0, ry], [BX(L + .02, .035, .035), '#131517', x, y + .2, z, 0, 0, ry], [BX(.035, .82, .035), '#131517', x, y + .61, z], [BX(.035, .82, .035), '#131517', x + dx * .66, y + .61, z + dz * .66], [BX(.035, .82, .035), '#131517', x - dx * .66, y + .61, z - dz * .66], [BX(.27, .27, .025), '#131517', x + dx * .33, y + .62, z + dz * .33, 0, Math.PI / 4, ry], [BX(.27, .27, .025), '#131517', x - dx * .33, y + .62, z - dz * .33, 0, Math.PI / 4, ry]); if (i % 2) MQ0.push([BX(.07, 1.12, .07), '#131517', x - dx * L / 2, y + .56, z - dz * L / 2], [SP(.07), '#131517', x - dx * L / 2, y + 1.16, z - dz * L / 2]); nr++; } }
              if (QA.dbg) console.log('ZEB MEYDAN', key, 'çınar', nt, 'büfe', nk, 'bank', nb, 'lamba', nl, 'korkuluk parçası', nr, 'baba', nbb); }
            { /* V-3: otelin solundan yamaca tırmanan dar sokağın başında "30" hız levhası (sokak verisi yoksa otelin sol köşesinde, duvar dibinde) */
              const lx = hb[3], lz = -hb[2], LX = x + lx * 14, LZ = z + lz * 14; let best = null, bd = 45;
              for (let ri = 0; ri < roadsPts.length; ri++) { const r = T.r[ri], q = roadsPts[ri]; if (!q || r[0] < 5 || r[0] > 9 || (r[4] & 3) || roadsH[ri]) continue; for (let i = 0; i < q.length - 1; i++) { const d = Math.hypot(q[i][0] - LX, q[i][1] - LZ); if (d < bd) { bd = d; best = [ri, i]; } } }
              let sx2, sz2, fx2, fz2; if (best) { const q = roadsPts[best[0]], a = q[best[1]], b = q[best[1] + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, up = hl(a[0] + tx * 8, a[1] + tz * 8) > hl(a[0] - tx * 8, a[1] - tz * 8) ? 1 : -1, hw = roadW(T.r[best[0]]) / 2 + .7; sx2 = a[0] - tz * up * hw; sz2 = a[1] + tx * up * hw; fx2 = -tx * up; fz2 = -tz * up; }
              else { sx2 = hb[0] + lx * 12 - hb[2] * .6; sz2 = hb[1] + lz * 12 - hb[3] * .6; fx2 = -hb[2]; fz2 = -hb[3]; }
              const sy = hl(sx2, sz2), ry2 = Math.atan2(fx2, fz2); MQ0.push([CY(.035, .035, 2.9, 8), '#8d9296', sx2, sy + 1.45, sz2], [CY(.32, .32, .03, 20), '#9a9ea2', sx2, sy + 2.55, sz2, Math.PI / 2, 0, ry2]);
              if (!window.__spd30) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#c2261d'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#f6f4ee'; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.fill(); g.fillStyle = '#16181a'; g.font = '800 60px "Saira Condensed",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('30', 64, 68); window.__spd30 = new THREE.MeshLambertMaterial({map: new THREE.CanvasTexture(c), alphaTest: .5}); }
              const sp = new THREE.Mesh(signGeo, window.__spd30); sp.scale.set(.62, .62, 1); sp.position.set(sx2 + fx2 * .03, sy + 2.55, sz2 + fz2 * .03); sp.rotation.y = ry2; grp.add(sp);
              if (QA.dbg) console.log('ZEB 30', best ? 'sokak #' + best[0] + ' sınıf ' + T.r[best[0]][0] : 'duvar dibi', iMZ(sz2 + az).toFixed(5) + ',' + iMX(sx2 + ax).toFixed(5), 'uzaklık', bd | 0, 'bakış', iMZ(sz2 + fz2 * 9 + az).toFixed(5) + ',' + iMX(sx2 + fx2 * 9 + ax).toFixed(5)); } } }
        CUM.forEach(H => used.push([H.cx, H.cz, 6])); }
      let nt = 0; for (let x = Math.max(0, X0); x < Math.min(W14, X1) && nt < 70; x += 11) for (let z = Math.max(0, Z0); z < Math.min(W14, Z1); z += 11) { const h1 = hash(Math.round(x), Math.round(z)), h2 = hash(Math.round(z), Math.round(x) + 5), px = x + h1 * 8, pz = z + h2 * 8; if (!inB(px, pz)) continue;
        const sl = Math.hypot(hl(px + 5, pz) - hl(px - 5, pz), hl(px, pz + 5) - hl(px, pz - 5)); if (sl < 1.3 || rdD(px, pz) < 7 || h1 > .72 || CUM.some(H => Math.hypot(H.cx - px, H.cz - pz) < 9) || WP.some(w => Math.hypot(w[0] + w[2] * 7 - px, w[1] + w[3] * 7 - pz) < 11)) continue; trees.push([px, pz, 1 + h2 * .6, h1 < .4 ? 'C' : 'S']); nt++; }
      for (const way of [[[40.188102, 29.057337], [40.187941, 29.057674]], [[40.187925, 29.057601], [40.187964, 29.057455]], [[40.187569, 29.057868], [40.18734, 29.058088]]]) { const A = [MX(way[0][1]) - ax, MZ(way[0][0]) - az], B = [MX(way[1][1]) - ax, MZ(way[1][0]) - az], L = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L, n = Math.ceil(L / 1.1), ry = Math.atan2(-dx, -dz) + Math.PI, yA = hl(A[0], A[1]), yB = hl(B[0], B[1]), ns = Math.max(2, Math.round(L / .42)); // taş basamaklar: düz rıhtlı gerçek kademeler (iki uç arasında eşit yükseklik)
        for (let k = 0; k < ns; k++) { const t = (k + .5) / ns, x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t; if (!inB(x, z)) continue; const ys = Math.max(hl(x, z), yA + (yB - yA) * (yB > yA ? (k + 1) / ns : k / ns)); MQ0.push([BX(2.4, .9, L / ns + .02), k % 2 ? '#c4b9a2' : '#a99e88', x, ys - .33, z, 0, 0, ry]); }
        for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t; if (!inB(x, z)) continue; const y = hl(x, z) + .1;
          for (const sd of [1, -1]) { const rx = x - dz * sd * 1.15, rz = z + dx * sd * 1.15; MQ0.push([BX(.06, .06, 1.2), '#2f7d46', rx, y + 1.15, rz, 0, 0, ry], [BX(.05, .05, 1.2), '#2f7d46', rx, y + .65, rz, 0, 0, ry]); if (k % 2 == 0) MQ0.push([BX(.06, 1.1, .06), '#2f7d46', rx, y + .62, rz, 0, 0, ry]); } } } } }
  { // V-3: Bursa kalesi suru (OSM yolu 253507002, Saltanat Kapı yanı): 6,5 m taş duvar + mazgal dişleri
    const W14 = TWOPI_RE / 2 ** 14, way = [[40.184786, 29.058264], [40.184776, 29.058179], [40.184828, 29.058113], [40.184899, 29.058108], [40.184918, 29.058213], [40.185035, 29.05818], [40.185021, 29.058076], [40.185167, 29.058028], [40.185234, 29.058006], [40.185354, 29.057846], [40.185438, 29.057812], [40.185444, 29.057741]].map(q => [MX(q[1]) - ax, MZ(q[0]) - az]);
    for (let i = 0; i < way.length - 1; i++) { const a = way[i], b = way[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, n = Math.max(1, Math.round(L / 2.4)), ry = Math.atan2(-dz, dx), sl = L / n;
      for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (x < 0 || x >= W14 || z < 0 || z >= W14) continue; const y = hl(x, z);
        const hq = hash(i * 17 + k, 5), ruin = i == 0 ? Math.max(0, 1 - (k + .5) / 3.2) : 0, H7 = 6.5 * (1 - ruin * .75) + (hq - .5) * .5;
        MQ0.push([BX(sl + .05, 3.4, 1.9), hq < .5 ? '#6f6656' : '#7a705f', x, y + .7, z, 0, 0, ry], [BX(sl + .05, H7 - 2.3, 1.7), (i + k) % 3 ? '#9b917e' : '#a39883', x, y + 2.4 + (H7 - 2.3) / 2, z, 0, 0, ry], [BX(sl + .05, .22, 1.8), '#5a5346', x, y + 4.3, z, 0, 0, ry], [BX(sl + .12, .34, 2.05), '#4f493e', x, y + H7 + .27, z, 0, 0, ry]);
        if (!ruin && hq > .18 && k % 2 == 0) MQ0.push([BX(sl * .78, 1.3 + hq * .7, 1.7), '#b3a892', x, y + H7 + .44 + (1.3 + hq * .7) / 2, z, 0, 0, ry]); } } }
  for (const [c, tk] of [[20, 'S'], [39, 'C'], [40, 'Y'], [42, 'Z']]) for (const q of PTS[c] || []) if (trees.length < 1500) trees.push([q[0], q[1], 0.8 + hash(q[0] | 0, q[1] | 0) * 0.5, tk]);
  if (QA.nocek != '1' && ckB[1] > -300 && ckB[0] < kX1 + 300 && ckB[3] > -300 && ckB[2] < kZ1 + 300) { // V-22 Çekirge: park kenarı (duvar + çit + sık ağaç), yol kenarı genç ağaçlar, bölünmüş yolda taş döşeli refüj / bitkili şev
    const RG = new Map(), rk = (x, z) => (Math.floor(x / 16) + 4096) * 8192 + Math.floor(z / 16) + 4096; roadsPts.forEach((q, ri) => { const tr = tile.roads[ri], r = T.r[ri]; if (!q || !tr || q.length < 2) return; const d = densify(q, 4), bh = roadsH[ri]; for (let i = 0; i < d.length; i++) { const p = d[i], n = d[Math.min(d.length - 1, i + 1)], m = d[Math.max(0, i - 1)], l = Math.hypot(n[0] - m[0], n[1] - m[1]) || 1, k = rk(p[0], p[1]); let L = RG.get(k); if (!L) RG.set(k, L = []); L.push([p[0], p[1], tr.w / 2, r[0], ri, (n[0] - m[0]) / l, (n[1] - m[1]) / l, r[3] ? 1 : 0, bh ? 1 : 0]); } });
    const near = (x, z, R, f) => { let b = null, bd = R; for (let gx = Math.floor((x - R) / 16); gx <= Math.floor((x + R) / 16); gx++) for (let gz = Math.floor((z - R) / 16); gz <= Math.floor((z + R) / 16); gz++) { const L = RG.get((gx + 4096) * 8192 + gz + 4096); if (L) for (const e of L) { if (f && !f(e)) continue; const d = Math.hypot(e[0] - x, e[1] - z); if (d < bd) { bd = d; b = e; } } } return b ? [bd, b] : null; };
    const inT = (x, z) => x > 0 && x < kX1 && z > 0 && z < kZ1, free = (x, z, m) => { const n = near(x, z, 14); if (n && n[0] < n[1][2] + m) return false; return !EG.size || acik(x, z, 2.5)[0] >= 0 && acik(x, z, 2.5)[0] >= 1.2; }; let nw = 0, npk = 0, nv = 0, nm = 0, nb = 0, nwv = 0; const VG = [], VC = [], vgc = new THREE.Color(AREA_COL.p).lerp(new THREE.Color('#ffffff'), .55), WH = new Map(), wk = (x, z) => Math.floor(x / 5) * 8192 + Math.floor(z / 5), wNear = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = WH.get(wk(x + i * 5, z + j * 5)); if (L) for (const e of L) if (Math.hypot(e[0] - x, e[1] - z) < 4.6) return true; } return false; }, wAdd = (x, z) => { const k = wk(x, z); let L = WH.get(k); if (!L) WH.set(k, L = []); L.push([x, z]); };
    for (const a of T.a || []) { if (a[0] != 'p') continue; const pts = decode(a, 1, ox, oy).map(p => [p[0] - ax, p[1] - az]); if (pts.length < 4 || !pts.some(p => p[0] > ckB[0] - 60 && p[0] < ckB[1] + 500 && p[1] > ckB[2] - 60 && p[1] < ckB[3] + 300)) continue; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } if ((x1 - x0) * (z1 - z0) < 40000) continue;
      for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 2) continue; const tx = (B[0] - A[0]) / L, tz = (B[1] - A[1]) / L; let nx = -tz, nz = tx; if (!pip(pts, (A[0] + B[0]) / 2 + nx * 3, (A[1] + B[1]) / 2 + nz * 3)) { nx = -nx; nz = -nz; } const ry = Math.atan2(-tz, tx), ns = Math.max(1, Math.round(L / 6)), sl = L / ns;
        for (let k = 0; k < ns; k++) { const t = (k + .5) * sl, x = A[0] + tx * t, z = A[1] + tz * t; if (!inT(x, z)) continue; const rn = near(x, z, 40, e => e[3] <= 6); if (!rn) continue;
          if (rn[0] < 30 && free(x + nx * 1.2, z + nz * 1.2, .6)) { const wx = x + nx * 1.2, wz = z + nz * 1.2, y = hl(wx, wz); MQS.push([BX(sl + .1, .8, .4), '#f1ebdd', wx, y + .4, wz, 0, 0, ry], [BX(sl + .1, .1, .5), '#cfc7b6', wx, y + .84, wz, 0, 0, ry]); MQ0.push([BX(sl + .1, 1.1, 1.0), k % 2 ? '#2f6b34' : '#356f38', wx + nx * 1.1, y + .65, wz + nz * 1.1, 0, 0, ry]); nw++; }
          for (const [off, sc] of [[5.5, 1.35], [12.5, 1.6], [20.5, 1.5]]) { if ((k + (off | 0)) % 2 && off > 6) continue; const h = hash(x * 3 + off | 0, z * 5 | 0), X = x + nx * (off + h * 3) + tx * (h - .5) * 4, Z = z + nz * (off + h * 3) + tz * (h - .5) * 4; if (!inT(X, Z) || !pip(pts, X, Z) || !free(X, Z, 2.5)) continue; trees.push([X, Z, sc + h * .4, h < .45 ? 'L' : h < .8 ? 'F' : 'P']); npk++; } } }
      for (let x = Math.max(4, x0); x < Math.min(kX1 - 4, x1) && npk < 1500; x += 13) for (let z = Math.max(4, z0); z < Math.min(kZ1 - 4, z1); z += 13) { const h = hash(x | 0, z | 0), X = x + h * 9, Z = z + hash(z | 0, x | 0) * 9; if (!pip(pts, X, Z) || !free(X, Z, 3)) continue; trees.push([X, Z, 1.2 + h * .6, h < .4 ? 'L' : h < .8 ? 'F' : 'P']); npk++; } }
    roadsPts.forEach((q, ri) => { const r = T.r[ri], tr = tile.roads[ri]; if (!q || !tr || r[0] > 4 || r[0] < 2 || (r[4] & 3)) return; const d = densify(q, 5.5), hw = tr.w / 2, bh = roadsH[ri];
      for (let i = 1; i < d.length - 1; i++) { const p = d[i], n = d[i + 1], l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1, fx = (n[0] - p[0]) / l, fz = (n[1] - p[1]) / l; if (!ckC(p[0], p[1]) || !inT(p[0], p[1])) continue;
        if (!bh) for (const sd of [1, -1]) { const x = p[0] - fz * sd * (hw + (tr.sw || 0) + 1.4), z = p[1] + fx * sd * (hw + (tr.sw || 0) + 1.4); if (!inT(x, z) || !free(x, z, .8) || near(x, z, 12, e => e[4] != ri && e[7] && Math.hypot(e[0] - x, e[1] - z) < e[2] + 9)) continue; const y0 = hl(x - fx * 2.8, z - fz * 2.8), y1 = hl(x + fx * 2.8, z + fz * 2.8); { const rz = Math.atan2(y1 - y0, 5.6), ry = Math.atan2(-fz, fx), ym = (y0 + y1) / 2; { const q = (u, v, yy) => [x + fx * u - fz * v, yy + .14, z + fz * u + fx * v], A = q(-2.875, -.75, y0), B = q(2.875, -.75, y1), C = q(2.875, .75, y1), D = q(-2.875, .75, y0); for (const t of [[A, C, B], [A, D, C]]) { const up = (t[1][2] - t[0][2]) * (t[2][0] - t[0][0]) - (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]) > 0; for (const v of up ? t : [t[0], t[2], t[1]]) { VG.push(v[0], v[1], v[2]); VC.push(vgc.r, vgc.g, vgc.b); } } } for (const e of [-.81, .81]) MQ0.push([BX(5.75, .16, .12), '#c9c5ba', x - fz * e, ym + .1, z + fx * e, 0, rz, ry]); /* v147: kesintisiz çim şerit, iki kenarı bordürlü */
            const wx = x - fz * sd * 2.3, wz = z + fx * sd * 2.3; if (i % 6 && inT(wx, wz) && free(wx, wz, 1.5) && !wNear(wx, wz) && !near(wx, wz, 14, g => g[4] != ri && Math.hypot(g[0] - wx, g[1] - wz) < g[2] + 4)) { const wy = (hl(wx - fx * 2.8, wz - fz * 2.8) + hl(wx + fx * 2.8, wz + fz * 2.8)) / 2, wr = Math.atan2(hl(wx + fx * 2.8, wz + fz * 2.8) - hl(wx - fx * 2.8, wz - fz * 2.8), 5.6); wAdd(wx, wz, ri); MQS.push([BX(5.75, .8, .36), i % 2 ? '#ede6d7' : '#f4eee1', wx, wy + .3, wz, 0, wr, ry]); MQ0.push([BX(5.75, .05, .05), '#24272a', wx, wy + 1.5, wz, 0, wr, ry], [BX(5.75, .04, .04), '#24272a', wx, wy + .85, wz, 0, wr, ry]); for (const t of [-2.3, -1.15, 0, 1.15, 2.3]) MQ0.push([BX(.05, .82, .05), '#24272a', wx + fx * t, wy + 1.1 + Math.tan(wr) * t, wz + fz * t]); nwv++; } } /* V-22b: villa bahçe duvarı + demir parmaklık */ if (i % 4 == 0) { trees.push([x, z, .62 + hash(x | 0, z | 0) * .2, 'S']); nv++; } }
        if (!r[3]) continue; const o = near(p[0], p[1], 36, e => e[4] > ri && e[7] && e[3] <= 4 && Math.abs(e[5] * fx + e[6] * fz) > .8 && Math.abs((e[0] - p[0]) * fx + (e[1] - p[1]) * fz) < 3); if (!o) continue; const e = o[1], gap = o[0] - hw - e[2]; if (gap < 2.2 || near((p[0] + e[0]) / 2, (p[1] + e[1]) / 2, 12, g => g[4] != ri && g[4] != e[4] && Math.hypot(g[0] - (p[0] + e[0]) / 2, g[1] - (p[1] + e[1]) / 2) < g[2] + 1)) continue;
        const ux = (e[0] - p[0]) / o[0], uz = (e[1] - p[1]) / o[0], mx = p[0] + ux * (hw + gap / 2), mz = p[1] + uz * (hw + gap / 2), ya = hl(p[0], p[1]), yb = hl(e[0], e[1]), ry = Math.atan2(-fz, fx);
        if (Math.abs(ya - yb) > 1.1) { const lo = ya < yb ? -1 : 1, bx = mx + ux * lo * (gap / 2 - .45), bz = mz + uz * lo * (gap / 2 - .45), yl = Math.min(ya, yb); MQ0.push([BX(5.7, 1.0, .55), i % 2 ? '#8f8878' : '#99917f', bx, yl + .5, bz, 0, 0, ry]); for (let k = 0; k < 2; k++) { const t = (k + .5) / 2, h = hash(i * 7 + k, ri), sx = mx + ux * (t - .5) * (gap - 1.6) + fx * (h - .5) * 4, sz = mz + uz * (t - .5) * (gap - 1.6) + fz * (h - .5) * 4; MQ0.push([IC(.9 + h * .7), ['#2f6b34', '#3d7a3a', '#28592c'][(i + k) % 3], sx, hl(sx, sz) + .5, sz]); } nb++; }
        else if (gap > 4) { const y = Math.max(ya, yb) + .2; MQ0.push([BX(5.7, .16, gap - .5), i % 2 ? '#a7a59f' : '#9d9b95', mx, y, mz, 0, 0, ry], [BX(5.7, .17, .14), '#eceae4', mx + ux * gap * .3, y, mz + uz * gap * .3, 0, 0, ry], [BX(5.7, .17, .14), '#eceae4', mx - ux * gap * .3, y, mz - uz * gap * .3, 0, 0, ry], [BX(5.7, .17, .22), '#a3352b', mx, y, mz, 0, 0, ry]); if (i % 3 == 0) MQ0.push([BX(.16, .17, gap - .6), '#eceae4', mx, y, mz, 0, 0, ry]); nm++; } } });
    if (VG.length) { const g = new THREE.BufferGeometry(), uv = []; for (let i = 0; i < VG.length; i += 3) uv.push(VG[i] / 5, VG[i + 2] / 5); g.setAttribute('position', new THREE.Float32BufferAttribute(VG, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(VC, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, CM(grassMat))); } // v148: çim şerit ada çimiyle aynı dokuda
    if (QA.dbg) console.log('ZEB CEKIRGE', key, 'duvar', nw, 'park ağacı', npk, 'yol ağacı', nv, 'refüj', nm, 'şev', nb, 'bahçe duvarı', nwv); }
  if (nlOn) { // V-23 Nilüfer arteri: çelik bariyer / turuncu esnek dikme, çim kenar + çiçek tarhı, çift kollu aydınlatma, yeşil korkuluk ve yeşil kabartma panelli duvar
    const RG = new Map(), rk = (x, z) => (Math.floor(x / 16) + 4096) * 8192 + Math.floor(z / 16) + 4096; roadsPts.forEach((q, ri) => { const tr = tile.roads[ri], r = T.r[ri]; if (!q || !tr || q.length < 2 || (r[4] & 2)) return; const d = densify(q, 4); for (let i = 0; i < d.length; i++) { const p = d[i], k = rk(p[0], p[1]); let L = RG.get(k); if (!L) RG.set(k, L = []); L.push([p[0], p[1], tr.w / 2 + (tr.sw || 0), r[0], ri]); } });
    const hit = (x, z, ri, m) => { for (let gx = Math.floor((x - 20) / 16); gx <= Math.floor((x + 20) / 16); gx++) for (let gz = Math.floor((z - 20) / 16); gz <= Math.floor((z + 20) / 16); gz++) { const L = RG.get((gx + 4096) * 8192 + gz + 4096); if (L) for (const e of L) if (e[4] != ri && Math.hypot(e[0] - x, e[1] - z) < e[2] + m) return e; } return null; };
    const inT = (x, z) => x > 0 && x < kX1 && z > 0 && z < kZ1, bos = (x, z) => !EG.size || acik(x, z, 2.5)[0] >= 1.2; let nbr = 0, ndk = 0, nlm = 0, ncc = 0, nrl = 0, npn = 0, nug = 0, ndr = 0; const VG = [], VC = [], vgc = new THREE.Color(AREA_COL.p).lerp(new THREE.Color('#ffffff'), .55);
    const lamp = (x, z, y, ry) => { MQ0.push([BX(.24, 11, .24), '#8d9399', x, y + 5.5, z, 0, 0, ry], [BX(.5, .5, .5), '#7c8288', x, y + .25, z, 0, 0, ry], [BX(.14, .14, 5.2), '#8d9399', x, y + 10.9, z, 0, 0, ry]); for (const e of [-1, 1]) MQ0.push([BX(.42, .12, 1.0), '#eef1f3', x + Math.sin(ry) * e * 2.5, y + 10.82, z + Math.cos(ry) * e * 2.5, 0, 0, ry]); nlm++; };
    roadsPts.forEach((q, ri) => { const r = T.r[ri], tr = tile.roads[ri]; if (!q || !tr || (r[0] != 2 && r[0] != 3) || (r[4] & 3) || roadsH[ri] || nbr + ndk > 2600) return; const d = densify(q, 6), hw = tr.w / 2 + (tr.sw || 0); let acc = 0;
      for (let i = 1; i < d.length - 1; i++) { const p = d[i], n = d[i + 1], l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1, fx = (n[0] - p[0]) / l, fz = (n[1] - p[1]) / l, ry = Math.atan2(-fz, fx); acc += l; if (!nlC(p[0], p[1]) || !inT(p[0], p[1])) continue; const yc = hl(p[0], p[1]), blk = Math.floor((acc + hash(ri, 3) * 300) / 110), dik = hash(ri * 7 + blk, 13) < .22; const fs = fsNm(r) && fsIn(p[0], p[1]);
        for (const sd of [1, -1]) { const ox = -fz * sd, oz = fx * sd; let gap = 99, oe = null; for (const o of [3, 7, 12, 18, 25]) { const e = hit(p[0] + ox * (hw + o), p[1] + oz * (hw + o), ri, .5); if (e) { gap = o; oe = e; break; } }
          if (fs) { const md = oe && oe[3] <= 3 && gap > 3; // V-24: bulvarda bariyer yok; kaldırımda camlı durak, 420 birimde bir yaya üst geçidi, refüjde çift kollu direk
            if (md) { if (ri < oe[4] && i % 6 == 0) { const mx = p[0] + ox * (hw + gap / 2 + .3), mz = p[1] + oz * (hw + gap / 2 + .3); if (!hit(mx, mz, -1, .3) && bos(mx, mz)) lamp(mx, mz, hl(mx, mz), ry); }
              if (ri < oe[4] && i % 70 == 35 && nug < 6) { const S = [p[0] - ox * (hw + 1.4), p[1] - oz * (hw + 1.4)], Lb = 2 * hw + gap + 2 * oe[2] + 2.8, E = [S[0] + ox * Lb, S[1] + oz * Lb], yd = yc + 6.6, r2 = Math.atan2(-oz, ox), mxx = (S[0] + E[0]) / 2, mzz = (S[1] + E[1]) / 2; if (bos(S[0], S[1]) && bos(E[0], E[1])) { nug++; if (QA.dbg) console.log('ZEB FSM üst geçit', iMZ(p[1] + az).toFixed(5) + ',' + iMX(p[0] + ax).toFixed(5), 'yön', (Math.atan2(fx, -fz) * 180 / Math.PI + 360 | 0) % 360, Lb | 0);
                  MQ0.push([BX(Lb + 3, .4, 3.2), '#c9ced3', mxx, yd, mzz, 0, 0, r2], [BX(Lb + 3, .5, .18), '#8d9399', mxx - fx * 1.6, yd - .1, mzz - fz * 1.6, 0, 0, r2], [BX(Lb + 3, .5, .18), '#8d9399', mxx + fx * 1.6, yd - .1, mzz + fz * 1.6, 0, 0, r2]);
                  for (const e of [-1.55, 1.55]) { MQ0.push([BX(Lb + 3, .07, .07), '#2f6fb0', mxx + fx * e, yd + 1.3, mzz + fz * e, 0, 0, r2], [BX(Lb + 3, .9, .04), '#a9cde0', mxx + fx * e, yd + .7, mzz + fz * e, 0, 0, r2]); }
                  for (let t = 0; t <= Lb + .1; t += Lb / Math.max(4, Math.round(Lb / 7))) for (const e of [-1.55, 1.55]) MQ0.push([BX(.1, 2.7, .1), '#2f6fb0', S[0] + ox * t + fx * e, yd + 1.5, S[1] + oz * t + fz * e, 0, 0, r2]);
                  MQ0.push([BX(Lb + 3.4, .12, 3.6), '#5d7f9a', mxx, yd + 2.9, mzz, 0, 0, r2]);
                  for (const t of [0, hw + gap / 2 + 1.4, Lb]) { const X = S[0] + ox * t, Z = S[1] + oz * t; MQ0.push([BX(.8, 6.4, .8), '#b9bec4', X, hl(X, Z) + 3.2, Z, 0, 0, r2]); }
                  for (const [Q, dr] of [[S, -1], [E, 1]]) { const sx = Q[0] + fx * dr * 6.6, sz = Q[1] + fz * dr * 6.6, yg = hl(Q[0] + fx * dr * 12, Q[1] + fz * dr * 12), rz2 = Math.atan2(yd - yg, 12) * -dr, Ls = Math.hypot(12, yd - yg); MQ0.push([BX(Ls, .3, 2.6), '#c9ced3', sx, (yd + yg) / 2, sz, 0, rz2, ry]); for (const e of [-1.25, 1.25]) MQ0.push([BX(Ls, .07, .07), '#2f6fb0', sx - fz * e, (yd + yg) / 2 + 1.1, sz + fx * e, 0, rz2, ry]); for (let k = 0; k < 14; k++) { const tt = (k + .5) / 14 * 12 * dr + fx * 0; MQ0.push([BX(.5, .12, 2.5), '#9aa0a7', Q[0] + fx * (dr * (k + .5) / 14 * 12 + dr * .6), yd - (yd - yg) * (k + .5) / 14 + .2, Q[1] + fz * (dr * (k + .5) / 14 * 12 + dr * .6), 0, 0, ry]); } } } }
              continue; }
            if (i % 44 == 20 && gap > 6) { const o = tr.sw ? tr.w / 2 + tr.sw * .62 : hw + 1.6, X = p[0] + ox * o, Z = p[1] + oz * o, Y = hl(X, Z) + (tr.sw ? .15 : 0); if (bos(X, Z)) { ndr++; if (QA.dbg) console.log('ZEB FSM durak', iMZ(Z + az).toFixed(5) + ',' + iMX(X + ax).toFixed(5), 'yol', iMZ(p[1] + az).toFixed(5) + ',' + iMX(p[0] + ax).toFixed(5), (Math.atan2(fx, -fz) * 180 / Math.PI + 360 | 0) % 360); MQ0.push([BX(4.4, .12, 1.8), '#3a4a57', X, Y + 2.62, Z, 0, 0, ry], [BX(4.4, 2.0, .06), '#9fc4d8', X + ox * .8, Y + 1.5, Z + oz * .8, 0, 0, ry], [BX(.06, 2.0, 1.5), '#9fc4d8', X - fx * 2.15 + ox * .05, Y + 1.5, Z - fz * 2.15 + oz * .05, 0, 0, ry], [BX(2.8, .1, .45), '#7a5a3c', X + ox * .45, Y + .55, Z + oz * .45, 0, 0, ry]);
                for (const e of [-2.1, 2.1]) for (const v of [-.75, .8]) MQ0.push([BX(.08, 2.6, .08), '#4a5560', X + fx * e + ox * v, Y + 1.3, Z + fz * e + oz * v, 0, 0, ry]); MQ0.push([BX(.08, 3, .08), '#4a5560', X + fx * 3.2 - ox * .6, Y + 1.5, Z + fz * 3.2 - oz * .6, 0, 0, ry], [BX(.6, .6, .06), '#2f6fb0', X + fx * 3.2 - ox * .6, Y + 2.8, Z + fz * 3.2 - oz * .6, 0, 0, ry]); } }
            continue; }
          const med = oe && (oe[3] <= 3) && gap > 3, x = p[0] + ox * (hw + .9), z = p[1] + oz * (hw + .9); if (gap <= 3 || !bos(x, z) || hit(x, z, ri, .6)) continue; const y = hl(x, z); if (Math.abs(y - yc) > 1.2) continue; const rz = Math.atan2(hl(x + fx * 3, z + fz * 3) - hl(x - fx * 3, z - fz * 3), 6);
          if (dik && !med) { for (const t of [-1.5, 1.5]) { const X = x + fx * t, Z = z + fz * t, Y = hl(X, Z); MQ0.push([BX(.13, .95, .13), '#ff6a14', X, Y + .48, Z, 0, 0, ry], [BX(.15, .16, .15), '#f4f4f0', X, Y + .72, Z, 0, 0, ry]); } ndk++; }
          else { MQ0.push([BX(l + .05, .3, .07), '#b9bec4', x, y + .62, z, 0, rz, ry], [BX(l + .05, .06, .11), '#9aa0a7', x, y + .62, z, 0, rz, ry], [BX(.12, .78, .14), '#7f858c', x + ox * .08, y + .39, z + oz * .08, 0, 0, ry]); nbr++; }
          if (med) { if (ri < oe[4] && i % 6 == 0) { const mx = p[0] + ox * (hw + gap / 2 + .3), mz = p[1] + oz * (hw + gap / 2 + .3); if (!hit(mx, mz, -1, .3) && bos(mx, mz)) lamp(mx, mz, hl(mx, mz), ry); } continue; }
          { const u = 2.6, X = p[0] + ox * (hw + u), Z = p[1] + oz * (hw + u); if (gap > 7 && bos(X, Z) && Math.abs(hl(X, Z) - yc) < 1.5) { const y0 = hl(X - fx * l / 2, Z - fz * l / 2), y1 = hl(X + fx * l / 2, Z + fz * l / 2), qq = (a, v, yy) => [X + fx * a + ox * v, yy + .12, Z + fz * a + oz * v], A = qq(-l / 2, -1.3, y0), B = qq(l / 2, -1.3, y1), C = qq(l / 2, 1.3, y1), D = qq(-l / 2, 1.3, y0); for (const t of [[A, C, B], [A, D, C]]) { const up = (t[1][2] - t[0][2]) * (t[2][0] - t[0][0]) - (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]) > 0; for (const v of up ? t : [t[0], t[2], t[1]]) { VG.push(v[0], v[1], v[2]); VC.push(vgc.r, vgc.g, vgc.b); } }
              if (i % 6 == 3 && !d.gM) lamp(X, Z, (y0 + y1) / 2, ry);
              if (gap > 12 && hash(ri * 3 + blk, 5) < .6 && i % 3) { const FX = p[0] + ox * (hw + 5.1), FZ = p[1] + oz * (hw + 5.1); if (bos(FX, FZ) && Math.abs(hl(FX, FZ) - yc) < 1.5) { const fy = hl(FX, FZ); MQ0.push([BX(l - .5, .22, 1.7), '#5a4632', FX, fy + .11, FZ, 0, rz, ry], [BX(l - .9, .3, 1.3), (i + blk) % 2 ? '#c2187a' : '#d81b8c', FX, fy + .3, FZ, 0, rz, ry], [BX(l - 1.6, .12, .7), '#e85aa8', FX, fy + .5, FZ, 0, rz, ry]); ncc++; } } } } } } });
    for (const w of NLW) { const L = Math.hypot(w[2] - w[0], w[3] - w[1]); if (L < 1.2 || L > 40) continue; const mx = (w[0] + w[2]) / 2, mz = (w[1] + w[3]) / 2, ym = (w[4] + w[5]) / 2, ry = Math.atan2(-(w[3] - w[1]), w[2] - w[0]), rz = Math.atan2(w[5] - w[4], L); if (!inT(mx, mz)) continue;
      MQ0.push([BX(L + .04, .07, .07), '#2f8a4e', mx, ym + 1.62, mz, 0, rz, ry], [BX(L + .04, .05, .05), '#2f8a4e', mx, ym + 1.28, mz, 0, rz, ry], [BX(.07, .78, .07), '#2f8a4e', mx, ym + 1.27, mz, 0, 0, ry]); nrl++;
      const h = Math.min(w[4] - w[6], w[5] - w[7]); if (w[8] == 2 && h > 1.7) { const ph = Math.min(h - .9, 2.3), X = mx + w[9] * .07, Z = mz + w[10] * .07; MQ0.push([BX(L * .84, ph, .08), '#3f8f5a', X, ym - .45 - ph / 2, Z, 0, rz, ry], [BX(L * .5, ph * .5, .14), '#63b07c', X, ym - .45 - ph / 2, Z, 0, rz, ry]); npn++; } }
    if (VG.length) { const g = new THREE.BufferGeometry(), uv = []; for (let i = 0; i < VG.length; i += 3) uv.push(VG[i] / 5, VG[i + 2] / 5); g.setAttribute('position', new THREE.Float32BufferAttribute(VG, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(VC, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, CM(grassMat))); }
    if (QA.dbg) console.log('ZEB NILUFER', key, 'bariyer', nbr, 'dikme', ndk, 'direk', nlm, 'çiçek', ncc, 'korkuluk', nrl, 'panel', npn, 'üst geçit', nug, 'durak', ndr); }
  if (atOn && pzB[1] > 0 && pzB[0] < kX1 && pzB[3] > 0 && pzB[2] < kZ1) { // V-25b meydan: soluk gri granit kaplama, yol kenarı bordür + baba + siyah lamba, saksılı ağaç + bank, çitli bahçe adaları; V-25c Ulu Cami güneyinde camlı durak
    const RG = new Map(), rk = (x, z) => (Math.floor(x / 16) + 4096) * 8192 + Math.floor(z / 16) + 4096; roadsPts.forEach((q, ri) => { const tr = tile.roads[ri], r = T.r[ri]; if (!q || !tr || q.length < 2 || (r[4] & 2)) return; const d = densify(q, 3); for (let i = 0; i < d.length; i++) { const p = d[i], k = rk(p[0], p[1]); let L = RG.get(k); if (!L) RG.set(k, L = []); L.push([p[0], p[1], tr.w / 2 + (tr.sw || 0), tr.yaya ? 99 : r[0], ri, tr.w / 2]); } });
    const rd = (x, z, ex, car) => { let b = 99; for (let gx = Math.floor((x - 30) / 16); gx <= Math.floor((x + 30) / 16); gx++) for (let gz = Math.floor((z - 30) / 16); gz <= Math.floor((z + 30) / 16); gz++) { const L = RG.get((gx + 4096) * 8192 + gz + 4096); if (L) for (const e of L) { if (e[4] === ex || car && e[3] > 9) continue; const d = Math.hypot(e[0] - x, e[1] - z) - (car ? e[5] : e[2]); if (d < b) b = d; } } return b; };
    const inT = (x, z) => x > 0 && x < kX1 && z > 0 && z < kZ1, ac = (x, z) => EG.size ? acik(x, z, 6)[0] : 9; let nk = 0, nbb = 0, nl = 0, ns = 0, nad = 0; const PV = [], PU = [];
    for (let x = Math.max(0, pzB[0]); x < Math.min(kX1, pzB[1]); x += 2.5) for (let z = Math.max(0, pzB[2]); z < Math.min(kZ1, pzB[3]); z += 2.5) { if (rd(x + 1.25, z + 1.25, -1, 1) < 1.5 || ac(x + 1.25, z + 1.25) < 0) continue; const q = [[x, z], [x + 2.5, z], [x + 2.5, z + 2.5], [x, z + 2.5]].map(p => [p[0], hl(p[0], p[1]) + .37, p[1]]); for (const t of [[0, 2, 1], [0, 3, 2]]) for (const k of t) { PV.push(q[k][0], q[k][1], q[k][2]); PU.push(q[k][0] / 6, q[k][2] / 6); } nk++; }
    if (PV.length) { if (!window.__pzMat) window.__pzMat = new THREE.MeshLambertMaterial({color: '#a9acb0', map: ctex(256, 256, (g, w, h) => { g.fillStyle = '#c9cbcc'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { const v = 196 + Math.random() * 22; g.fillStyle = `rgb(${v},${v + 1},${v + 3})`; g.fillRect(x + 1, y + 1, 62, 62); } for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '70,72,78' : '255,255,255'},${Math.random() * .1})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3}); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(PV, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(PU, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, window.__pzMat); m.receiveShadow = true; grp.add(m); }
    roadsPts.forEach((q, ri) => { const r = T.r[ri], tr = tile.roads[ri]; if (!q || !tr || r[0] > 9 || (r[4] & 3) || roadsH[ri] || tr.yaya) return; const d = densify(q, 3), hw = tr.w / 2 + .3;
      for (let i = 1; i < d.length - 1; i++) { const p = d[i], n = d[i + 1], m = d[i - 1], l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1, l2 = Math.hypot(n[0] - m[0], n[1] - m[1]) || 1, fx = (n[0] - m[0]) / l2, fz = (n[1] - m[1]) / l2, ry = Math.atan2(-fz, fx); if (!pzIn(p[0], p[1]) || !inT(p[0], p[1])) continue;
        for (const sd of [1, -1]) { const ox = -fz * sd, oz = fx * sd, kx_ = p[0] + ox * (hw + .15), kz_ = p[1] + oz * (hw + .15); if (i < 3 || i > d.length - 4 || rd(kx_, kz_, ri, 1) < 5 || ac(kx_, kz_) < .5) continue; /* v156: kavşak ağzında bordür/baba/lamba yok */ const y = hl(kx_, kz_);
          MQ0.push([BX(l + .35, .5, .3), '#b4b2ab', kx_, y + .16, kz_, 0, 0, ry]);
          const bx = p[0] + ox * (hw + .65), bz = p[1] + oz * (hw + .65), by = hl(bx, bz); if (i % 2 == 0) { MQ0.push([CY(.15, .18, .72, 8), '#8f8b83', bx, by + .56, bz, 0, 0, 0], [SP(.16), '#8f8b83', bx, by + .94, bz, 0, 0, 0]); nbb++; }
          if (i % 7 == 3 && (sd == 1 || tr.w >= 9)) { const lx = p[0] + ox * (hw + 1.2), lz = p[1] + oz * (hw + 1.2), ly = hl(lx, lz); MQ0.push([CY(.07, .11, 5.2, 8), '#1d1d1f', lx, ly + 2.8, lz, 0, 0, 0], [BX(.42, .55, .42), '#f3e9c8', lx, ly + 5.65, lz, 0, 0, 0], [BX(.56, .1, .56), '#1d1d1f', lx, ly + 5.98, lz, 0, 0, 0], [BX(.3, .12, .3), '#1d1d1f', lx, ly + 5.35, lz, 0, 0, 0]); nl++; } } } });
    for (let x = Math.max(6, pzB[0]); x < Math.min(kX1 - 6, pzB[1]) && ns < 34; x += 24) for (let z = Math.max(6, pzB[2]); z < Math.min(kZ1 - 6, pzB[3]); z += 24) { const h = hash(x | 0, z | 0), X = x + h * 8, Z = z + hash(z | 0, x | 0) * 8; if (rd(X, Z) < 6 || ac(X, Z) < 3.5) continue; const y = hl(X, Z); MQ0.push([BX(2.2, .6, 2.2), '#c6c4bc', X, y + .3, Z, 0, 0, 0], [BX(1.9, .1, 1.9), '#4a3b2a', X, y + .62, Z, 0, 0, 0], [BX(2.1, .1, .5), '#7a5a3c', X + 2.6, y + .5, Z, 0, 0, 0], [BX(.1, .5, .5), '#2b2b2b', X + 1.7, y + .25, Z, 0, 0, 0], [BX(.1, .5, .5), '#2b2b2b', X + 3.5, y + .25, Z, 0, 0, 0]); trees.push([X, Z, 1 + h * .3, 'S']); ns++; }
    { const IS = []; for (let x = Math.max(8, pzB[0]); x < Math.min(kX1 - 8, MX(29.0600) - ax) && IS.length < 5; x += 9) for (let z = Math.max(8, pzB[2]); z < Math.min(kZ1 - 8, pzB[3]) && IS.length < 5; z += 9) { const r0 = rd(x, z); if (r0 < 7 || r0 > 16 || ac(x, z) < 6 || IS.some(q => Math.hypot(q[0] - x, q[1] - z) < 24)) continue; IS.push([x, z]); const y = hl(x, z), R = 5.2; MQ0.push([CY(R, R, .3, 22), '#bcbab2', x, y + .15, z, 0, 0, 0], [CY(R - .35, R - .35, .36, 22), '#5f8c42', x, y + .18, z, 0, 0, 0]); for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; MQ0.push([BX(2.0, .7, .7), k % 2 ? '#2f6b34' : '#356f38', x + Math.cos(a) * (R - 1), y + .7, z + Math.sin(a) * (R - 1), 0, 0, -a + Math.PI / 2]); } trees.push([x, z, 1.7, 'L']); nad++; } }
    if (QA.nokta && QA.dbg) { const [la, lo] = QA.nokta.split(',').map(Number), X = MX(lo) - ax, Z = MZ(la) - az; if (inT(X, Z)) { let bb = null, bd = 99; for (const L of RG.values()) for (const e of L) { const dd = Math.hypot(e[0] - X, e[1] - Z) - e[5]; if (dd < bd) { bd = dd; bb = e; } } console.log('ZEB ATATURK meydan nokta', 'rd', rd(X, Z, -1, 1).toFixed(1), 'ac', ac(X, Z), 'pz', pzIn(X, Z), bb && [bd.toFixed(1), 'sınıf', bb[3], 'yarı', bb[5], T.r[bb[4]][1] >= 0 ? T.n[T.r[bb[4]][1]] : '-', 'bayrak', T.r[bb[4]][4]].join(' ')); } }
    if (tile.parkS) tile.parkS = tile.parkS.filter(c => !pzIn(c[0] - ax, c[1] - az)); // meydanda park etmiş araç olmaz
    { const TX = MX(29.06135) - ax, TZ = MZ(40.18350) - az; let b = null, bd = 60; roadsPts.forEach((q, ri) => { const r = T.r[ri], tr = tile.roads[ri]; if (!q || !tr || !/Atatürk Cad/.test(r[1] >= 0 ? T.n[r[1]] : '')) return; const d = densify(q, 3); for (let i = 1; i < d.length - 1; i++) { const dd = Math.hypot(d[i][0] - TX, d[i][1] - TZ); if (dd < bd) { bd = dd; b = [d[i], d[i + 1], tr, ri]; } } });
      if (b && inT(b[0][0], b[0][1])) { const [p, n, tr, ri] = b, l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1, fx = (n[0] - p[0]) / l, fz = (n[1] - p[1]) / l, ry = Math.atan2(-fz, fx); let sd = 1; if (iMZ(p[1] + fx * 5 + az) > iMZ(p[1] + az)) sd = -1; const ox = -fz * sd, oz = fx * sd; let o = tr.w / 2 + (tr.sw ? tr.sw * .62 : 1.6); for (let k = 0; k < 10 && (rd(p[0] + ox * o, p[1] + oz * o, ri) < .8); k++) o += 1.2; const X = p[0] + ox * o, Z = p[1] + oz * o, Y = hl(X, Z) + .15;
        MQ0.push([BX(4.4, .12, 1.8), '#3a4a57', X, Y + 2.62, Z, 0, 0, ry], [BX(4.4, 2.0, .06), '#9fc4d8', X + ox * .8, Y + 1.5, Z + oz * .8, 0, 0, ry], [BX(.06, 2.0, 1.5), '#9fc4d8', X - fx * 2.15 + ox * .05, Y + 1.5, Z - fz * 2.15 + oz * .05, 0, 0, ry], [BX(2.8, .1, .45), '#7a5a3c', X + ox * .45, Y + .55, Z + oz * .45, 0, 0, ry], [BX(2.2, .1, .45), '#7a5a3c', X + fx * 5, Y + .5, Z + fz * 5, 0, 0, ry]); for (const e of [-2.1, 2.1]) for (const v of [-.75, .8]) MQ0.push([BX(.08, 2.6, .08), '#4a5560', X + fx * e + ox * v, Y + 1.3, Z + fz * e + oz * v, 0, 0, ry]);
        if (QA.dbg) console.log('ZEB ATATURK durak', iMZ(Z + az).toFixed(5) + ',' + iMX(X + ax).toFixed(5), 'kenar', o.toFixed(1)); } }
    if (QA.dbg) console.log('ZEB ATATURK meydan', key, 'kaplama', nk, 'baba', nbb, 'lamba', nl, 'saksı', ns, 'ada', nad); }
  if (atOn && QA.nobz != '1' && bzB[1] > 0 && bzB[0] < kX1 && bzB[3] > 0 && bzB[2] < kZ1) { // V-26 çarşı sokakları: koyu gri-yeşil küp taş + krem mermer bant; yaya sokaklarında tezgâh, askılık, el arabası; araç yok
    const RG = new Map(), rk = (x, z) => (Math.floor(x / 16) + 4096) * 8192 + Math.floor(z / 16) + 4096; roadsPts.forEach((q, ri) => { const tr = tile.roads[ri], r = T.r[ri]; if (!q || !tr || q.length < 2 || (r[4] & 2) || tr.yaya || r[0] > 9) return; const d = densify(q, 3); for (const p of d) { const k = rk(p[0], p[1]); let L = RG.get(k); if (!L) RG.set(k, L = []); L.push([p[0], p[1], tr.w / 2]); } });
    const rd = (x, z) => { let b = 99; for (let gx = Math.floor((x - 24) / 16); gx <= Math.floor((x + 24) / 16); gx++) for (let gz = Math.floor((z - 24) / 16); gz <= Math.floor((z + 24) / 16); gz++) { const L = RG.get((gx + 4096) * 8192 + gz + 4096); if (L) for (const e of L) { const d = Math.hypot(e[0] - x, e[1] - z) - e[2]; if (d < b) b = d; } } return b; };
    const HDL = HAND.filter(m => m.hall && Math.abs(m.x - ax) < 4000 && Math.abs(m.z - az) < 4000).map(m => { const q = m.q * Math.PI / 180; return [m.x - ax, m.z - az, Math.sin(q), -Math.cos(q), m.hall[0] / 2 + 3, m.hall[1] / 2 + 3]; }), inHd = (x, z) => HDL.some(e => { const rx = x - e[0], rz = z - e[1]; return Math.abs(rx * e[2] + rz * e[3]) < e[4] && Math.abs(-rx * e[3] + rz * e[2]) < e[5]; }); const inT = (x, z) => x > 0 && x < kX1 && z > 0 && z < kZ1, ac = (x, z) => EG.size ? acik(x, z, 6)[0] : 9, PV = [], PU = []; let nk = 0, nst = 0, nar = 0;
    for (let x = Math.max(0, bzB[0]); x < Math.min(kX1, bzB[1]); x += 2.5) for (let z = Math.max(0, bzB[2]); z < Math.min(kZ1, bzB[3]); z += 2.5) { if (rd(x + 1.25, z + 1.25) < 1.5 || ac(x + 1.25, z + 1.25) < 0 || inHd(x + 1.25, z + 1.25) || pzIn(x, z)) continue; const q = [[x, z], [x + 2.5, z], [x + 2.5, z + 2.5], [x, z + 2.5]].map(p => [p[0], hl(p[0], p[1]) + .37, p[1]]); for (const t of [[0, 2, 1], [0, 3, 2]]) for (const k of t) { PV.push(q[k][0], q[k][1], q[k][2]); PU.push(q[k][0] / 2.2, q[k][2] / 2.2); } nk++; }
    if (PV.length) { if (!window.__bzMat) window.__bzMat = new THREE.MeshLambertMaterial({color: '#b9bcb6', map: ctex(256, 256, (g, w, h) => { g.fillStyle = '#5f6a62'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { const v = 84 + Math.random() * 26; g.fillStyle = `rgb(${v},${v + 9},${v + 2})`; g.fillRect(x + 1, y + 1, 14, 14); } }), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3}); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(PV, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(PU, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, window.__bzMat); m.receiveShadow = true; grp.add(m); }
    roadsPts.forEach((q, ri) => { const tr = tile.roads[ri]; if (!q || !tr || !tr.yaya || nst > 260) return; const d = densify(q, 5.5), hw = Math.max(1.6, tr.w / 2);
      for (let i = 1; i < d.length - 1; i++) { const p = d[i], n = d[i + 1], l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1, fx = (n[0] - p[0]) / l, fz = (n[1] - p[1]) / l, ry = Math.atan2(-fz, fx); if (!bzIn(p[0], p[1]) || !inT(p[0], p[1]) || inHd(p[0], p[1])) continue;
        { const y = hl(p[0], p[1]) + .39, bo = Math.max(1.2, hw - .2); for (const e of [-1, 1]) { const X = p[0] - fz * e * bo, Z = p[1] + fx * e * bo; if (ac(X, Z) > .3 && ac(p[0], p[1]) < 5.2) MQ0.push([BX(l + .1, .02, .5), '#7f7969', X, hl(X, Z) + .385, Z, 0, 0, ry]); } if (i % 2 == 0 && ac(p[0], p[1]) < 5.2) MQ0.push([BX(.45, .02, 2 * bo), '#7f7969', p[0], y, p[1], 0, 0, ry]); } /* v159: şerit sokak yönünde: iki kenar bandı + ~8 m'de bir enine bant */
        for (const sd of [1, -1]) { const h = hash(ri * 13 + i, sd + 3); if (h < .3) continue; let o = hw + .4, a0 = ac(p[0] - fz * sd * o, p[1] + fx * sd * o); for (let k = 0; k < 5 && a0 > 2.2; k++) { o += 1.2; a0 = ac(p[0] - fz * sd * o, p[1] + fx * sd * o); } if (a0 < .7 || a0 > 2.4) continue; const X = p[0] - fz * sd * o, Z = p[1] + fx * sd * o, Y = hl(X, Z) + .37; if (rd(X, Z) < 1) continue; nst++;
          if (h < .62) { MQ0.push([BX(2.6, .08, 1.1), '#d9cfb8', X, Y + .85, Z, 0, 0, ry], [BX(2.4, .5, .9), '#6b5a48', X, Y + .5, Z, 0, 0, ry]); for (let c = 0; c < 4; c++) MQ0.push([BX(.5, .12 + (c % 2) * .08, .8), ['#b23a3a', '#2f6fb0', '#e0c23a', '#f1ead6', '#2d7a5a', '#8a3a7a'][(c + i + ri) % 6], X + fx * (c - 1.5) * .6, Y + .97, Z + fz * (c - 1.5) * .6, 0, 0, ry]); }
          else if (h < .93) { MQ0.push([BX(2.2, .05, .05), '#8d9399', X, Y + 1.7, Z, 0, 0, ry], [BX(.05, 1.7, .5), '#8d9399', X + fx * 1.1, Y + .85, Z + fz * 1.1, 0, 0, ry], [BX(.05, 1.7, .5), '#8d9399', X - fx * 1.1, Y + .85, Z - fz * 1.1, 0, 0, ry]); for (let c = 0; c < 6; c++) MQ0.push([BX(.3, 1.0 + (c % 3) * .12, .42), ['#1f3d5c', '#b23a3a', '#f1ead6', '#3a3a3a', '#c98a2a', '#6a8f4f'][(c + i) % 6], X + fx * (c - 2.5) * .35, Y + 1.15 - (c % 3) * .06, Z + fz * (c - 2.5) * .35, 0, 0, ry]); }
          else if (nar < 3) { nar++; MQ0.push([BX(1.5, .6, .9), '#f4f4ee', X, Y + .8, Z, 0, 0, ry], [BX(1.5, .14, .9), '#2f8a4e', X, Y + 1.15, Z, 0, 0, ry], [BX(1.7, .06, 1.1), '#2f8a4e', X, Y + 2.1, Z, 0, 0, ry], [BX(.05, 1, .05), '#c9ced3', X + fx * .7, Y + 1.6, Z + fz * .7, 0, 0, ry], [BX(.05, 1, .05), '#c9ced3', X - fx * .7, Y + 1.6, Z - fz * .7, 0, 0, ry], [CY(.32, .32, .08, 10), '#2b2b2b', X + fx * .5, Y + .32, Z + fz * .5, Math.PI / 2, 0, ry], [CY(.32, .32, .08, 10), '#2b2b2b', X - fx * .5, Y + .32, Z - fz * .5, Math.PI / 2, 0, ry]); } } } });
    { let nbd = 0; const F = .8; for (let x = Math.max(0, bzB[0]); x < Math.min(kX1, bzB[1]); x += 2.4) for (let z = Math.max(0, bzB[2]); z < Math.min(kZ1, bzB[3]); z += 2.4) { const a0 = ac(x + 1.2, z + 1.2); if (a0 < 2.4 || a0 > 7.6 || pzIn(x, z)) continue; for (let u = 0; u < 3; u++) for (let v = 0; v < 3; v++) { const X = x + (u + .5) * F, Z = z + (v + .5) * F, a = ac(X, Z); if (a < 4.6 || a >= 5.4 || rd(X, Z) < 3 || inHd(X, Z) || HANS.some(m => Math.hypot(m.x - ax - X, m.z - az - Z) < 80)) continue; /* v169: han cephesi önünde bant sürekli olmuyor → orada yok */ MQ0.push([BX(F, .02, F), '#7f7969', X, hl(X, Z) + .385, Z, 0, 0, 0]); nbd++; } } if (QA.dbg) console.log('ZEB CARSI meydan bandı', nbd); } // v161: zeminle aynı düzlemde ~0,6 m'lik tek çerçeve bandı
    { let ntb = 0, nrl = 0, nbb = 0; const L0 = MX(29.0615) - ax, L1 = MX(29.0636) - ax, bx0 = Math.max(0, bzB[0]), bz0 = Math.max(0, bzB[2]), stt = (X, Z) => { if (X < bx0 || Z < bz0 || X >= Math.min(kX1, bzB[1]) || Z >= Math.min(kZ1, bzB[3])) return 0; const x = bx0 + Math.floor((X - bx0) / 2.5) * 2.5, z = bz0 + Math.floor((Z - bz0) / 2.5) * 2.5; return !(rd(x + 1.25, z + 1.25) < 1.5 || ac(x + 1.25, z + 1.25) < 0 || inHd(x + 1.25, z + 1.25) || pzIn(x, z)); }, OR = []; roadsPts.forEach((q, rj) => { const r = T.r[rj], tr = tile.roads[rj]; if (!q || !tr || r[0] > 9 || /Atatürk Cad/.test(r[1] >= 0 ? T.n[r[1]] : '')) return; for (let i = 1; i < q.length; i++) if (Math.max(q[i][0], q[i - 1][0]) > L0 - 30 && Math.min(q[i][0], q[i - 1][0]) < L1 + 30) OR.push([q[i - 1][0], q[i - 1][1], q[i][0], q[i][1], tr.w / 2 + 8.2]); }); const nrX = (x, z) => OR.some(e => { const dx = e[2] - e[0], dz = e[3] - e[1], t = Math.max(0, Math.min(1, ((x - e[0]) * dx + (z - e[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(e[0] + dx * t - x, e[1] + dz * t - z) < e[4]; }) || (PTS[25] || []).some(c => Math.hypot(c[0] - x, c[1] - z) < 4.5); roadsPts.forEach((q, ri) => { const r = T.r[ri], tr = tile.roads[ri]; if (!q || !tr || !tr.sw || !/Atatürk Cad/.test(r[1] >= 0 ? T.n[r[1]] : '')) return; const d = densify(q, 3.3), pv = {}; for (let i = 1; i < d.length - 1; i++) { const p = d[i], n = d[i + 1], l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1, fx = (n[0] - p[0]) / l, fz = (n[1] - p[1]) / l, ry = Math.atan2(-fz, fx); if (p[0] < L0 || p[0] > L1 || !inT(p[0], p[1])) continue;
          for (const sd of [1, -1]) { const ox = -fz * sd, oz = fx * sd, k = tr.w / 2 + .15; let L = 0; while (L < 14 && ac(p[0] + ox * (k + L + .5), p[1] + oz * (k + L + .5)) > .3 && (L < 1 || rd(p[0] + ox * (k + L + .5), p[1] + oz * (k + L + .5)) > 1)) L += .5; if (L < 1.5) { pv[sd] = 0; continue; } const kz0 = iMZ(p[1] + oz * 6 + az) > iMZ(p[1] + az) && p[0] > MX(29.0619) - ax && p[0] < MX(29.0632) - ax; if (kz0) L = Math.min(L, tr.sw + .1); for (let t = 0; t < L; t++) { const s_ = Math.min(1, L - t), X = p[0] + ox * (k + t + s_ / 2), Z = p[1] + oz * (k + t + s_ / 2); MQ0.push([BX(.52, .012, s_), '#7e3a2a', X, hl(X, Z) + (stt(X, Z) ? .392 : .172), Z, 0, 0, ry]); } ntb++; if (i % 2 == 0 && !nrX(p[0] + fx * 1.65, p[1] + fz * 1.65)) { const BXx = p[0] + ox * (k + .45) + fx * 1.65, BZz = p[1] + oz * (k + .45) + fz * 1.65, by = hl(BXx, BZz) + (stt(BXx, BZz) ? .37 : .15); MQ0.push([CY(.15, .18, .72, 8), '#8f8b83', BXx, by + .36, BZz, 0, 0, 0], [SP(.16), '#8f8b83', BXx, by + .74, BZz, 0, 0, 0]); nbb++; }
            const kuz = iMZ(p[1] + oz * 6 + az) > iMZ(p[1] + az), RX = p[0] + ox * (k + tr.sw + .3), RZ = p[1] + oz * (k + tr.sw + .3), ok = kuz && p[0] > MX(29.0619) - ax && p[0] < MX(29.0632) - ax && ac(RX, RZ) > 2.5 && rd(RX, RZ) > .5; if (ok) { const y = hl(RX, RZ) + .37, a = pv[sd]; MQ0.push([BX(.035, .72, .035), '#1d1d1f', RX, y + .36, RZ, 0, 0, ry]); if (a) { const sl = Math.hypot(RX - a[0], RZ - a[1]); if (sl < 8) { const rr = Math.atan2(-(RZ - a[1]), RX - a[0]), mx_ = (RX + a[0]) / 2, mz_ = (RZ + a[1]) / 2, my = (y + a[2]) / 2; MQ0.push([BX(sl + .03, .035, .035), '#1d1d1f', mx_, my + .7, mz_, 0, 0, rr], [BX(sl + .03, .025, .025), '#1d1d1f', mx_, my + .38, mz_, 0, 0, rr]); nrl++; } } pv[sd] = [RX, RZ, y]; } else pv[sd] = 0; } } }); if (QA.dbg) console.log('ZEB CARSI kaldırım', 'kiremit bant', ntb, 'korkuluk', nrl, 'baba', nbb); } // v161: kaldırım boyunca tam genişlikte kiremit bantlar, taş babalar, parça parça değil uç uca korkuluk
    if (tile.parkS) tile.parkS = tile.parkS.filter(c => !bzIn(c[0] - ax, c[1] - az));
    if (QA.dbg) console.log('ZEB CARSI', key, 'kaplama', nk, 'tezgâh', nst, 'el arabası', nar); }
  { gkd(ax + kX1 / 2, az + kZ1 / 2); if (GKD && GKD.x1 > ax && GKD.x0 < ax + kX1 && GKD.z1 > az && GKD.z0 < az + kZ1) { // V-21: vadi sık yapraklı ağaçla dolu; tepeleri sokak kotuna ulaşır
      const GR = []; roadsPts.forEach((q, ri) => { if (q && T.r[ri].gk) GR.push([densify(q, 3), (tile.roads[ri] ? tile.roads[ri].w : 8) + (T.r[ri].yaya ? 9 : 0)]); }); let ng = 0;
      for (let x = Math.max(0, GKD.x0 - ax); x < Math.min(kX1, GKD.x1 - ax); x += 5.5) for (let z = Math.max(0, GKD.z0 - az); z < Math.min(kZ1, GKD.z1 - az); z += 5.5) { const X = x + hash(x | 0, z | 0) * 4, Z = z + hash(z | 0, x | 0) * 4, cv = gkd(X + ax, Z + az); if (cv < 2.2) continue;
        if (GR.some(([d, w]) => d.some(p => Math.hypot(p[0] - X, p[1] - Z) < w / 2 + 8.5))) continue; const h = hash(X * 3 | 0, Z * 7 | 0); trees.push([X, Z, Math.max(.9, Math.min(2.1, (cv + 1 + h * 3) / 8)), h < .6 ? 'F' : 'L']); ng++; }
      // köprü korkulukları: siyah demir + küçük bayrak dizisi (taşıt köprüleri)
      roadsPts.forEach((q, ri) => { const r = T.r[ri], tr = tile.roads[ri], bh = roadsH[ri]; if (!q || !r.gk || !tr || !bh || r[0] > 8) return; const d = densify(q, 2), hw = tr.w / 2 + 1.75; let D = 0, L = 0; for (let i = 1; i < q.length; i++) L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
        const yAt = t => { let c = 0; for (let i = 1; i < q.length; i++) { const l = Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); if (c + l >= t || i == q.length - 1) return bh[i - 1] + (bh[i] - bh[i - 1]) * Math.max(0, Math.min(1, (t - c) / (l || 1))); c += l; } return bh[0]; };
        for (let i = 1; i < d.length; i++) { const a = d[i - 1], b = d[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; D += l; if (gkd(mx + ax, mz + az) < .4) continue; const ry = Math.atan2(-dz, dx), y = yAt(D - l / 2);
          for (const sd of [1, -1]) { const x = mx - dz / l * hw * sd, z = mz + dx / l * hw * sd; MQ0.push([BX(l + .08, .5, 1.9), '#b9b3a6', mx - dz / l * (hw - .85) * sd, y - .05, mz + dx / l * (hw - .85) * sd, 0, 0, ry]); /* taş kaldırım */ MQ0.push([BX(l + .05, .07, .07), '#1d1f22', x, y + 1.25, z, 0, 0, ry], [BX(l + .05, .05, .05), '#1d1f22', x, y + .45, z, 0, 0, ry], [BX(.07, 1.1, .07), '#1d1f22', x, y + .72, z, 0, 0, ry]); for (const t of [-.5, 0, .5]) MQ0.push([BX(.03, .78, .03), '#1d1f22', x + dx / l * t, y + .85, z + dz / l * t]);
            if (i % 2) MQ0.push([BX(.42, .28, .02), '#d81e2c', x, y + 1.62, z, 0, 0, ry], [BX(.03, .5, .03), '#1d1f22', x - dx / l * .24, y + 1.5, z - dz / l * .24]); } } });
      // Irgandı Köprüsü: taş kemer + üstünde iki sıra kiremit çatılı küçük dükkân (arastalı köprü)
      { const A = [MX(29.070726) - ax, MZ(40.182083) - az], B = [MX(29.070971) - ax, MZ(40.181767) - az]; if (A[0] > 0 && A[0] < kX1 && A[1] > 0 && A[1] < kZ1) { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, cx = (A[0] + B[0]) / 2, cz = (A[1] + B[1]) / 2, ry = Math.atan2(-uz, ux), nat = p => hl(p[0], p[1]) + gkd(p[0] + ax, p[1] + az), yA = nat(A), yB = nat(B), yU = u => yA + (yB - yA) * (u / L + .5), yF = hl(cx, cz);
          const ST = '#f6f1e6', ST2 = '#d6cebf', SK = {'#f6f1e6': 1, '#d6cebf': 1, '#e6dfd0': 1, '#ece6d8': 1}, P = (g, c, u, y, v, rx, rz) => (SK[c] ? MQW : MQ0).push([g, c, cx + ux * u - uz * v, y, cz + uz * u + ux * v, rx || 0, rz || 0, ry]), yM = yU(0); /* v148: taş parçalar kesme taş dokulu */
          const sl0 = Math.atan2(yB - yA, L); P(BX(L + .6, .5, 11.4), ST, 0, yM - .22, 0, 0, sl0); for (const sd of [1, -1]) P(BX(L + .6, .3, .5), ST2, 0, yM - .6, sd * 5.6, 0, sl0); // tabliye + silme
          const ar = L / 2 - 7, rise = Math.min(yM - yF - 1.6, ar * .8), y0 = yM - 1.1 - rise, NS = 12; for (let k = 0; k < NS; k++) { const t0 = Math.PI * k / NS, t1 = Math.PI * (k + 1) / NS, u0 = -ar * Math.cos(t0), u1 = -ar * Math.cos(t1), h0 = y0 + rise * Math.sin(t0), h1 = y0 + rise * Math.sin(t1), sl = Math.hypot(u1 - u0, h1 - h0); P(BX(sl + .3, .9, 11), ST2, (u0 + u1) / 2, (h0 + h1) / 2, 0, 0, Math.atan2(h1 - h0, u1 - u0)); const top = yU((u0 + u1) / 2) - .4, hm = (h0 + h1) / 2 + .3; if (top - hm > .3) P(BX(Math.abs(u1 - u0) + .1, top - hm, 10.6), ST, (u0 + u1) / 2, (top + hm) / 2, 0); }
          for (const sd of [1, -1]) { const u = sd * (ar + 4.5); const yt = Math.min(yU(u - 4.7), yU(u + 4.7)) - .45; P(BX(9.4, yt - yF + 3, 11), ST, u, (yt + yF - 3) / 2, 0); } // kıyı ayakları
          const n = Math.floor((L - 6) / 3.5), TB = '#6a4a30', TB2 = '#4d3522'; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 3.5, y = yU(u); for (const sd of [1, -1]) { const v = sd * 3.95, fi = v - sd * 1.5; // dükkân: altta taş kemerli göz, üstte ahşap kat + küçük pencereler
              P(BX(3.4, 2.5, 3.0), ST, u, y + 1.25, v); P(BX(2.5, 1.75, .12), '#2e241b', u, y + .9, fi - sd * .03); for (const e of [-1, 1]) { P(BX(.42, 2.5, .3), ST2, u + e * 1.5, y + 1.25, fi - sd * .1); P(BX(1.0, .3, .3), ST2, u + e * .82, y + 1.98, fi - sd * .1, 0, -e * .5); } P(BX(.9, .3, .3), ST2, u, y + 2.22, fi - sd * .1);
              P(BX(3.5, 1.9, 3.3), TB, u, y + 3.45, v - sd * .1); P(BX(3.5, .14, 3.4), TB2, u, y + 2.52, v - sd * .12); for (const fz of [fi - sd * .28, v + sd * 1.57]) { for (const e of [-.8, .8]) { P(BX(.62, .8, .08), '#e9e2cf', u + e, y + 3.55, fz); P(BX(.44, .6, .1), '#33424d', u + e, y + 3.55, fz); } for (const e of [-1.7, 0, 1.7]) P(BX(.1, 1.9, .1), TB2, u + e, y + 3.45, fz); }
              P(BX(3.6, .16, 2.5), '#b5553a', u, y + 4.85, v - sd * 1.1, -sd * .42); P(BX(3.6, .16, 2.5), '#a94e35', u, y + 4.85, v + sd * .95, sd * .42); } }
          for (const e of [-1, 1]) { const u = e * (L / 2 - 1.2), y = yU(u), R0 = 2.45; for (const sd of [1, -1]) { P(BX(1.1, 3.0, 1.3), ST, u, y + 1.5, sd * 3.1); P(BX(1.1, 3.1, 1.9), ST, u, y + 4.5, sd * 4.5); P(BX(1.1, 3.0, 1.6), ST, u, y + 1.5, sd * 4.6); } // taş kapı: yuvarlak kemerli açıklık
            for (let k = 0; k < 9; k++) { const t0 = Math.PI * k / 9, t1 = Math.PI * (k + 1) / 9, tm = (t0 + t1) / 2, cv = Math.cos(tm) * (R0 + .3), ch = Math.sin(tm) * (R0 + .3); MQW.push([BX(1.15, .62, 2 * (R0 + .3) * Math.sin(Math.PI / 18) + .12), ST2, cx + ux * u - uz * cv, y + 3.0 + ch, cz + uz * u + ux * cv, -(tm - Math.PI / 2), 0, ry]); }
            P(BX(1.1, .9, 7.2), ST, u, y + 6.1, 0); for (const sd of [1, -1]) P(BX(1.1, .9, 1.6), ST, u, y + 5.35, sd * 1.9); P(BX(1.5, .18, 7.8), '#b5553a', u, y + 6.64, 0);
            for (let k = 0; k < 5; k++) { const uu = e * (L / 2 + .9 + k * 1.5), gx = cx + ux * uu, gz = cz + uz * uu, top = Math.min(yU(e * L / 2), hl(gx, gz) + gkd(gx + ax, gz + az) * 0 + .16 + (4 - k) * .0); const tt = Math.min(yU(e * L / 2) - .02, Math.max(hl(gx, gz) + .14, yU(e * L / 2) - .02 - k * .18)); P(BX(1.54, 4, 9.6 - k * .5), k % 2 ? '#e6dfd0' : '#ece6d8', uu, tt - 2, 0); } } // basamaklı taş sahanlık: araziye iner
          tile.irg = 1; } }
      // V-21b: vadi çevresi — yeşil demir çit, çınar sırası, taksi durağı, cumbalı ahşap yapı, kafe terasları
      { const inT = (x, z) => x > 0 && x < kX1 && z > 0 && z < kZ1, RN = []; roadsPts.forEach((q, ri) => { const tr = tile.roads[ri]; if (!q || !tr || q.length < 2) return; let nr = 0; for (const p of q) if (p[0] + ax > GKD.x0 - 260 && p[0] + ax < GKD.x1 + 260 && p[1] + az > GKD.z0 - 260 && p[1] + az < GKD.z1 + 260) { nr = 1; break; } if (nr) RN.push([densify(q, 3), tr.w / 2 + (tr.sw || 0), ri]); });
        const nearR = (x, z, not) => { let m = 1e9; for (const [d, hw, ri] of RN) { if (ri === not) continue; for (const p of d) { const dd = Math.hypot(p[0] - x, p[1] - z) - hw; if (dd < m) m = dd; } } return m; };
        const BN = BP.filter(b => { const p = b[0]; return p[0] + ax > GKD.x0 - 270 && p[0] + ax < GKD.x1 + 270 && p[1] + az > GKD.z0 - 270 && p[1] + az < GKD.z1 + 270; }), inB = (x, z, m) => BN.some(b => pip(b, x, z) || (m && b.some(p => Math.hypot(p[0] - x, p[1] - z) < m)));
        const axisAt = t => { const P = GKD.P, C = GKD.C; let i = 1; while (i < P.length - 1 && C[i] < t) i++; const a = P[i - 1], b = P[i], l = C[i] - C[i - 1], f = (t - C[i - 1]) / l; return [a[0] + (b[0] - a[0]) * f - ax, a[1] + (b[1] - a[1]) * f - az, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
        const axD = (x, z) => { let m = 1e9; const P = GKD.P; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x + ax - a[0]) * dx + (z + az - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(a[0] + dx * t - x - ax, a[1] + dz * t - z - az); if (d < m) m = d; } return m; };
        const GRN = '#2f7d46'; let nf = 0, np = 0;
        for (let t = 50; t < GKD.L - 50; t += 2.2) { const [x0, z0, tx, tz] = axisAt(t), ry = Math.atan2(-tz, tx); for (const sd of [1, -1]) { const x = x0 - tz * sd * (GKD_R1 + 1.2), z = z0 + tx * sd * (GKD_R1 + 1.2); if (!inT(x, z) || nearR(x, z) < 1.2 || inB(x, z) || GR.some(([d, w]) => d.some(p => Math.hypot(p[0] - x, p[1] - z) < w / 2 + 4))) continue; const y = hl(x, z); nf++;
            MQ0.push([BX(.07, 1.2, .07), GRN, x, y + .6, z, 0, 0, ry], [BX(2.25, .05, .05), GRN, x, y + 1.15, z, 0, 0, ry], [BX(2.25, .05, .05), GRN, x, y + .35, z, 0, 0, ry]); for (const k of [-.75, 0, .75]) MQ0.push([BX(.03, .8, .03), GRN, x + tx * k, y + .75, z + tz * k]); } }
        for (const [d, hw, ri] of RN) { const r = T.r[ri]; if (r.gk || r[0] < 3 || r[0] > 8 || roadsH[ri]) continue; for (let i = 3; i < d.length - 1 && np < 800; i += 4) { const p = d[i], q = d[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, fx = (q[0] - p[0]) / l, fz = (q[1] - p[1]) / l; if (axD(p[0], p[1]) > 240) continue;
            for (const sd of [1, -1]) { const x = p[0] - fz * sd * (hw + 1.3), z = p[1] + fx * sd * (hw + 1.3); if (!inT(x, z) || gkd(x + ax, z + az) > .6 || nearR(x, z, ri) < 1 || inB(x, z, 1.5)) continue; trees.push([x, z, 1.15 + hash(x | 0, z | 0) * .3, 'L']); np++; } } }
        { const X = MX(29.0724) - ax, Z = MZ(40.1818) - az; if (inT(X, Z)) { let best = null, bd = 45; for (const [d, hw, ri] of RN) { if (T.r[ri][0] > 8 || T.r[ri].gk) continue; for (let i = 0; i < d.length - 1; i++) { const dd = Math.hypot(d[i][0] - X, d[i][1] - Z); if (dd < bd) { bd = dd; best = [d, i, hw, ri]; } } }
            if (best) { const [d, i, hw, ri] = best, p = d[i], q = d[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, fx = (q[0] - p[0]) / l, fz = (q[1] - p[1]) / l, rw = tile.roads[ri].w / 2; let sd = 1; if (inB(p[0] - fz * (hw + 3), p[1] + fx * (hw + 3), 2)) sd = -1;
              const kx = p[0] - fz * sd * (hw + 2.4), kz = p[1] + fx * sd * (hw + 2.4), ky = hl(kx, kz), ry = Math.atan2(-fz, fx), K = (g, c, u, y, v, rx) => MQ0.push([g, c, kx + fx * u - fz * v, ky + y, kz + fz * u + fx * v, rx || 0, 0, ry]);
              K(BX(2.6, 2.2, 2.2), '#8a6238', 0, 1.1, 0); K(BX(1.5, .9, .06), '#5d7f95', 0, 1.45, -sd * 1.11); K(BX(.8, 1.9, .06), '#5a3f2a', 1.5 * 0 + .0, .95, sd * 1.11); K(BX(3.1, .12, 1.7), '#5a3f2a', 0, 2.55, -.7, -.5); K(BX(3.1, .12, 1.7), '#5a3f2a', 0, 2.55, .7, .5); K(BX(1.5, .34, .08), '#f2c21a', 0, 2.25, -sd * 1.2);
              for (let k = 0; k < 3; k++) { const u = 5 + k * 5.6, x = p[0] + fx * u - fz * sd * (rw - 1.05), z = p[1] + fz * u + fx * sd * (rw - 1.05); (tile.parkS = tile.parkS || []).push([x + ax, z + az, Math.atan2(fx, -fz), .3 + k * .2, 'taksi']); } tile.gkT = 1; } } }
        if (tile.irg) { const A = [MX(29.070726) - ax, MZ(40.182083) - az], B = [MX(29.070971) - ax, MZ(40.181767) - az], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, cx = (A[0] + B[0]) / 2, cz = (A[1] + B[1]) / 2, ry = Math.atan2(-uz, ux);
          for (const [u, v] of [[-L / 2 - 8, -10], [-L / 2 - 8, 10], [L / 2 + 8, 10], [L / 2 + 8, -10], [-L / 2 - 16, -10], [L / 2 + 16, 10]]) { const x = cx + ux * u - uz * v, z = cz + uz * u + ux * v; if (!inT(x, z) || nearR(x, z) < 5.2 || inB(x, z, 6) || gkd(x + ax, z + az) > .3) continue; const y = hl(x, z), P = (g, c, a, h, b, rx) => MQ0.push([g, c, x + ux * a - uz * b, y + h, z + uz * a + ux * b, rx || 0, 0, ry]), TB = '#5a3f2a';
            P(BX(8, 3, 6.2), '#ece5d6', 0, 1.5, 0); P(BX(1.1, 2.1, .1), TB, -2.4, 1.05, 3.12); for (const a of [-.4, 1.4, 3.0]) P(BX(.9, 1.2, .1), '#4f6e84', a, 1.8, 3.12); P(BX(9, .18, 7.4), TB, 0, 3.08, 0); P(BX(8.8, 2.9, 7.2), '#f1ead9', 0, 4.62, 0);
            for (const b of [3.62, -3.62]) { for (let k = -4; k <= 4; k++) P(BX(.13, 2.9, .08), TB, k * 1.08, 4.62, b); for (let k = -3; k <= 3; k += 2) P(BX(.72, 1.45, .08), '#4f6e84', k * 1.08 + .54 - (k > 0 ? 1.08 : 0), 4.75, b); P(BX(8.8, .12, .08), TB, 0, 3.4, b); P(BX(8.8, .12, .08), TB, 0, 5.9, b); }
            for (const a of [4.42, -4.42]) for (let k = -2; k <= 2; k++) P(BX(.08, 2.9, .13), TB, a, 4.62, k * 1.6); P(CY(.3, 7.4, 2.1, 4), '#b5553a', 0, 7.15, 0); MQ0[MQ0.length - 1][7] = ry + Math.PI / 4; P(BX(10.4, .14, 8.8), '#8f4630', 0, 6.12, 0); tile.gkK = 1; break; } }
        { const P = GKD.P, C = GKD.C, tS = C[3]; let nt = 0; for (const dt of [26, 46]) { const [x0, z0, tx, tz] = axisAt(tS + dt), sd = -tz > 0 ? 1 : -1, ry = Math.atan2(-tz, tx), nx = -tz * sd, nz = tx * sd; const ex = x0 + nx * (GKD_R1 + 3.6), ez = z0 + nz * (GKD_R1 + 3.6); if (!inT(ex, ez) || nearR(ex, ez) < 3 || inB(ex, ez, 4.5)) continue; nt++;
            const y1 = hl(ex, ez) + .3, W = '#9a7448', DK = '#3a3a3a'; for (const [off, yy] of [[GKD_R1 + 3.6, y1], [GKD_R1 - 2.6, y1 - 1.7]]) { const px = x0 + nx * off, pz = z0 + nz * off, Q = (g, c, a, h, b) => MQ0.push([g, c, px + tx * a + nx * b, yy + h, pz + tz * a + nz * b, 0, 0, ry]); Q(BX(9.6, .22, 5.6), W, 0, 0, 0);
                for (const [a, b] of [[-4.5, -2.5], [4.5, -2.5], [-4.5, 2.5], [4.5, 2.5], [0, -2.5]]) { const gx = px + tx * a + nx * b, gz = pz + tz * a + nz * b, g = hl(gx, gz); if (yy - g > .4) MQ0.push([BX(.18, yy - g, .18), '#6b4f33', gx, (yy + g) / 2, gz]); }
                Q(BX(9.6, .06, .06), DK, 0, 1.05, -2.75); Q(BX(.06, .06, 5.6), DK, -4.75, 1.05, 0); Q(BX(.06, .06, 5.6), DK, 4.75, 1.05, 0); for (let k = -4; k <= 4; k++) Q(BX(.05, 1, .05), DK, k * 1.18, .55, -2.75);
                for (const a of [-3, 0, 3]) { Q(CY(.45, .45, .04, 10), '#e9e4d6', a, .86, -.6); Q(CY(.04, .05, .74, 6), DK, a, .48, -.6); for (const [ca, cb] of [[-.75, 0], [.75, 0], [0, .8]]) Q(BX(.4, .45, .4), '#7a5a3a', a + ca, .34, -.6 + cb); Q(CY(.03, .03, 2.3, 6), '#d8d4c8', a, 1.26, -.6); Q(CO(1.25, .5, 8), a ? '#efe6d2' : '#b5332e', a, 2.55, -.6); }
                for (let i = trees.length - 1; i >= 0; i--) if (Math.hypot(trees[i][0] - px, trees[i][1] - pz) < 5.5) trees.splice(i, 1); } }
          if (nt) tile.gkC = nt; }
        if (QA.dbg) console.log('ZEB GOKDERE2', key, 'çit', nf, 'çınar', np, 'taksi', tile.gkT || 0, 'konak', tile.gkK || 0, 'teras', tile.gkC || 0); }
      if (QA.dbg) console.log('ZEB GOKDERE', key, 'ağaç', ng, 'köprü', GR.length, tile.irg ? 'Irgandı' : ''); } }
  for (const [k, ps] of LNS) if (k == 5) for (const q of densify(ps, 8)) if (trees.length < 1500) trees.push([q[0], q[1], 0.75 + hash(q[0] | 0, q[1] | 0) * 0.4, 'R']);
  { const [tx, ty] = key.split('_').map(Number), n = 2 ** 14, tb = [((tx / n) - 0.5) * TWOPI_RE - ax, ((ty / n) - 0.5) * TWOPI_RE - az, (((tx + 1) / n) - 0.5) * TWOPI_RE - ax, (((ty + 1) / n) - 0.5) * TWOPI_RE - az];
    for (const m of HAND) if (m.park) { const b = m.q * Math.PI / 180, dx = Math.sin(b), dz = -Math.cos(b), cx = m.x - ax, cz = m.z - az; if (Math.abs(cx) > 3000 || Math.abs(cz) > 3000) continue; const [u0, u1, v0, v1] = m.park; // park ağaçları: çınar ve ıhlamur sırası
      for (const v of [v0 + 1.5, v1 - 1.5]) for (let k = 0; k < 6; k++) { const u = u0 + (k + .5) * (u1 - u0) / 6, [U, V] = m.parkT ? [v, u] : [u, v], x = cx + U * dx - V * dz, z = cz + U * dz + V * dx; if (x >= tb[0] && x < tb[2] && z >= tb[1] && z < tb[3]) trees.push([x, z, 1 + hash(k, v | 0) * .3, 'S']); } }
  }
  { const gx = MX(29.05863) - ax, gz = MZ(40.18812) - az, [tx, ty] = key.split('_').map(Number), n = 2 ** 14; if (gx >= ((tx / n) - 0.5) * TWOPI_RE - ax && gx < (((tx + 1) / n) - 0.5) * TWOPI_RE - ax && gz >= ((ty / n) - 0.5) * TWOPI_RE - az && gz < (((ty + 1) / n) - 0.5) * TWOPI_RE - az) for (let k = 0; k < 5; k++) { const a = k * 1.3 + .4; trees.push([gx + Math.cos(a) * 10.5, gz + Math.sin(a) * 10.5, .85 + k * .05, 'P']); } }
  if (key == '9514_6191' && QA.noheykel != '1') { /* V-13 Heykel meydanı ağaçları: çimlerde koyu sedir/çam, iki palmiye, güney koridorda çınar */ const sx = MX(29.06688) - ax, sz = MZ(40.18259) - az, kx = (MX(29.06698) - MX(29.06688)) / 8.505, kz = (MZ(40.18249) - MZ(40.18259)) / 11.095;
    for (const [x, z, sc, ty] of [[-22, -3, 1.85, 'A'], [-15, -9, 1.6, 'A'], [-11.5, -3, 1.15, 'Y'], [-18, 0, 1.35, 'A'], [11, -9.5, 1.7, 'A'], [20, -1, 1.9, 'A'], [24.5, 7, 1.6, 'A'], [15, 6, 1.4, 'A'], [10.5, 3.5, 1.15, 'Y'], [-25.5, -5.5, 1.3, 'A'], [-10, -11, 1.25, 'A'], [-8, 20, .95, 'P'], [-8, 33, 1, 'P'], [.5, 20, 1, 'P'], [.5, 33, .95, 'P']]) trees.push([sx + x * kx, sz + z * kz, sc, ty]); }
  if (key == '9514_6191' && QA.nopark != '1') { /* V-10 Tophane Parkı içi: OSM'deki (park yolu 766840027) patika, merdiven, ağaç sırası ve seyir noktası verisinden; teras, masalar, türbe avlusu duvarı elle */
    const D = {"p":[[1541,674,1492,727,1334,898,1079,1053,809,1264,668,1423,683,1479],[1151,298,1121,574,1144,820],[157,529,187,470,810,524],[1492,727,1525,601],[940,1088,710,1267,468,1664,300,1782,-65,1734,-335,1739],[940,1088,1079,1053],[1169,868,1302,662,1377,305,1233,262,1151,298,1031,339],[940,1088,796,1079,809,573,810,524],[810,524,1121,574],[71,533,139,530,157,529,277,538,809,573],[277,538,276,580,271,812],[276,580,462,591]],"s":[[1702,337,1541,674],[1144,820,1169,868],[1169,868,940,1088],[1525,601,1564,455],[1564,455,1572,421,1455,385,1464,338,1377,305]],"t":[[459,522,228,506],[286,566,456,576]],"f":[[231,233,151,490,139,530,127,572,82,722]],"n":{"viewpoint":[1445,469],"gate":[1564,455],"toilets":[796,384],"tree":[1347,726],"memorial":[1013,488,1113,487,1088,487,1062,487,1039,488,225,554,223,505],"clock":[1090,588],"artwork":[686,827],"attraction":[662,929],"water_tap":[461,577,466,521],"tomb":[343,816]}}, L = (a, b) => [MX(29.057 + b / 1e6) - ax, MZ(40.1864 + a / 1e6) - az], un = A => { const o = []; for (let i = 0; i < A.length; i += 2) o.push(L(A[i], A[i + 1])); return o; };
    const PKP = un([249, 214, 82, 722, 105, 958, 482, 933, 668, 1423, 834, 1573, 1157, 1402, 1467, 1096, 1623, 770, 1595, 368, 1294, 143, 1061, 373]), PP = [], PC = [], PU = [], PI = [], cA = new THREE.Color('#b9b2a2'), cB = new THREE.Color('#aaa393'), cS = new THREE.Color('#9d968a');
    const q4 = (a, b, c, d, col) => { const o = PP.length / 3; for (const p of [a, b, c, d]) { PP.push(p[0], hl(p[0], p[1]) + .07, p[1]); PC.push(col.r, col.g, col.b); PU.push(p[0] / 2.5, p[1] / 2.5); } PI.push(o, o + 2, o + 1, o, o + 3, o + 2, o, o + 1, o + 2, o, o + 2, o + 3); };
    const PTS = [], strip = (pl, w, c1, c2) => { const ps = densify(pl, 1.2); for (let i = 0; i < ps.length - 1; i++) { const a = ps[i], b = ps[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w / 2, nz = (b[0] - a[0]) / l * w / 2; q4([a[0] - nx, a[1] - nz], [a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], i & 1 ? c1 : c2); PTS.push(a); } };
    const PL = D.p.map(un), SL = D.s.map(un); for (const p of PL) strip(p, 2.6, cA, cB); for (const p of SL) strip(p, 2.2, cS, cA);
    const C0 = L(900, 800), E = [L(1467, 1096), L(1623, 770), L(1595, 368)], TER = []; /* kuzey kenarda seyir terası: taş kaplama + korkuluk */
    for (let e = 0; e < 2; e++) { const A = E[e], B = E[e + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / l, tz = (B[1] - A[1]) / l; let nx = -tz, nz = tx; if ((C0[0] - A[0]) * nx + (C0[1] - A[1]) * nz < 0) { nx = -nx; nz = -nz; } const n = Math.ceil(l / 1.6), ry = Math.atan2(-tz, tx);
      for (let k = 0; k < n; k++) { const a = [A[0] + tx * l * k / n, A[1] + tz * l * k / n], b = [A[0] + tx * l * (k + 1) / n, A[1] + tz * l * (k + 1) / n]; for (let w = 0; w < 4; w++) q4([a[0] + nx * w * 1.7, a[1] + nz * w * 1.7], [a[0] + nx * (w + 1) * 1.7, a[1] + nz * (w + 1) * 1.7], [b[0] + nx * (w + 1) * 1.7, b[1] + nz * (w + 1) * 1.7], [b[0] + nx * w * 1.7, b[1] + nz * w * 1.7], (k + w) & 1 ? cA : cB);
        const mx = (a[0] + b[0]) / 2 + nx * .3, mz = (a[1] + b[1]) / 2 + nz * .3, y = hl(mx, mz), sl = l / n; MQ0.push([BX(sl + .03, .06, .06), '#22332b', mx, y + 1.08, mz, 0, 0, ry], [BX(sl + .03, .04, .04), '#22332b', mx, y + .6, mz, 0, 0, ry], [BX(.07, 1.1, .07), '#22332b', a[0] + nx * .3, y + .55, a[1] + nz * .3], [BX(sl, .3, .35), '#a9a294', mx, y + .12, mz, 0, 0, ry]); TER.push([(a[0] + b[0]) / 2 + nx * 3.4, (a[1] + b[1]) / 2 + nz * 3.4]); }
      for (const t of e ? [.2, .35, .5, .65, .8] : [.3, .5, .7]) { const x = A[0] + tx * l * t + nx * 4.4, z = A[1] + tz * l * t + nz * 4.4, y = hl(x, z) + .07; /* çay bahçesi masaları */ MQ0.push([CY(.42, .42, .04, 10), '#e9e4d6', x, y + .74, z], [CY(.04, .05, .72, 6), '#3a3a3a', x, y + .36, z]); for (let c = 0; c < 4; c++) { const an = ry + c * Math.PI / 2 + .4, cx = x + Math.cos(an) * .8, cz = z - Math.sin(an) * .8; MQ0.push([BX(.4, .05, .4), '#7a4a2a', cx, y + .45, cz, 0, 0, an], [BX(.05, .45, .4), '#7a4a2a', cx + Math.cos(an) * .2, y + .68, cz - Math.sin(an) * .2, 0, 0, an], [BX(.34, .43, .34), '#4a3324', cx, y + .22, cz, 0, 0, an]); } } }
    if (PI.length) { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(PP, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(PC, 3)); { const nn = new Float32Array(PP.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; ge.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); } ge.setAttribute('uv', new THREE.Float32BufferAttribute(PU, 2)); ge.setIndex(PI); if (!window.__parkPav) { window.__parkPav = walkMat.clone(); window.__parkPav.color.set('#ded5c2'); window.__parkPav.emissive.set('#2e2a22'); window.__parkPav.polygonOffset = true; window.__parkPav.polygonOffsetFactor = -1; window.__parkPav.polygonOffsetUnits = -2; } /* kilit taşı dokusu, gri-bej */ const m = new THREE.Mesh(ge, window.__parkPav); m.receiveShadow = true; grp.add(m); }
    { /* türbe avlusu: alçak taş duvar (güney ve kuzeyde geçit), içte serviler */ const R0 = L(255, 190), R1 = L(490, 840), x0 = Math.min(R0[0], R1[0]), x1 = Math.max(R0[0], R1[0]), z0 = Math.min(R0[1], R1[1]), z1 = Math.max(R0[1], R1[1]), gx = L(300, 540)[0];
      for (let x = x0; x < x1 - .1; x += 3) for (const z of [z0, z1]) { const xm = Math.min(x + 1.5, x1 - .0); if (Math.abs(xm - gx) < 2.6) continue; const y = hl(xm, z); MQ0.push([BX(3.04, .9, .4), '#b8b1a0', xm, y + .4, z], [BX(3.1, .1, .5), '#cbc5b6', xm, y + .9, z]); }
      for (let z = z0; z < z1 - .1; z += 3) for (const x of [x0, x1]) { const zm = z + 1.5, y = hl(x, zm); MQ0.push([BX(.4, .9, 3.04), '#b8b1a0', x, y + .4, zm], [BX(.5, .1, 3.1), '#cbc5b6', x, y + .9, zm]); }
      for (let x = x0 + 2.2; x < x1 - 1; x += 7.5) for (const z of [z0 + 1.6, z1 - 1.6]) if (Math.abs(x - gx) > 4) trees.push([x, z, .95 + hash(x | 0, z | 0) * .3, 'Z']);
      for (const tr of D.t.map(un)) { const ps = densify(tr, 5); for (const p of ps) trees.push([p[0], p[1], .9, 'Z']); }
      let nt = 0; const X0 = Math.min(...PKP.map(p => p[0])), X1 = Math.max(...PKP.map(p => p[0])), Z0 = Math.min(...PKP.map(p => p[1])), Z1 = Math.max(...PKP.map(p => p[1])), keep = [[L(1090, 588), 7], [L(829, 606), 5.5], [L(1063, 488), 7], [L(480, 1004), 13], [L(686, 827), 5], [L(1445, 469), 5]]; /* saat kulesi, havuz, toplar, kafe, yazı, seyir noktası boş kalır */
      for (let x = X0 + 3; x < X1 && nt < 58; x += 7.5) for (let z = Z0 + 3; z < Z1 && nt < 58; z += 7.5) { const h1 = hash(Math.round(x), Math.round(z) + 3), h2 = hash(Math.round(z), Math.round(x) + 9), px = x + (h1 - .5) * 5, pz = z + (h2 - .5) * 5; if (h1 * 7 % 1 > .45 || !pip(PKP, px, pz)) continue;
        if (px > x0 - 2 && px < x1 + 2 && pz > z0 - 2 && pz < z1 + 2) continue; if (PTS.some(q => Math.hypot(q[0] - px, q[1] - pz) < 3) || TER.some(q => Math.hypot(q[0] - px, q[1] - pz) < 5.5) || keep.some(k => Math.hypot(k[0][0] - px, k[0][1] - pz) < k[1])) continue; trees.push([px, pz, 1.15 + h2 * .5, h2 < .62 ? 'P' : 'C']); nt++; }
      let ns = 0, nw2 = 0; for (let k = 0; k < 260 && (ns < 30 || nw2 < 12); k++) { const h1 = hash(k * 13 + 5, 77), h2 = hash(k * 7 + 1, 91), h3 = hash(k, 55), p = L(950 + h1 * 610, 150 + h2 * 410); if (!pip(PKP, p[0], p[1]) || PTS.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 2.4) || TER.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 4.6) || keep.some(kk => Math.hypot(kk[0][0] - p[0], kk[0][1] - p[1]) < kk[1] - 2)) continue; /* kulenin batısındaki boş çimene ek ağaç ve çalı */
        if (h3 < .3 && nw2 < 12) { trees.push([p[0], p[1], .9 + h1 * .35, h2 < .6 ? 'P' : 'C']); nw2++; } else if (ns < 30) { const r = .55 + h3 * .5, y = hl(p[0], p[1]); MQ0.push([SP(r), h1 < .5 ? '#3d5a2e' : '#4a6a34', p[0], y + r * .55, p[1]], [SP(r * .7), '#35502a', p[0] + r * .6, y + r * .4, p[1] + r * .3]); ns++; } }
      let nb = 0, acc = 6; for (const pl of PL) { const ps = densify(pl, 1); for (let i = 1; i < ps.length; i++) { acc += Math.hypot(ps[i][0] - ps[i - 1][0], ps[i][1] - ps[i - 1][1]); if (acc < 22 || !pip(PKP, ps[i][0], ps[i][1])) continue; acc = 0; const tx = ps[i][0] - ps[i - 1][0], tz = ps[i][1] - ps[i - 1][1], l = Math.hypot(tx, tz) || 1, sd = nb & 1 ? 1 : -1; KERB.push([ps[i][0] - tz / l * sd * 1.9, ps[i][1] + tx / l * sd * 1.9, tx / l * sd, tz / l * sd, 3]); nb++; } }
      if (QA.dbg) console.log('ZEB PARK patika', PL.length, 'merdiven', SL.length, 'ağaç', nt, '+', nw2, 'çalı', ns, 'bank', nb, 'üçgen', PI.length / 3); } }
  if (QA.nostad != '1') { const sx = MX(29.00947) - ax, sz = MZ(40.21078) - az; if (Math.abs(sx) < 6000 && Math.abs(sz) < 6000) for (let i = trees.length - 1; i >= 0; i--) { const dx = (trees[i][0] - sx) / 140, dz = (trees[i][1] - sz) / 172; if (dx * dx + dz * dz < 1) trees.splice(i, 1); } } // V-29: stadyum çanağı ve meydanında ağaç yok
  if (trees.length) { // tür: S sokak, R sıra, P park, F yaprak orman, C iğne yapraklı, M karışık, Y palmiye, Z servi
    if (tile.cumB) for (let i = trees.length - 1; i >= 0; i--) if (tile.cumB.some(H => Math.hypot(H[0] - trees[i][0], H[1] - trees[i][1]) < 7.5)) trees.splice(i, 1); /* V-6: cumbalı sıranın içinde ağaç olmaz */
    const TL = {}; trees.forEach(t => { const h = hash(t[0] * 7 | 0, t[1] * 3 | 0); let k;
      if (t[3] == 'Y') k = 'palm'; else if (t[3] == 'Z') k = 'cypress';
      else if (t[3] == 'A') k = h < .34 ? 'cedar' : h < .67 ? 'cedar1' : 'cedar2';
      else if (t[3] == 'L') k = 'plane';
      else if (t[3] == 'C') k = h < .3 ? 'stonepine' : 'conifer';
      else if (t[3] == 'M') k = h < .45 ? 'conifer' : h < .6 ? 'stonepine' : 'broad';
      else if (t[3] == 'F') k = h < .55 ? 'broad' : h < .8 ? 'linden' : 'conifer';
      else if (t[3] == 'P') k = h < .35 ? 'broad' : h < .55 ? 'plane' : h < .7 ? 'linden' : h < .82 ? 'stonepine' : h < .92 ? 'cypress' : 'conifer';
      else k = h < .45 ? 'broad' : h < .7 ? 'plane' : h < .9 ? 'linden' : 'stonepine';
      (TL[k] = TL[k] || []).push([t[0], hl(t[0], t[1]) - 0.15, t[1], h * 6.28, t[2]]); });
    if (QA.agac && !window.__agac) { window.__agac = 1; ['broad', 'plane', 'linden', 'stonepine', 'conifer', 'cypress', 'palm'].forEach((k, i) => { const c = window.__cam || [iMZ(P.z), iMX(P.x)], x = MX(c[1]) - 27 + i * 9 - ax, z = MZ(c[0]) - 40 - az; (TL[k] = TL[k] || []).push([x, hl(x, z) - .15, z, i, 1]); }); } // QA: ağaç türleri yan yana
    for (const k in TL) { for (const b of chunkBy(TL[k], 0, 2)) { chunkReg(grp, instance(grp, TREE[k], b.L, null, 1), b, 1, 1); if (FOL[k]) chunkReg(grp, instanceF(grp, FOL[k], b.L, 1), b, 1, 1); const lo = instance(grp, treeLod(k), b.L, null, 1); lo.userData.sh = 1; chunkReg(grp, lo, b, 1, 2); } if (btOver()) { yield; curAx = ax; curAz = az; } } // v143 F6: yakında tam model, uzakta sade model
  }
  if (btOver()) { yield; curAx = ax; curAz = az; } btFrac = .46;
  // binalar
  const W = [0, 1, 2, 3, 4, 5, 6, 7].map(() => ({p: [], u: [], c: []})), rp = [], rc = [], BALC = [], BALCC = [];
  const PAST = ['#efe3c4', '#f2d2b0', '#e9d98f', '#e8b9a0', '#cfdcb3', '#c9d9e3', '#f4f1ea', '#e6c8c8', '#d8c9a8'];
  const wall = (G, a, c, y0, y1, u0, u1, v0, v1, col) => { G.p.push(a[0], y0, a[1], c[0], y0, c[1], c[0], y1, c[1], a[0], y0, a[1], c[0], y1, c[1], a[0], y1, a[1]); G.u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); for (let k = 0; k < 6; k++) G.c.push(col.r, col.g, col.b); };
  const V2 = p => new THREE.Vector2(p[0], p[1]);
  const triUp = (A, B, C, ya, yb, yc, col, up) => { const ny = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]);
    const L = (up ? ny > 0 : ny < 0) ? [[A, ya], [B, yb], [C, yc]] : [[A, ya], [C, yc], [B, yb]]; for (const [q, y] of L) { rp.push(q[0], y, q[1]); rc.push(col.r, col.g, col.b); } };
  const flatPoly = (pts, holes, yf, col, up) => { const all = pts.concat(...holes); try { for (const t of THREE.ShapeUtils.triangulateShape(pts.map(V2), holes.map(r => r.map(V2)))) { const A = all[t[0]], B = all[t[1]], C = all[t[2]]; triUp(A, B, C, yf(A), yf(B), yf(C), col, up); } } catch (e) {} };
  const quad2 = (a, c, ya0, ya1, yc0, yc1, col) => { for (const [p, q, p0, p1, q0, q1] of [[a, c, ya0, ya1, yc0, yc1], [c, a, yc0, yc1, ya0, ya1]]) { rp.push(p[0], p0, p[1], q[0], q0, q[1], q[0], q1, q[1], p[0], p0, p[1], q[0], q1, q[1], p[0], p1, p[1]); for (let k = 0; k < 6; k++) rc.push(col.r, col.g, col.b); } };
  const ringArea = r => { let s = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };
  // saat kuleleri (OSM man_made=tower + tower:type=clock / 'Saat Kulesi')
  const CLK = (T.m || []).filter(m => m[0] == 48).map(m => { const q = decode(m, 2, ox, oy)[0]; return q ? [q[0] - ax, q[1] - az, 0] : null; }).filter(Boolean);
  const LANDC = []; // Yeşil Türbe: firuze çini
  const SHOPP = []; for (let c = 1; c <= 11; c++) for (const q of PTS[c] || []) SHOPP.push([q[0], q[1], c]);
  let roofN = 0, awnN = 0, depN = 0, recN = 0; const depOK = Math.hypot(ax + 1200 - MX(29.063), az + 1200 - MZ(40.185)) < 4500; const BL = [], domes = [], MQ = MQ0, minarets = (PTS[13] || []).map(q => [q[0], q[1]]);
  // 3D bina parçaları (OSM building:part): gerçek kubbe, minare, kule ölçüleri
  const QP = (T.q || []).map(q => { const pts = decode(q, 6, ox, oy).map(p => [p[0] - ax, p[1] - az]); let cx = 0, cz = 0; for (const p of pts) { cx += p[0]; cz += p[1]; } return {q, pts, cx: cx / pts.length, cz: cz / pts.length}; }).filter(o => o.pts.length >= 3);
  const cupolas = [], cones = [];
  const HT = (() => { const [tx, ty] = key.split('_').map(Number), n = 2 ** 14, x0 = ((tx / n) - 0.5) * TWOPI_RE - ax, z0 = ((ty / n) - 0.5) * TWOPI_RE - az, x1 = (((tx + 1) / n) - 0.5) * TWOPI_RE - ax, z1 = (((ty + 1) / n) - 0.5) * TWOPI_RE - az;
    return HAND.filter(m => { const x = m.x - ax, z = m.z - az; return x >= Math.min(x0, x1) && x < Math.max(x0, x1) && z >= Math.min(z0, z1) && z < Math.max(z0, z1); }); })();
  const HTin = (x, z) => { const [tx, ty] = key.split('_').map(Number), n = 2 ** 14, x0 = ((tx / n) - 0.5) * TWOPI_RE - ax, z0 = ((ty / n) - 0.5) * TWOPI_RE - az, x1 = (((tx + 1) / n) - 0.5) * TWOPI_RE - ax, z1 = (((ty + 1) / n) - 0.5) * TWOPI_RE - az; return x >= Math.min(x0, x1) && x < Math.max(x0, x1) && z >= Math.min(z0, z1) && z < Math.max(z0, z1); };
  const HX = HAND.map(m => [m.x - ax, m.z - az, Math.max(...m.hall.slice(0, 2)) * .5 + (m.court ? m.court[0] : 0) + 6, m]).filter(e => Math.abs(e[0]) < 3000 && Math.abs(e[1]) < 3000);
  const inHand = (x, z) => HX.some(e => { const m = e[3], b = m.q * Math.PI / 180, dx = Math.sin(b), dz = -Math.cos(b), rx = x - e[0], rz = z - e[1], u = rx * dx + rz * dz, v = -rx * dz + rz * dx; return u > -m.hall[0] / 2 - (m.court ? m.court[0] : 0) - (m.clr || 10) && u < m.hall[0] / 2 + 10 && Math.abs(v) < Math.max(m.hall[1], m.court ? m.court[1] : 0) / 2 + 10; });
  for (let i = QP.length - 1; i >= 0; i--) if (inHand(QP[i].cx, QP[i].cz)) QP.splice(i, 1);
  for (let i = minarets.length - 1; i >= 0; i--) if (inHand(minarets[i][0], minarets[i][1]) || HX.some(e => Math.hypot(minarets[i][0] - e[0], minarets[i][1] - e[1]) < e[2])) minarets.splice(i, 1);
  const CWm = new Map(), OVB = new Map(), OVU = [], PHQ = [], PHB = []; { const CT = CEPHE.filter(o => HTin(o.x - ax, o.z - az)); // fotoğraf cepheleri: her fotoğraf için en yakın (≤45 m, ≥5 m uzunlukta) duvar
    if (CT.length) { const best = CT.map(() => [45, -1]); (T.b || []).forEach((b, bi) => { const k = b[0] & 15; if ([5, 9, 10, 12, 13, 14, 15].includes(k)) return; const pts = decode(b, 1, ox, oy).map(p => [p[0] - ax, p[1] - az]); if (pts.length < 3) return;
        CT.forEach((o, ci) => { const x = o.x - ax, z = o.z - az; if (Math.abs(pts[0][0] - x) > 150 || Math.abs(pts[0][1] - z) > 150 || pip(pts, x, z)) return; for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length], ex = B[0] - A[0], ez = B[1] - A[1], l2 = ex * ex + ez * ez; if (l2 < 25) continue; if (o.yaw != null) { const den = o.dx * ez - o.dz * ex; if (Math.abs(den) < 1e-6) continue; const qx = A[0] - (o.px - ax), qz = A[1] - (o.pz - az), s = (qx * ez - qz * ex) / den, t2 = (qx * o.dz - qz * o.dx) / den; if (s > 1 && s < 45 && t2 >= 0 && t2 <= 1 && s < best[ci][0]) best[ci] = [s, bi * 1000 + i]; continue; } // panorama: yola dik bakış ışınının çarptığı ilk duvar
          const t = Math.max(.2, Math.min(.8, ((x - A[0]) * ex + (z - A[1]) * ez) / l2)), d = Math.hypot(A[0] + ex * t - x, A[1] + ez * t - z); if (d < best[ci][0]) best[ci] = [d, bi * 1000 + i]; } }); });
      best.forEach((e, ci) => { if (e[1] >= 0) OVB.set(Math.floor(e[1] / 1000), CT[ci].o); else OVU.push(CT[ci]); if (QA.dbg) console.log("ZEB BINA", ci, CT[ci].yaw, e[0].toFixed(1), e[1]); }); }
    CT.forEach(o => { if (o.yaw != null || [...CWm.values()].includes(o)) return; const x = o.x - ax, z = o.z - az; let bd = 40, bs = null; // yakında bina izi yok: en yakın sokağın karşı kenarına fotoğraf cepheli ev
      roadsPts.forEach((pts, ri) => { if (!pts || !tile.roads[ri] || T.r[ri][0] > 9) return; for (let i = 1; i < pts.length; i++) { const A = pts[i - 1], B = pts[i], ex = B[0] - A[0], ez = B[1] - A[1], l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - A[0]) * ex + (z - A[1]) * ez) / l2)), fx = A[0] + ex * t, fz = A[1] + ez * t, d = Math.hypot(fx - x, fz - z); if (d < bd) { bd = d; const l = Math.sqrt(l2); bs = [fx, fz, ex / l, ez / l, tile.roads[ri].w]; } } });
      if (!bs) return; const [fx, fz, ux, uz, w] = bs; let nx = uz, nz = -ux; if ((x - fx) * nx + (z - fz) * nz > 0) { nx = -nx; nz = -nz; }
      const s0 = w / 2 + 3.5, D = 9, hw = o.gm / 2, P = (a, d) => [fx + ux * a + nx * d, fz + uz * a + nz * d], q = [P(-hw, s0), P(hw, s0), P(hw, s0 + D), P(-hw, s0 + D)], g = Math.max(...q.map(p => hl(p[0], p[1]))), top = g + o.ym, col = new THREE.Color(o.c || '#d8caa8');
      let ar = 0; for (let i = 0; i < 4; i++) { const a = q[i], c = q[(i + 1) % 4]; ar += a[0] * c[1] - c[0] * a[1]; }
      for (let i = 0; i < 4; i++) { let a = q[i], c = q[(i + 1) % 4]; if (ar > 0) [a, c] = [c, a]; wall(W[6], a, c, g - 4, i ? top : g, 0, 1, 0, .001, i ? col : col.clone().multiplyScalar(.8)); }
      PHQ.push([q[0], q[1], g, top, o, o.gm]); flatPoly(q, [], () => top, new THREE.Color('#9c4f38'), true); const ev = [P(-hw - .5, s0 - .6), P(hw + .5, s0 - .6), P(hw + .5, s0 + D + .5), P(-hw - .5, s0 + D + .5)]; flatPoly(ev, [], () => top + .25, new THREE.Color('#a8563c'), true); for (let i = 0; i < 4; i++) quad2(ev[i], ev[(i + 1) % 4], top, top + .25, top, top + .25, new THREE.Color('#6b4a35'));
      const wp = q.map(p => [p[0] + ax, p[1] + az]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of wp) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } PHB.push(q); tile.blds.push(wp); gadd(bldGrid, x0, z0, x1, z1, wp, tile.keysB); if (QA.dbg) console.log('ZEB CEPHE ev', o.f, bd.toFixed(1)); }); }
  // R1: bina–yol çakışması. Tünel/köprü olmayan her yolun (yarı genişlik + kaldırım) tamponu; tampona giren köşeler dışarı itilir, alanının %60'ından fazlası tamponda kalan yapı atılır
  const R1G = new Map(), R1C = 32; (T.r || []).forEach((r, ri) => { const pp = roadsPts[ri], tr = tile.roads[ri]; if (!pp || !tr || r[0] > 8 || (r[4] & 3) || roadsH[ri]) return; const buf = tr.w / 2 + (tr.sw || 0) + .3;
    for (let i = 1; i < pp.length; i++) { const A = pp[i - 1], B = pp[i], sg = [A[0], A[1], B[0], B[1], buf, tr.w / 2, r[0]]; for (let cx = Math.floor((Math.min(A[0], B[0]) - buf) / R1C); cx <= Math.floor((Math.max(A[0], B[0]) + buf) / R1C); cx++) for (let cz = Math.floor((Math.min(A[1], B[1]) - buf) / R1C); cz <= Math.floor((Math.max(A[1], B[1]) + buf) / R1C); cz++) { const k = cx * 4096 + cz; let l = R1G.get(k); if (!l) R1G.set(k, l = []); l.push(sg); } } });
  const roadIn = (x, z) => { const l = R1G.get(Math.floor(x / R1C) * 4096 + Math.floor(z / R1C)); if (!l) return null; let best = null, bd = 0; for (const g of l) { const ex = g[2] - g[0], ez = g[3] - g[1], t = Math.max(0, Math.min(1, ((x - g[0]) * ex + (z - g[1]) * ez) / (ex * ex + ez * ez || 1))), fx = g[0] + ex * t, fz = g[1] + ez * t, d = Math.hypot(x - fx, z - fz); if (d < g[4] && g[4] - d > bd) { bd = g[4] - d; best = [fx, fz, d, g[4]]; } } return best; };
  const R1 = window.__r1 || (window.__r1 = {n: 0, kirp: 0, at: 0});
  let RAILS = null; const BY = {gen: [0, 0], osm: 0, osmN: 0, cw: 0, cwL: []};
  const bldFn = (b, bi) => {
    const pts = b.pts || decode(b, 1, ox, oy).map(p => [p[0] - ax, p[1] - az]); if (pts.length < 3) return;
    if (QA.nokta && QA.dbg) { const [la, lo] = QA.nokta.split(',').map(Number), X = MX(lo) - ax, Z = MZ(la) - az; if (pts.some(q => Math.hypot(q[0] - X, q[1] - Z) < 25)) console.log('ZEB BINA?', bi, b.gen ? 'DOLGU' : 'VERİ', 'tür', b[0] & 15, 'ov', !!b.ov, 'içinde', pip(pts, X, Z), pts.map(q => iMZ(q[1] + az).toFixed(5) + ',' + iMX(q[0] + ax).toFixed(5)).join(' ').slice(0, 200)); }
    if (b.gen) { /* R1b: dolgu bina ray hattına (eksen 4,5 m) ya da taşıt yoluna (yarı genişlik + 1 m) giremez */
      if (!RAILS) { RAILS = []; for (const RL of RAILREG.values()) for (const L of RL) RAILS.push(L.map(q => [q[0] - ax, q[1] - az])); }
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of pts) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      let bad = 0; for (const L of RAILS) { for (const q of L) { if (q[0] < x0 - 4.5 || q[0] > x1 + 4.5 || q[1] < z0 - 4.5 || q[1] > z1 + 4.5) continue; if (pip(pts, q[0], q[1])) { bad = 1; break; } for (let i = 0; i < pts.length && !bad; i++) { const A = pts[i], B = pts[(i + 1) % pts.length], dx = B[0] - A[0], dz = B[1] - A[1], t = Math.max(0, Math.min(1, ((q[0] - A[0]) * dx + (q[1] - A[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(q[0] - A[0] - dx * t, q[1] - A[1] - dz * t) < 4.5) bad = 1; } if (bad) break; } if (bad) break; }
      if (!bad) for (let i = 0; i < pts.length && !bad; i++) { const A = pts[i], B = pts[(i + 1) % pts.length]; for (let t = 0; t <= 1.001 && !bad; t += .25) { const x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t; if (roadIn(x, z)) bad = 2; } }
      if (bad) { BY.gen[bad - 1]++; return; } }
    else if (QA.dbg && R1G.size && (b[0] & 15) != 12) { let wd = 0, wq = null, wc = 0; for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.ceil(L)); for (let j = 0; j < n; j++) { const x = A[0] + (B[0] - A[0]) * j / n, z = A[1] + (B[1] - A[1]) * j / n, l = R1G.get(Math.floor(x / R1C) * 4096 + Math.floor(z / R1C)); if (!l) continue;
        for (const g of l) { const ex = g[2] - g[0], ez = g[3] - g[1], t = Math.max(0, Math.min(1, ((x - g[0]) * ex + (z - g[1]) * ez) / (ex * ex + ez * ez || 1))), d = g[5] - Math.hypot(x - g[0] - ex * t, z - g[1] - ez * t); if (d > wd) { wd = d; wq = [x, z]; wc = g[6]; } } } }
      if (wd > .1) { BY.cw++; BY.cwL.push([+wd.toFixed(1), wc, iMZ(wq[1] + az).toFixed(5) + ',' + iMX(wq[0] + ax).toFixed(5)]); } }
    if (!b.gen && QA.dbg && R1G.size) { let hit = 0; for (const q of pts) if (roadIn(q[0], q[1])) { hit = 1; break; } if (hit) BY.osm++; BY.osmN++; }
    if (R1G.size && (b[0] & 15) != 12 && !b.noR1) { R1.n++; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of pts) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      const st = Math.max(1.5, Math.sqrt((x1 - x0) * (z1 - z0) / 160)); let ni = 0, nr = 0; for (let x = x0 + st / 2; x < x1; x += st) for (let z = z0 + st / 2; z < z1; z += st) if (pip(pts, x, z)) { ni++; if (roadIn(x, z)) nr++; }
      let mv = 0; const hit = pts.map(q => roadIn(q[0], q[1])); if (nr || hit.some(Boolean)) { if (ni && nr / ni > .6 || (b.gen && ni && nr / ni > .08)) { R1.at++; return; }
        hit.forEach((h, i) => { if (!h) return; const q = pts[i]; let dx = q[0] - h[0], dz = q[1] - h[1], d = Math.hypot(dx, dz); if (d < .05) { dx = (x0 + x1) / 2 - h[0]; dz = (z0 + z1) / 2 - h[1]; d = Math.hypot(dx, dz) || 1; } q[0] = h[0] + dx / d * (h[3] + .15); q[1] = h[1] + dz / d * (h[3] + .15); mv++; });
        if (mv || nr) R1.kirp++; let ar2 = 0; for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length]; ar2 += A[0] * B[1] - B[0] * A[1]; } if (Math.abs(ar2) / 2 < 12) { R1.at++; return; } } }
    if (HX.length) { let c0 = 0, c1 = 0; for (const p of pts) { c0 += p[0]; c1 += p[1]; } const ccx = c0 / pts.length, ccz = c1 / pts.length; if (inHand(ccx, ccz) || ((b[0] & 15) == 5 && HX.some(e => Math.hypot(ccx - e[0], ccz - e[1]) < e[2] * 1.3))) return; }
    if (QP.length && QP.some(o => o.q[2] != 0 || o.q[1] > 0) && QP.some(o => pip(pts, o.cx, o.cz)) && !QP.every(o => Math.abs(o.cx - pts[0][0]) > 400)) { // parçaları olan bina: dış çizgi çizilmez, parçalar çizilir
      const inside = QP.filter(o => pip(pts, o.cx, o.cz)), pa = ps => { let a = 0; for (let i = 0; i < ps.length; i++) { const p = ps[i], c = ps[(i + 1) % ps.length]; a += p[0] * c[1] - c[0] * p[1]; } return Math.abs(a / 2); };
      const covered = inside.filter(o => !(o.q[2] == 3 && o.q[1] > 150)).reduce((s, o) => s + pa(o.pts), 0) / (pa(pts) || 1);
      if (inside.length && covered < 0.55) { inside.forEach(o => { o.rel = o.rel || [5, 9, 10].includes(b[0] & 15); o.onBody = 1; }); b = b.slice(); b.noProc = 1; }
      else if (inside.length) { const rel = [5, 9, 10].includes(b[0] & 15); inside.forEach(o => o.rel = o.rel || rel);
        const wp = pts.map(p => [p[0] + ax, p[1] + az]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of wp) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
        tile.blds.push(wp); gadd(bldGrid, x0, z0, x1, z1, wp, tile.keysB); return; } }
    let kind = b[0] & 15; const hdm = b[0] >> 4;
    const holes = T.bh && T.bh[bi] ? T.bh[bi].map(r => decode(r, 0, ox, oy).map(p => [p[0] - ax, p[1] - az])).filter(r => r.length >= 3) : [];
    const hr = hash(b[2] | 0, (b[3] | 0) + bi);
    let ar = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length]; ar += a[0] * c[1] - c[0] * a[1]; }
    const area = Math.abs(ar) / 2;
    let cx = 0, cz = 0; for (const p of pts) { cx += p[0]; cz += p[1]; } cx /= pts.length; cz /= pts.length;
    const hanM = holes.length && HANS.find(o => Math.abs(o.x - ax - cx) < 90 && Math.abs(o.z - az - cz) < 90 && pip(pts, o.x - ax, o.z - az));
    if (QA.nostad != '1' && holes.length && area > 20000 && Math.abs(iMZ(cz + az) - 40.2105) < .004 && Math.abs(iMX(cx + ax) - 29.009) < .006) { // V-29 stadyum: genel (markasız, yazısız) kabuk — eğik oval dış cephe, halka çatı, iki kademeli tribün, saha
      const bb = r => { let a0 = 1e9, a1 = -1e9, c0 = 1e9, c1 = -1e9; for (const p of r) { a0 = Math.min(a0, p[0]); a1 = Math.max(a1, p[0]); c0 = Math.min(c0, p[1]); c1 = Math.max(c1, p[1]); } return [(a0 + a1) / 2, (c0 + c1) / 2, (a1 - a0) / 2, (c1 - c0) / 2]; }, hole = holes.slice().sort((p, q) => q.length - p.length)[0], O = bb(pts), I = bb(hole), ex = O[0], ez = O[1], g0 = hl(ex, ez) + .4, HH = 42, N = 96, P = [], C = [], col = c => new THREE.Color(c);
      if (QA.dbg) console.log('ZEB STADYUM karo', key, 'merkez içeride', ex >= 0 && ex < kX1 && ez >= 0 && ez < kZ1); if (!(ex >= 0 && ex < kX1 && ez >= 0 && ez < kZ1)) return; // v175: taban iki karoda da var — yalnız merkezi içeren karo kurar (üst üste iki kopya çatıda girişim çizgisi yapıyordu)
      const ring = (a0, b0, yf0, a1, b1, yf1, rows, cf) => { for (let k = 0; k < N; k++) for (let r = 0; r < rows; r++) { const q = []; for (const [kk, rr] of [[k, r], [k + 1, r], [k + 1, r + 1], [k, r + 1]]) { const t = kk / N * 6.28319, f = rr / rows, x = ex + Math.cos(t) * (a0 + (a1 - a0) * f), z = ez + Math.sin(t) * (b0 + (b1 - b0) * f), y0 = typeof yf0 == 'function' ? yf0(x, z) : yf0, y1 = typeof yf1 == 'function' ? yf1(x, z) : yf1; q.push([x, y0 + (y1 - y0) * f, z]); } const c = cf(k, r, (q[0][0] + q[2][0]) / 2, (q[0][2] + q[2][2]) / 2); if (!c) continue; for (const j of [0, 1, 2, 0, 2, 3]) { P.push(q[j][0], q[j][1], q[j][2]); C.push(c.r, c.g, c.b); } } };
      const gr = col('#17503a'), wh = col('#b9bbb6'), gy = col('#7f8386'), gy2 = col('#63676a'), se = col('#1c5a40'), ap = col('#77797a'), wh2 = col('#e2e4e0'), clr = (x, z) => !roadIn(x, z) && (!EG.size || acik(x, z, 6)[0] > 1.2), gh = (x, z) => hl(x, z) + .32;
      ring(O[2] * .93, O[3] * .93, g0, O[2], O[3], g0 + HH, 8, (k, r) => ((k + r * 2) % 8 < 4 ? gr : wh)); // eğik dış kabuk: koyu yeşil / beyaz çapraz bantlar
      ring(O[2], O[3], g0 + HH, I[2] * 1.02, I[3] * 1.02, g0 + HH - 4, 16, () => gy); ring(O[2] * 1.01, O[3] * 1.01, g0 + HH - .6, O[2] * 1.01, O[3] * 1.01, g0 + HH + .5, 1, () => wh2); ring(I[2] * 1.02, I[3] * 1.02, g0 + HH - 4.6, I[2] * 1.02, I[3] * 1.02, g0 + HH - 3.8, 1, () => wh2); // halka çatı (saha üstü açık) + ince kenar
      const lx = I[2] > I[3], sa = lx ? 82 : 58, sb = lx ? 58 : 82, a1_ = sa + (O[2] - sa) * .4, b1_ = sb + (O[3] - sb) * .4, a2_ = sa + (O[2] - sa) * .52, b2_ = sb + (O[3] - sb) * .52, se2 = col('#164a34'), row = (k, r) => (r % 12 == 7 ? wh2 : r % 2 ? se : se2);
      ring(sa, sb, g0 + 1.6, a1_, b1_, g0 + 14, 24, row); ring(a1_, b1_, g0 + 14, a2_, b2_, g0 + 14.3, 1, () => gy2); ring(a2_, b2_, g0 + 16.5, O[2] * .95, O[3] * .95, g0 + HH - 9, 24, row); ring(I[2] * 1.05, I[3] * 1.05, g0 + HH - 4.5, I[2] * 1.12, I[3] * 1.12, g0 + HH - 4.9, 1, k => (k % 4 < 3 ? col('#fff6cf') : gy2)); /* v173: koltuk sıra çizgileri; iç çatı kenarında projektör şeritleri */ ring(a2_, b2_, g0 + 14.3, a2_, b2_, g0 + 16.5, 1, () => gy2); ring(sa, sb, g0, sa, sb, g0 + 1.6, 1, () => gy2);
      ring(.01, .01, g0 + .05, sa, sb, g0 + .05, 1, () => col('#134a30')); // koyu yeşil kenar payı
      ring(O[2], O[3], gh, O[2] * 1.2, O[3] * 1.2, gh, 5, (k, r, x, z) => (clr(x, z) ? ap : null)); // geniş açık gri meydan
      { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); if (!window.__stMat) window.__stMat = new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide}); /* v174: mat malzeme — ekran uzayı düz gölgeleme çatıda girişim çizgisi yapıyordu */ const m = new THREE.Mesh(g, window.__stMat); m.castShadow = true; m.receiveShadow = false; m.userData.sh = 1; grp.add(m); } /* v174: kendi gölgesini almaz — çatıdaki girişim çizgileri (gölge sivilcesi) gider */
      const PL = 137 / 2, PW = 89 / 2, sc = 1, pl = PL * sc, pw = PW * sc, ry = lx ? 0 : Math.PI / 2, pp = (u, v) => lx ? [ex + u, ez + v] : [ex + v, ez + u], py = g0 + .1;
      for (let k = 0; k < 12; k++) { const [x, z] = pp(-pl + (k + .5) * pl / 6, 0); MQ.push([BX(pl / 6, .06, pw * 2), k % 2 ? '#2f8f3f' : '#3aa24a', x, py, z, 0, 0, ry]); } // çizgili çim
      for (const [u, v, w, d] of [[0, -pw, pl * 2, .25], [0, pw, pl * 2, .25], [-pl, 0, .25, pw * 2], [pl, 0, .25, pw * 2], [0, 0, .25, pw * 2], [-pl + 21 * sc, 0, .25, 52 * sc], [pl - 21 * sc, 0, .25, 52 * sc], [-pl + 10.5 * sc, -26 * sc, 21 * sc, .25], [-pl + 10.5 * sc, 26 * sc, 21 * sc, .25], [pl - 10.5 * sc, -26 * sc, 21 * sc, .25], [pl - 10.5 * sc, 26 * sc, 21 * sc, .25]]) { const [x, z] = pp(u, v); MQ.push([BX(w, .04, d), '#f4f6f2', x, py + .05, z, 0, 0, ry]); }
      MQ.push([CY(12 * sc, 12 * sc, .03, 32), '#f4f6f2', ex, py + .045, ez], [CY(11.7 * sc, 11.7 * sc, .04, 32), '#3aa24a', ex, py + .05, ez]);
      for (const sg of [-1, 1]) { const [x, z] = pp(sg * (pl + 1), 0); MQ.push([BX(.15, .15, 9.6), '#ffffff', x - (lx ? sg : 0), py + 3.2, z - (lx ? 0 : sg), 0, 0, ry], [BX(2, 3.2, 9.6), '#e8ebe8', x, py + 1.6, z, 0, 0, ry]); } // kaleler (ağ kutusu)
      { const [x, z] = pp(-(lx ? O[2] : O[3]) * .86, 0), y = g0 + HH - 13; MQ.push([BX(1.2, 10, 24), '#2a2e31', x, y, z, 0, 0, ry], [BX(1.3, 8.6, 22.4), '#0c1013', x + (lx ? .1 : 0), y, z + (lx ? 0 : .1), 0, 0, ry]); } // boş skor ekranı (yazısız)
      for (let k = 0; k < 16; k++) { const t = (k + .5) / 16 * 6.28319, c = Math.cos(t), s_ = Math.sin(t), x = ex + c * O[2] * .945, z = ez + s_ * O[3] * .945, rr = Math.atan2(-(c * O[3]), -(s_ * O[2])) + Math.PI / 2, y = gh(x, z); if (k % 2 == 0) { MQ.push([BX(14, 4.2, 2.2), '#2b3136', x, y + 2.1, z, 0, 0, rr], [BX(15, 1.3, 2.6), '#e9ebe8', x, y + 5, z, 0, 0, rr]); for (let j = -2; j <= 2; j++) MQ.push([BX(.5, 1.4, 2.8), '#9aa0a4', x + Math.cos(-rr) * j * 2.6, y + .7, z + Math.sin(-rr) * j * 2.6, 0, 0, rr]); } // turnike kapıları, yazısız tabela
        const lxp = ex + c * O[2] * 1.16, lzp = ez + s_ * O[3] * 1.16, ly = gh(lxp, lzp); MQ.push([CY(.22, .3, 16, 8), '#70767b', lxp, ly + 8, lzp], [BX(2.6, .5, 1.2), '#dfe3e6', lxp, ly + 16.2, lzp, 0, 0, rr]); }
      { let site = null; for (let k = 0; k < 24 && !site; k++) { const t = (6 + k) / 24 * 6.28319, pxc = ex + Math.cos(t) * (O[2] * 1.2 + 62), pzc = ez + Math.sin(t) * (O[3] * 1.2 + 48); let ok = true; for (let u = -55; u <= 55 && ok; u += 11) for (let v = -34; v <= 34; v += 11) if (!clr(pxc + u, pzc + v) || pxc + u < 4 || pzc + v < 4 || pxc + u > kX1 - 4 || pzc + v > kZ1 - 4) { ok = false; break; } if (ok) site = [pxc, pzc]; }
        if (site) { const [pxc, pzc] = site, y = gh(pxc, pzc), CC = ['#c8ccd0', '#2f3a48', '#8a1f24', '#e9e9e4', '#3d5a46', '#1d1f22']; MQ.push([BX(112, .1, 70), '#4a4d50', pxc, y, pzc]); for (let r = 0; r < 4; r++) for (let c = 0; c <= 30; c++) { const bx = pxc - 52.5 + c * 3.5, bz = pzc - 26 + r * 17.5; MQ.push([BX(.18, .03, 6.4), '#f1f3f0', bx, y + .07, bz]); if (c < 30 && hash(c * 7 + r, bi + c) < .3) { const cl = CC[(c * 3 + r * 5) % 6]; MQ.push([BX(2.3, 1, 5.4), cl, bx + 1.75, y + .85, bz], [BX(2.1, .8, 2.9), '#20262c', bx + 1.75, y + 1.7, bz - .2], [BX(2.2, .08, 2.8), cl, bx + 1.75, y + 2.14, bz - .2]); } } }
        if (QA.dbg) console.log('ZEB STADYUM otopark', site ? iMZ(site[1] + az).toFixed(5) + ',' + iMX(site[0] + ax).toFixed(5) : 'yer bulunamadı'); } // v172: çevrede yol/bina olmayan ilk boş alana çizgili otopark + birkaç araç (OSM otopark çokgeni karo verisinde yok)
      for (let i = trees.length - 1; i >= 0; i--) { const dx = (trees[i][0] - ex) / (O[2] * 1.2), dz = (trees[i][1] - ez) / (O[3] * 1.2); if (dx * dx + dz * dz < 1) trees.splice(i, 1); } tile._stad = [ex, ez, O[2] * 1.2, O[3] * 1.2];
      if (QA.dbg) console.log('ZEB STADYUM', iMZ(ez + az).toFixed(5) + ',' + iMX(ex + ax).toFixed(5), 'dış', O[2].toFixed(0), O[3].toFixed(0), 'delik', I[2].toFixed(0), I[3].toFixed(0), 'saha ölçek', sc.toFixed(2), 'zemin', g0.toFixed(1));
      { const wp = pts.map(q => [q[0] + ax, q[1] + az]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of wp) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } tile.blds.push(wp); gadd(bldGrid, x0, z0, x1, z1, wp, tile.keysB); } return; }
    if (QA.noyesil != '1' && pts.length >= 7 && pts.length <= 10 && area > 200 && area < 450 && Math.hypot(cx + ax - MX(29.07488), cz + az - MZ(40.18141)) < 12) { // V-30 Yeşil Türbe: sekizgen, turkuaz çini kaplı, mermer köşeli; alçak kasnak + kurşun külah; taş platform
      const g0 = Math.max(...pts.map(q => hl(q[0], q[1]))) + .2, PH = 1.6, y0 = g0 + PH, H = 14.4, R = Math.sqrt(area / 2.828), r0 = Math.atan2(pts[0][0] - cx, pts[0][1] - cz), TQ = '#86d3f6', TQ2 = '#6dc1ec', MR = '#f8f0dc', ST = '#cfc8b6', ARC = (w, h, d) => { const sh = new THREE.Shape(), s_ = Math.min(h * .5, w * .8); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h - s_); sh.quadraticCurveTo(w / 2, h - s_ * .3, 0, h); sh.quadraticCurveTo(-w / 2, h - s_ * .3, -w / 2, h - s_); sh.lineTo(-w / 2, 0); const g = new THREE.ExtrudeGeometry(sh, {depth: d, bevelEnabled: false, curveSegments: 6}); g.translate(0, 0, -d / 2); return g; }; // v179: iki merkezli sivri kemer (dışa çekilmiş)
      { const gm = Math.min(...pts.map(q => hl(q[0], q[1])), hl(cx, cz - R - 3)) - .6; MQ.push([CY(R + 3.2, R + 3.2, g0 - gm, 8), ST, cx, (g0 + gm) / 2, cz, 0, 0, r0]); } /* v181: yamaçta platform zemine kadar iner */ MQ.push([CY(R + 3, R + 3.2, PH, 8), ST, cx, g0 + PH / 2 - .1, cz, 0, 0, r0], [CY(R + .15, R + .15, H, 8), TQ, cx, y0 + H / 2, cz, 0, 0, r0], [CY(R + .55, R + .4, .7, 8), MR, cx, y0 + H + .35, cz, 0, 0, r0], [CY(R + .3, R + .3, .5, 8), MR, cx, y0 + .25, cz, 0, 0, r0], [CY(R * .74, R * .74, 4.4, 8), '#8fd0e6', cx, y0 + H + 2.9, cz, 0, 0, r0], [CY(R * .78, R * .78, .4, 8), MR, cx, y0 + H + 5.2, cz, 0, 0, r0], [SP(R * .72), '#7d858b', cx, y0 + H + 5.3, cz], [CY(.06, .06, 1.4, 6), '#c9a24a', cx, y0 + H + 5.3 + R * .72 + .6, cz] /* v181: kasnağın üstünde kurşun kubbe */);
      let pe = 0, pb = 1e9; for (let i = 0; i < pts.length; i++) { const a_ = pts[i], c_ = pts[(i + 1) % pts.length], nz_ = (a_[1] + c_[1]) / 2 - cz; if (nz_ < pb) { pb = nz_; pe = i; } } // taç kapı: kuzeye (meydana) bakan yüz
      for (let i = 0; i < pts.length; i++) { const a_ = pts[i], c_ = pts[(i + 1) % pts.length], l = Math.hypot(c_[0] - a_[0], c_[1] - a_[1]); MQ.push([BX(.75, H, .75), MR, cx + (a_[0] - cx) * 1.02, y0 + H / 2, cz + (a_[1] - cz) * 1.02, 0, 0, r0]); if (l < 3) continue; const mx = (a_[0] + c_[0]) / 2, mz = (a_[1] + c_[1]) / 2, nl = Math.hypot(mx - cx, mz - cz) || 1, nx = (mx - cx) / nl, nz = (mz - cz) / nl, ry = Math.atan2(-(c_[1] - a_[1]), c_[0] - a_[0]), o = d => [mx + nx * d, mz + nz * d];
        if (i == pe) { const [x, z] = o(.45), [x2, z2] = o(.62), [x3, z3] = o(.75); { const [xa, za] = o(1.1), [xb, zb] = o(.2), [xc, zc] = o(.75), [xd, zd] = o(1.72), fw = l * .9, nw = l * .5, fh = H * .92, nh = H * .66; for (const sg of [-1, 1]) MQ.push([BX((fw - nw) / 2, fh, 1.3), MR, xa + Math.cos(-ry) * sg * (fw + nw) / 4, y0 + fh / 2, za + Math.sin(-ry) * sg * (fw + nw) / 4, 0, 0, ry]); MQ.push([BX(nw + .1, fh - nh * .8, 1.3), MR, xa, y0 + nh * .8 + (fh - nh * .8) / 2, za, 0, 0, ry], [ARC(nw, nh, .25), '#dfe9ea', xb, y0, zb, 0, 0, ry], [ARC(nw * .96, nh * .5, .5), '#f3f6f2', xc, y0 + nh * .5, zc, 0, 0, ry], [ARC(l * .26, 4, .2), '#2a1c12', xb + nx * .2, y0, zb + nz * .2, 0, 0, ry], [BX(fw * .8, .5, .2), TQ2, xd, y0 + fh - 1.2, zd, 0, 0, ry], [BX(fw + .5, .5, 1.6), MR, xa, y0 + fh + .25, za, 0, 0, ry]); } /* ~1 m derin niş, açık renk yarım kubbe örtüsü, sivri kemerli kapı */ for (let k = 0; k < 4; k++) { const [sx, sz] = o(2.2 + k * .9); MQ.push([BX(l * 1.1, PH - k * .4, .9), MR, sx, g0 + (PH - k * .4) / 2 - .1, sz, 0, 0, ry]); } for (let k = 4; k < 16; k++) { const [sx, sz] = o(2.2 + k * .9), tp = g0 + PH - .1 - k * .4, gb = hl(sx, sz) - .4; if (tp < gb + .5) break; MQ.push([BX(l * 1.1, tp - gb, .9), MR, sx, (tp + gb) / 2, sz, 0, 0, ry]); } /* v181: yamaçta merdiven zemine kadar */ continue; }
        const [x, z] = o(.2), [x2, z2] = o(.3), [x3, z3] = o(.38); MQ.push([ARC(l * .68, H * .8, .14), MR, x, y0 + H * .08, z, 0, 0, ry], [ARC(l * .56, H * .76, .14), TQ2, x2, y0 + H * .09, z2, 0, 0, ry], [BX(l * .3, 3, .12), '#18232b', x3, y0 + 3.2, z3, 0, 0, ry], [BX(l * .36, .2, .2), MR, x3, y0 + 4.8, z3, 0, 0, ry], [ARC(l * .24, 2.4, .12), MR, x3, y0 + 7, z3, 0, 0, ry], [ARC(l * .18, 2, .14), '#18232b', x3 + nx * .03, y0 + 7.15, z3 + nz * .03, 0, 0, ry]); for (let g = -1; g <= 1; g++) MQ.push([BX(.07, 3, .16), '#3a4147', x3 + Math.cos(-ry) * g * l * .08, y0 + 3.2, z3 + Math.sin(-ry) * g * l * .08, 0, 0, ry]); }
      for (let k = 0; k < 14; k++) { const t = r0 + (k + .5) / 14 * 6.28319, d = R + 7 + (k % 3) * 2.2, x = cx + Math.sin(t) * d, z = cz + Math.cos(t) * d; if (z - cz < -R * .6 && Math.abs(x - cx) < R * 1.4) continue; if (EG.size && acik(x, z, 6)[0] < 1.5) continue; const y = hl(x, z); if (k % 2) MQ.push([CY(.14, .18, 1.4, 6), '#4a3a2a', x, y + .7, z], [CO(1, 9, 8), '#1f4a2c', x, y + 5.6, z]); else MQ.push([SP(.95), '#3f7d3a', x, y + .8, z]); } // serviler ve yuvarlak şimşirler
      { for (let w = -16; w <= 16; w++) for (let u = -16; u <= 16; u++) { const x = cx + u * 1.3, z = cz + w * 1.3, rr = Math.hypot(u, w) * 1.3; if (rr < R + 3.6 || rr > R + 11 || w > 3 || (w < 0 && Math.abs(u) <= 3 && rr > R + 5)) continue; MQ.push([BX(1.24, .06, 1.24), (u + w) & 1 ? '#8f8c86' : '#99968f', x, hl(x, z) + .4, z]); } /* v181: basamak önündeki gri oval da aynı taş levha */ let n = 0; for (let d = R + 5.6; d < R + 34; d += 1.3) { const z = cz - d; let stop = false; for (let u = -3; u <= 3; u++) { const x = cx + u * 1.3; if (roadIn(x, z)) { stop = true; break; } if (EG.size && acik(x, z, 6)[0] < .8) continue; MQ.push([BX(1.24, .06, 1.24), (u + n) % 2 ? '#8f8c86' : '#99968f', x, d < R + 15 ? Math.max(hl(x, z) + .36, hl(cx, cz - R) + .3 - Math.max(0, d - R - 6) * .12) : hl(x, z) + .36, z]); } if (stop) break; n++; } for (const sx of [-5.2, 5.2]) for (let k = 0; k < Math.min(n, 12); k += 4) { const z = cz - R - 6.5 - k * 1.3; MQ.push([CY(.14, .16, .9, 8), '#2b2f33', cx + sx, hl(cx + sx, z) + .8, z], [SP(.17), '#f3e9c2', cx + sx, hl(cx + sx, z) + 1.32, z]); } if (QA.dbg) console.log('ZEB STADYUM yeşil döşeme sıra', n); } // v179: basamaklardan kuzeye, yola kadar 1 m'lik gri taş levhalar; kısa aydınlatma babaları
      if (QA.dbg) console.log('ZEB STADYUM yeşil türbe', iMZ(cz + az).toFixed(5) + ',' + iMX(cx + ax).toFixed(5), 'R', R.toFixed(1), 'kapı yüzü', pe);
      { const wp = pts.map(q => [q[0] + ax, q[1] + az]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of wp) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } tile.blds.push(wp); gadd(bldGrid, x0, z0, x1, z1, wp, tile.keysB); } return; }
    if (hanM) { // avlulu han: iki katlı kemerli revak, kurşun kubbecikler, kiremit çatı, avlu ortasında köşk mescit, taç kapı
      const hole = holes[0], g0 = Math.max(...pts.concat(hole).map(q => hl(q[0], q[1]))), H1 = 4.6, H2 = 4.4, HT_ = H1 + H2, top = g0 + HT_, stone = '#e3cba6', st2 = '#d6bd96', lead = '#8a8f94', cst = new THREE.Color(stone);
      let per = 0; for (let i = 0; i < pts.length; i++) { let a = pts[i], c = pts[(i + 1) % pts.length]; if (ar > 0) [a, c] = [c, a]; const l = Math.hypot(c[0] - a[0], c[1] - a[1]); wall(W[4], a, c, g0, top, per / 8, (per + l) / 8, 0, 1, cst); wall(W[6], a, c, g0 - 9, g0, 0, 1, 0, .001, cst.clone().multiplyScalar(.82)); per += l; }
      flatPoly(pts, holes, () => top + .3, new THREE.Color('#858a8f'), true); for (let i = 0; i < pts.length; i++) quad2(pts[i], pts[(i + 1) % pts.length], top - .25, top + .3, top - .25, top + .3, new THREE.Color('#c9b592'));
      flatPoly(hole, [], () => g0 + .1, new THREE.Color('#8f887b'), true);
      let hx = 0, hz = 0; for (const q of hole) { hx += q[0]; hz += q[1]; } hx /= hole.length; hz /= hole.length;
      for (let i = 0; i < hole.length; i++) { const P0 = hole[i], P1 = hole[(i + 1) % hole.length], len = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]); if (len < 6) continue; const ex = (P1[0] - P0[0]) / len, ez = (P1[1] - P0[1]) / len; let nx = ez, nz = -ex; const mx = (P0[0] + P1[0]) / 2, mz = (P0[1] + P1[1]) / 2; if ((mx - hx) * nx + (mz - hz) * nz < 0) { nx = -nx; nz = -nz; }
        const nb = Math.max(2, Math.round(len / 4.3)), st = len / nb, ry = -Math.atan2(ez, ex), at = (t, o) => [P0[0] + ex * t + nx * o, P0[1] + ez * t + nz * o], A1 = archG(st, H1), A2 = archG(st, H2);
        { let wR = 13; for (let j = 0; j < pts.length; j++) { const A = pts[j], B = pts[(j + 1) % pts.length], rx = B[0] - A[0], rz = B[1] - A[1], den = nx * rz - nz * rx; if (Math.abs(den) < 1e-6) continue; const t = ((A[0] - mx) * rz - (A[1] - mz) * rx) / den, u = ((A[0] - mx) * nz - (A[1] - mz) * nx) / den; if (t > 4 && t < 40 && u >= 0 && u <= 1) wR = Math.min(wR, t); } // oda dizisi derinliği → alçak kurşun kırma çatı
          const Dr = wR - 3.2, [hx_, hz_] = at(len / 2, 3.3 + Dr / 2); MQ.push([hipG(len + Dr * 1.6, Dr + .5, 1.7), '#8a8f94', hx_, top + .3, hz_, 0, 0, ry]); }
        { const [x, z] = at(len / 2, 1.7); MQ.push([BX(len, .3, 3.5), '#cbbfa8', x, g0 + H1 - .15, z, 0, 0, ry]); const [x2, z2] = at(len / 2, 3.5); MQ.push([BX(len + 6, HT_ + 6, .3), st2, x2, g0 + HT_ / 2 - 3, z2, 0, 0, ry]); }
        for (let k = 0; k <= nb; k++) { const [x, z] = at(k * st, 0); MQ.push([BX(.78, HT_, .78), stone, x, g0 + HT_ / 2, z, 0, 0, ry], [BX(.95, .22, .95), '#f0e3c8', x, g0 + H1 * .42, z, 0, 0, ry], [BX(.95, .22, .95), '#f0e3c8', x, g0 + H1 + H2 * .42, z, 0, 0, ry]); }
        for (let k = 0; k < nb; k++) { const t = (k + .5) * st, [x, z] = at(t, 0), [dx_, dz_] = at(t, 3.3), [ux, uz] = at(t, 1.8);
          MQ.push([A1, k % 2 ? stone : '#dcc39c', x, g0, z, 0, 0, ry], [A2, k % 2 ? '#dcc39c' : stone, x, g0 + H1, z, 0, 0, ry]);
          MQ.push([BX(st - .8, .07, .07), '#33363a', x, g0 + H1 + .95, z, 0, 0, ry], [BX(st - .8, .07, .07), '#33363a', x, g0 + H1 + .5, z, 0, 0, ry]);
          MQ.push([BX(1.15, 2.2, .14), '#4a3423', dx_, g0 + 1.1, dz_, 0, 0, ry], [BX(1.15, 2.1, .14), '#4a3423', dx_, g0 + H1 + 1.05, dz_, 0, 0, ry], [BX(.7, .7, .14), '#2e3a44', dx_, g0 + H1 + 3, dz_, 0, 0, ry]);
          MQ.push([new THREE.SphereGeometry(Math.min(1.75, st * .4), 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), lead, ux, top + .3, uz]);
          if (k % 2 == 0) { const [qx, qz] = at(t, 5.2); MQ.push([BX(.55, 1.5, .55), '#cdbb9b', qx, top + 1.05, qz, 0, 0, ry], [BX(.8, .15, .8), '#8f8271', qx, top + 1.85, qz, 0, 0, ry]); } } }
      { const yb = g0 + .1, body = yb + 3.9; MQ.push([CY(3.3, 3.5, .7, 8), '#e8e4da', hx, yb + .35, hz], [CY(2.9, 2.9, .1, 8), '#5fa3b5', hx, yb + .74, hz], [CY(.25, .35, 1.3, 8), '#e8e4da', hx, yb + 1.3, hz]); // şadırvan + köşk mescit
        for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8, a2 = k / 8 * Math.PI * 2; MQ.push([BX(.6, 3.9, .6), stone, hx + Math.cos(a) * 4.1, yb + 1.95, hz + Math.sin(a) * 4.1, 0, 0, -a], [BX(.14, 1.5, 1.1), '#2e3a44', hx + Math.cos(a2) * 4.28, body + 1.9, hz + Math.sin(a2) * 4.28, 0, 0, -a2]); }
        MQ.push([CY(4.65, 4.65, 3.6, 8), stone, hx, body + 1.8, hz, 0, 0, Math.PI / 8], [CY(4.9, 4.9, .3, 8), '#f0e3c8', hx, body + .1, hz, 0, 0, Math.PI / 8], [CY(4.9, 4.9, .3, 8), '#f0e3c8', hx, body + 3.6, hz, 0, 0, Math.PI / 8], [new THREE.SphereGeometry(4.1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), lead, hx, body + 3.7, hz], [CY(.05, .05, 1.4), '#d4a83a', hx, body + 8.4, hz]);
        for (let k = 0; k < 9; k++) MQ.push([BX(1.5, (k + 1) * .43, .5), '#d8cdb8', hx + 5.4, yb + (k + 1) * .215, hz + 4.6 - k * .5]); }
      if (hanM.portal) { let bi_ = 0, bd = 1e9; const px = hanM.x - ax + hanM.portal[0], pz = hanM.z - az + hanM.portal[1]; for (let i = 0; i < pts.length; i++) { const c = pts[(i + 1) % pts.length], d = Math.hypot((pts[i][0] + c[0]) / 2 - px, (pts[i][1] + c[1]) / 2 - pz); if (d < bd) { bd = d; bi_ = i; } }
        const P0 = pts[bi_], P1 = pts[(bi_ + 1) % pts.length], len = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), ex = (P1[0] - P0[0]) / len, ez = (P1[1] - P0[1]) / len, mx = (P0[0] + P1[0]) / 2, mz = (P0[1] + P1[1]) / 2; let nx = ez, nz = -ex; if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; } const ry = -Math.atan2(ez, ex), fr = Math.atan2(nx, nz), o = d => [mx + nx * d, mz + nz * d];
        { let bj = 0, bd2 = 1e9; const qx = hanM.x - ax, qz = hanM.z - az + 40; for (let i = 0; i < pts.length; i++) { const c = pts[(i + 1) % pts.length], d = Math.hypot((pts[i][0] + c[0]) / 2 - qx, (pts[i][1] + c[1]) / 2 - qz); if (d < bd2) { bd2 = d; bj = i; } } if (bj != bi_) { const A = pts[bj], B = pts[(bj + 1) % pts.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, e0 = (B[0] - A[0]) / L, e1 = (B[1] - A[1]) / L, m0 = (A[0] + B[0]) / 2, m1 = (A[1] + B[1]) / 2; let n0 = e1, n1 = -e0; if ((m0 - cx) * n0 + (m1 - cz) * n1 < 0) { n0 = -n0; n1 = -n1; } const r2 = -Math.atan2(e1, e0); MQ.push([BX(4.4, 5, .5), '#d9cbb0', m0 + n0 * .2, g0 + 2.5, m1 + n1 * .2, 0, 0, r2], [BX(2.8, 3.8, .2), '#2b2119', m0 + n0 * .5, g0 + 1.9, m1 + n1 * .5, 0, 0, r2], [BX(4.8, .35, .7), '#c9b998', m0 + n0 * .25, g0 + 5.1, m1 + n1 * .25, 0, 0, r2]); } } // v161: park (güney) cephesinde sade ikinci kapı
        { const [x, z] = o(.35); MQ.push([BX(Math.min(len, 9), HT_ + 1.6, .8), '#eadcc0', x, g0 + (HT_ + 1.6) / 2, z, 0, 0, ry]); } { const [x, z] = o(.8); MQ.push([BX(6.6, .7, .12), '#2aa39c', x, g0 + 7.9, z, 0, 0, ry], [BX(.5, 6.6, .12), '#2aa39c', x + ex * 3.3, g0 + 4.3, z + ez * 3.3, 0, 0, ry], [BX(.5, 6.6, .12), '#2aa39c', x - ex * 3.3, g0 + 4.3, z - ez * 3.3, 0, 0, ry]); }
        { const [x, z] = o(.72); MQ.push([archFill(4.6, 6.6), '#d9c7a4', x, g0, z, 0, 0, fr]); const [x2, z2] = o(.86); MQ.push([archFill(3, 4.6), '#2a2018', x2, g0, z2, 0, 0, fr]); } }
      const wp = pts.map(q => [q[0] + ax, q[1] + az]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of wp) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      tile.blds.push(wp); gadd(bldGrid, x0, z0, x1, z1, wp, tile.keysB); return; }
    if (kind == 12 && !(PTS[29] || []).some(q => Math.hypot(q[0] - cx, q[1] - cz) < 5) && HX.some(e => e[3].grid && Math.hypot(e[0] - cx, e[1] - cz) < 75)) return; // U1/U5: Ulu Cami'nin şadırvanı içeride; dışarıdaki sundurmalar köşk şadırvan olmaz
    if (kind == 12 && area > 12 && area < 90) { const fq = (PTS[29] || []).find(q => Math.hypot(q[0] - cx, q[1] - cz) < 5); // çeşmeli küçük sundurma = şadırvan: sekizgen havuz, musluklar, 8 ince sütun, kurşun külah
      if (fq) { fq.sad = 1; const gy = hl(cx, cz), R = Math.min(4.6, Math.max(3.2, Math.sqrt(area / Math.PI))), mar = '#e9e5db', ld = '#8a8f94', ch = 3.3;
        MQ.push([CY(R + .9, R + 1, .16, 8), '#cfc8ba', cx, gy + .08, cz, 0, 0, Math.PI / 8], [CY(2.1, 2.2, 1.05, 8), mar, cx, gy + .52, cz, 0, 0, Math.PI / 8], [CY(2.25, 2.25, .12, 8), '#d6d0c2', cx, gy + 1.08, cz, 0, 0, Math.PI / 8], [CY(1.85, 1.85, .06, 8), '#5fa3b5', cx, gy + 1.12, cz, 0, 0, Math.PI / 8], [CY(.22, .3, 1.2, 8), mar, cx, gy + 1.7, cz], [CY(.6, .25, .22, 10), mar, cx, gy + 2.35, cz]);
        for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, a2 = a + Math.PI / 8, c = Math.cos(a), s_ = Math.sin(a); MQ.push([BX(.05, .05, .22), '#b08d3c', cx + c * 2.24, gy + .72, cz + s_ * 2.24, 0, 0, -a + Math.PI / 2], [BX(.36, .34, .36), '#bdb6a8', cx + c * 2.95, gy + .17, cz + s_ * 2.95, 0, 0, -a]); // musluk + oturma taşı
          MQ.push([CY(.09, .11, ch, 8), mar, cx + Math.cos(a2) * R, gy + ch / 2, cz + Math.sin(a2) * R], [BX(.3, .14, .3), mar, cx + Math.cos(a2) * R, gy + ch - .07, cz + Math.sin(a2) * R, 0, 0, -a2], [BX(.26, .14, .26), mar, cx + Math.cos(a2) * R, gy + .07, cz + Math.sin(a2) * R, 0, 0, -a2]); }
        MQ.push([CY(R + .75, R + .75, .2, 8), '#d8d2c4', cx, gy + ch + .1, cz, 0, 0, Math.PI / 8], [CO(R + .95, 1.9, 8), ld, cx, gy + ch + 1.15, cz, 0, 0, Math.PI / 8], [CY(.04, .04, .9), '#d4a83a', cx, gy + ch + 2.5, cz], [SP(.13), '#d4a83a', cx, gy + ch + 2.2, cz]); return; } }
    if (kind == 12) { // sundurma (peron, çarşı, benzinlik çatısı): direkler üstünde ince çatı; altından geçilir
      const g0 = Math.max(...pts.map(q => hl(q[0], q[1]))), top = g0 + (hdm ? Math.max(2.6, Math.min(hdm / 10, 14)) : 4.3), sm = area < 80, th = sm ? .1 : .25, pw = sm ? .11 : .24, c12 = new THREE.Color(sm ? '#70777c' : '#a3aaae'), u12 = new THREE.Color(sm ? '#565c61' : '#7f878c'); // küçük sundurma: ince sac çatı, ince direk
      flatPoly(pts, holes, () => top + th, c12, true); flatPoly(pts, holes, () => top, u12, false);
      for (let i = 0; i < pts.length; i++) quad2(pts[i], pts[(i + 1) % pts.length], top, top + th, top, top + th, u12);
      const step = Math.max(1, Math.floor(pts.length / 16)); for (let i = 0; i < pts.length; i += step) { const q = pts[i], dx = cx - q[0], dz = cz - q[1], d = Math.hypot(dx, dz) || 1, px = q[0] + dx / d * .5, pz = q[1] + dz / d * .5, gy = hl(px, pz); MQ.push([BX(pw, top - gy, pw), sm ? '#4c5257' : '#6f777c', px, gy + (top - gy) / 2, pz]); }
      return; }
    const clk = area < 500 && CLK.find(q => !q[2] && pip(pts, q[0], q[1])); if (clk) clk[2] = 1;
    const lc = LANDC.find(e => Math.hypot(e.x - cx, e.z - cz) < e.r);
    // cemevi: cami olarak etiketlenmiş olsa bile kubbe / minare / 'Camii' tabelası konmaz
    if (CEM.length && [0, 2, 3, 5].includes(kind) && !b.noProc) { const cm = cemNear(cx + ax, cz + az, 35); if (cm && (kind == 5 || pip(pts, cm.x - ax, cm.z - az) || Math.hypot(cm.x - ax - cx, cm.z - az - cz) < 14)) kind = 11; }
    let floors, flat = false, fh = 3;
    if (clk) { floors = 1; fh = hdm ? hdm / 10 : 24; flat = true; }
    else if (hdm && kind >= 13) { floors = 1; fh = hdm / 10; flat = true; }
    else if (hdm) floors = Math.max(1, Math.round(hdm / 10 / 3));
    else if (kind == 1) floors = 1 + Math.floor(hr * 2);
    else if (kind == 7) { floors = 1; fh = 2.6; flat = true; }
    else if (kind == 4) { floors = 1; fh = 7; flat = true; }
    else if (kind == 5) { floors = 1; fh = Math.min(14, 6 + Math.sqrt(area) / 6); flat = true; }
    else if (kind == 11) { floors = 1; fh = Math.min(9, 5 + Math.sqrt(area) / 9); flat = true; }
    else if (kind == 13) { floors = 1; fh = Math.min(22, 10 + Math.sqrt(area) / 12); flat = true; } // AVM
    else if (kind == 14) { floors = 1; fh = Math.min(14, 6 + Math.sqrt(area) / 10); flat = true; } // gar, otogar, istasyon
    else if (kind == 15) { floors = 1; fh = Math.min(9, 4 + Math.sqrt(area) / 3); flat = true; } // türbe
    else if (kind == 6) floors = 3 + Math.floor(hr * 2);
    else if (kind == 8) floors = 4 + Math.floor(hr * 4);
    else if (kind == 9 || kind == 10) { floors = 1; fh = kind == 9 ? 11 : 10; flat = true; }
    else if (kind == 3) floors = urban ? 3 + Math.floor(hr * 4) : 1 + Math.floor(hr * 2);
    else if (kind == 2) floors = urban ? 4 + Math.floor(hr * 4) : 3 + Math.floor(hr * 2);
    else if (area < 45) floors = 1 + Math.floor(hr * 1.5);
    else if (area < 110) floors = urban ? 2 + Math.floor(hr * 3) : 1 + Math.floor(hr * 2);
    else floors = urban ? 4 + Math.floor(hr * 4) : 2 + Math.floor(hr * 2);
    let ov = b.ov || !b.gen && OVB.get(bi); if (b.gen && OVU.length) for (let oi = 0; oi < OVU.length && !ov; oi++) { const o = OVU[oi]; for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length], ex = B[0] - A[0], ez = B[1] - A[1], den = o.dx * ez - o.dz * ex; if (Math.abs(den) < 1e-6) continue; const qx = A[0] - (o.px - ax), qz = A[1] - (o.pz - az), sr = (qx * ez - qz * ex) / den, t2 = (qx * o.dz - qz * o.dx) / den; if (sr > 1 && sr < 35 && t2 >= 0 && t2 <= 1) { ov = o.o; OVU.splice(oi, 1); if (QA.dbg) console.log('ZEB BINA üretilmiş', o.yaw, sr.toFixed(1)); break; } } }
    if (!ov && !b.gen && QA.nocek != '1' && ckC(pts[0][0], pts[0][1])) { // V-22c: Çekirge kaplıca oteli (en büyük oturum) + mavi cam kule (ikinci büyük); ad/tabela yok
      if (!tile.htl) { const hx = MX(29.03862) - ax, hz = MZ(40.19676) - az, L = []; (T.b || []).forEach((bb, i) => { const q = decode(bb, 1, ox, oy).map(p => [p[0] - ax, p[1] - az]); if (q.length < 3 || !q.some(p => Math.hypot(p[0] - hx, p[1] - hz) < 157)) return; L.push([Math.abs(ringArea(q)), i, +iMZ(q.reduce((t, p) => t + p[1], 0) / q.length + az).toFixed(5), +iMX(q.reduce((t, p) => t + p[0], 0) / q.length + ax).toFixed(5)]); }); L.sort((a, c) => c[0] - a[0]); tile.htl = L.slice(0, 2).map(e => e[1]); if (QA.dbg) console.log('ZEB OTEL', key, JSON.stringify(L.slice(0, 3).map(e => [e[0] | 0, e[1], e[2], e[3]]))); }
      const hi = tile.htl.indexOf(bi); if (hi >= 0) { ov = hi ? {k: 8, c: '#5b8fbf', b: 0, r: 'g', d: 0, s: 0} : {k: 7, c: '#efe6cf', b: 0, r: 'g', d: 0, s: 0}; const sg = ringArea(pts) > 0 ? 1 : -1, gy = Math.min(...pts.map(p => hl(p[0], p[1]))), HT = ov.k * 3;
        for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length], len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len < 1.2) continue; const tx = (B[0] - A[0]) / len, tz = (B[1] - A[1]) / len; let nx = tz * sg, nz = -tx * sg; if (pip(pts, (A[0] + B[0]) / 2 + nx * .6, (A[1] + B[1]) / 2 + nz * .6)) { nx = -nx; nz = -nz; } const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, ry = Math.atan2(-tz, tx), Q = (g, c, off, y) => MQ.push([g, c, mx + nx * off, gy + y, mz + nz * off, 0, 0, ry]);
          if (!hi) { Q(BX(len, 2.7, .14), '#35566e', .08, 1.45); for (let t = -len / 2 + 1.5; t < len / 2; t += 3) MQ.push([BX(.12, 2.7, .2), '#e8e2d2', mx + tx * t + nx * .1, gy + 1.45, mz + tz * t + nz * .1, 0, 0, ry]); for (let f = 1; f < ov.k; f++) { Q(BX(len + 1.3, .14, 1.3), '#f6f2e6', .65, f * 3); Q(BX(len + 1.3, .85, .1), '#f3ecd9', 1.28, f * 3 + .5); Q(BX(len - .3, 1.9, .1), '#4a6a80', .06, f * 3 + 1.35); } Q(BX(len + 1.5, .5, 1.5), '#e6dcc4', .7, HT + .25); }
          else { Q(BX(len, HT - .4, .14), '#4f86b8', .08, HT / 2 + .2); for (let f = 1; f <= ov.k; f++) Q(BX(len + .05, .26, .2), '#2f5f8c', .1, f * 3); for (let t = -len / 2; t <= len / 2 + .01; t += Math.max(1.5, len / Math.max(1, Math.round(len / 2.4)))) MQ.push([BX(.1, HT, .2), '#cfe0ee', mx + tx * t + nx * .12, gy + HT / 2, mz + tz * t + nz * .12, 0, 0, ry]); } } } }
    if (!ov && key == '9514_6191' && !b.gen && QA.noheykel != '1') for (const [la, lo, rr, o] of [[40.18268, 29.06623, 22, {k: 3, c: '#e4d5ab', b: 0, r: 'k', d: 0, s: 0}], [40.18239, 29.06654, 16, {k: 2, c: '#efece3', b: 0, r: 'k', d: 0, s: 0}], [40.18230, 29.06712, 16, {k: 3, c: '#ece6d6', b: 0, r: 'k', d: 0, s: 0}]]) if (Math.hypot(cx - (MX(lo) - ax), cz - (MZ(la) - az)) < rr) { ov = o; if (kind == 13 || kind == 14) kind = 0; flat = false; fh = 3.6; if (QA.dbg) console.log('ZEB HEYKEL bina', la, lo, 'tür', b[0] & 15, 'alan', area | 0);
      { const qx = MX(29.06688) - ax, qz = MZ(40.18259) - az, n = pts.length; let be = -1, bd = 1e9; for (let i = 0; i < n; i++) { const A = pts[i], B = pts[(i + 1) % n], l = Math.hypot(B[0] - A[0], B[1] - A[1]), d = Math.hypot((A[0] + B[0]) / 2 - qx, (A[1] + B[1]) / 2 - qz); if (l > 9 && d < bd) { bd = d; be = i; } }
        if (be >= 0) { const A = pts[be], B = pts[(be + 1) % n], len = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / len, dz = (B[1] - A[1]) / len, mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2; let nx = -dz, nz = dx; if ((qx - mx) * nx + (qz - mz) * nz < 0) { nx = -nx; nz = -nz; } const ry = Math.atan2(-dz, dx), gy = Math.min(hl(A[0], A[1]), hl(B[0], B[1])), cc = '#' + new THREE.Color(o.c).multiplyScalar(1.04).getHexString(), c2 = '#' + new THREE.Color(o.c).multiplyScalar(.86).getHexString();
          if (o.k == 3 && rr > 20) { /* valilik: zemin katta kemerli revak (ayaklar + lento + saçak) */ const np = Math.max(3, Math.round(len / 3.3)); for (let i = 0; i <= np; i++) { const t = -len / 2 + i * len / np, x = mx + dx * t + nx * 1.7, z = mz + dz * t + nz * 1.7; MQ.push([BX(.55, 3.5, .55), cc, x, gy + 1.75, z, 0, 0, ry], [BX(.75, .16, .75), c2, x, gy + 3.2, z, 0, 0, ry]); }
            MQ.push([BX(len + .6, .55, .7), cc, mx + nx * 1.7, gy + 3.78, mz + nz * 1.7, 0, 0, ry], [BX(len + .6, .14, 2.3), c2, mx + nx * .95, gy + 4.12, mz + nz * .95, 0, 0, ry], [BX(len + .6, .2, 2.2), '#bdb6a6', mx + nx * .9, gy + .1, mz + nz * .9, 0, 0, ry]); }
          else { /* müze ve doğu blok: dört sütunlu giriş, üçgen alınlık (kademeli), basamak */ const pw = Math.min(10, len * .5), top = gy + o.k * 3.6; for (let i = 0; i < 4; i++) { const t = -pw / 2 + .5 + i * (pw - 1) / 3, x = mx + dx * t + nx * 2.3, z = mz + dz * t + nz * 2.3; MQ.push([CY(.3, .36, top - gy - .9, 12), '#f3f0e8', x, gy + .3 + (top - gy - .9) / 2, z], [BX(.9, .2, .9), '#dedacd', x, top - .5, z, 0, 0, ry], [BX(.9, .3, .9), '#dedacd', x, gy + .45, z, 0, 0, ry]); }
            MQ.push([BX(pw + .4, .3, 3.4), '#c9c3b4', mx + nx * 1.5, gy + .15, mz + nz * 1.5, 0, 0, ry], [BX(pw + .2, .7, 3), '#efece3', mx + nx * 1.4, top - .05, mz + nz * 1.4, 0, 0, ry]); for (let j = 0; j < 4; j++) MQ.push([BX((pw + .6) * (1 - j * .24), .42, 3.1), j % 2 ? '#e6e2d7' : '#efece3', mx + nx * 1.4, top + .5 + j * .42, mz + nz * 1.4, 0, 0, ry]);
            if (o.k == 2) MQ.push([BX(3, 3.2, 3), '#efece3', mx - nx * 3, top + 2.2, mz - nz * 3, 0, 0, ry], [BX(3.4, .2, 3.4), '#dedacd', mx - nx * 3, top + 3.9, mz - nz * 3, 0, 0, ry], [new THREE.ConeGeometry(2.3, 1.8, 4).rotateY(Math.PI / 4), '#a8523a', mx - nx * 3, top + 4.9, mz - nz * 3, 0, 0, ry]); /* küçük kule */ } } }
      break; } /* V-13b Heykel çevresi kamu binaları: krem valilik (3 kat), beyaz müze (2 kat), doğu blok (3 kat); kiremit çatı, balkon ve dükkan yok */
    if (ov && !flat) { if (ov.k) floors = ov.k; else if (ov.km && floors < ov.km) floors = ov.km; } // B: başvuru fotoğrafına göre elle yazılmış bina verisi (kat, renk, balkon, çatı); fotoğraf pikseli yok
    const histB = Math.hypot(pts[0][0] + ax - UCWX, pts[0][1] + az - UCWZ) < 600; if (histB && !hdm && !flat && !ov && [0, 2, 3, 6, 8].includes(kind)) floors = Math.min(floors, 2 + (hr > .6 ? 1 : 0)); // X2: tarihî çarşıda yüksekliği bilinmeyen yapılar 2–3 kat
    const altC = (() => { if (key != '9514_6191' || QA.noalt == '1') return false; const x = pts[0][0] + ax, z = pts[0][1] + az, x0 = MX(29.0500), z0 = MZ(40.19066), dx = MX(29.0568) - x0, dz = MZ(40.18874) - z0, t = ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz); return t > 0 && t < 1 && Math.hypot(x - x0 - dx * t, z - z0 - dz * t) < 34; })(); if (altC && !hdm && !flat && !ov && !b.esk && [0, 2, 3, 6, 8].includes(kind)) floors = 7 + Math.floor(hr * 3.99); /* V-19 Altıparmak Cd koridoru: 7–10 kat bitişik bloklar, zemin dükkân, düz çatı */
    const altR = altC || (QA.noalt != '1' && (() => { const x = pts[0][0] + ax, z = pts[0][1] + az, x0 = MX(29.0500), z0 = MZ(40.19066), dx = MX(29.0568) - x0, dz = MZ(40.18874) - z0, t = ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz); return t > -.15 && t < 1.18 && Math.hypot(x - x0 - dx * t, z - z0 - dz * t) < 34; })()); // V-28b: yuvarlak köşe kapsamı 29.0490–29.0580, karo sınırı gözetmez
    if (b._rp) pts.splice(0, pts.length, ...b._rp.map(p => p.slice())); // ikinci geçişte de yuvarlatılmış taban
    if (altR && !flat && !ov && !b.esk && !b._rc && floors >= 4 && QA.noyuv != '1' && pts.length >= 4 && pts.length <= 18 && area > 120 && [0, 2, 3, 6, 8].includes(kind)) { b._rc = []; const dg = [0, 0, 0, 0]; // V-28 Altıparmak: iki yola bakan dışbükey köşeler yuvarlatılır (taban çokgeni yay noktalarıyla değişir)
      const inP = (x, z) => { let c = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if ((pts[i][1] > z) != (pts[j][1] > z) && x < (pts[j][0] - pts[i][0]) * (z - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0]) c = !c; return c; }, nrd = (x, z) => { let n = 0, alt = 0; const D = []; for (let ri = 0; ri < roadsPts.length; ri++) { const q = roadsPts[ri], tr = tile.roads[ri]; if (!q || !tr || T.r[ri][0] > 9) continue; for (let i = 1; i < q.length; i++) { const dx = q[i][0] - q[i - 1][0], dz = q[i][1] - q[i - 1][1], t = Math.max(0, Math.min(1, ((x - q[i - 1][0]) * dx + (z - q[i - 1][1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(q[i - 1][0] + dx * t - x, q[i - 1][1] + dz * t - z) < tr.w / 2 + 11) { const dl = Math.hypot(dx, dz) || 1; D.push([dx / dl, dz / dl]); if (/Altıparmak/.test(T.r[ri][1] >= 0 ? T.n[T.r[ri][1]] : '')) alt = 1; break; } } } for (let a = 0; a < D.length; a++) for (let c = a + 1; c < D.length; c++) if (Math.abs(D[a][0] * D[c][1] - D[a][1] * D[c][0]) > .5) n = 2; return alt ? n : 0; };
      for (let i = 0; i < pts.length && b._rc.length < 2; i++) { const N = pts.length, v = pts[i], pr = pts[(i + N - 1) % N], nx = pts[(i + 1) % N], lp = Math.hypot(pr[0] - v[0], pr[1] - v[1]), ln = Math.hypot(nx[0] - v[0], nx[1] - v[1]); if (lp < 6 || ln < 6) { dg[0]++; continue; } const up = [(pr[0] - v[0]) / lp, (pr[1] - v[1]) / lp], un = [(nx[0] - v[0]) / ln, (nx[1] - v[1]) / ln], cs = up[0] * un[0] + up[1] * un[1]; if (Math.abs(cs) > .5) { dg[1]++; continue; } const th = Math.acos(cs); let ox_ = -(up[0] + un[0]), oz_ = -(up[1] + un[1]); const ol = Math.hypot(ox_, oz_); ox_ /= ol; oz_ /= ol; if (inP(v[0] + ox_ * .6, v[1] + oz_ * .6)) { dg[2]++; continue; } if (nrd(v[0] + ox_ * 5, v[1] + oz_ * 5) < 2 || (EG.size && acik(v[0] + ox_ * 3, v[1] + oz_ * 3, 6)[0] < 1.5)) { dg[3]++; continue; }
        const R = Math.min(7.2, Math.min(lp, ln) * .45), t = R / Math.tan(th / 2), C = [v[0] - ox_ * R / Math.sin(th / 2), v[1] - oz_ * R / Math.sin(th / 2)], A = [v[0] + up[0] * t, v[1] + up[1] * t], B = [v[0] + un[0] * t, v[1] + un[1] * t], arc = [A], pah = hash(bi * 17 + 3, i * 5 + 1) < .34; for (let k = 1; k < 10 && !pah; k++) { const f = k / 10, mx = A[0] + (B[0] - A[0]) * f - C[0], mz = A[1] + (B[1] - A[1]) * f - C[1], ml = Math.hypot(mx, mz); arc.push([C[0] + mx / ml * R, C[1] + mz / ml * R]); } arc.push(B); pts.splice(i, 1, ...arc); { let t0 = Math.atan2(A[0] - C[0], A[1] - C[1]), dl = Math.atan2(B[0] - C[0], B[1] - C[1]) - t0; while (dl > Math.PI) dl -= 2 * Math.PI; while (dl < -Math.PI) dl += 2 * Math.PI; if (dl < 0) { t0 += dl; dl = -dl; } b._rc.push(pah ? [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0, Math.hypot(B[0] - A[0], B[1] - A[1]), Math.atan2(-(B[1] - A[1]), B[0] - A[0]), ox_, oz_] : [C[0], C[1], R, t0, dl, hash(bi * 7 + 1, i * 3 + 2) < .5, 0, [[A, up, lp - t], [B, un, ln - t]]]); } i += arc.length - 1; if (QA.dbg) console.log('ZEB YUVARLAK', iMZ(v[1] + az).toFixed(5) + ',' + iMX(v[0] + ax).toFixed(5), 'R', R.toFixed(1), 'kat', floors); } if (b._rc.length) b._rp = pts.map(p => p.slice()); if (QA.dbg && !b._rc.length) console.log('ZEB YUVARLAK yok', iMZ(pts[0][1] + az).toFixed(5) + ',' + iMX(pts[0][0] + ax).toFixed(5), 'kat', floors, pts.length, dg.join(' '), JSON.stringify(pts[0]) == JSON.stringify(pts[pts.length - 1])); }
    const hkC = QA.noheykel != '1' && (Math.hypot(pts[0][0] + ax - MX(29.06688), pts[0][1] + az - MZ(40.18259)) < 300 || stC(pts[0][0], pts[0][1])); /* V-21c: Setbaşı çevresi de şehir merkezi dokusu */ if (hkC && !hdm && !flat && !ov && !b.esk && [0, 2, 3, 6, 8].includes(kind)) floors = area < 60 ? 3 + Math.floor(hr * 2) : 5 + Math.floor(hr * 3.99); /* V-13c Heykel çevresi (300 m): şehir merkezi dokusu, 5–8 kat, düz çatı */
    if (!ov && !flat && !b.gen && [0, 2, 3, 6, 8].includes(kind) && fsIn(pts[0][0], pts[0][1])) { const fd = fsD(pts[0][0], pts[0][1]); // V-24: bulvar cephesinde 10–20 katlı kuleler; çok büyük oturum = cam atriumlu AVM (ad yok)
      if (area > 5000 && fd < 260) { ov = {k: 4, c: '#e8e6e0', b: 0, r: 'g', d: 0, s: 0}; floors = 4; const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length, cz = pts.reduce((t, p) => t + p[1], 0) / pts.length, gy = Math.min(...pts.map(p => hl(p[0], p[1]))), sz = Math.min(34, Math.sqrt(area) * .3), HA = 12 + 7; MQ.push([BX(sz, HA, sz), '#86c4ea', cx, gy + HA / 2, cz, 0, 0, 0], [BX(sz + .5, .5, sz + .5), '#e9edf0', cx, gy + HA + .2, cz, 0, 0, 0]); for (const e of [-1, -.5, 0, .5, 1]) for (const f of [-1, 1]) MQ.push([BX(.28, HA, .28), '#f1f4f6', cx + e * sz / 2, gy + HA / 2, cz + f * sz / 2, 0, 0, 0], [BX(.28, HA, .28), '#f1f4f6', cx + f * sz / 2, gy + HA / 2, cz + e * sz / 2, 0, 0, 0]); for (const yy of [13.5, 16]) MQ.push([BX(sz + .3, .2, sz + .3), '#f1f4f6', cx, gy + yy, cz, 0, 0, 0]); { const sg = ringArea(pts) > 0 ? 1 : -1, HT = 12; for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length], len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len < 1.2) continue; const tx = (B[0] - A[0]) / len, tz = (B[1] - A[1]) / len; let nx = tz * sg, nz = -tx * sg; if (pip(pts, (A[0] + B[0]) / 2 + nx * .6, (A[1] + B[1]) / 2 + nz * .6)) { nx = -nx; nz = -nz; } const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, ry = Math.atan2(-tz, tx), Q = (g, c, off, y) => MQ.push([g, c, mx + nx * off, gy + y, mz + nz * off, 0, 0, ry]);
          Q(BX(len + .2, HT - 3.4, .2), i % 2 ? '#e8e6e0' : '#dfe2e4', .1, 3.5 + (HT - 3.4) / 2); Q(BX(len, 3.3, .16), '#2b4a63', .08, 1.75); Q(BX(len + .3, .3, .5), '#8b9197', .2, 3.5); Q(BX(len + .3, .4, .5), '#8b9197', .2, HT + .3); if (len > 14) { Q(BX(len * .5, 2.2, .12), '#5d7f9a', .22, HT - 2.6); for (let t = -len / 2 + 2; t < len / 2 - 1; t += 4) MQ.push([BX(.14, 3.3, .22), '#e9edf0', mx + tx * t + nx * .12, gy + 1.75, mz + tz * t + nz * .12, 0, 0, ry]); } } }
 if (QA.dbg) console.log('ZEB FSM avm', iMZ(cz + az).toFixed(5) + ',' + iMX(cx + ax).toFixed(5), area | 0); }
      else if (fd < 110 && area > 260 && area < 5000) floors = 10 + Math.floor(hash(bi, 77) * 10.99); }
    const atG = b.gen && !b.cad && atIn(pts[0][0], pts[0][1]) && iMX(pts[0][0] + ax) > 29.0606 && iMX(pts[0][0] + ax) < 29.0626; /* Ulu Cami karşısı: üretilmiş yapı da taş kaplı banka yapısına döner */
    if ((atG || !ov && !b.gen) && !flat && [0, 2, 3, 6, 8].includes(kind) && atIn(pts[0][0], pts[0][1])) { const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length, cz = pts.reduce((t, p) => t + p[1], 0) / pts.length, [dA, pA] = atD(cx, cz);
      const la_ = iMZ(cz + az), lo_ = iMX(cx + ax), ark2 = !b.gen && !ov && area > 300 && la_ > 40.1836 && la_ < 40.1852 && lo_ > 29.0594 && lo_ < 29.0616; /* Cemal Nadir / Cumhuriyet kavşağının doğusundaki büyük çarşı-han blokları: 2 katlı kemerli taş cephe */
      if ((pA && dA < 48 || ark2) && !inHand(cx, cz)) { const kuz = pA && iMZ(cz + az) > iMZ(pA[1] + az), ark = ark2 || kuz && iMX(cx + ax) < 29.0612, cum = !ark && (area > 420 || atG && !kuz && dA < 34 && area > 120); // ark: Ulu Cami batısında kuzey cephe = 2 katlı kemerli taş çarşı sırası; cum: büyük eski oturum = taş kaplı erken cumhuriyet yapısı
        if (ark || cum) { const k = ark ? 2 : 3 + (hash(bi, 61) > .5 ? 1 : 0), HT = k * 3 + Math.min(4, Math.max(...pts.map(p => hl(p[0], p[1]))) - Math.min(...pts.map(p => hl(p[0], p[1])))), st = ark ? '#e6e5e0' : '#e2e2de', st2 = ark ? '#cdccc6' : '#c6c5bf'; ov = {k, c: ark ? '#d9d8d2' : '#d3d2cc', b: 0, r: ark ? 'k' : 'g', d: 0, s: 0}; floors = k; const sg = ringArea(pts) > 0 ? 1 : -1, gy = Math.min(...pts.map(p => hl(p[0], p[1]))); let best = -1, bl = 0;
          const ED = pts.map((A, i) => { const B = pts[(i + 1) % pts.length], len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len < 1.5) return null; const tx = (B[0] - A[0]) / len, tz = (B[1] - A[1]) / len; let nx = tz * sg, nz = -tx * sg; if (pip(pts, (A[0] + B[0]) / 2 + nx * .6, (A[1] + B[1]) / 2 + nz * .6)) { nx = -nx; nz = -nz; } const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, d0 = atD(mx, mz)[0], cad = ark2 ? len > 5 : d0 < 42 && atD(mx + nx * 8, mz + nz * 8)[0] < d0 - 4; if (cad && len > bl) { bl = len; best = i; } return [mx, mz, tx, tz, nx, nz, len, cad]; });
          ED.forEach((e, i) => { if (!e) return; const [mx, mz, tx, tz, nx, nz, len, cad] = e, ry = Math.atan2(-tz, tx), Q = (L, g, c, off, y, t) => L.push([g, c, mx + nx * off + tx * (t || 0), gy + y, mz + nz * off + tz * (t || 0), 0, 0, ry]);
            Q(MQG, BX(len + .3, HT + .1, .22), st, .1, HT / 2); Q(MQG, BX(len + .5, .32, .6), st2, .25, HT + .1); Q(MQG, BX(len + .4, .22, .4), st2, .18, 3.25);
            if (ark) { if (!cad || len < 4) return; const n = Math.max(1, Math.round(len / 4.3)), bw = len / n; for (let j = 0; j < n; j++) { const t = -len / 2 + (j + .5) * bw, aw = bw - 1.1; Q(MQ, BX(aw, 1.75, .12), '#3a3027', .24, .9, t); Q(MQ, BX(aw * .86, .45, .12), '#3a3027', .24, 2.0, t); Q(MQ, BX(aw * .6, .35, .12), '#3a3027', .24, 2.4, t); Q(MQ, BX(aw * .3, .2, .12), '#3a3027', .24, 2.67, t); Q(MQ, BX(aw - .5, 1.3, .08), ['#7c5a3a', '#34566b', '#6b3a34', '#4c5f3a'][(bi + j) % 4], .3, .7, t); Q(MQG, BX(.75, 3.2, .5), st2, .3, 1.6, t - bw / 2); Q(MQ, BX(1.0, 1.25, .1), '#3d3a36', .23, 4.55, t); Q(MQG, BX(1.3, .14, .3), st2, .26, 3.85, t); } Q(MQG, BX(.75, 3.2, .5), st2, .3, 1.6, len / 2); for (let j = 0; j <= n; j += 3) { const t = -len / 2 + Math.min(n, j) * bw; Q(MQG, BX(.95, HT + .7, .62), st2, .34, (HT + .7) / 2, t); if ((j / 3) % 2 == 0 && j < n) Q(MQG, BX(Math.min(3, n - j) * bw, .6, .34), st, .2, HT + .45, t + Math.min(3, n - j) * bw / 2); } /* v157: sıra 3 kemerlik gözlere bölünür: tam boy paye + gözden göze değişen parapet */ }
            else if (i == best && len > 9) { const NS = 7, sw_ = len / NS, bow = t => 1.3 * Math.sin(Math.PI * (t / len + .5)); /* v157: caddeye bakan cephe hafif kavisli (7 parçalı yay) */
              for (let j = 0; j < NS; j++) { const t0 = -len / 2 + j * sw_, t1 = t0 + sw_, tm = (t0 + t1) / 2, o = (bow(t0) + bow(t1)) / 2, ang = Math.atan2(bow(t1) - bow(t0), sw_), r2 = ry - ang, P2 = (L, g, c, off, y) => L.push([g, c, mx + nx * (o + off) + tx * tm, gy + y, mz + nz * (o + off) + tz * tm, 0, 0, r2]), ent = j == 3;
                P2(MQG, BX(sw_ + .25, HT + .1, .24), st, .1, HT / 2); P2(MQG, BX(sw_ + .3, 3.1, .3), st2, .16, 1.55); P2(MQG, BX(sw_ + .4, .32, .7), st2, .3, HT + .1); P2(MQG, BX(sw_ + .3, .22, .4), st2, .22, 3.25);
                for (let f = 1; f < k; f++) { if (ent && f == 1) continue; P2(MQ, BX(1.25, 1.9, .1), '#33404a', .26, f * 3 + 1.55); P2(MQG, BX(1.6, .16, .34), st2, .3, f * 3 + .5); }
                if (!ent) P2(MQ, BX(1.5, 2.1, .1), '#2e3a44', .34, 1.35); else { P2(MQ, BX(2.4, 2.7, .12), '#2a2420', .35, 1.4); P2(MQ, BX(sw_ - .4, 2.3, .12), '#3a3530', .27, 4.45); for (const e of [-sw_ / 2 + .3, sw_ / 2 - .3]) L_(e); P2(MQG, BX(sw_ + .2, .2, .9), st2, .5, 3.3); P2(MQ, BX(sw_, .7, .06), '#2b2b2b', .9, 3.75); function L_(e) { MQG.push([BX(.42, 2.3, .42), st, mx + nx * (o + .38) + tx * (tm + e), gy + 4.45, mz + nz * (o + .38) + tz * (tm + e), 0, 0, r2]); } } }
              for (const e of [-1, 1]) MQG.push([BX(.3, HT, 1.4), st, mx + tx * e * len / 2 + nx * .5, gy + HT / 2, mz + tz * e * len / 2 + nz * .5, 0, 0, ry]); }
            else { Q(MQG, BX(len + .34, 3.1, .34), st2, .14, 1.55); for (let y = .55; y < 3; y += .62) Q(MQ, BX(len + .36, .07, .36), '#a89d86', .15, y); const n = Math.max(1, Math.round(len / 3.4)), bw = len / n; for (let j = 0; j < n; j++) { const t = -len / 2 + (j + .5) * bw, ent = i == best && j == (n >> 1); for (let f = 1; f < k; f++) { if (ent && f == 1) continue; Q(MQ, BX(1.25, 1.9, .1), '#33404a', .23, f * 3 + 1.55, t); Q(MQG, BX(1.6, .16, .34), st2, .26, f * 3 + .5, t); Q(MQG, BX(1.6, .2, .3), st2, .24, f * 3 + 2.6, t); } if (!ent) Q(MQ, BX(1.5, 2.1, .1), '#2e3a44', .32, 1.35, t); else { Q(MQ, BX(2.6, 2.7, .12), '#2a2420', .33, 1.4, t); Q(MQ, BX(bw * 2.4, 2.3, .12), '#3a3530', .24, 4.45, t); for (const e of [-bw * 1.2, -bw * .4, bw * .4, bw * 1.2]) Q(MQG, BX(.42, 2.3, .42), st, .36, 4.45, t + e); Q(MQG, BX(bw * 2.7, .2, .9), st2, .5, 3.3, t); Q(MQ, BX(bw * 2.6, .7, .06), '#2b2b2b', .9, 3.75, t); Q(MQG, BX(bw * 2.7, .3, .6), st2, .36, 5.75, t); } } } });
          if (QA.dbg) console.log('ZEB ATATURK', ark ? 'kemerli sıra' : 'cumhuriyet', iMZ(cz + az).toFixed(5) + ',' + iMX(cx + ax).toFixed(5), 'alan', area | 0, 'kat', k, 'cadde kenarı', best >= 0 ? bl | 0 : '-'); } } }
    if (!ov && !flat && !b.cad && [0, 2, 3, 6, 8].includes(kind) && bzIn(pts[0][0], pts[0][1]) && !inHand(pts[0][0], pts[0][1])) { // V-26: çarşı içi yapılar — balkonlu konut yerine krem sıvalı / taş ticaret yapısı; büyük dolu oturum = küçük kubbe sıralı taş bedesten
      const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length, cz = pts.reduce((t, p) => t + p[1], 0) / pts.length, sg = ringArea(pts) > 0 ? 1 : -1, gy = Math.min(...pts.map(p => hl(p[0], p[1]))); let li = 0, ll = 0; pts.forEach((A, i) => { const B = pts[(i + 1) % pts.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l > ll) { ll = l; li = i; } });
      const A0 = pts[li], B0 = pts[(li + 1) % pts.length], ux = (B0[0] - A0[0]) / ll, uz = (B0[1] - A0[1]) / ll; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const p of pts) { const u = (p[0] - cx) * ux + (p[1] - cz) * uz, v = -(p[0] - cx) * uz + (p[1] - cz) * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      const dolu = area / ((u1 - u0) * (v1 - v0) || 1), bed = area > 900 && dolu > .78 && Math.hypot(cx + ax - MX(29.06227), cz + az - MZ(40.18448)) < 20 /* v182: kubbe sırası yalnız gerçek Bedesten'de (boyuta göre kubbe kuralı kaldırıldı) */, han = !bed && area > 1100, k = bed ? 2 : han ? 2 : 3 + (hash(bi, 91) > .55 ? 1 : 0), HT = k * 3, pl = ['#efe6c8', '#f0dfa6', '#ece3d0', '#e9d7a0', '#f3ecd9'][Math.floor(hash(bi, 93) * 4.99)], st = '#e2e2de', st2 = '#c6c5bf';
      const kir = !bed && !han && hash(bi, 97) < .5; ov = {k, c: bed || han ? '#d6d5cf' : pl, b: 0, r: bed ? 'b' : han || kir ? 'k' : 'b', d: 1, s: 0}; floors = k; /* v159: düz çatılar koyu bitüm + parapet + su deposu/klima/çanak; yarısı kiremit */
      if (!bed && !han && !kir) for (let q = 0; q < 5; q++) { const h1 = hash(bi * 3 + q, 5), h2 = hash(bi * 5 + q, 9), X = cx + ux * (u0 + (u1 - u0) * (.15 + h1 * .7)) - uz * (v0 + (v1 - v0) * (.15 + h2 * .7)), Z = cz + uz * (u0 + (u1 - u0) * (.15 + h1 * .7)) + ux * (v0 + (v1 - v0) * (.15 + h2 * .7)); if (!pip(pts, X, Z) || acik(X, Z, 3)[0] > -1 && EG.size && false) continue; const Y = gy + HT + .25; if (q % 3 == 0) MQ.push([BX(1.3, .5, 1.3), '#7c8288', X, Y + .25, Z, 0, 0, 0], [CY(.6, .6, 1.2, 10), '#d9dde0', X, Y + 1.1, Z, 0, 0, 0]); else if (q % 3 == 1) MQ.push([BX(1.1, .7, .6), '#c9ced3', X, Y + .35, Z, 0, 0, h1 * 3], [BX(.9, .5, .05), '#6f7780', X, Y + .37, Z, 0, 0, h1 * 3]); else MQ.push([BX(.08, .9, .08), '#8d9399', X, Y + .45, Z, 0, 0, 0], [CY(.5, .12, .14, 10), '#e4e7ea', X, Y + 1, Z, Math.PI / 3, 0, h2 * 6]); }
      if (bed) { const W = v1 - v0, nd = Math.max(2, Math.round((u1 - u0) / 7.5)), rows = W > 16 ? 2 : 1, R = Math.min(3.1, (u1 - u0) / nd * .44); for (let j = 0; j < nd; j++) for (let q = 0; q < rows; q++) { const u = u0 + (j + .5) * (u1 - u0) / nd, v = rows == 1 ? (v0 + v1) / 2 : v0 + (q + .5) * W / 2, X = cx + ux * u - uz * v, Z = cz + uz * u + ux * v; if (!pip(pts, X, Z)) continue; MQ.push([CY(R * 1.05, R * 1.1, .7, 8), '#cfcec8', X, gy + HT + .35, Z, 0, 0, 0], [new THREE.SphereGeometry(R, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#8e9398', X, gy + HT + .7, Z, 0, 0, 0]); } if (QA.dbg) console.log('ZEB CARSI bedesten', iMZ(cz + az).toFixed(5) + ',' + iMX(cx + ax).toFixed(5), area | 0, 'kubbe', nd * rows); }
      pts.forEach((A, i) => { const B = pts[(i + 1) % pts.length], len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len < 3) return; const tx = (B[0] - A[0]) / len, tz = (B[1] - A[1]) / len; let nx = tz * sg, nz = -tx * sg; if (pip(pts, (A[0] + B[0]) / 2 + nx * .6, (A[1] + B[1]) / 2 + nz * .6)) { nx = -nx; nz = -nz; } const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, ry = Math.atan2(-tz, tx), Q = (L, g, c, off, y, t) => L.push([g, c, mx + nx * off + tx * (t || 0), gy + y, mz + nz * off + tz * (t || 0), 0, 0, ry]);
        if (bed || han) { Q(MQG, BX(len + .3, HT + .1, .22), st, .1, HT / 2); Q(MQG, BX(len + .5, .4, .6), st2, .25, HT + .1); const n = Math.max(1, Math.round(len / 4.6)), bw = len / n; for (let j = 0; j < n; j++) { const t = -len / 2 + (j + .5) * bw; Q(MQ, BX(bw - 1.3, 2.3, .12), '#3a3027', .24, 1.2, t); Q(MQ, BX((bw - 1.3) * .7, .4, .12), '#3a3027', .24, 2.55, t); Q(MQ, BX(bw - 1.9, 1.5, .08), ['#7c5a3a', '#34566b', '#6b3a34', '#4c5f3a'][(bi + j) % 4], .3, .85, t); Q(MQ, BX(.8, 1.1, .1), '#3d3a36', .23, 4.5, t); } return; }
        Q(MQ, BX(len + .2, .35, .5), '#d9d2bd', .2, HT + .1); if (!kir) Q(MQ, BX(len + .1, .7, .22), '#cfc8b4', .02, HT + .55); Q(MQ, BX(len + .15, .22, .3), '#d9d2bd', .12, 3.55); Q(MQG, BX(.7, HT, .3), st, .1, HT / 2, -len / 2 + .35); Q(MQG, BX(.7, HT, .3), st, .1, HT / 2, len / 2 - .35);
        for (let f = 1; f < k; f++) { Q(MQ, BX(len - 1.6, .16, .08), f % 2 ? '#2fa3a0' : '#b5553a', .14, f * 3 + .55); Q(MQ, BX(len - 1.6, .16, .08), f % 2 ? '#b5553a' : '#2fa3a0', .14, f * 3 + 2.85); }
        if (len > 4.5) { const n = Math.max(1, Math.round(len / 4.2)), bw = len / n; for (let j = 0; j < n; j++) { const t = -len / 2 + (j + .5) * bw, h = hash(bi * 7 + i, j); Q(MQ, BX(bw - .5, .12, 1.5), h < .6 ? '#a8242a' : '#6e1a1f', .85, 3.05, t); Q(MQ, BX(bw - .5, .3, .06), h < .6 ? '#8d1d22' : '#5a1418', 1.6, 2.86, t); Q(MQ, BX(bw - .7, .75, .1), '#3a3530', .2, 3.95, t); { const ci = (bi * 7 + j * 3 + i) % 16, W2_ = Math.min(bw - .9, 3.4) / 2, Rx = nz, Rz = -nx, X = mx + nx * .27 + tx * t, Z = mz + nz * .27 + tz * t, Y = gy + 3.95, u0 = (ci % 4) / 4, u1 = u0 + .25, vt = 1 - (ci >> 2) / 4, vb = vt - .25; for (const [a_, b_, uu, vv] of [[-1, -1, u0, vb], [1, -1, u1, vb], [1, 1, u1, vt], [-1, -1, u0, vb], [1, 1, u1, vt], [-1, 1, u0, vt]]) { SGN.p.push(X + Rx * a_ * W2_, Y + b_ * .3, Z + Rz * a_ * W2_); SGN.u.push(uu, vv); } } /* v160: uydurma esnaf adlı tabela (marka yok) */ } } }); }
    const pzV = !ov && !flat && [0, 2, 3, 6, 8].includes(kind) && pzIn(pts[0][0], pts[0][1]) && !inHand(pts[0][0], pts[0][1]); if (pzV) floors = 2 + Math.floor(hash(bi, 83) * 3.99); /* V-25b: meydan çevresi yapıları kat ve renk olarak çeşitlenir, zemin katlar dükkân */ const ysV = !ov && !flat && [0, 1, 2, 3, 6, 8].includes(kind) && area < 600 && QA.noyesil != '1' && Math.hypot(pts[0][0] + ax - MX(29.0747), pts[0][1] + az - MZ(40.1818)) < 170 && !inHand(pts[0][0], pts[0][1]); if (ysV) floors = 2; /* V-31: Yeşil'de iki katlı ahşap evler */
    const ckH = ckC(pts[0][0], pts[0][1]) && !ov && !flat && [0, 2, 3, 6, 8].includes(kind) ? (area > 1500 ? 2 : 1) : 0; if (ckH && !hdm) floors = ckH == 2 ? 7 + Math.floor(hr * 1.99) : 2 + Math.floor(hr * 1.99); /* V-22: Çekirge — villa 2–3 kat; büyük oturumlu yapı (kaplıca oteli) 7–8 kat */
    if (kind == 11) { flat = true; if (floors > 3) floors = 3; }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    const hasShop = SHOPP.some(q => q[0] > x0 - 6 && q[0] < x1 + 6 && q[1] > z0 - 6 && q[1] < z1 + 6);
    const shop = ov && ov.d != null && !flat ? !!ov.d && floors >= 2 : !flat && floors >= 2 && (b.cad || pzV || altC && [0, 2, 3, 6, 8].includes(kind) || hasShop || (urban && floors >= 3 && !SHOPP.length && hash(bi, 9) < 0.35)), plainK = !(kind == 13 || kind == 14 || kind == 5 || kind == 9 || kind == 10 || kind == 11 || kind == 15 || clk), resG = !shop && !flat && urban && floors >= 3 && plainK && !b.noProc, gh = shop ? 3.6 : resG ? 3 : 0, h = gh + (floors - (shop || resG ? 1 : 0)) * fh;
    const col = lc ? new THREE.Color(lc.wall) : clk || kind == 15 ? new THREE.Color('#e3dccb') : kind == 13 ? new THREE.Color('#dcd5c7') : kind == 14 ? new THREE.Color('#cfd6da') : kind == 11 ? new THREE.Color('#ead9bd') : kind == 5 ? new THREE.Color('#ece7dc') : (b.esk ? new THREE.Color(['#f1ece0', '#e9d9a8', '#dcb9a6', '#c9d3d8', '#e3c58f', '#f4f0e6', '#cbb89a', '#e6e0c8'][Math.floor(hash(bi, 13) * 8)]) : fotoCol(pts[0][0] + ax, pts[0][1] + az) || new THREE.Color(PAST[Math.floor(hash(bi, 13) * PAST.length)])).offsetHSL(0, 0, (hash(bi, 7) - 0.5) * 0.08);
    if (ov && ov.c) col.set(ov.c); if (pzV) col.set(['#e8dcc4', '#d9c3a5', '#cfd6d2', '#e6cfc0', '#dfe0d6', '#c9b79c', '#e9e4d8', '#d2c0b4', '#bfcfd6'][Math.floor(hash(bi, 87) * 8.99)]); if (ysV) col.set(['#d9b23c', '#c9a437', '#6f8f55', '#a8442f', '#e2c15a', '#7d9a63', '#b5503a'][Math.floor(hash(bi, 87) * 6.99)]);
    const scol = new THREE.Color('#ffffff'), fs0 = ov && ov.s != null ? ov.s : b.esk ? (hash(bi, 3) < .5 ? 0 : 2) : Math.floor(hash(bi, 3) * 3), fsty = fs0 == 1 && !(ov && ov.s != null) && !MOBILE && QA.nobalc != '1' && !b.noProc ? 0 : fs0, G = flat ? W[3] : W[fsty]; /* G5c: 3B balkon konan binada boyalı balkonlu doku kullanılmaz (çift balkon olmasın) */
    let per = 0; const hs = pts.map(q => hl(q[0], q[1])), hmn = Math.min(...hs), hmx = Math.max(...hs), b0 = hmn - 1.5, b1 = Math.max(hmx - 1.2, hmn + (hmx - hmn) * .65), plc = new THREE.Color('#8d877d'); // eğimde bina yamaca biraz gömülür; görünen taban nötr taş tonu
    let entI = 0; { let bl = 0; for (let i = 0; i < pts.length; i++) { const c = pts[(i + 1) % pts.length], l = Math.hypot(c[0] - pts[i][0], c[1] - pts[i][1]); if (l > bl) { bl = l; entI = i; } } }
    for (let i = 0; i < pts.length; i++) {
      let a = pts[i], c = pts[(i + 1) % pts.length]; if (ar > 0) [a, c] = [c, a];
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]), u0 = Math.round(per / 7 * 2) / 2, u1 = u0 + Math.max(0.5, Math.round(l / 7 * 2) / 2);
      if (b1 - b0 > 2) wall(W[6], a, c, b0, b1 - 0.1, u0, u1, 0, 0.001, plc);
      if (depOK && plainK && !flat && floors >= 2 && l > 2.5 && depN < 5200) { depN++; // G4: cephe derinliği — saçak kornişi, kat silmeleri, zemin kat üstü silme (gerçek geometri: gölge ve siluet verir)
        let ux = -(c[1] - a[1]) / l, uz = (c[0] - a[0]) / l; if (pip(pts, (a[0] + c[0]) / 2 + ux * .5, (a[1] + c[1]) / 2 + uz * .5)) { ux = -ux; uz = -uz; }
        const band = (y, d, t, cc) => { const q = [[a[0], y + t, a[1]], [c[0], y + t, c[1]], [c[0] + ux * d, y + t, c[1] + uz * d], [a[0] + ux * d, y + t, a[1] + uz * d], [c[0] + ux * d, y, c[1] + uz * d], [a[0] + ux * d, y, a[1] + uz * d], [a[0], y, a[1]], [c[0], y, c[1]]];
          for (const [i0, i1, i2, k] of [[0, 1, 2, 1], [0, 2, 3, 1], [0, 2, 1, 1], [0, 3, 2, 1], [3, 2, 4, .86], [3, 4, 5, .86], [3, 4, 2, .86], [3, 5, 4, .86], [5, 4, 7, .6], [5, 7, 6, .6], [5, 7, 4, .6], [5, 6, 7, .6]]) for (const v of [q[i0], q[i1], q[i2]]) { rp.push(v[0], v[1], v[2]); rc.push(cc.r * k, cc.g * k, cc.b * k); } };
        const lt = col.clone().offsetHSL(0, -.05, .07); band(b1 + h - .3, .38, .3, lt); if (gh) band(b1 + gh - .1, .2, .2, lt); for (let f = 1; f < floors - (gh ? 1 : 0); f++) band(b1 + gh + f * fh - .07, .1, .14, lt); }
      { const cw = !b.gen && CWm.size && CWm.get(bi * 1000 + i); if (cw && cw.yaw != null) { // panorama cephesi: gerçek uzaklığa göre ölçeklenir, ışının değdiği yere oturur; duvarın kalanı ve zemin kat işlemsel kalır
          const ex = c[0] - a[0], ez = c[1] - a[1], den = cw.dx * ez - cw.dz * ex, qx = a[0] - (cw.px - ax), qz = a[1] - (cw.pz - az), sr = (qx * ez - qz * ex) / den, tr = (qx * cw.dz - qz * cw.dx) / den;
          if (Math.abs(den) > 1e-6 && sr > 1 && tr >= 0 && tr <= 1) { const dm = sr * cw.kk, f = dm / 9, hw = cw.gm / 2 * f / cw.kk, ct = tr * l, s0 = Math.max(0, ct - hw), s1 = Math.min(l, ct + hw), hb = 2.1 + 2.5 * f, ht = hb + cw.ym * f, y0 = Math.max(b1 + gh, b1 + hb), y1 = Math.min(b1 + h, b1 + ht);
            if (s1 - s0 > 2.5 && y1 - y0 > 2) { let u0 = (s0 - ct + hw) / (2 * hw), u1 = (s1 - ct + hw) / (2 * hw); if (ex * cw.dz - ez * cw.dx > 0) { u0 = 1 - u0; u1 = 1 - u1; } const ox2 = -cw.dx * .07, oz2 = -cw.dz * .07;
              PHQ.push([[a[0] + ex * s0 / l + ox2, a[1] + ez * s0 / l + oz2], [a[0] + ex * s1 / l + ox2, a[1] + ez * s1 / l + oz2], y0, y1, cw, l, [u0, u1, (y0 - b1 - hb) / (ht - hb), (y1 - b1 - hb) / (ht - hb)]]); } } }
        else if (cw) { PHQ.push([a, c, b1, b1 + h, cw, l]); per += l; continue; } }
      if (shop || resG) { if (l < 3.2 || !plainK) wall(shop && !plainK ? W[3] : W[6], a, c, b1, b1 + gh, u0, u1, 0, shop && !plainK ? 1 : 0.001, shop && !plainK ? scol : col); // zemin kat: aks aks dükkân / giriş / parmaklıklı pencere
        else { const nb = Math.max(1, Math.round(l / 6.5)), ek = i == entI ? nb >> 1 : -1; for (let k = 0; k < nb; k++) { const hk = hash(bi * 13 + i, k * 7 + 5), ty = k == ek ? 6 : shop ? (hk < .12 ? 0 : 1 + Math.floor(hash(bi * 5 + k, i + 3) * 5)) : 7, t0 = k / nb, t1 = (k + 1) / nb;
          const wa = [a[0] + (c[0] - a[0]) * t0, a[1] + (c[1] - a[1]) * t0], wc = [a[0] + (c[0] - a[0]) * t1, a[1] + (c[1] - a[1]) * t1], U0 = ty / 8 + .002, U1 = (ty + 1) / 8 - .002;
          if (altC && shop && ty >= 1 && ty <= 5 && hash(bi * 3 + k, i * 11 + 2) < .6) { wall(W[7], wa, wc, b1, b1 + gh, 0, 1, 0, 1, scol); continue; } /* V-19: gelinlikçi vitrini */
          if (ty <= 5 && depOK && recN < 1600 && l / nb > 4) { recN++; /* G5: vitrin girintisi — tabela ve ayaklar cephe düzleminde, vitrin 0,45 m içeride; yan yüzler, tavan ve eşik gerçek geometri */
            let ix = -(c[1] - a[1]) / l, iz = (c[0] - a[0]) / l; if (!pip(pts, (wa[0] + wc[0]) / 2 + ix * .6, (wa[1] + wc[1]) / 2 + iz * .6)) { ix = -ix; iz = -iz; } const dp = .45, fa = 12 / 256, fb = 244 / 256, vb = 14 / 256, vt = 188 / 256, yb = b1 + gh * vb, yt2 = b1 + gh * vt, G = W[5], cl = scol;
            const P = f => [wa[0] + (wc[0] - wa[0]) * f, wa[1] + (wc[1] - wa[1]) * f], Uf = f => ty / 8 + f / 8, pA = P(fa), pB = P(fb), qA = [pA[0] + ix * dp, pA[1] + iz * dp], qB = [pB[0] + ix * dp, pB[1] + iz * dp];
            wall(G, wa, wc, yt2, b1 + gh, U0, U1, vt, 1, cl); wall(G, wa, wc, b1, yb, U0, U1, 0, vb, cl); wall(G, wa, pA, yb, yt2, U0, Uf(fa), vb, vt, cl); wall(G, pB, wc, yb, yt2, Uf(fb), U1, vb, vt, cl); wall(G, qA, qB, yb, yt2, Uf(fa), Uf(fb), vb, vt, cl);
            const us = Uf(.02), sh = new THREE.Color(cl.r * .62, cl.g * .62, cl.b * .62), q4 = (p0, y0, p1, y1, p2, y2, p3, y3) => { for (const [p, y] of [[p0, y0], [p1, y1], [p2, y2], [p0, y0], [p2, y2], [p3, y3], [p0, y0], [p2, y2], [p1, y1], [p0, y0], [p3, y3], [p2, y2]]) { G.p.push(p[0], y, p[1]); G.u.push(us, .9); G.c.push(sh.r, sh.g, sh.b); } };
            q4(pA, yb, qA, yb, qA, yt2, pA, yt2); q4(pB, yb, qB, yb, qB, yt2, pB, yt2); q4(pA, yt2, pB, yt2, qB, yt2, qA, yt2); q4(pA, yb, pB, yb, qB, yb, qA, yb); }
          else wall(W[5], wa, wc, b1, b1 + gh, U0, U1, 0, 1, ty >= 6 ? col : scol);
          if (ty >= 1 && ty <= 5 && hk > .45 && awnN < 700) { awnN++; // G3: dükkân tentesi (eğik, renkli branda)
            const A = [a[0] + (c[0] - a[0]) * (t0 + .06 / nb * nb), a[1] + (c[1] - a[1]) * (t0 + .06)], Bq = [a[0] + (c[0] - a[0]) * (t1 - .06), a[1] + (c[1] - a[1]) * (t1 - .06)]; A[0] = a[0] + (c[0] - a[0]) * (t0 + .06 / nb); A[1] = a[1] + (c[1] - a[1]) * (t0 + .06 / nb); Bq[0] = a[0] + (c[0] - a[0]) * (t1 - .06 / nb); Bq[1] = a[1] + (c[1] - a[1]) * (t1 - .06 / nb);
            let ux = -(c[1] - a[1]) / l, uz = (c[0] - a[0]) / l; if (pip(pts, (A[0] + Bq[0]) / 2 + ux * .6, (A[1] + Bq[1]) / 2 + uz * .6)) { ux = -ux; uz = -uz; }
            const y1 = b1 + gh - 1.02, y0 = y1 - .4, d = 1.15, ac = new THREE.Color(['#b3261e', '#2f6d46', '#1d4f91', '#c98a1e', '#7a2e3a', '#e8e2d2'][Math.floor(hk * 97) % 6]);
            const q = [[A[0], y1, A[1]], [Bq[0], y1, Bq[1]], [Bq[0] + ux * d, y0, Bq[1] + uz * d], [A[0] + ux * d, y0, A[1] + uz * d], [Bq[0] + ux * d, y0 - .22, Bq[1] + uz * d], [A[0] + ux * d, y0 - .22, A[1] + uz * d]];
            for (const [i0, i1, i2] of [[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2], [3, 2, 4], [3, 4, 5], [3, 4, 2], [3, 5, 4]]) for (const v of [q[i0], q[i1], q[i2]]) { rp.push(v[0], v[1], v[2]); rc.push(ac.r, ac.g, ac.b); } } } } }
      if (kind == 13 || kind == 14) { const gl = new THREE.Color(kind == 13 ? '#5f7787' : '#7c97a8'), gt = kind == 13 ? Math.min(h - 1, 4.6) : h - 1.6; // cam cephe: AVM'de zemin katta, istasyonda boydan
        wall(W[6], a, c, b1, b1 + gt, u0, u1, 0, 0.001, gl); wall(W[6], a, c, b1 + gt, b1 + h, u0, u1, 0, 0.001, col); }
      else if (kind == 5 || kind == 9 || kind == 10 || kind == 11 || kind == 15 || clk) wall(W[4], a, c, b1, b1 + h, u0, u1, 0, Math.max(1, Math.round(h / 7)), lc ? col : new THREE.Color('#ffffff'));
      else if (flat) wall(W[6], a, c, b1 + gh, b1 + h, u0, u1, 0, 0.001, kind == 4 ? new THREE.Color('#b9bcbf') : col);
      else { if (depOK && l > 2.5 && floors - (gh ? 1 : 0) > 0) { const gs = fsty; if (gs != 1) { // G4b: pencere yuvaları (doku ızgarasıyla hizalı): 60 m içinde denizlik/söve/lento geometrisi
          let ux = -(c[1] - a[1]) / l, uz = (c[0] - a[0]) / l; if (pip(pts, (a[0] + c[0]) / 2 + ux * .5, (a[1] + c[1]) / 2 + uz * .5)) { ux = -ux; uz = -uz; }
          const nb = Math.max(1, Math.round(l / 3.5)), ryw = Math.atan2(ux, uz), sx = Math.min(1.25, l / nb / 3.5), WM = tile.win = tile.win || new Map(), nf = Math.round((h - gh) / 3);
          for (let k = 0; k < nb; k++) { const t = (k + .5) / nb, wx = a[0] + (c[0] - a[0]) * t + ax, wz = a[1] + (c[1] - a[1]) * t + az, ck = Math.floor(wx / 32) + ',' + Math.floor(wz / 32); let arr = WM.get(ck); if (!arr) WM.set(ck, arr = []);
            for (let f = 0; f < nf; f++) arr.push(wx + ux * .01, b1 + gh + f * 3 + (gs == 2 ? 1.57 : 1.55), wz + uz * .01, ryw, sx, gs); } } }
        { const uo = (hash(bi, 21) < .5 ? 1 : 0) + (i & 1), vo = hash(bi, 22) < .5 ? 1 : 0, mir = hash(bi * 7 + i, 23) < .5; // Q24: atlas kayması bina başına, ayna duvar başına (aks paritesi korunur → balkonlar hizalı)
        wall(G, a, c, b1 + gh, b1 + h, mir ? .5 - u0 - uo : u0 + uo, mir ? .5 - u1 - uo : u1 + uo, vo, vo + (h - gh) / 3, col); }
        if (l >= 6.5 && h - gh >= 5.5 && (BALC.length < 30000 || b.gen) && !b.esk && !MOBILE && QA.nobalc != '1' && !b.noProc) { // balkonlar: her katta, 7 m'lik akslarda (Türkiye apartmanı)
          const dx = (c[0] - a[0]) / l, dz = (c[1] - a[1]) / l; let nx = dz, nz = -dx; if (pip(pts, (a[0] + c[0]) / 2 + nx * .6, (a[1] + c[1]) / 2 + nz * .6)) { nx = -nx; nz = -nz; }
          const nb = Math.max(1, Math.round((u1 - u0) * 2)), st = l / nb, fl = Math.floor((h - gh) / 3), ry = Math.atan2(nx, nz), bc = col.clone().multiplyScalar(.92 + hash(bi, 71) * .12), side = ov ? ov.b > 0 : hash(bi, 73 + i) < .8, bv = hash(bi, 211) < .42 ? 1 : 0, bcI = new THREE.Color(1, 1, 1); // aks = dokudaki pencere sütunu
          if (side) for (let k = 0; k < nb; k++) { if (hash(bi * 7 + i, k) > (ov && ov.b == 2 ? 2 : .55)) continue; const t = (k + .5) * st, x = a[0] + dx * t, z = a[1] + dz * t; for (let f = 0; f < fl; f++) { BALC.push([x, b1 + gh + f * 3 + .1, z, ry, 1, bv]); BALCC.push(bv ? bcI : bc); } } } }
      per += l;
    }
    for (const ring of holes) { const ha = ringArea(ring); let per2 = 0; // iç avlu duvarları (han, külliye): avluya bakar
      for (let i = 0; i < ring.length; i++) { let a = ring[i], c = ring[(i + 1) % ring.length]; if (ha <= 0) [a, c] = [c, a]; const l = Math.hypot(c[0] - a[0], c[1] - a[1]), u0 = per2 / 7, u1 = u0 + Math.max(.5, l / 7), y0 = Math.min(hl(a[0], a[1]), hl(c[0], c[1])) - .3;
        if ([5, 9, 10, 11, 15].includes(kind) || kind == 0 && h < 10) wall(W[4], a, c, y0, b1 + h, u0, u1, 0, Math.max(1, Math.round((b1 + h - y0) / 4)), new THREE.Color('#ffffff'));
        else if (flat) wall(W[6], a, c, y0, b1 + h, u0, u1, 0, .001, col); else wall(G, a, c, y0, b1 + h, u0, u1, 0, (b1 + h - y0) / 3, col); per2 += l; } }
    const rcol = b.cad || (hkC || altC) && !ov && !b.esk && [0, 2, 3, 6, 8].includes(kind) ? new THREE.Color().setHSL(0, 0, 0.5 + hash(bi, 5) * 0.2) : (histB || b.hist || b.esk) && !flat && !(ov && ov.r) && (b.esk || hash(bi, 11) < .85) ? new THREE.Color('#b0553c') : ov && ov.r ? new THREE.Color(ov.r == 'k' ? '#b0553c' : ov.r == 'b' ? '#56595b' : '#9a9a98') : kind == 13 || kind == 14 ? new THREE.Color('#8e9398') : kind == 11 ? new THREE.Color('#8c4f34') : kind == 5 ? new THREE.Color('#7d8a94') : hash(bi, 11) < 0.35 ? new THREE.Color('#b0553c') : new THREE.Color().setHSL(0, 0, 0.5 + hash(bi, 5) * 0.2);
    flatPoly(pts, holes, () => b1 + h, rcol, true);
    if (b._rc && b._rc.length) { const pc = '#' + col.clone().multiplyScalar(.9).getHexString(), col2 = '#' + col.getHexString(), fh = h / Math.max(1, floors), WG = (r, hh, t0, dl) => new THREE.CylinderGeometry(r, r, hh, 14, 1, false, t0, dl); for (const [X, Z, R, t0, dl, rail, nx_, ext] of b._rc) { // V-28: yuvarlak köşe (vitrin camı + yaya kırpılmış balkonlar; yarısında siyah korkuluk) ya da pahlı köşe + cumba
        if (!R) { const L = t0, ry = dl, ox_ = rail, oz_ = nx_, bw = L * .72; for (let k = 1; k < floors; k++) { const y = b1 + k * fh; MQ.push([BX(bw, fh - .08, 1.3), col2, X + ox_ * .55, y + fh / 2, Z + oz_ * .55, 0, 0, ry], [BX(bw - .7, fh - 1.5, .1), '#34444f', X + ox_ * 1.22, y + .9 + (fh - 1.5) / 2, Z + oz_ * 1.22, 0, 0, ry], [BX(.1, fh - 1.5, .14), '#e9e5db', X + ox_ * 1.24, y + .9 + (fh - 1.5) / 2, Z + oz_ * 1.24, 0, 0, ry]); } MQ.push([BX(bw + .3, .3, 1.6), pc, X + ox_ * .55, b1 + fh - .1, Z + oz_ * .55, 0, 0, ry], [BX(bw + .3, .3, 1.6), pc, X + ox_ * .55, b1 + h + .1, Z + oz_ * .55, 0, 0, ry], [BX(L - .6, Math.min(3.1, fh - .5), .1), '#26343d', X + ox_ * .06, b1 + .45 + Math.min(3.1, fh - .5) / 2, Z + oz_ * .06, 0, 0, ry]); continue; }
        MQ.push([CY(R + .1, R + .1, .45, 24), pc, X, b1 + .22, Z], [CY(R + .05, R + .05, Math.min(3.1, fh - .5), 24), '#26343d', X, b1 + .45 + Math.min(3.1, fh - .5) / 2, Z], [WG(R + .3, .4, t0, dl), pc, X, b1 + fh - .1, Z]); { const gh_ = Math.min(3.1, fh - .5), am = t0 + dl / 2; for (let q = 0; q <= 6; q++) { const an = t0 + dl * q / 6; MQ.push([BX(.12, gh_, .12), '#e9e5db', X + Math.sin(an) * (R + .08), b1 + .45 + gh_ / 2, Z + Math.cos(an) * (R + .08), 0, 0, an]); } MQ.push([BX(1.5, Math.min(2.5, gh_), .1), '#1a2228', X + Math.sin(am) * (R + .1), b1 + .45 + Math.min(2.5, gh_) / 2, Z + Math.cos(am) * (R + .1), 0, 0, am], [BX(1.7, .12, .14), '#e9e5db', X + Math.sin(am) * (R + .1), b1 + .5 + Math.min(2.5, gh_), Z + Math.cos(am) * (R + .1), 0, 0, am], [BX(.06, .5, .1), '#c9a24a', X + Math.sin(am) * (R + .17), b1 + 1.5, Z + Math.cos(am) * (R + .17), 0, 0, am]); } // v168: köşe vitrininde doğramalar + kapı
        for (let k = 1; k < floors; k++) { const y = b1 + k * fh; MQ.push([WG(R + 1.1, .14, t0, dl), '#d8d5cc', X, y + .07, Z], rail ? [WG(R + 1.1, .05, t0, dl), '#1d1f21', X, y + 1.02, Z] : [WG(R + 1.1, .78, t0, dl), pc, X, y + .53, Z], [CY(R + .05, R + .05, fh - 1.5, 24), '#34444f', X, y + .92 + (fh - 1.5) / 2, Z]);
          for (const [T_, u_, fr_] of ext || []) { const L = Math.min(4.5, fr_ - .6); if (L < 1.5) continue; const n0 = (T_[0] - X) / R, n1 = (T_[1] - Z) / R, mx = T_[0] + u_[0] * L / 2, mz = T_[1] + u_[1] * L / 2, rr = Math.atan2(-u_[1], u_[0]); MQ.push([BX(L, .14, 1.1), '#d8d5cc', mx + n0 * .55, y + .07, mz + n1 * .55, 0, 0, rr], rail ? [BX(L, .05, .05), '#1d1f21', mx + n0 * 1.07, y + 1.02, mz + n1 * 1.07, 0, 0, rr] : [BX(L, .78, .1), pc, mx + n0 * 1.05, y + .53, mz + n1 * 1.05, 0, 0, rr], rail ? [BX(.05, .9, .05), '#1d1f21', T_[0] + u_[0] * L + n0 * 1.05, y + .57, T_[1] + u_[1] * L + n1 * 1.05] : [BX(.1, .78, 1.1), pc, T_[0] + u_[0] * L + n0 * .55, y + .53, T_[1] + u_[1] * L + n1 * .55, 0, 0, rr]); } // v176: eğri balkon iki cephede düz balkon olarak ~3,5 m devam eder
          if (rail) for (let q = 0; q <= 8; q++) { const an = t0 + dl * q / 8; MQ.push([BX(.05, .9, .05), '#1d1f21', X + Math.sin(an) * (R + 1.05), y + .57, Z + Math.cos(an) * (R + 1.05)]); }
          const nP = Math.max(12, Math.round(6.283 * R / 1.5)); for (let q = 0; q < nP; q++) { const an = q / nP * 6.283, px = X + Math.cos(an) * (R + .06), pz = Z + Math.sin(an) * (R + .06); if (pip(pts, X + Math.cos(an) * (R - .5), Z + Math.sin(an) * (R - .5)) && pip(pts, X + Math.cos(an) * (R + .5), Z + Math.sin(an) * (R + .5))) continue; MQ.push(q % 3 == 0 ? [BX(.9, fh - 1.5, .22), col2, px, y + .92 + (fh - 1.5) / 2, pz, 0, 0, -an + 1.5708] : [BX(.1, fh - 1.5, .14), '#e9e5db', px, y + .92 + (fh - 1.5) / 2, pz, 0, 0, -an + 1.5708]); } }
        MQ.push([WG(R + .25, .5, t0, dl), pc, X, b1 + h + .2, Z]); } }
    if (ysV) { /* V-31: kahverengi ahşap kuşaklar, geniş saçak, köşe dikmeleri, çiçeklikler */ const BR = '#5a3a22', BR2 = '#4a2f1b';
      for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); MQ.push([BX(.34, h, .34), BR, a[0], b1 + h / 2, a[1], 0, 0, 0]); if (l < 3) continue; const ry = Math.atan2(-(c[1] - a[1]), c[0] - a[0]), mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
        MQ.push([BX(l + .3, .26, .5), BR, mx, b1 + h / 2, mz, 0, 0, ry], [BX(l + 1.6, .2, 1.9), BR2, mx, b1 + h - .1, mz, 0, 0, ry]);
        const n = Math.floor(l / 3.2); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t; MQ.push([BX(1.2, .2, .8), BR, x, b1 + h / 2 + .75, z, 0, 0, ry], [BX(1.05, .16, .66), ['#c8324a', '#e07a9a', '#d94a2a'][(bi + k) % 3], x, b1 + h / 2 + .92, z, 0, 0, ry]); } } }
    if ((altC || b.cad) && !ov && !b.esk && [0, 2, 3, 6, 8].includes(kind) && QA.noalt != '1') { /* V-19b: düz çatıda alçak parapet + koyu korkuluk */ const pc = '#' + col.clone().multiplyScalar(.9).getHexString(); for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < (b._rc ? .4 : 2)) continue; const ry = Math.atan2(-(c[1] - a[1]), c[0] - a[0]), mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2; MQ.push([BX(l, .45, .16), pc, mx, b1 + h + .22, mz, 0, 0, ry], [BX(l, .04, .04), '#2a2d30', mx, b1 + h + .95, mz, 0, 0, ry]); for (let t = 0; t <= l; t += Math.max(2.5, l / 4)) MQ.push([BX(.04, .5, .04), '#2a2d30', a[0] + (c[0] - a[0]) * t / l, b1 + h + .7, a[1] + (c[1] - a[1]) * t / l]); } }
    if (b.eskF && !MOBILE) { /* V-9b eski mahalle evi: ahşap saçak; yarısında sokağa bakan cumba (çıkma), altında payandalar */
      const [tx, tz, sg, F, D, cx, cz] = b.eskF, fx = tz * sg, fz = -tx * sg, ry = Math.atan2(-tz, tx), P = (g, c, u, yy, v) => MQ0.push([g, c, cx + tx * u + fx * v, b1 + yy, cz + tz * u + fz * v, 0, 0, ry]);
      P(BX(F + .7, .14, D + 1.3), '#5a3a28', 0, h + .03, 0); const gh = 3.1, uh = h - gh;
      if (hash(bi, 41) < .5 && uh > 2.4) { const cw = F * (.55 + hash(bi, 42) * .2), pj = .75, cu = (hash(bi, 43) - .5) * (F - cw) * .6, v0 = D / 2, cc = '#' + col.clone().offsetHSL(0, 0, .03).getHexString(), ah = '#2b2622';
        P(BX(cw, uh - .12, pj), cc, cu, gh + uh / 2 - .04, v0 + pj / 2); P(BX(cw, .1, pj), '#33241a', cu, gh - .03, v0 + pj / 2); for (let c = 0; c < 3; c++) P(BX(.16, .32, .62), '#4a3324', cu + (c - 1) * (cw / 2 - .3), gh - .22, v0 + .3);
        const nf = Math.max(1, Math.round(uh / 3)); for (let k = 0; k < nf; k++) { const fy = gh + (k + .5) * uh / nf; for (const sx of [-1, 1]) { const u = cu + sx * cw * .24; P(BX(.92, 1.55, .06), ah, u, fy, v0 + pj + .02); P(BX(.74, 1.36, .08), '#5d6f7c', u, fy, v0 + pj + .03); } } } }
    let hipR = 0; if (rcol.r - rcol.b > .15 && plainK && !flat && !lc && !b.noProc && !(holes && holes.length) && pts.length >= 4 && pts.length <= 8 && area > 30 && area < 700 && floors <= 7) { // kiremitli yapı: uzun eksen boyunca mahyalı kırma çatı (en küçük alanlı yönlü kutu üstünde)
      let best = null; for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l < 2) continue; const ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l; let a0 = 1e9, a1 = -1e9, c0 = 1e9, c1 = -1e9;
        for (const q of pts) { const s = q[0] * ux + q[1] * uz, t = -q[0] * uz + q[1] * ux; a0 = Math.min(a0, s); a1 = Math.max(a1, s); c0 = Math.min(c0, t); c1 = Math.max(c1, t); } const A2 = (a1 - a0) * (c1 - c0); if (!best || A2 < best[0]) best = [A2, ux, uz, a0, a1, c0, c1]; }
      if (best && area / best[0] > .8) { let [, ux, uz, a0, a1, c0, c1] = best; let ha = (a1 - a0) / 2, hb = (c1 - c0) / 2; const cs = (a0 + a1) / 2, ct = (c0 + c1) / 2, cx = cs * ux - ct * uz, cz = cs * uz + ct * ux; if (hb > ha) { [ha, hb] = [hb, ha]; [ux, uz] = [-uz, ux]; }
        const vx = -uz, vz = ux, ev = .45, a = ha + ev, bb = hb + ev, r = Math.max(0, a - bb), hh = Math.min(3, bb * .5), y = b1 + h + .02, V = [[-a, 0, -bb], [a, 0, -bb], [a, 0, bb], [-a, 0, bb], [-r, hh, 0], [r, hh, 0]], rc2 = rcol.clone().offsetHSL(0, .05, -.02);
        for (const f of [[3, 2, 5], [3, 5, 4], [1, 0, 4], [1, 4, 5], [0, 3, 4], [2, 1, 5], [0, 1, 2], [0, 2, 3]]) for (const k of f) { const q = V[k]; rp.push(cx + q[0] * ux + q[2] * vx, y + q[1], cz + q[0] * uz + q[2] * vz); rc.push(rc2.r, rc2.g, rc2.b); } hipR = 1; } }
    if (!hipR && !histB && ![5, 9, 10, 11, 12, 13, 14, 15].includes(kind) && !lc && !b.noProc && h >= 6 && area > 70 && roofN < 500) { roofN++; // çatı eşyaları: su deposu, güneş enerjili termosifon, çanak anten, klima dış ünitesi, parapet
      const top = b1 + h, n = 2 + (hash(bi, 21) * 4 | 0), R = Math.sqrt(area) * .32;
      if (pts.length <= 8) for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l > 1) MQ.push([BX(l, .55, .18), '#b9b6ae', (a[0] + c[0]) / 2, top + .27, (a[1] + c[1]) / 2, 0, 0, -Math.atan2(c[1] - a[1], c[0] - a[0])]); }
      for (let k = 0; k < n; k++) { const an = hash(bi, 30 + k) * 6.283, rr = (.25 + hash(bi, 40 + k) * .75) * R, x = cx + Math.cos(an) * rr, z = cz + Math.sin(an) * rr; if (!pip(pts, x, z)) continue; const t = hash(bi, 50 + k), ry = hash(bi, 60 + k) * 6.283;
        if (t < .3) MQ.push([CY(.5, .5, 1.1, 10), t < .15 ? '#e8e8e4' : '#3d6fa8', x, top + 1.05, z], [BX(1, .5, 1), '#8a8a86', x, top + .25, z]);
        else if (t < .6) MQ.push([BX(1.9, .06, 1.1), '#1f2a3a', x, top + .7, z, .6, 0, 0], [CY(.24, .24, 1.7, 8), '#d9d9d6', x, top + 1.15, z - .45, 0, Math.PI / 2], [BX(1.7, .5, .05), '#8a8a86', x, top + .25, z - .35]);
        else if (t < .8) MQ.push([CY(.38, .38, .04, 12), '#d5d5d2', x, top + .8, z, 1.1, 0, ry], [CY(.03, .03, .8, 5), '#777', x, top + .4, z]);
        else MQ.push([BX(.85, .6, .34), '#e3e3df', x, top + .3, z, 0, 0, ry]); } }
    if ((kind == 15 || lc) && area > 8 && !b.noProc) { // türbe: kasnak + kubbe + alem
      const top = b1 + h, r = Math.max(1.6, Math.min(11, Math.sqrt(area) * .44)), dc = lc ? lc.dome : '#7f8b94';
      MQ.push([CY(r * 1.0, r * 1.05, r * .38, 8), lc ? lc.wall : '#e3dccb', cx, top + r * .19, cz], [new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), dc, cx, top + r * .38, cz], [CY(.05, .05, .9), '#d4a83a', cx, top + r * 1.38 + .4, cz], [SP(.16), '#d4a83a', cx, top + r * 1.38 + .2, cz]); }
    if (clk) { // saat kulesi: dört yüzde kadran, piramit külah
      const top = b1 + h, ex = (x1 - x0) / 2, ez = (z1 - z0) / 2, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, r = Math.max(.6, Math.min(2.2, Math.min(ex, ez) * .72)), fy = top - r - .8;
      for (const [dx, dz, ry] of [[1, 0, 0], [-1, 0, Math.PI], [0, 1, -Math.PI / 2], [0, -1, Math.PI / 2]]) { const e = dx ? ex : ez, px = mx + dx * (e + .06), pz = mz + dz * (e + .06);
        MQ.push([CY(r * 1.12, r * 1.12, .1, 24), '#2d3035', px - dx * .03, fy, pz - dz * .03, 0, Math.PI / 2, ry], [CY(r, r, .12, 24), '#f4f0e4', px, fy, pz, 0, Math.PI / 2, ry],
          [BX(.07, r * .8, .07), '#1d1f22', px + dx * .09, fy + r * .38, pz + dz * .09, 0, 0, ry], [BX(.07, .08, r * .52), '#1d1f22', px + dx * .1 + dz * r * .24, fy, pz + dz * .1 + dx * r * .24, 0, 0, ry]); }
      MQ.push([CO(Math.max(ex, ez) * 1.5, Math.max(2.5, Math.max(ex, ez) * 1.6), 4), '#6d7a83', mx, top + Math.max(2.5, Math.max(ex, ez) * 1.6) / 2, mz, 0, 0, Math.PI / 4], [CY(.05, .05, 1.4), '#d4a83a', mx, top + Math.max(2.5, Math.max(ex, ez) * 1.6) + .7, mz]); }
    if (kind == 11 && area > 40) { // cemevi: cem salonu üzerinde sekizgen kasnak ve piramit çatı, saçak
      const top = b1 + h, r = Math.max(3, Math.min(13, Math.sqrt(area) * .32));
      MQ.push([CY(r * 1.02, r * 1.06, 1.6, 8), '#ead9bd', cx, top + .8, cz], [CY(r * 1.18, r * 1.18, .22, 8), '#6e3b26', cx, top + 1.7, cz],
        [CO(r * 1.16, r * .75, 8), '#8c4f34', cx, top + 1.8 + r * .375, cz], [SP(.28), '#c9a24a', cx, top + 1.85 + r * .75, cz]);
      for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * Math.PI * 2; MQ.push([BX(.1, .9, r * .5), '#3a4650', cx + Math.cos(a) * r * 1.0, top + .85, cz + Math.sin(a) * r * 1.0, 0, 0, -a]); }
    }
    if (kind == 9 && area > 60 && !b.noProc) { // kilise: uzun eksenin bir ucunda çan kulesi, kırma çatı
      let best = 0, th = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > best) { best = l; th = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
      const ux = Math.cos(th), uz = Math.sin(th); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const p of pts) { const u = p[0] * ux + p[1] * uz, v = -p[0] * uz + p[1] * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      const W2 = (u, v) => [u * ux - v * uz, u * uz + v * ux], tw = Math.max(3, Math.min(8, (v1 - v0) * .35)), [tx2, tz2] = W2(u0 + tw / 2, (v0 + v1) / 2), top = b1 + h, ry = -th;
      MQ.push([BX(tw, 12, tw), '#e2d9c6', tx2, top + 6 - 2, tz2, 0, 0, ry], [BX(tw * .6, 2.2, .1), '#2e3a44', tx2, top + 7, tz2, 0, 0, ry], [CO(tw * .78, tw * 1.4, 4), '#7f8b94', tx2, top + 10 + tw * .7, tz2, 0, 0, ry + Math.PI / 4], [BX(.18, 2.2, .18), '#d4a83a', tx2, top + 10 + tw * 1.4 + 1.1, tz2, 0, 0, ry], [BX(1.3, .18, .18), '#d4a83a', tx2, top + 10 + tw * 1.4 + 1.5, tz2, 0, 0, ry]);
      const [rx2, rz2] = W2((u0 + u1) / 2 + tw / 2, (v0 + v1) / 2); MQ.push([new THREE.CylinderGeometry((v1 - v0) * .58, (v1 - v0) * .58, u1 - u0 - tw, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, .55, 1), '#a4553c', rx2, top + (v1 - v0) * .12, rz2, 0, 0, ry]);
    }
    const vs = key == '9514_6191' && kind == 5 && QA.novs != '1' && Math.hypot(cx - (MX(29.05863) - ax), cz - (MZ(40.18812) - az)) < 25;
    if (vs) { /* V-14 Veled-i Saray Camii (OSM yol 343219948) yapıya özel: almaşık tuğla-taş duvar, tuğla kemerli pencereler, alçak kırma kiremit çatı (sokaktan kubbe görünmez), kısa kalın tuğla minare (tek taş şerefe, kurşun külah) */
      let best = 0, th = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > best) { best = l; th = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
      const ux = Math.cos(th), uz = Math.sin(th); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const p of pts) { const u = p[0] * ux + p[1] * uz, v = -p[0] * uz + p[1] * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2, L = u1 - u0, Wd = v1 - v0, W2 = (u, v) => [u * ux - v * uz, u * uz + v * ux], [mx, mz] = W2(uc, vc), top = b1 + h, ry = -th, BR = '#96472f', BR2 = '#7f3b28', TS = '#d3c8b0', TS2 = '#bfb49c';
      let y = b1 - .3, k = 0; while (y < top) { const bh = k % 2 ? .2 : .46, y1 = Math.min(top, y + bh); MQ.push([BX(L + (k % 2 ? .2 : .16), y1 - y, Wd + (k % 2 ? .2 : .16)), k % 2 ? TS : (k % 4 ? BR : BR2), mx, (y + y1) / 2, mz, 0, 0, ry]); y = y1; k++; }
      MQ.push([BX(L + .5, .3, Wd + .5), TS2, mx, b1 + .1, mz, 0, 0, ry], [BX(L + .5, .22, Wd + .5), TS, mx, top - .1, mz, 0, 0, ry], [BX(L + 1.3, .14, Wd + 1.3), '#b9ad94', mx, top + .08, mz, 0, 0, ry]);
      { const hr = Math.min(L, Wd) * .2 + .8, g = new THREE.ConeGeometry(1, 1, 4); g.rotateY(Math.PI / 4); g.scale((L / 2 + .75) / .7071, hr, (Wd / 2 + .75) / .7071); MQ.push([g, '#a8523a', mx, top + .15 + hr / 2, mz, 0, 0, ry], [CY(.05, .05, .9), '#d4a83a', mx, top + hr + .5, mz], [SP(.14), '#d4a83a', mx, top + hr + .6, mz]); }
      const wy = b1 + Math.min(2.4, h * .3), wh = Math.min(2.2, h * .3);
      for (const [fu, len, half] of [[1, Wd, L / 2], [-1, Wd, L / 2], [0, L, Wd / 2], [2, L, Wd / 2]]) { const n = Math.max(2, Math.round(len / 3.4)), un = fu == 1 || fu == -1; for (let i = 0; i < n; i++) { const t = (i + .5) / n * len - len / 2, sg = un ? fu : fu - 1, [px, pz] = un ? W2(uc + sg * (half + .12), vc + t) : W2(uc + t, vc + sg * (half + .12)), fr = un ? ry : ry - Math.PI / 2, door = fu == 1 && i == (n >> 1);
          const bw = door ? 1.5 : .95, y0w = door ? b1 + .15 : wy, hh = door ? 2.5 : wh, bx = (w2, h2, d) => un ? BX(d, h2, w2) : BX(w2, h2, d);
          MQ.push([CY(bw / 2 + .2, bw / 2 + .2, .1, 14), BR2, px, y0w + hh, pz, 0, Math.PI / 2, fr], [bx(bw + .4, hh, .1), BR2, px, y0w + hh / 2, pz, 0, 0, ry], [CY(bw / 2, bw / 2, .2, 14), door ? '#5a3b22' : '#1b2026', px, y0w + hh, pz, 0, Math.PI / 2, fr], [bx(bw, hh, .2), door ? '#5a3b22' : '#1b2026', px, y0w + hh / 2, pz, 0, 0, ry]);
          if (!door) MQ.push([bx(bw + .5, .12, .34), TS, px, y0w - .06, pz, 0, 0, ry], [bx(.06, hh + bw / 2, .26), '#e8e2d2', px, y0w + (hh + bw / 2) / 2, pz, 0, 0, ry], [bx(bw, .06, .26), '#e8e2d2', px, y0w + hh, pz, 0, 0, ry]); } }
      for (let i = minarets.length - 1; i >= 0; i--) if (Math.hypot(minarets[i][0] - cx, minarets[i][1] - cz) < 50) minarets.splice(i, 1);
      { const [su, sv] = [[-1, 1], [-1, -1], [1, 1], [1, -1]].find(([a2, c2]) => { const [px, pz] = W2(uc + a2 * (L / 2 + 1.5), vc + c2 * (Wd / 2 + 1.5)); return !roadIn(px, pz); }) || [-1, 1], [px, pz] = W2(uc + su * (L / 2 + 1.5), vc + sv * (Wd / 2 + 1.5)), g0 = hl(px, pz) - .3, sb = g0 + 3.4, sh = 9.6, bt = sb + sh;
        MQ.push([BX(2.7, 3.4, 2.7), TS2, px, g0 + 1.7, pz, 0, 0, ry], [BX(2.9, .2, 2.9), TS, px, g0 + 3.3, pz, 0, 0, ry], [CY(1.12, 1.28, sh, 14), BR, px, sb + sh / 2, pz]);
        for (let j = 0; j < 4; j++) MQ.push([CY(1.24 - j * .035, 1.26 - j * .035, .2, 14), TS, px, sb + .1 + j * sh / 4, pz]);
        MQ.push([CY(1.85, 1.15, .85, 14), TS, px, bt + .42, pz], [CY(1.9, 1.9, .12, 14), TS2, px, bt + .9, pz], [CY(1.86, 1.86, .9, 14, true), TS2, px, bt + 1.4, pz], [CY(1.9, 1.9, .08, 14), '#a39a86', px, bt + 1.88, pz], [CY(.93, 1.0, 2.7, 14), BR, px, bt + 2.3, pz], [CY(1.04, 1.04, .16, 14), TS, px, bt + 3.6, pz], [CO(1.1, 3.4, 14), '#6c7882', px, bt + 3.68 + 1.7, pz], [CY(.04, .04, 1.1), '#d4a83a', px, bt + 7.6, pz], [SP(.12), '#d4a83a', px, bt + 7.5, pz]);
        minarets.push([px, pz, .001, 1, 1]); /* yalnız ezan sesi kaynağı; görünür minare yukarıda elle */ if (QA.dbg) console.log('ZEB VS', key, 'L', L.toFixed(1), 'W', Wd.toFixed(1), 'h', h.toFixed(1), 'minare tepe m', (bt + 8.1 - g0).toFixed(1), 'köşe', su, sv); } }
    if (kind == 5 && area > 40 && !b.noProc && !vs) { // gerçekçi cami: binanın yönüne göre (en uzun kenar) yerleşen kubbe düzeni
      let best = 0, th = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > best) { best = l; th = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
      const ux = Math.cos(th), uz = Math.sin(th); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const p of pts) { const u = p[0] * ux + p[1] * uz, v = -p[0] * uz + p[1] * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2, L = u1 - u0, Wd = v1 - v0, W2 = (u, v) => [u * ux - v * uz, u * uz + v * ux];
      const LM = REL.find(e => e.t == 5 && Math.hypot(e.x - (cx + ax), e.z - (cz + az)) < 90);
      const [mx, mz] = W2(uc, vc), top = b1 + h, r = LM && LM.dd ? LM.dd / 2 : Math.max(2.5, Math.min(16, Math.min(L, Wd) * 0.36)), big = LM ? LM.semi > 0 || (LM.semi == null && area > 450) : area > 450, ry = -th;
      const drum = LM && LM.dh ? Math.max(r * .42, b1 + LM.dh - r - top) : r * .42;
      const lead = '#7f8b94', stone = '#e6dfcf';
      MQ.push([CY(r * 1.04, r * 1.08, drum, 16), stone, mx, top + drum / 2, mz], [CY(r * 1.1, r * 1.1, .25, 16), '#cfc7b6', mx, top + drum, mz]);
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; MQ.push([BX(.12, r * .22, r * .22), '#2e3a44', mx + Math.cos(a) * r * 1.05, top + drum - r * .2, mz + Math.sin(a) * r * 1.05, 0, 0, -a]); }
      const dt = top + drum + .02; MQ.push([new THREE.SphereGeometry(r, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), lead, mx, dt, mz], [CY(.06, .06, r * .3 + .8), '#d4a83a', mx, dt + r + .4, mz], [SP(.18), '#d4a83a', mx, dt + r + .2, mz], [new THREE.TorusGeometry(.3, .06, 5, 10, Math.PI * 1.4), '#d4a83a', mx, dt + r + r * .15 + .9, mz]);
      if (LM && LM.semi >= 4 && Wd > 2.6 * r) for (const sg of [1, -1]) { const [px, pz] = W2(uc, vc + sg * r * .95), sd = new THREE.SphereGeometry(r * .78, 14, 7, sg > 0 ? Math.PI : 0, Math.PI, 0, Math.PI / 2); MQ.push([sd, lead, px, top + .1, pz, 0, 0, ry]); }
      if (big && L > 2.6 * r) for (const sg of [1, -1]) { const [px, pz] = W2(uc + sg * r * .95, vc), sd = new THREE.SphereGeometry(r * .78, 14, 7, sg > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI, 0, Math.PI / 2); MQ.push([sd, lead, px, top + .1, pz, 0, 0, ry]); }
      for (const [su, sv] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const [px, pz] = W2(uc + su * (L / 2 - r * .3), vc + sv * (Wd / 2 - r * .3)), rr = Math.max(.8, r * .2); MQ.push([CY(rr * 1.1, rr * 1.2, rr * 1.4, 8), stone, px, top + rr * .7, pz, 0, 0, ry], [new THREE.SphereGeometry(rr, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), lead, px, top + rr * 1.4, pz], [CY(.03, .03, .7), '#d4a83a', px, top + rr * 2.4 + .2, pz]); }
      if (area > 250) { const nd = Math.max(3, Math.min(7, Math.round(Wd / (r * .55)))), rr = Math.min(2.6, Wd / nd / 2.2), uF = u0 + rr * 1.3; // son cemaat yeri: revak ve küçük kubbeler
        for (let k = 0; k < nd; k++) { const v = v0 + (k + .5) * Wd / nd, [px, pz] = W2(uF, v); MQ.push([CY(rr * 1.05, rr * 1.05, .4, 10), stone, px, b1 + h * .75 + .2, pz], [new THREE.SphereGeometry(rr, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), lead, px, b1 + h * .75 + .4, pz]);
          const [cx2, cz2] = W2(u0 - .3, v0 + k * Wd / nd); MQ.push([CY(.28, .32, h * .75, 8), '#f1ece0', cx2, b1 + h * .375, cz2]); } }
      const near = minarets.filter(m => Math.hypot(m[0] - cx, m[1] - cz) < (LM ? 90 : 50)), lvOf = i => LM && LM.se && LM.se[i] ? Math.min(3, LM.se[i]) : null, scOf = lv => LM && LM.mh ? LM.mh / (34 + 9 * lv) : null;
      if (LM && LM.m != null && near.length >= LM.m && near.length) near.forEach((m, i) => { const lv = lvOf(i) || 2; m[3] = lv; m[2] = scOf(lv) || m[2] || 1; });
      else if (!near.length || (LM && LM.m != null)) { for (const m of near) minarets.splice(minarets.indexOf(m), 1);
        const n = LM && LM.m != null ? LM.m : area > 1800 ? 4 : area > 450 ? 2 : 1, sc0 = Math.max(0.6, Math.min(1.3, Math.sqrt(area) / 25)), lev0 = area > 1800 ? 3 : area > 450 ? 2 : 1;
        const cs = n >= 4 ? [[1, 1], [1, -1], [-1, 1], [-1, -1], [-2.4, 1], [-2.4, -1]].slice(0, n) : n == 3 ? [[-1, 1], [-1, -1], [1, 1]] : n == 2 ? [[-1, 1], [-1, -1]] : n == 1 ? [[[-1, 1], [-1, -1], [1, 1], [1, -1]].find(([su, sv]) => { const [px, pz] = W2(uc + su * (L / 2 + 2), vc + sv * (Wd / 2 + 2)); return !roadIn(px, pz); }) || [-1, 1]] : []; /* tek minare yola gelmeyen köşeye */
        cs.forEach(([su, sv], i) => { const [px, pz] = W2(uc + su * (L / 2 + 2), vc + sv * (Wd / 2 + 2)), lv = lvOf(i) || lev0; minarets.push([px, pz, scOf(lv) || sc0, lv]); }); }
    }
    BL.push({pts, b1, cx, cz, x0, x1, z0, z1});
    const wp = pts.map(p => [p[0] + ax, p[1] + az]);
    tile.blds.push(wp); gadd(bldGrid, x0 + ax, z0 + az, x1 + ax, z1 + az, wp, tile.keysB);
  };
  { const TB = T.b || []; for (let bi = 0; bi < TB.length; bi++) { bldFn(TB[bi], bi); if ((bi & 15) == 15 && btOver()) { btFrac = .46 + .32 * bi / TB.length; yield; curAx = ax; curAz = az; } } }
  // üretilmiş dolgu binalar: OSM'de bina çizilmemiş ama çevresi yapılı sokak kenarlarına 4-6 katlı apartman (b.gen = 1; gerçek veri gelince yerini ona bırakır)
  if (urban && QA.noinfill != '1') { const GN = 1024, tk = key.split('_').map(Number), n14 = 2 ** 14, x1 = (((tk[0] + 1) / n14) - 0.5) * TWOPI_RE - ax, z1 = (((tk[1] + 1) / n14) - 0.5) * TWOPI_RE - az, kx = GN / x1, kz = GN / z1;
    const cv = document.createElement('canvas'); cv.width = cv.height = GN; const g = cv.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = g.lineCap = 'round';
    const path = pts => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0] * kx, q[1] * kz) : g.moveTo(q[0] * kx, q[1] * kz)); };
    roadsPts.forEach((pts, ri) => { if (!pts || pts.length < 2 || !tile.roads[ri]) return; g.lineWidth = (tile.roads[ri].w + (T.r[ri].yaya ? 1 : 5.4)) * kx; path(pts); g.stroke(); }); // yol + kaldırım
    const DN = 32, den = new Uint16Array(DN * DN); g.lineWidth = 7 * kx; for (const q of PHB) { path(q); g.closePath(); g.fill(); g.stroke(); }
    for (const b of T.b || []) { const pts = decode(b, 1, ox, oy).map(p => [p[0] - ax, p[1] - az]); if (pts.length < 3) continue; path(pts); g.closePath(); g.fill(); g.stroke(); if ((b[0] & 15) == 5 || (b[0] & 15) == 15) { g.lineWidth = ((b[0] & 15) == 15 || inHand(pts[0][0], pts[0][1]) ? 30 : 50) * kx; g.stroke(); g.lineWidth = 7 * kx; } /* cami ve türbe çevresinde en az 15 m dolgu yok */ const i = Math.floor(pts[0][0] / x1 * DN), j = Math.floor(pts[0][1] / z1 * DN); if (i >= 0 && j >= 0 && i < DN && j < DN) den[j * DN + i]++; }
    g.lineWidth = 4 * kx; for (const a of T.a || []) { const pts = decode(a, 1, ox, oy).map(p => [p[0] - ax, p[1] - az]); if (pts.length < 3) continue; if (QA.nokta) { const [la, lo] = QA.nokta.split(',').map(Number); if (pip(pts, MX(lo) - ax, MZ(la) - az)) console.log('ZEB ALAN', a[0], pts.length); } path(pts); g.closePath(); g.fill(); g.stroke(); }
    for (const Q of [[[40.182563, 29.066527], [40.182653, 29.066563], [40.182725, 29.066727], [40.182734, 29.066962], [40.182653, 29.067092], [40.182563, 29.067209], [40.182482, 29.067244], [40.182482, 29.066951], [40.182193, 29.066927], [40.182193, 29.066739], [40.182563, 29.066727]], [[40.1858, 29.0555], [40.1878, 29.0555], [40.1878, 29.059], [40.1858, 29.059]], [[40.186649, 29.057214], [40.186482, 29.057722], [40.186505, 29.057958], [40.186882, 29.057933], [40.187068, 29.058423], [40.187234, 29.058573], [40.187557, 29.058402], [40.187867, 29.058096], [40.188023, 29.05777], [40.187995, 29.057368], [40.187694, 29.057143], [40.187461, 29.057373]]]) { const q = Q.map(e => [MX(e[1]) - ax, MZ(e[0]) - az]); if (q.some(p => p[0] > -50 && p[1] > -50 && p[0] < x1 + 50 && p[1] < z1 + 50)) { g.lineWidth = 6 * kx; path(q); g.closePath(); g.fill(); g.stroke(); } } /* Tophane Parkı (saat kulesi, türbeler, teras; OSM yol 766840027 + sur içi tepe kutusu): dolgu bina konmaz */
    g.lineWidth = 14 * kx; for (const [k, ps] of LNS) if (ps.length > 1 && [7, 8, 9, 10, 27, 28, 29, 30].includes(k)) { path(ps); g.stroke(); } // yalnız raylar (çit / duvar çizgileri parseli kapatmasın)
    if (btOver()) { yield; curAx = ax; curAz = az; }
    const im = g.getImageData(0, 0, GN, GN).data, occ = new Uint8Array(GN * GN); for (let i = 0; i < GN * GN; i++) occ[i] = im[i * 4] > 128 ? 1 : 0;
    const free = (x, z) => { const px = x * kx | 0, pz = z * kz | 0; return px >= 1 && pz >= 1 && px < GN - 1 && pz < GN - 1 && !occ[pz * GN + px]; };
    const dens = (x, z) => { const i = Math.floor(x / x1 * DN), j = Math.floor(z / z1 * DN); let n = 0; for (let b = j - 2; b <= j + 2; b++) for (let a = i - 2; a <= i + 2; a++) if (a >= 0 && b >= 0 && a < DN && b < DN) n += den[b * DN + a]; return n; };
    const DBGN = [0, 0, 0, 0, 0], GEN = [], TB0 = (T.b || []).length, BCX = MX(29.063) - ax, BCZ = MZ(40.185) - az, UCX = MX(29.06188) - ax, UCZ = MZ(40.183925) - az, core = Math.hypot(x1 / 2 - BCX, z1 / 2 - BCZ) < 3200, ESKL = [[40.1905, 29.0465, 380], [40.1868, 29.057, 280], [40.1819, 29.0745, 320]].map(e => [MX(e[1]) - ax, MZ(e[0]) - az, e[2]]), ESKN = [0, 0]; /* V-9 eski mahalle bölgeleri: Muradiye, Hisar/Tophane, Kayhan, Yeşil */ // Bursa tarihî merkez: yaya sokakları ve boş adalar da dolgu alır
    const CADB = [Math.min(MX(29.0625), MX(29.0668)) - ax, Math.max(MX(29.0625), MX(29.0668)) - ax, Math.min(MZ(40.1824), MZ(40.1843)) - az, Math.max(MZ(40.1824), MZ(40.1843)) - az], CADN = [0, 0], CADB2 = [Math.min(MX(29.0500), MX(29.0568)) - ax, Math.max(MX(29.0500), MX(29.0568)) - ax, Math.min(MZ(40.1886), MZ(40.1908)) - az, Math.max(MZ(40.1886), MZ(40.1908)) - az], inCad = q => (q[0] > CADB[0] && q[0] < CADB[1] && q[1] > CADB[2] && q[1] < CADB[3]) || (QA.noalt != '1' && q[0] > CADB2[0] && q[0] < CADB2[1] && q[1] > CADB2[2] && q[1] < CADB2[3]);
    for (let oi = OVU.length - 1; oi >= 0; oi--) { const o = OVU[oi], F = 14, D = 12, X = o.px - ax, Z = o.pz - az; // B: fotoğrafı olan ama izi olmayan bina: bakış ışını üstünde ilk boş yere, verisiyle
      for (let sd = 7; sd <= 30; sd += 1.5) { const cx = X + o.dx * (sd + D / 2), cz = Z + o.dz * (sd + D / 2); let ok = hl(cx, cz) > 2;
        for (let u = -F / 2 - 1; ok && u <= F / 2 + 1.01; u += 2) for (let v = -D / 2 - 1; v <= D / 2 + 1.01; v += 2) if (!free(cx - o.dz * u + o.dx * v, cz + o.dx * u + o.dz * v)) { ok = false; break; }
        if (!ok) continue; const cr = [[-F / 2, -D / 2], [F / 2, -D / 2], [F / 2, D / 2], [-F / 2, D / 2]].map(([u, v]) => [cx - o.dz * u + o.dx * v, cz + o.dx * u + o.dz * v]);
        for (let u = -F / 2 - 3; u <= F / 2 + 3; u += 1.5) for (let v = -D / 2 - 3; v <= D / 2 + 3; v += 1.5) { const px = (cx - o.dz * u + o.dx * v) * kx | 0, pz = (cz + o.dx * u + o.dz * v) * kz | 0; if (px >= 0 && pz >= 0 && px < GN && pz < GN) occ[pz * GN + px] = 1; }
        const b = [(5 * 30 + 5) << 4, 0, cx + ax | 0, cz + az | 0]; b.pts = cr; b.gen = 1; b.ov = o.o; GEN.push(b); OVU.splice(oi, 1); if (QA.dbg) console.log('ZEB BINA yeni', o.yaw, sd); break; } }
    for (let ri = 0; ri < roadsPts.length && GEN.length < (core ? 4200 : 350); ri++) { const r = T.r[ri], cls = r[0], cadR = cls <= 3 && key == '9514_6191' && QA.nocad != '1' && roadsPts[ri] && roadsPts[ri].some(q => inCad(q)); /* V-15 Atatürk Caddesi (Heykel batısı): ana cadde cephesi de dolgu alır */ if ((cls < 3 && !cadR) || cls > (core ? 15 : 8) || cls == 10 || roadsH[ri] || (r[4] & 3) || !tile.roads[ri]) continue;
      const pts = densify(roadsPts[ri], 2), w = tile.roads[ri].w, nx = {1: 8, '-1': 8}, zin = {1: 0, '-1': 0}, eSb = Math.max(.6, (tile.roads[ri].sw || 0) + .4); let d = 0;
      for (let i = 1; i < pts.length - 1; i++) { d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        for (const sg of [1, -1]) { if (d < nx[sg]) continue; const p = pts[i], a = pts[i - 1], c = pts[i + 1]; let dx = c[0] - a[0], dz = c[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
          const h1 = hash(p[0] + ax | 0, p[1] + az | 0), h2 = hash(p[1] + az | 0, (p[0] + ax | 0) + sg); let F, D, cx, cz, ok = false;
          const cad = cadR && inCad(p), sC = stC(p[0], p[1]), cK = ckC(p[0], p[1]), esk = !cad && !sC && core && cls >= 4 && ESKL.some(e => Math.hypot(p[0] - e[0], p[1] - e[1]) < e[2]), zc = (esk || cad) && zin[sg] && d - nx[sg] < 2.2 ? d - nx[sg] : -1; if (cls < 3 && !cad) continue; /* eski mahalle: kaldırım dibinde bitişik nizam 2–3 katlı sıra evler; zc >= 0: önceki eve bitişik */ const hist = core && !esk && !cad && Math.hypot(p[0] - UCX, p[1] - UCZ) < 600; // X2: tarihî çarşı: az katlı, dar cepheli dükkânlı yapılar
          const ev = esk || !sC && core && !hist && cls >= 5 && (Math.abs(hl(p[0] - dz * 25, p[1] + dx * 25) - hl(p[0] + dz * 25, p[1] - dx * 25)) + Math.abs(hl(p[0] + dx * 25, p[1] + dz * 25) - hl(p[0] - dx * 25, p[1] - dz * 25))) / 50 > .07, em = esk || cad ? .2 : ev ? 1.2 : 3; /* yamaç mahallesi: bitişiğe yakın 2–3 katlı evler */
          for (const [f, dd, sb] of cad ? [[15 + h1 * 6, 13 + h2 * 2, eSb + 1.6], [11, 11, eSb + 1.6], [8, 10, eSb + 1.6]] : esk ? [[6.5 + h1 * 3, 9 + h2 * 2.5, eSb], [6, 8, eSb]] : ev ? [[9 + h1 * 3, 9 + h2 * 2, 6.2], [8, 8, 5.6]] : hist ? (r.yaya ? [[8 + h1 * 4, 9 + h2 * 2, 3], [8 + h1 * 3, 8, 4.5]] : [[9 + h1 * 4, 9 + h2 * 2, 6.2]]) : [[15 + h1 * 7, 12 + h2 * 4, 7.6], [12, 9.5, 6.4]]) { F = f; D = dd; const off = w / 2 + sb + D / 2; cx = p[0] - dz * sg * off; cz = p[1] + dx * sg * off; if (zc > 0) { cx -= dx * zc; cz -= dz * zc; } // dar parselde küçük ayak izi denenir
            ok = (core || dens(cx, cz) >= 10) && hl(cx, cz) > 2 && !inHand(cx, cz);
            for (let u = esk || cad ? -F / 2 + (zc >= 0 ? 2.6 : -1) : -F / 2 - 2; ok && u <= F / 2 + (esk || cad ? .6 : 2.01); u += 2.5) for (let v = esk || cad ? -D / 2 + 2.5 : -D / 2 - 1.5; v <= D / 2 + 2.01; v += 2.5) if (!free(cx + dx * u - dz * sg * v, cz + dz * u + dx * sg * v)) { ok = false; break; }
            if (ok) break; }
          if (!ok) { nx[sg] = d + (esk || cad ? 2 : 4); zin[sg] = 0; if (QA.dbg) { DBGN[0]++; if (!(core || dens(cx, cz) >= 10)) DBGN[1]++; else if (inHand(cx, cz)) DBGN[2]++; else DBGN[3]++; } continue; }
          const cr = [[-F / 2, -D / 2], [F / 2, -D / 2], [F / 2, D / 2], [-F / 2, D / 2]].map(([u, v]) => [cx + dx * u - dz * sg * v, cz + dz * u + dx * sg * v]), hs = cr.map(q => hl(q[0], q[1]));
          if (Math.max(...hs) - Math.min(...hs) > 6) { nx[sg] = d + 6; zin[sg] = 0; DBGN[4]++; continue; } /* yamaç mahalleleri (Muradiye, Hisar): ev taş kaide üstünde yamaca oturur; yalnız çok dik yer boş kalır */
          for (let u = -F / 2 - em; u <= F / 2 + em; u += 1.2) for (let v = -D / 2 - em; v <= D / 2 + em; v += 1.2) { const px = (cx + dx * u - dz * sg * v) * kx | 0, pz = (cz + dz * u + dx * sg * v) * kz | 0; if (px >= 0 && pz >= 0 && px < GN && pz < GN) occ[pz * GN + px] = 1; }
          const b = [((cad ? (p[0] < CADB2[1] && p[1] < CADB2[3] && p[0] > CADB2[0] && p[1] > CADB2[2] ? 7 + (h2 * 3.99 | 0) : 6 + (h2 * 2.99 | 0)) : hist || ev || cK ? 2 + (h2 * 2 | 0) : sC ? 5 + (h2 * 3.99 | 0) : 4 + (h2 * 3 | 0)) * 30 + 5) << 4, 0, cx + ax | 0, cz + az | 0]; b.pts = cr; b.gen = 1; b.hist = hist; b.esk = esk; if (cad) { b.cad = 1; CADN[0]++; if (zc >= 0) CADN[1]++; } if (esk) b.eskF = [dx, dz, sg, F, D, cx, cz]; GEN.push(b); if (esk) { ESKN[0]++; if (zc >= 0) ESKN[1]++; if (QA.dbg && ESKN[0] % 60 == 1) console.log('ZEB ESK', iMZ(cz + az).toFixed(5) + ',' + iMX(cx + ax).toFixed(5), F.toFixed(1), D.toFixed(1), cls, b[0] >> 4); } zin[sg] = esk || cad ? 1 : 0; nx[sg] = cad ? d - Math.max(0, zc) + F : esk ? d - Math.max(0, zc) + F + (h1 > .86 ? 3 + h2 * 2 : 0) : d + F + (hist ? .4 : ev ? .8 + h1 * 1.6 : 4 + h1 * 3); /* eski mahallede ara sıra bir geçit boşluğu */
          if (core) for (let row = 1; row <= (hist || esk || cad ? 1 : 3); row++) { const sh = (D + (hist ? 4 : ev ? 2.6 : 5)) * row, c2x = cx - dz * sg * sh, c2z = cz + dx * sg * sh; let ok2 = hl(c2x, c2z) > 2 && !inHand(c2x, c2z); // merkez: ada içi de dolar (arka sıra binalar)
            for (let u = -F / 2 - 1.5; ok2 && u <= F / 2 + 1.51; u += 2.5) for (let v = -D / 2 - 1.5; v <= D / 2 + 1.51; v += 2.5) if (!free(c2x + dx * u - dz * sg * v, c2z + dz * u + dx * sg * v)) { ok2 = false; break; }
            if (!ok2) break; const cr2 = cr.map(q => [q[0] - dz * sg * sh, q[1] + dx * sg * sh]), h2s = cr2.map(q => hl(q[0], q[1])); if (Math.max(...h2s) - Math.min(...h2s) > 6) break;
            for (let u = -F / 2 - em; u <= F / 2 + em; u += 1.2) for (let v = -D / 2 - em; v <= D / 2 + em; v += 1.2) { const px = (c2x + dx * u - dz * sg * v) * kx | 0, pz = (c2z + dz * u + dx * sg * v) * kz | 0; if (px >= 0 && pz >= 0 && px < GN && pz < GN) occ[pz * GN + px] = 1; }
            const b2 = [((hist ? 2 : (ev ? 2 : 3) + (hash(c2x | 0, c2z | 0) * (ev ? 2 : 3) | 0)) * 30 + 5) << 4, 0, c2x + ax | 0, c2z + az | 0]; b2.pts = cr2; b2.gen = 1; b2.hist = hist; b2.esk = esk; GEN.push(b2); } } }
      if ((ri & 7) == 7 && btOver()) { yield; curAx = ax; curAz = az; } }
    if (nlOn) { let nbx = 0, ntw = 0; const PAL = ['#e9e7e1', '#d9dde2', '#efe9da', '#cfd6dc', '#e4e0d6'], SGC = ['#b23a3a', '#2f6fb0', '#e0a21c', '#3d8f5f', '#6a4fa3', '#444b55']; // V-23: arter cephesinde 1–3 katlı mağaza kutuları (cam zemin kat, boş tabela bandı, boş totem), arkada 10–20 katlı kuleler; ad/marka yok
      const mark = (cx, cz, dx, dz, sg, F, D, em) => { for (let u = -F / 2 - em; u <= F / 2 + em; u += 1.2) for (let v = -D / 2 - em; v <= D / 2 + em; v += 1.2) { const px = (cx + dx * u - dz * sg * v) * kx | 0, pz = (cz + dz * u + dx * sg * v) * kz | 0; if (px >= 0 && pz >= 0 && px < GN && pz < GN) occ[pz * GN + px] = 1; } };
      for (let ri = 0; ri < roadsPts.length && nbx < 150; ri++) { const r = T.r[ri], cls = r[0]; if ((cls != 2 && cls != 3) || roadsH[ri] || (r[4] & 3) || !tile.roads[ri] || !roadsPts[ri]) continue; const pts = densify(roadsPts[ri], 3), w = tile.roads[ri].w + 2 * (tile.roads[ri].sw || 0), nx = {1: 10, '-1': 10}; let d = 0;
        for (let i = 1; i < pts.length - 1; i++) { d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const p = pts[i]; if (!nlC(p[0], p[1]) || fsIn(p[0], p[1]) && fsD(p[0], p[1]) < 160) continue;
          for (const sg of [1, -1]) { if (d < nx[sg]) continue; const a = pts[i - 1], c = pts[i + 1]; let dx = c[0] - a[0], dz = c[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const h1 = hash(p[0] + ax | 0, p[1] + az | 0), h2 = hash(p[1] + az | 0, (p[0] + ax | 0) + sg); let F, D, cx, cz, ok = false;
            for (const [f, dd] of [[78 + h1 * 14, 24 + h2 * 6], [62 + h1 * 6, 22 + h2 * 4], [50 + h1 * 4, 20 + h2 * 4], [36 + h1 * 6, 18 + h2 * 4], [24, 16]]) { /* v151: sığan yerde 40–70 m'lik uzun mağaza cephesi */ F = f; D = dd; const off = w / 2 + 13 + D / 2; cx = p[0] - dz * sg * off; cz = p[1] + dx * sg * off; ok = hl(cx, cz) > 2 && !inHand(cx, cz); for (let u = -F / 2 - 2; ok && u <= F / 2 + 2.01; u += 3) for (let v = -D / 2 - 9; v <= D / 2 + 2.01; v += 3) if (!free(cx + dx * u - dz * sg * v, cz + dz * u + dx * sg * v)) { ok = false; break; } if (ok) break; }
            if (!ok) { nx[sg] = d + 6; continue; } const cr = [[-F / 2, -D / 2], [F / 2, -D / 2], [F / 2, D / 2], [-F / 2, D / 2]].map(([u, v]) => [cx + dx * u - dz * sg * v, cz + dz * u + dx * sg * v]), hs = cr.map(q => hl(q[0], q[1])); if (Math.max(...hs) - Math.min(...hs) > 3.5) { nx[sg] = d + 8; continue; }
            mark(cx, cz, dx, dz, sg, F, D, 3); const neo = h2 > .88, k = neo ? 3 : 2 + (h1 > .5 ? 1 : 0), HT = k * 3, col = neo ? '#f4f1ea' : PAL[h1 * 4.99 | 0], b = [((k * 30 + 5) << 4), 0, cx + ax | 0, cz + az | 0]; b.pts = cr; b.gen = 1; b.nil = 1; b.ov = {k, c: col, b: 0, r: 'g', d: 0, s: 0}; GEN.push(b); nbx++; nx[sg] = d + F + 6 + h1 * 8; if (QA.dbg && nbx % 8 == 1) console.log('ZEB NILUFER kutu', iMZ(cz + az).toFixed(5) + ',' + iMX(cx + ax).toFixed(5), F | 0, D | 0, k, neo ? 'neo' : '', 'yol', iMZ(p[1] + az).toFixed(5) + ',' + iMX(p[0] + ax).toFixed(5));
            const nfx = dz * sg, nfz = -dx * sg, gy = Math.min(...hs), fxc = cx + nfx * D / 2, fzc = cz + nfz * D / 2, ry = Math.atan2(-dz, dx), Q = (g, cl, o, y, t) => MQ0.push([g, cl, fxc + nfx * o + dx * (t || 0), gy + y, fzc + nfz * o + dz * (t || 0), 0, 0, ry]), yT = Math.max(...hs) - gy + HT;
            if (neo) { Q(BX(F + .2, yT, .2), '#f4f1ea', .1, yT / 2); Q(BX(F + 1.6, .7, 1.9), '#ebe6da', .8, yT + .2); Q(BX(F + 1.2, .4, 1.6), '#e2dccd', .8, .2); for (let t = -F / 2 + 1; t <= F / 2 - .9; t += (F - 2) / Math.max(4, Math.round(F / 4.4))) { Q(BX(.75, yT - .5, .75), '#fbf9f4', 1.1, yT / 2 + .1, t); Q(BX(1.05, .3, 1.05), '#e6e0d2', 1.1, yT - .25, t); }
              const st = (F - 2) / Math.max(4, Math.round(F / 4.4)); for (let t = -F / 2 + 1 + st / 2; t < F / 2 - 1; t += st) { Q(BX(st * .5, yT * .5, .1), '#2e4658', .24, yT * .36, t); Q(BX(st * .36, st * .2, .1), '#2e4658', .24, yT * .61 + st * .1, t); Q(BX(st * .2, st * .1, .1), '#2e4658', .24, yT * .61 + st * .25, t); } }
            else { const gh = 3.2; Q(BX(F - 1.2, gh, .16), '#2b4a63', .1, gh / 2 + .25); Q(BX(F + .3, .25, .3), '#8b9197', .12, .13); for (let t = -F / 2 + .6; t <= F / 2 - .5; t += (F - 1.2) / Math.max(4, Math.round(F / 3.4))) Q(BX(.14, gh, .22), '#e9edf0', .14, gh / 2 + .25, t);
              Q(BX(F + .3, yT - gh - .2, .3), col, .13, gh + .25 + (yT - gh - .2) / 2); Q(BX(F * .62, Math.min(1.9, yT - gh - 1), .14), SGC[h2 * 5.99 | 0], .32, gh + .45 + (yT - gh - .2) / 2); Q(BX(F * .62, .22, .16), '#f4f4f0', .33, gh + .45 + (yT - gh - .2) / 2 - .5); Q(BX(F + .7, .35, .7), '#7c8288', .2, yT + .1); Q(BX(7, .2, 2.4), '#d9dde2', 1.2, gh + .35); }
            { const cl = neo ? '#f4f1ea' : col, sm = '#' + new THREE.Color(cl).multiplyScalar(.88).getHexString(), yb = yT / 2 + .05; /* v151: yan ve arka duvar düz kaplama (pencere ızgarası yok), yatay derz */
              MQ0.push([BX(F + .34, yT + .1, .18), cl, cx - nfx * (D / 2 + .1), gy + yb, cz - nfz * (D / 2 + .1), 0, 0, ry], [BX(F + .36, .1, .2), sm, cx - nfx * (D / 2 + .1), gy + yT * .5, cz - nfz * (D / 2 + .1), 0, 0, ry]);
              for (const e of [-1, 1]) MQ0.push([BX(.18, yT + .1, D + .3), cl, cx + dx * e * (F / 2 + .1), gy + yb, cz + dz * e * (F / 2 + .1), 0, 0, ry], [BX(.2, .1, D + .32), sm, cx + dx * e * (F / 2 + .1), gy + yT * .5, cz + dz * e * (F / 2 + .1), 0, 0, ry]); }
            if (h1 > .35) { const px = F / 2 - 2, c2 = SGC[(h2 * 5.99 | 0)]; Q(BX(.5, 8.5, .5), '#8d9399', 9.5, 4.25, px); Q(BX(.6, 3.4, 2.8), '#f1f2f0', 9.5, 10, px); Q(BX(.64, .8, 2.8), c2, 9.5, 8.9, px); }
            { const F2 = 20 + h2 * 5, sh = D / 2 + 15 + F2 / 2, tx = cx - nfx * sh, tz = cz - nfz * sh; let ok2 = h1 < .7 && hl(tx, tz) > 2 && !inHand(tx, tz); for (let u = -F2 / 2 - 3; ok2 && u <= F2 / 2 + 3.01; u += 3) for (let v = -F2 / 2 - 3; v <= F2 / 2 + 3.01; v += 3) if (!free(tx + dx * u - dz * sg * v, tz + dz * u + dx * sg * v)) { ok2 = false; break; }
              if (ok2) { const cr2 = [[-F2 / 2, -F2 / 2], [F2 / 2, -F2 / 2], [F2 / 2, F2 / 2], [-F2 / 2, F2 / 2]].map(([u, v]) => [tx + dx * u - dz * sg * v, tz + dz * u + dx * sg * v]), h2s = cr2.map(q => hl(q[0], q[1])); if (Math.max(...h2s) - Math.min(...h2s) < 5) { mark(tx, tz, dx, dz, sg, F2, F2, 3); const b2 = [(((10 + (hash(tx | 0, tz | 0) * 10.99 | 0)) * 30 + 5) << 4), 0, tx + ax | 0, tz + az | 0]; b2.pts = cr2; b2.gen = 1; GEN.push(b2); ntw++; } } } } } }
      if (QA.dbg) console.log('ZEB NILUFER dolgu', key, 'mağaza', nbx, 'kule', ntw); }
    if (GEN.length && tile.gmLum) { const [kx, kz, GN] = tile.gmK, lum = tile.gmLum, R = 7; // dolgu binaların çevresi de kaplama olsun (zemin maskesine işle)
      for (const b of GEN) { const q = b.pts; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
        for (let j = Math.max(0, Math.floor((z0 - R) * kz)); j <= Math.min(GN - 1, Math.ceil((z1 + R) * kz)); j++) for (let i = Math.max(0, Math.floor((x0 - R) * kx)); i <= Math.min(GN - 1, Math.ceil((x1 + R) * kx)); i++) { const x = (i + .5) / kx, z = (j + .5) / kz; let d = 1e9;
          if (pip(q, x, z)) d = 0; else for (let e = 0; e < q.length; e++) { const A = q[e], B = q[(e + 1) % q.length], ex = B[0] - A[0], ez = B[1] - A[1], t = Math.max(0, Math.min(1, ((x - A[0]) * ex + (z - A[1]) * ez) / (ex * ex + ez * ez || 1))); d = Math.min(d, Math.hypot(A[0] + ex * t - x, A[1] + ez * t - z)); }
          const v = d <= R - 2 ? 255 : d < R + 2 ? 255 * (R + 2 - d) / 4 : 0; if (v > lum[j * GN + i]) lum[j * GN + i] = v; } }
      tile.gmTex.needsUpdate = true; }
    if (QA.dbg) console.log('ZEB DOLGU', key, core, GEN.length, DBGN.join(' '), roadsPts.length, 'eski mahalle', ESKN[0], 'bitişik', ESKN[1], 'cadde', CADN[0], 'bitişik', CADN[1]);
    if (Math.hypot(ax + 1200 - MX(29.063), az + 1200 - MZ(40.185)) < 4500 && QA.noada != '1') { /* V-8b: kavşak adaları — yolların (kaldırım dahil) çevrelediği boşluklar; kaba ızgarada bulunur, her ada 0,5 m ızgarada yeniden çizilip kenarı izlenir ve sadeleştirilir (kare görünmez) */
      const tA0 = performance.now(), W14 = TWOPI_RE / 2 ** 14, CS = 4, N = Math.ceil(W14 / CS), k = 1 / CS, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineCap = 'round'; g.lineJoin = 'round';
      const RW = [], pathOf = (c, pp, kk, ox0, oz0) => { c.beginPath(); for (let i = 0; i < pp.length; i++) { const x = (pp[i][0] - ox0) * kk, z = (pp[i][1] - oz0) * kk; i ? c.lineTo(x, z) : c.moveTo(x, z); } };
      roadsPts.forEach((pp, ri) => { const r = T.r[ri], tr = tile.roads[ri]; if (!pp || !tr || r[0] > 9 || (r[4] & 2)) return; const yuk = roadsH[ri] || (r[4] & 1) || r.vy || r.vyn || r.vk, wd = tr.w + (yuk ? 2.6 : 2 * (tr.sw || 0)) + .6; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pp) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } RW.push([pp, wd, x0 - wd, x1 + wd, z0 - wd, z1 + wd, yuk ? 1 : 0]); });
      const BB = []; for (const b of T.b || []) { const q = decode(b, 1, ox, oy).map(p => [p[0] - ax, p[1] - az]); if (q.length > 2) BB.push(q); } for (const b of GEN) if (b.pts) BB.push(b.pts); for (const a of T.a || []) { const q = decode(a, 1, ox, oy).map(p => [p[0] - ax, p[1] - az]); if (q.length > 2) BB.push(q); } /* dolgu binaları ve alan çokgenleri (park, meydan) de ada olmaz */
      const RL = []; for (const [k0, ps] of LNS) { const kk = k0 > 20 ? k0 - 20 : k0; if (kk >= 7 && kk <= 10 && ps.length > 1) RL.push(ps); }
      g.fillStyle = g.strokeStyle = '#00f'; g.lineWidth = Math.max(1, 3 * k); for (const q of BB) { pathOf(g, q, k, 0, 0); g.closePath(); g.fill(); } g.lineWidth = Math.max(1, 5 * k); for (const ps of RL) { pathOf(g, ps, k, 0, 0); g.stroke(); }
      g.strokeStyle = '#f00'; for (const R of RW) { g.lineWidth = R[1] * k; pathOf(g, R[0], k, 0, 0); g.stroke(); }
      const im = new Uint32Array(g.getImageData(0, 0, N, N).data.buffer), M = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) { const v = im[i]; M[i] = (v & 255) > 128 ? 1 : ((v >> 16) & 255) > 128 ? 2 : 0; }
      const tA1 = performance.now(); const lab = new Uint8Array(N * N), st = new Int32Array(N * N), AP = [], AN = [], AC = [], AI = [], CAND = [], ADL = []; let na = 0;
      for (let s0 = 0; s0 < N * N; s0++) { if (M[s0] || lab[s0]) continue; let top = 0, n = 0, bad = 0, x0 = N, x1 = 0, y0 = N, y1 = 0; st[top++] = s0; lab[s0] = 1;
        while (top) { const c = st[--top], x = c % N, y = (c / N) | 0; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (x == 0 || y == 0 || x == N - 1 || y == N - 1) { bad = 1; continue; }
          let e = c + 1; if (M[e] == 2) bad = 1; else if (!M[e] && !lab[e]) { lab[e] = 1; st[top++] = e; } e = c - 1; if (M[e] == 2) bad = 1; else if (!M[e] && !lab[e]) { lab[e] = 1; st[top++] = e; } e = c + N; if (M[e] == 2) bad = 1; else if (!M[e] && !lab[e]) { lab[e] = 1; st[top++] = e; } e = c - N; if (M[e] == 2) bad = 1; else if (!M[e] && !lab[e]) { lab[e] = 1; st[top++] = e; } }
        const A = n * CS * CS; if (!bad && A >= 24 && A <= 450 && x1 - x0 < 19 && y1 - y0 < 19) CAND.push([s0 % N, (s0 / N) | 0, x0, x1, y0, y1]); }
      const tA2 = performance.now(); const FS = .7, fc = document.createElement('canvas'), fg = (fc.width = fc.height = 160, fc.getContext('2d', {willReadFrequently: true}));
      const quad = (a, b, c, d, col, sh) => { const o = AP.length / 3, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; AP.push(...a, ...b, ...c, ...d); for (let e = 0; e < 4; e++) { AN.push(nx / l, ny / l, nz / l); AC.push(col.r * sh, col.g * sh, col.b * sh); } AI.push(o, o + 1, o + 2, o, o + 2, o + 3); };
      const trace = (S, w, h, lim) => { /* S >= lim hücre kümesinin dış kenar halkaları (hücre köşelerinde) */ const nxt = new Map(), inS = (x, y) => x >= 0 && y >= 0 && x < w && y < h && S[y * w + x] >= lim, K = (x, y) => y * (w + 1) + x;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!inS(x, y)) continue; if (!inS(x, y - 1)) nxt.set(K(x, y), K(x + 1, y)); if (!inS(x + 1, y)) nxt.set(K(x + 1, y), K(x + 1, y + 1)); if (!inS(x, y + 1)) nxt.set(K(x + 1, y + 1), K(x, y + 1)); if (!inS(x - 1, y)) nxt.set(K(x, y + 1), K(x, y)); }
        const loops = []; while (nxt.size) { const s1 = nxt.keys().next().value; let c = s1; const L = []; for (let it = 0; it < 4000 && nxt.has(c); it++) { L.push([c % (w + 1), (c / (w + 1)) | 0]); const n2 = nxt.get(c); nxt.delete(c); c = n2; if (c == s1) break; } if (L.length > 7) loops.push(L); } return loops; };
      const dp = (P, tol) => { const keep = new Uint8Array(P.length), rec = (i, j) => { let m = 0, mi = -1; const a = P[i], b = P[j], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; for (let q = i + 1; q < j; q++) { const d = Math.abs((P[q][0] - a[0]) * dz - (P[q][1] - a[1]) * dx) / l; if (d > m) { m = d; mi = q; } } if (m > tol) { keep[mi] = 1; rec(i, mi); rec(mi, j); } }; let far = 0, fd = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[0][0], P[i][1] - P[0][1]); if (d > fd) { fd = d; far = i; } } keep[0] = keep[far] = 1; rec(0, far); const Q = P.slice(far).concat([P[0]]); const k2 = new Uint8Array(Q.length), rec2 = (i, j) => { let m = 0, mi = -1; const a = Q[i], b = Q[j], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; for (let q = i + 1; q < j; q++) { const d = Math.abs((Q[q][0] - a[0]) * dz - (Q[q][1] - a[1]) * dx) / l; if (d > m) { m = d; mi = q; } } if (m > tol) { k2[mi] = 1; rec2(i, mi); rec2(mi, j); } }; rec2(0, Q.length - 1); const o = []; for (let i = 0; i < far; i++) if (keep[i]) o.push(P[i]); o.push(P[far]); for (let i = 1; i < Q.length - 1; i++) if (k2[i]) o.push(Q[i]); return o; };
      const chaikin = P => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; o.push([a[0] * .78 + b[0] * .22, a[1] * .78 + b[1] * .22], [a[0] * .22 + b[0] * .78, a[1] * .22 + b[1] * .78]); } return o; };
      const alan = P => { let s2 = 0, pr = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s2 += a[0] * b[1] - b[0] * a[1]; pr += Math.hypot(b[0] - a[0], b[1] - a[1]); } return [s2 / 2, pr]; };
      const extr = (P, y0, y1, hex) => { const col = new THREE.Color(hex), V = P.map(p => new THREE.Vector2(p[0], p[1])), tri = THREE.ShapeUtils.triangulateShape(V, []), o = AP.length / 3, H = P.map(p => hl(p[0], p[1])); for (let i = 0; i < P.length; i++) { AP.push(P[i][0], H[i] + y1, P[i][1]); AN.push(0, 1, 0); AC.push(col.r, col.g, col.b); } const ccw = alan(P)[0] > 0; for (const t of tri) ccw ? AI.push(o + t[0], o + t[2], o + t[1]) : AI.push(o + t[0], o + t[1], o + t[2]);
        for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, a = [P[i][0], H[i] + y0, P[i][1]], b2 = [P[j][0], H[j] + y0, P[j][1]], c = [P[j][0], H[j] + y1, P[j][1]], d = [P[i][0], H[i] + y1, P[i][1]]; ccw ? quad(b2, a, d, c, col, .78) : quad(a, b2, c, d, col, .78); } };
      const GP = [], GC = [], GU = [], GI = [], FLW = [[.62, .23, .2], [.76, .63, .2], [.82, .8, .74], [.46, .33, .53], [.27, .4, .2]], /* kırmızı, sarı, beyaz, mor, yaprak */
        ins = (P, t) => { const sg2 = alan(P)[0] > 0 ? 1 : -1, n = P.length; return P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n]; let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const l = Math.hypot(nx, nz) || 1; return [p[0] + nx / l * t * sg2, p[1] + nz / l * t * sg2]; }); },
        clump = (x, z, y, r, h, c) => { const o = AP.length / 3, th = hash(x * 17 | 0, z * 19 | 0) * 1.57, cs = Math.cos(th) * r * 1.41, sn = Math.sin(th) * r * 1.41; AP.push(x, y + h, z, x - cs, y, z - sn, x + sn, y, z - cs, x + cs, y, z + sn, x - sn, y, z + cs); AN.push(0, 1, 0, -.5, .7, -.5, .5, .7, -.5, .5, .7, .5, -.5, .7, .5); for (let e = 0; e < 5; e++) { const m = e ? .78 : 1.08; AC.push(c[0] * m, c[1] * m, c[2] * m); } AI.push(o, o + 2, o + 1, o, o + 3, o + 2, o, o + 4, o + 3, o, o + 1, o + 4); };
      for (const [sx, sy, cx0, cx1, cy0, cy1] of CAND) { const bx0 = (cx0 - 1) * CS, bz0 = (cy0 - 1) * CS, bw = (cx1 - cx0 + 3) * CS, bhh = (cy1 - cy0 + 3) * CS, w = Math.ceil(bw / FS), h = Math.ceil(bhh / FS); if (w > 160 || h > 160) continue; fg.fillStyle = '#000'; fg.fillRect(0, 0, w, h); fg.lineCap = 'round'; fg.lineJoin = 'round'; fg.strokeStyle = '#f00';
        let ust = 0; for (const R of RW) { if (R[2] > bx0 + bw || R[3] < bx0 || R[4] > bz0 + bhh || R[5] < bz0) continue; if (R[6]) { const m = R[1] / 2 + 1; for (const p of R[0]) if (p[0] > bx0 - m && p[0] < bx0 + bw + m && p[1] > bz0 - m && p[1] < bz0 + bhh + m) { ust = 1; break; } if (ust) break; } fg.lineWidth = (R[1] + .6) / FS; pathOf(fg, R[0], 1 / FS, bx0, bz0); fg.stroke(); }
        if (ust) continue; /* köprü, viyadük ve rampa yanında/altında ada yapılmaz */ const d = fg.getImageData(0, 0, w, h).data, S = new Int8Array(w * h).fill(-1), q = []; const s1 = Math.floor(((sy + .5) * CS - bz0) / FS) * w + Math.floor(((sx + .5) * CS - bx0) / FS); if (d[s1 * 4] > 128) continue; S[s1] = 99; q.push(s1); let esc = 0;
        for (let qi = 0; qi < q.length; qi++) { const c = q[qi], x = c % w, y = (c / w) | 0; if (x == 0 || y == 0 || x == w - 1 || y == h - 1) { esc = 1; break; } for (const e of [c + 1, c - 1, c + w, c - w]) if (S[e] < 0 && d[e * 4] <= 128) { S[e] = 99; q.push(e); } } if (esc) continue;
        let fr = q.filter(c => S[c + 1] < 0 || S[c - 1] < 0 || S[c + w] < 0 || S[c - w] < 0); for (const c of fr) S[c] = 0; for (let lv = 1; fr.length && lv < 7; lv++) { const nx = []; for (const c of fr) for (const e of [c + 1, c - 1, c + w, c - w]) if (S[e] == 99) { S[e] = lv; nx.push(e); } fr = nx; } for (const c of q) if (S[c] == 99) S[c] = 7;
        const poly = lim => trace(S, w, h, lim).map(L => chaikin(dp(L.map(p => [bx0 + p[0] * FS, bz0 + p[1] * FS]), .8))).filter(P => P.length > 3 && Math.abs(alan(P)[0]) > 1.5);
        const P0 = poly(0); if (P0.length != 1) continue; const [A, per] = alan(P0[0]).map(Math.abs); if (A < 25 || A > 400 || 2 * A / per < 2.5) continue; { let mx = 0, mz = 0; for (const p of P0[0]) { mx += p[0]; mz += p[1]; } if (inHand(mx / P0[0].length, mz / P0[0].length)) continue; } /* küçük ada ve dar şerit atılır */ na++; ADL.push([A | 0, iMZ(P0[0][0][1] + az).toFixed(5) + ',' + iMX(P0[0][0][0] + ax).toFixed(5)]);
        extr(P0[0], -.05, .2, '#c2bfb5'); /* bordür: açık gri taş */
        { const G = ins(P0[0], .28), V = G.map(p => new THREE.Vector2(p[0], p[1])), tri = THREE.ShapeUtils.triangulateShape(V, []), o = GP.length / 3, cc = alan(G)[0] > 0; /* çim: zemin çim dokusu, koyu doğal yeşil */
          for (const p of G) { const j = .84 + hash(p[0] * 7 | 0, p[1] * 7 | 0) * .12; GP.push(p[0], hl(p[0], p[1]) + .23, p[1]); GC.push(.6 * j, .72 * j, .5 * j); GU.push(p[0] / 5, p[1] / 5); } for (const t of tri) cc ? GI.push(o + t[0], o + t[2], o + t[1]) : GI.push(o + t[0], o + t[1], o + t[2]); }
        let cekirdek = 0; const HP = poly(5); for (const P of HP) { cekirdek = 1; const Q = ins(P, .32), n = P.length, o = AP.length / 3, cc = alan(P)[0] > 0; /* çit: 0,65 m, üstü yuvarlatılmış, köşe köşe ton farkı */
          for (let i = 0; i < n; i++) { const j = .8 + hash(P[i][0] * 5 | 0, P[i][1] * 5 | 0) * .45, y = hl(P[i][0], P[i][1]); let nx = P[i][0] - Q[i][0], nz = P[i][1] - Q[i][1]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
            AP.push(P[i][0], y + .2, P[i][1], P[i][0], y + .5, P[i][1], Q[i][0], y + .66, Q[i][1]); AN.push(nx, 0, nz, nx * .8, .6, nz * .8, nx * .3, .95, nz * .3); AC.push(.13 * j, .2 * j, .11 * j, .18 * j, .29 * j, .16 * j, .21 * j, .33 * j, .18 * j); }
          for (let i = 0; i < n; i++) { const k2 = (i + 1) % n; for (const e of [0, 1]) { const il = o + 3 * i + e, ih = il + 1, jl = o + 3 * k2 + e, jh = jl + 1; cc ? AI.push(jl, il, ih, jl, ih, jh) : AI.push(il, jl, jh, il, jh, ih); } }
          const tri = THREE.ShapeUtils.triangulateShape(Q.map(p => new THREE.Vector2(p[0], p[1])), []); for (const t of tri) cc ? AI.push(o + 3 * t[0] + 2, o + 3 * t[2] + 2, o + 3 * t[1] + 2) : AI.push(o + 3 * t[0] + 2, o + 3 * t[1] + 2, o + 3 * t[2] + 2);
          let ac2 = 0; for (let i = 0; i < n; i++) { const A = Q[i], B = Q[(i + 1) % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]); for (let t = ac2; t < L; t += .9) { const x = A[0] + (B[0] - A[0]) * t / L, z = A[1] + (B[1] - A[1]) * t / L, j = .8 + hash(x * 9 | 0, z * 9 | 0) * .5; clump(x, z, hl(x, z) + .63, .4, .1, [.2 * j, .32 * j, .17 * j]); } ac2 = (ac2 - L) % .9; if (ac2 < 0) ac2 += .9; } }
        for (const P of poly(3)) { extr(P, .2, .3, '#57463a'); /* çiçek tarhı: toprak şerit üstünde dağınık küçük öbekler */
          for (const off of cekirdek ? [.35, .75, 1.15] : [.35, .8, 1.3, 1.9]) { const R2 = ins(P, off); for (let i = 0; i < R2.length; i++) { const A = R2[i], B = R2[(i + 1) % R2.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < .05) continue; for (let t = .2; t < L; t += .36) { const x0 = A[0] + (B[0] - A[0]) * t / L, z0 = A[1] + (B[1] - A[1]) * t / L, h1 = hash(x0 * 11 | 0, z0 * 11 | 0), h2 = hash(z0 * 13 | 0, x0 * 13 | 0); if (h1 > .82) continue; const x = x0 + (h2 - .5) * .5, z = z0 + (h1 - .4) * .5; if (HP.some(H => pip(H, x, z))) continue; const fc = h1 < .2 ? FLW[4] : FLW[(h2 * 4) | 0]; clump(x, z, hl(x, z) + .3, .08 + h2 * .06, h1 < .2 ? .14 : .07 + h1 * .06, fc); } } } }
        const K = P0[0]; let acc = 0; for (let i = 0; i < K.length; i++) { const a2 = K[i], b2 = K[(i + 1) % K.length], L = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]); if (L < .05) continue; const ry = Math.atan2(-(b2[1] - a2[1]), b2[0] - a2[0]), mx = (a2[0] + b2[0]) / 2, mz = (a2[1] + b2[1]) / 2, ya = hl(a2[0], a2[1]), yb = hl(b2[0], b2[1]); MQ0.push([BX(L + .04, .04, .04), '#17191b', mx, (ya + yb) / 2 + .62, mz, 0, Math.atan2(yb - ya, L), ry]); acc += L; if (acc > 2.4) { acc = 0; MQ0.push([BX(.05, .44, .05), '#17191b', a2[0], ya + .4, a2[1]]); } } }
      if (key == '9514_6191' && QA.noheykel != '1') { /* V-13 Heykel meydanı (elle): kiremit rengi kenarlı açık taş zemin, kırmızı-beyaz çiçekli çim teraslar, alçak siyah demir parmaklık, geniş basamaklı yükseltilmiş anıt platformu, yüksek açık taş kaide üstünde atlı heykel (genel figür), iki bayrak direği */
        const sx = MX(29.06688) - ax, sz = MZ(40.18259) - az, kx = (MX(29.06698) - MX(29.06688)) / 8.505, kz = (MZ(40.18249) - MZ(40.18259)) / 11.095, H = (x, z) => [sx + x * kx, sz + z * kz], PG = a => a.map(p => H(p[0], p[1])), y0 = hl(sx, sz), nd = kz > 0 ? -1 : 1;
        const PL = PG([[-30, 3], [-27, -7], [-13, -15], [7, -16], [18, -7], [28, 3], [31, 12], [6, 12], [4, 44], [-12, 44], [-13, 3]]);
        extr(PL, 0, .17, '#a9614b'); extr(ins(PL, 1.4), .17, .19, '#cbbd9c');
        const rail = (K, hh) => { let acc = 9; for (let i = 0; i < K.length; i++) { const a2 = K[i], b2 = K[(i + 1) % K.length], L = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]); if (L < .05) continue; const ry = Math.atan2(-(b2[1] - a2[1]), b2[0] - a2[0]), mx = (a2[0] + b2[0]) / 2, mz = (a2[1] + b2[1]) / 2, ya = hl(a2[0], a2[1]), yb = hl(b2[0], b2[1]), rz = Math.atan2(yb - ya, L); MQ0.push([BX(L + .04, .045, .045), '#15171a', mx, (ya + yb) / 2 + hh, mz, 0, rz, ry], [BX(L + .04, .03, .03), '#15171a', mx, (ya + yb) / 2 + hh - .22, mz, 0, rz, ry]);
          for (let t = 0; t < L; t += 1.5) { const x = a2[0] + (b2[0] - a2[0]) * t / L, z = a2[1] + (b2[1] - a2[1]) * t / L; MQ0.push([BX(.05, .62, .05), '#15171a', x, hl(x, z) + hh - .26, z], [SP(.05), '#15171a', x, hl(x, z) + hh + .07, z]); } } };
        const strip = (Pa, Pb, yy, c) => { const n = Pa.length, o = AP.length / 3, cc = alan(Pa)[0] > 0; for (let i = 0; i < n; i++) { for (const p of [Pa[i], Pb[i]]) { const j = .92 + hash(p[0] * 9 | 0, p[1] * 9 | 0) * .16; AP.push(p[0], hl(p[0], p[1]) + yy, p[1]); AN.push(0, 1, 0); AC.push(c[0] * j, c[1] * j, c[2] * j); } } for (let i = 0; i < n; i++) { const a = o + 2 * i, b2 = o + 2 * ((i + 1) % n); cc ? AI.push(a, a + 1, b2, b2, a + 1, b2 + 1) : AI.push(a, b2, a + 1, b2, b2 + 1, a + 1); } },
          KR = [.7, .12, .13], BY = [.9, .9, .85], dots = (P, c, yy) => { for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], Ln = Math.hypot(B[0] - A[0], B[1] - A[1]); for (let t = .2; t < Ln; t += .55) { const x = A[0] + (B[0] - A[0]) * t / Ln, z = A[1] + (B[1] - A[1]) * t / Ln; clump(x, z, hl(x, z) + yy, .2, .1, c); } } };
        for (const [L0, big] of [[[[-28, 2], [-25.5, -7], [-12.5, -13.8], [-6.6, -13.8], [-6.6, 2]], 1], [[[6.6, -14.4], [16.5, -7], [26.5, 3.5], [29, 10.5], [6.6, 10.5]], 1], [[[-11, 14], [-5.5, 14], [-5.5, 42], [-11, 42]], 0], [[[-2, 14], [3, 14], [3, 42], [-2, 42]], 0]]) { const L = PG(L0), th = big ? .62 : .4; extr(L, .19, th, '#c9bc9d'); /* çim terası: alçak istinat kenarı */
          { const G = ins(L, .3), tri = THREE.ShapeUtils.triangulateShape(G.map(p => new THREE.Vector2(p[0], p[1])), []), o = GP.length / 3, cc = alan(G)[0] > 0; for (const p of G) { const j = .86 + hash(p[0] * 7 | 0, p[1] * 7 | 0) * .1; GP.push(p[0], hl(p[0], p[1]) + th + .1, p[1]); GC.push(.6 * j, .74 * j, .5 * j); GU.push(p[0] / 5, p[1] / 5); } for (const t of tri) cc ? GI.push(o + t[0], o + t[2], o + t[1]) : GI.push(o + t[0], o + t[1], o + t[2]); }
          /* çiçek halıları: kenar boyunca dolu kırmızı kuşak + beyaz kuşak; büyük teraslarda ortada kıvrımlı kırmızı halka ve beyaz göbek */
          const yb = th + .16; if (big) { strip(ins(L, .7), ins(L, 2.3), yb, KR); strip(ins(L, 2.3), ins(L, 3.1), yb, BY); dots(ins(L, 1.1), KR, yb); dots(ins(L, 1.8), KR, yb); dots(ins(L, 2.7), BY, yb);
            let mx = 0, mz = 0; for (const p of L) { mx += p[0]; mz += p[1]; } mx /= L.length; mz /= L.length; const ring = (r, w) => { const R = []; for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2, rr = r * (1 + .16 * Math.sin(a * 4)) + w; R.push([mx + Math.cos(a) * rr, mz + Math.sin(a) * rr * .8]); } return R; };
            strip(ring(2.6, 0), ring(2.6, 1.3), yb + .01, KR); strip(ring(0, .05), ring(1.5, 0), yb + .01, BY); dots(ring(2.6, .65), KR, yb); dots(ring(.9, 0), BY, yb); }
          else { strip(ins(L, .5), ins(L, 1.3), yb, KR); strip(ins(L, 1.3), ins(L, 1.8), yb, BY); dots(ins(L, .9), KR, yb); }
          rail(ins(L, -.12), th + .5); }
        { const T1 = y0 + 1.2, ST = '#d3c7a8', ST2 = '#bfb293'; MQ0.push([BX(11, 1.5, 12), ST, sx, y0 + .45, sz], [BX(11.3, .12, 12.3), ST2, sx, T1 - .02, sz]);
          for (let i = 0; i < 5; i++) { const hi = 1 - i * .2; MQ0.push([BX(9, hi + .3, .42), i % 2 ? ST : ST2, sx, y0 - .3 + (hi + .3) / 2, sz + nd * (6.21 + i * .42)], [BX(5, hi + .3, .42), i % 2 ? ST : ST2, sx, y0 - .3 + (hi + .3) / 2, sz - nd * (6.21 + i * .42)]); }
          for (const e of [-1, 1]) { MQ0.push([BX(.7, 1.9, 2.5), ST2, sx + e * 4.85, y0 + .65, sz + nd * 7.2], [BX(.9, .14, 2.7), ST, sx + e * 4.85, y0 + 1.66, sz + nd * 7.2], [SP(.34), ST, sx + e * 4.85, y0 + 2.0, sz + nd * 8.1]); for (const f of [-1, 1]) MQ0.push([BX(.5, .7, .5), ST2, sx + e * 5.1, T1 + .35, sz + f * 5.6], [SP(.3), ST, sx + e * 5.1, T1 + .92, sz + f * 5.6]); }
          MQ0.push([BX(6, .35, 4), ST2, sx, T1 + .17, sz], [BX(5.3, .35, 3.4), ST, sx, T1 + .52, sz], [BX(4.5, 4.4, 2.7), '#d9d4c6', sx, T1 + 2.9, sz], [BX(4.7, .22, 2.9), ST2, sx, T1 + 1.3, sz], [BX(5.1, .3, 3.2), ST, sx, T1 + 5.2, sz], [BX(4.7, .2, 2.9), ST2, sx, T1 + 5.45, sz], [BX(2.6, 1.7, .08), '#4b4234', sx, T1 + 3, sz + 1.38], [BX(2.6, 1.7, .08), '#4b4234', sx, T1 + 3, sz - 1.38]);
          for (const e of horse(0, '#3e4638')) { const q = e.slice(); q[0] = q[0].clone().scale(1.55, 1.55, 1.55); q[2] = q[2] * 1.55 + sx; q[3] = q[3] * 1.55 + T1 + 5.5; q[4] = q[4] * 1.55 + sz; MQ0.push(q); } /* at + binici 1,55 kat: kaideyle orantılı */
          if (!window.__bayrak) { const c = document.createElement('canvas'); c.width = 192; c.height = 128; const g2 = c.getContext('2d'); g2.fillStyle = '#e30a17'; g2.fillRect(0, 0, 192, 128); g2.fillStyle = '#fff'; g2.beginPath(); g2.arc(64, 64, 32, 0, 7); g2.fill(); g2.fillStyle = '#e30a17'; g2.beginPath(); g2.arc(72, 64, 25.6, 0, 7); g2.fill(); g2.fillStyle = '#fff'; g2.beginPath(); for (let i = 0; i < 5; i++) { const a = Math.PI + i * 4 * Math.PI / 5; g2.lineTo(101 + Math.cos(a) * 16, 64 + Math.sin(a) * 16); } g2.closePath(); g2.fill(); window.__bayrak = new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }); }
          for (const [fx, fz] of [[-10.5, -10], [10.5, -10.5]]) { const p = H(fx, fz), py = hl(p[0], p[1]); MQ0.push([CY(.07, .11, 14, 10), '#c5c9ce', p[0], py + 7, p[1]], [CY(.3, .36, .5, 10), ST2, p[0], py + .4, p[1]], [SP(.13), '#d8c27a', p[0], py + 14.1, p[1]]); const fl = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), window.__bayrak); fl.position.set(p[0] + 1.58, py + 12.8, p[1]); grp.add(fl); }
          if (QA.dbg) console.log('ZEB HEYKEL', key, 'platform kotu', (T1).toFixed(1), 'zemin', y0.toFixed(1), 'kx', kx.toFixed(3), 'kz', kz.toFixed(3)); } }
      { /* V-12 Veled-i Saray Camii çevresi: yollara (kaldırım arkasına) ve tabliye altına kadar toprak/bahçe avlu; dış kenarda alçak taş duvar, güneyde kapı */
        const gx = MX(29.05863) - ax, gz = MZ(40.18812) - az; if (gx > 60 && gz > 60 && gx < W14 - 60 && gz < W14 - 60 && QA.noavlu != '1') { const RR = 42, bx0 = gx - 52, bz0 = gz - 52, w = 148, h = 148;
          fg.fillStyle = '#000'; fg.fillRect(0, 0, 160, 160); fg.strokeStyle = fg.fillStyle = '#f00'; fg.lineCap = fg.lineJoin = 'round';
          for (const R of RW) { if (R[2] > bx0 + 104 || R[3] < bx0 || R[4] > bz0 + 104 || R[5] < bz0) continue; fg.lineWidth = (R[6] ? Math.max(2, R[1] - 1.6) : R[1] + .6) / FS; pathOf(fg, R[0], 1 / FS, bx0, bz0); fg.stroke(); }
          fg.lineWidth = 1; for (const b of T.b || []) { if ((b[0] & 15) == 5) continue; const q = decode(b, 1, ox, oy).map(p => [p[0] - ax, p[1] - az]); if (q.length < 3 || Math.hypot(q[0][0] - gx, q[0][1] - gz) > 90) continue; pathOf(fg, q, 1 / FS, bx0, bz0); fg.closePath(); fg.fill(); fg.stroke(); }
          for (const b of GEN) if (b.pts && Math.hypot(b.pts[0][0] - gx, b.pts[0][1] - gz) < 90) { pathOf(fg, b.pts, 1 / FS, bx0, bz0); fg.closePath(); fg.fill(); }
          fg.lineWidth = 8; fg.beginPath(); fg.arc((gx - bx0) / FS, (gz - bz0) / FS, RR / FS + 4, 0, 7); fg.stroke();
          const d = fg.getImageData(0, 0, w, h).data, S = new Int8Array(w * h).fill(-1), q = [], s1 = Math.floor((gz - bz0) / FS) * w + Math.floor((gx - bx0) / FS);
          if (d[s1 * 4] <= 128) { S[s1] = 1; q.push(s1); for (let qi = 0; qi < q.length; qi++) { const c = q[qi], x = c % w, y = (c / w) | 0; if (x < 1 || y < 1 || x > w - 2 || y > h - 2) continue; for (const e of [c + 1, c - 1, c + w, c - w]) if (S[e] < 0 && d[e * 4] <= 128) { S[e] = 1; q.push(e); } }
            const nz2 = (x, z) => { const u = x / 6, v = z / 6, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, a = hash(i, j + 71), b = hash(i + 1, j + 71), c2 = hash(i, j + 72), e = hash(i + 1, j + 72); return (a * (1 - fu) + b * fu) * (1 - fv) + (c2 * (1 - fu) + e * fu) * fv; };
            for (const c of q) { const x = bx0 + (c % w) * FS, z = bz0 + ((c / w) | 0) * FS, o = GP.length / 3, gr = nz2(x + ax, z + az) > .56; for (const [u, v] of [[0, 0], [FS, 0], [FS, FS], [0, FS]]) { const px = x + u, pz = z + v, j = .86 + hash(px * 3 | 0, pz * 3 | 0) * .18; GP.push(px, hl(px, pz) + .05, pz); GC.push((gr ? .58 : .78) * j, (gr ? .72 : .64) * j, (gr ? .46 : .45) * j); GU.push(px / 5, pz / 5); } GI.push(o, o + 2, o + 1, o, o + 3, o + 2); }
            const LP = trace(S, w, h, 1).map(L => chaikin(dp(L.map(p => [bx0 + p[0] * FS, bz0 + p[1] * FS]), .8))).filter(P => P.length > 3).sort((a, b) => Math.abs(alan(b)[0]) - Math.abs(alan(a)[0]));
            if (LP.length) { const P = LP[0]; let gi = 0, gb = 9; P.forEach((p, i) => { const df = Math.abs(Math.atan2(p[1] - gz, p[0] - gx) - 1.31); if (df < gb) { gb = df; gi = i; } }); let nwl = 0;
              for (let i = 0; i < P.length; i++) { const a2 = P[i], b2 = P[(i + 1) % P.length], L = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]), mx = (a2[0] + b2[0]) / 2, mz = (a2[1] + b2[1]) / 2; if (L < .2 || Math.hypot(mx - gx, mz - gz) > RR + 1.2 || Math.hypot(mx - P[gi][0], mz - P[gi][1]) < 2.2) continue; const ry = Math.atan2(-(b2[1] - a2[1]), b2[0] - a2[0]), ya = hl(a2[0], a2[1]), yb = hl(b2[0], b2[1]), rz = Math.atan2(yb - ya, L); MQ0.push([BX(L + .06, .8, .32), '#928e83', mx, (ya + yb) / 2 + .4, mz, 0, rz, ry], [BX(L + .1, .09, .42), '#a6a297', mx, (ya + yb) / 2 + .84, mz, 0, rz, ry]); nwl++; }
              for (const sd of [-1, 1]) { const g0 = P[(gi + sd * 2 + P.length) % P.length]; MQ0.push([BX(.45, 1.5, .45), '#9b978c', g0[0], hl(g0[0], g0[1]) + .75, g0[1]]); }
              if (QA.dbg) console.log('ZEB AVLU', key, 'hücre', q.length, 'alan m²', (q.length * FS * FS) | 0, 'duvar parçası', nwl, 'kapı', iMZ(P[gi][1] + az).toFixed(5) + ',' + iMX(P[gi][0] + ax).toFixed(5)); } } } }
      if (AI.length) { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(AP, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(AN, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(AC, 3)); ge.setIndex(AI); grp.add(new THREE.Mesh(ge, propMat)); }
      if (GI.length) { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(GP, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(GC, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(GU, 2)); ge.setIndex(GI); ge.computeVertexNormals(); const gm = new THREE.Mesh(ge, grassMat); gm.receiveShadow = true; grp.add(gm); }
      if (QA.dbg) console.log('ZEB ADA', key, 'ada', na, 'aday', CAND.length, 'ms', (performance.now() - tA0) | 0, 'kaba', (tA1 - tA0) | 0, 'tara', (tA2 - tA1) | 0, 'üçgen', (AI.length + GI.length) / 3, JSON.stringify(ADL.sort((p, q) => q[0] - p[0]).slice(0, 5))); }
    tile.gen = GEN.length; for (let k = 0; k < GEN.length; k++) { bldFn(GEN[k], TB0 + k); if ((k & 15) == 15 && btOver()) { yield; curAx = ax; curAz = az; } } }
  if (QA.dbg) console.log('ZEB BINA-YOL', key, 'dolgu atılan: ray', BY.gen[0], 'yol', BY.gen[1], 'dolgu toplam', tile.gen || 0, '| OSM yola değen (kırpma öncesi)', BY.osm, '/', BY.osmN, '| R1 kırpılan', R1.kirp, 'atılan', R1.at); if (QA.dbg) { BY.cwL.sort((a, b) => b[0] - a[0]); console.log('ZEB TASIT', key, 'taşıt yoluna giren OSM bina', BY.cw, '/', BY.osmN, '| kayan nokta', KAY.n, 'ort m', (KAY.top / (KAY.n || 1)).toFixed(1), '| daraltılan yol', DAR.n, 'kaldırım', DAR.sw, 'genişlik', DAR.w, 'paylaşımlı', DAR.pay, 'tabanda', DAR.taban, '| en kötü', JSON.stringify(BY.cwL.slice(0, 6))); }
  btFrac = .78;
  // binası olmayan saat kuleleri (yalnızca nokta): taş gövde, dört kadran, külah
  for (const q of CLK) if (!q[2]) { const gy = hl(q[0], q[1]), hh = 18, e = 1.8, r = 1.2, fy = gy + hh - 2;
    MQ.push([BX(e * 2, hh, e * 2), '#e3dccb', q[0], gy + hh / 2, q[1]], [CO(e * 2, 3.5, 4), '#6d7a83', q[0], gy + hh + 1.75, q[1], 0, 0, Math.PI / 4]);
    for (const [dx, dz, ry] of [[1, 0, 0], [-1, 0, Math.PI], [0, 1, -Math.PI / 2], [0, -1, Math.PI / 2]]) MQ.push([CY(r, r, .12, 24), '#f4f0e4', q[0] + dx * (e + .06), fy, q[1] + dz * (e + .06), 0, Math.PI / 2, ry], [BX(.07, r * .8, .07), '#1d1f22', q[0] + dx * (e + .15), fy + r * .38, q[1] + dz * (e + .15), 0, 0, ry]); }
  // peronlar: rayın yanında 76 cm yüksek beton, kenarda sarı güvenlik şeridi; kapalı peronda sundurma
  for (const [k, ps] of LNS) if ((k == 14 || k == 15) && ps.length >= 2) { const L = [], R = []; // çizgi olarak çizilmiş peron → 4,2 m genişlikte şerit
    for (let i = 0; i < ps.length; i++) { const p0 = ps[Math.max(0, i - 1)], p1 = ps[Math.min(ps.length - 1, i + 1)], dx = p1[0] - p0[0], dz = p1[1] - p0[1], l = Math.hypot(dx, dz) || 1; L.push([ps[i][0] - dz / l * 2.1, ps[i][1] + dx / l * 2.1]); R.push([ps[i][0] + dz / l * 2.1, ps[i][1] - dx / l * 2.1]); }
    PLAT.push([L.concat(R.reverse()), k == 15, ps]); }
  for (const [pp, cov, ctr] of PLAT) { if (PLAT.length > 200) break; if (btOver()) { yield; curAx = ax; curAz = az; } const ar2 = ringArea(pp), sg = ar2 > 0 ? 1 : -1, yt = q => hl(q[0], q[1]) + .76;
    const conc = new THREE.Color('#bab6ad'), side = new THREE.Color('#8b877f'), yel = new THREE.Color('#e8c22c');
    flatPoly(pp, [], yt, conc, true);
    for (let i = 0; i < pp.length; i++) { const a = pp[i], c = pp[(i + 1) % pp.length], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz); if (l < .05) continue;
      quad2(a, c, hl(a[0], a[1]) - .2, yt(a), hl(c[0], c[1]) - .2, yt(c), side);
      const nx = -dz / l * sg * .4, nz = dx / l * sg * .4, a2 = [a[0] + nx, a[1] + nz], c2 = [c[0] + nx, c[1] + nz];
      triUp(a, c, c2, yt(a) + .01, yt(c) + .01, yt(c) + .01, yel, true); triUp(a, c2, a2, yt(a) + .01, yt(c) + .01, yt(a) + .01, yel, true); }
    if (cov) { const cl = ctr || (() => { let best = 0, th = 0; for (let i = 0; i < pp.length; i++) { const p = pp[i], q = pp[(i + 1) % pp.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > best) { best = l; th = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
        const ux = Math.cos(th), uz = Math.sin(th); let u0 = 1e9, u1 = -1e9, vs = 0; for (const p of pp) { const u = p[0] * ux + p[1] * uz; u0 = Math.min(u0, u); u1 = Math.max(u1, u); vs += -p[0] * uz + p[1] * ux; } const v = vs / pp.length;
        return [[u0 * ux - v * uz, u0 * uz + v * ux], [u1 * ux - v * uz, u1 * uz + v * ux]]; })();
      const roofY = q => hl(q[0], q[1]) + .76 + 3.6, rc1 = new THREE.Color('#a3aaae'), rc2 = new THREE.Color('#7f878c');
      flatPoly(pp, [], q => roofY(q) + .2, rc1, true); flatPoly(pp, [], roofY, rc2, false);
      let acc = 0; for (let i = 1; i < cl.length; i++) { const a = cl[i - 1], c = cl[i], l = Math.hypot(c[0] - a[0], c[1] - a[1]); for (let t = (9 - acc % 9) % 9; t < l; t += 9) { const x = a[0] + (c[0] - a[0]) * t / l, z = a[1] + (c[1] - a[1]) * t / l, gy = hl(x, z) + .76; MQ.push([BX(.26, 3.6, .26), '#6f777c', x, gy + 1.8, z]); } acc += l; } } }
  // teleferik ve telesiyej: direkler, sarkan iki halat, kabinler
  { const cp = []; for (const [k, ps] of LNS) { if ((k != 16 && k != 17) || ps.length < 2) continue; const off = k == 16 ? 20 : 9, lat = k == 16 ? 3 : 1.4;
    const Y = ps.map(q => hl(q[0], q[1]) + off); let along = 0;
    for (let i = 1; i < ps.length; i++) { const a = ps[i - 1], c = ps[i], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz); if (L < 1) continue; const n = Math.max(2, Math.ceil(L / 25)), nx = -dz / L, nz = dx / L, sag = Math.min(25, L * .025);
      const pt = f => { const x = a[0] + dx * f, z = a[1] + dz * f; return [x, Math.max(Y[i - 1] + (Y[i] - Y[i - 1]) * f - 4 * sag * f * (1 - f), hl(x, z) + 6), z]; };
      for (const sd of [-1, 1]) for (let j = 0; j < n; j++) { const p = pt(j / n), q = pt((j + 1) / n); cp.push(p[0] + nx * lat * sd, p[1], p[2] + nz * lat * sd, q[0] + nx * lat * sd, q[1], q[2] + nz * lat * sd); }
      const ry = -Math.atan2(dz, dx), gy = hl(a[0], a[1]); MQ.push([BX(k == 16 ? 1.4 : .6, off, k == 16 ? 1.4 : .6), '#868c91', a[0], gy + off / 2, a[1]], [BX(.7, .5, lat * 2 + 1.2), '#6e7479', a[0], Y[i - 1] + .25, a[1], 0, 0, ry]);
      const gap = k == 16 ? 380 : 24; for (let t = (gap - along % gap) % gap; t < L; t += gap) { const p = pt(t / L); for (const sd of k == 16 ? [-1, 1] : [1]) { const x = p[0] + nx * lat * sd, z = p[2] + nz * lat * sd;
        if (k == 16) MQ.push([BX(.12, 2.6, .12), '#4a4f54', x, p[1] - 1.3, z], [BX(2.6, 2.2, 2.1), sd > 0 ? '#c23b2b' : '#e1e4e6', x, p[1] - 3.6, z, 0, 0, ry], [BX(2.4, .8, 2.15), '#22313c', x, p[1] - 3.3, z, 0, 0, ry]);
        else MQ.push([BX(.06, 1.8, .06), '#4a4f54', x, p[1] - .9, z], [BX(.6, .1, 1.3), '#2f3438', x, p[1] - 1.85, z, 0, 0, ry]); } }
      along += L; } }
    if (cp.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); grp.add(new THREE.LineSegments(g, cableMat)); } }
  for (const o of QP) { if (btOver()) { yield; curAx = ax; curAz = az; } const [mh, hh, rs, rh, ci, rci] = o.q.slice(0, 6).map((v, i) => i == 2 || i >= 4 ? v : v / 10), pts = o.pts;
    let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length]; area += a[0] * c[1] - c[0] * a[1]; } const ccw = area > 0; area = Math.abs(area / 2);
    const req = Math.sqrt(area / Math.PI), base = Math.min(...pts.map(p => hl(p[0], p[1]))), rel = o.rel || rs == 1 || rs == 2 || rs == 5;
    if (rs == 3 && req < 3.6 && hh > 18 && hh / req > 7) { const LM = REL.find(e => Math.hypot(e.x - (o.cx + ax), e.z - (o.cz + az)) < 120), lv = LM && LM.se ? Math.min(3, Math.max(...LM.se)) : hh > 60 ? 3 : hh > 35 ? 2 : 1; minarets.push([o.cx, o.cz, hh / (34 + 9 * lv), lv]); continue; }
    const roofH = rs == 1 || rs == 2 || rs == 5 ? (rh || Math.min(req, hh - mh)) : rs == 3 ? (rh || Math.min(hh - mh, req * 3.2)) : rs == 4 ? (rh || 2.5) : 0, top = base + hh - roofH, bot = ((rs == 1 || rs == 2 || rs == 5) && mh == 0) ? Math.max(base, top - Math.max(1, req * 0.6)) : base + mh;
    let col = new THREE.Color(rel ? '#ffffff' : '#e9e2d2'); if (ci >= 0) try { col = new THREE.Color(T.n[ci]); } catch (e) {}
    if (top - bot > 0.3) { const G = rel ? W[4] : W[3]; let per = 0;
      for (let i = 0; i < pts.length; i++) { let a = pts[i], c = pts[(i + 1) % pts.length]; if (ccw) [a, c] = [c, a]; const l = Math.hypot(c[0] - a[0], c[1] - a[1]), u0 = per / 7, u1 = u0 + l / 7; wall(G, a, c, bot, top, u0, u1, 0, rel ? Math.max(.4, (top - bot) / 7) : 0.001, col); per += l; } }
    let rcol = new THREE.Color(rs ? '#7f8b94' : '#bdb6a6'); if (rci >= 0) try { rcol = new THREE.Color(T.n[rci]); } catch (e) {}
    if (rs == 1 || rs == 2 || rs == 5) { cupolas.push([o.cx, top, o.cz, req, roofH, rcol]); if (req > 1.2) cones.push([o.cx, top + roofH, o.cz, .07, Math.min(2.5, req * .3) + .4, new THREE.Color('#d4a83a')]); }
    else if (rs == 3) cones.push([o.cx, top, o.cz, Math.max(.4, req * 1.02), roofH, rcol]);
    else try { for (const t of THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), [])) for (const k of (ccw ? [t[0], t[2], t[1]] : [t[0], t[1], t[2]])) { rp.push(pts[k][0], top, pts[k][1]); rc.push(rcol.r, rcol.g, rcol.b); } } catch (e) {}
  }
  if (btOver()) { yield; curAx = ax; curAz = az; }
  for (const [list, geo] of [[cupolas, domeGeo], [cones, coneGeo]]) if (list.length) { const im = new THREE.InstancedMesh(geo, domeMatI, list.length), m4 = new THREE.Matrix4(); list.forEach((d, i) => { m4.makeScale(d[3], d[4], d[3]); m4.setPosition(d[0], d[1], d[2]); im.setMatrixAt(i, m4); im.setColorAt(i, d[5]); }); grp.add(im); }
  const TXH = {p: [], u: [], c: []};
  for (const m of HT) { const polys = []; handMosque(m, ax, az, MQ, minarets, polys, TXH); for (const pl of polys) { const wp = pl.map(p => [p[0] + ax, p[1] + az]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of wp) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } tile.blds.push(wp); gadd(bldGrid, x0, z0, x1, z1, wp, tile.keysB); } }
  if (TXH.p.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(TXH.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(TXH.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(TXH.c, 3)); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, ashlarMat)); }
  if (btOver()) { yield; curAx = ax; curAz = az; }
  if (BALC.length) { const CH = new Map(); BALC.forEach((q, i) => { const k = Math.floor(q[0] / 128) + ',' + Math.floor(q[2] / 128) + ',' + (q[5] || 0); let c = CH.get(k); if (!c) CH.set(k, c = [[], [], 0, 0, q[5] || 0]); c[0].push(q); c[1].push(BALCC[i]); c[2] += q[0]; c[3] += q[2]; }); // 300 m'lik parçalar: yalnız kameraya yakın olanlar çizilir
    for (const c of CH.values()) { const im = instance(grp, c[4] ? BALCG2 : BALCG, c[0], c[1], 1), b = {x: c[2] / c[0].length, z: c[3] / c[0].length, r: 0}; for (const q of c[0]) b.r = Math.max(b.r, Math.hypot(q[0] - b.x, q[2] - b.z)); chunkReg(grp, im, b, 3, 1, 130); const lo = instance(grp, c[4] ? BALCL2 : BALCL, c[0], c[1], 1); lo.userData.sh = 1; chunkReg(grp, lo, b, 3, 2, 130); im.userData.sh = 1; im.userData.bc = [c[2] / c[0].length, c[3] / c[0].length]; im.userData.q = c[0].map(q => [q[0] + ax, q[1], q[2] + az, c[4], q[3]]); im.visible = false; BCH.push(im); } }
  for (const [a, c, y0, y1, cw, l, uv] of PHQ) { const rp_ = Math.max(1, Math.round(l / (cw.gm * (y1 - y0) / cw.ym))), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a[0], y0, a[1], c[0], y0, c[1], c[0], y1, c[1], a[0], y0, a[1], c[0], y1, c[1], a[0], y1, a[1]], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv ? [uv[0], uv[2], uv[1], uv[2], uv[1], uv[3], uv[0], uv[2], uv[1], uv[3], uv[0], uv[3]] : [0, 0, rp_, 0, rp_, 1, 0, 0, rp_, 1, 0, 1], 2)); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, cepheMat(cw.f))); }
  W.forEach((G, i) => { if (!G.p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3)); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, wallMats[i])); });
  if (btOver()) { yield; curAx = ax; curAz = az; }
  if (rp.length) { const B = new Map(); for (let i = 0; i < rp.length; i += 9) { const k = (rp[i] >> 8) + '_' + (rp[i + 2] >> 8); let b = B.get(k); if (!b) B.set(k, b = {p: [], c: [], x: 0, z: 0, r: 0}); for (let j = 0; j < 9; j++) { b.p.push(rp[i + j]); b.c.push(rc[i + j]); } b.x += rp[i]; b.z += rp[i + 2]; } // v143 F6: çatı/ayrıntı ağı da hücrelere bölünür
    for (const b of B.values()) { const n = b.p.length / 9; b.x /= n; b.z /= n; for (let i = 0; i < b.p.length; i += 9) b.r = Math.max(b.r, Math.hypot(b.p[i] - b.x, b.p[i + 2] - b.z)); b.r += 40; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, roofMat); grp.add(m); chunkReg(grp, m, b, 2); if (btOver()) { yield; curAx = ax; curAz = az; } } }
  if (btOver()) { yield; curAx = ax; curAz = az; } btFrac = .84;
  // ---- sokak donatıları
  const L = {}; const add = (k, x, z, r, sc, y) => { (L[k] = L[k] || []).push([x, (y || 0) + surf(x, z), z, r || 0, sc || 1]); };
  for (const d of deckL) (L.lamp = L.lamp || []).push([d[0] + (d[4] - d[0]) * .12, d[3], d[1] + (d[5] - d[1]) * .12, Math.atan2(d[4] - d[0], d[5] - d[1]) - Math.PI / 2, 1]); // tabliye üstü aydınlatma
  { const gx = MX(29.05863) - ax, gz = MZ(40.18812) - az; if (HTin(gx, gz)) { const gy = hl(gx, gz), R = 13; MQ.push([CY(R, R, .5, 28), '#6f8a45', gx, gy - .1, gz], [CY(R * .55, R * .55, .52, 20), '#8a7352', gx + 2, gy - .1, gz - 1]); // R2: Veled-i Saray Camii bahçesi: toprak ve çim, alçak avlu duvarı, kapı
      for (let k = 0; k < 24; k++) { if (k == 5) continue; const a = k / 24 * Math.PI * 2, wl = 2 * Math.PI * R / 24 + .1; MQ.push([BX(wl, .9, .3), '#cfc8b8', gx + Math.cos(a) * R, gy + .45, gz + Math.sin(a) * R, 0, 0, Math.PI / 2 - a]); }
      for (const k of [4.6, 5.4]) { const a = k / 24 * Math.PI * 2 + Math.PI / 24; MQ.push([BX(.4, 1.5, .4), '#b9b2a2', gx + Math.cos(a) * R, gy + .75, gz + Math.sin(a) * R]); } } }
  { /* V-11 viyadük altı zemin: yükseltilmiş tabliyenin izdüşümünde kaplama yerine toprak/çim; hemzemin yol ve kaldırımın geçtiği hücreler boş bırakılır */
    const SP = [], SC = [], SU = [], SI = [];
    (T.r || []).forEach((r, ri) => { const tr = tile.roads[ri]; if (!tr || !tr.ys || !(r.vy || r.vyn)) return; const ps = tr.pts, hwd = tr.w / 2 + 1.4, NL = 5;
      for (let i = 0; i < ps.length - 1; i++) { const a = [ps[i][0] - ax, ps[i][1] - az], b = [ps[i + 1][0] - ax, ps[i + 1][1] - az], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .2) continue; if (!(tr.ys[i] - hl(a[0], a[1]) >= 2.2) || !(tr.ys[i + 1] - hl(b[0], b[1]) >= 2.2)) continue; const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
        for (let c = 0; c < NL; c++) { const o0 = -hwd + 2 * hwd * c / NL, o1 = -hwd + 2 * hwd * (c + 1) / NL, om = (o0 + o1) / 2, mx = (a[0] + b[0]) / 2 + nx * om, mz = (a[1] + b[1]) / 2 + nz * om; if (roadIn(mx, mz)) continue;
          const V = [[a[0] + nx * o0, a[1] + nz * o0], [a[0] + nx * o1, a[1] + nz * o1], [b[0] + nx * o1, b[1] + nz * o1], [b[0] + nx * o0, b[1] + nz * o0]], o = SP.length / 3, ed = Math.abs(om) > hwd * .55; for (const v of V) { const j = .85 + hash(v[0] * 3 | 0, v[1] * 3 | 0) * .2; SP.push(v[0], hl(v[0], v[1]) + .06, v[1]); SC.push((ed ? .6 : .68) * j, (ed ? .68 : .58) * j, (ed ? .46 : .42) * j); SU.push(v[0] / 5, v[1] / 5); } SI.push(o, o + 2, o + 1, o, o + 3, o + 2, o, o + 1, o + 2, o, o + 2, o + 3); } } });
    if (SI.length) { const ge = new THREE.BufferGeometry(), nn = new Float32Array(SP.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; ge.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); ge.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(SC, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(SU, 2)); ge.setIndex(SI);
      if (!window.__dkSoil) { window.__dkSoil = grassMat.clone(); window.__dkSoil.polygonOffsetFactor = -1; window.__dkSoil.polygonOffsetUnits = -2; } const m = new THREE.Mesh(ge, window.__dkSoil); m.receiveShadow = true; grp.add(m); }
    if (QA.dbg && SI.length) console.log('ZEB TABLIYE-ZEMIN', key, 'hücre', SI.length / 12); }
  // yol parçaları ızgarası (yerel koordinat, 40 m): 'en yakın yol' sorguları her seferinde karodaki bütün yolları taramasın. Sonuç tam taramayla aynıdır (eşitlikte tarama sırası korunur).
  const RSG = new Map(), RC = 40, RSL = []; { let ord = 0; for (const rd of tile.roads) { const p = rd.pts; for (let i = 1; i < p.length; i++) { const a0 = p[i - 1][0] - ax, a1 = p[i - 1][1] - az, b0 = p[i][0] - ax, b1 = p[i][1] - az, sg = [rd, a0, a1, b0, b1, ord++, i]; RSL.push(sg);
    for (let gx = Math.floor(Math.min(a0, b0) / RC); gx <= Math.floor(Math.max(a0, b0) / RC); gx++) for (let gz = Math.floor(Math.min(a1, b1) / RC); gz <= Math.floor(Math.max(a1, b1) / RC); gz++) { const k = gx * 100003 + gz; let l = RSG.get(k); if (!l) RSG.set(k, l = []); l.push(sg); } } } }
  const nearRoad = (x, z) => { const cx = Math.floor(x / RC), cz = Math.floor(z / RC);
    for (const R of [1, 3, 0]) { let best = null, bd = 1e9, bo = 1e9;
      const see = sg => { const dx = sg[3] - sg[1], dz = sg[4] - sg[2], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - sg[1]) * dx + (z - sg[2]) * dz) / l2)), d = Math.hypot(sg[1] + dx * t - x, sg[2] + dz * t - z); if (d < bd || (d == bd && sg[5] < bo)) { bd = d; bo = sg[5]; best = [Math.atan2(dx, dz), d, sg[0], sg[1] + dx * t, sg[2] + dz * t]; } };
      if (!R) { for (const sg of RSL) see(sg); return best; } // uzakta yol yok: tam tarama
      for (let gx = cx - R; gx <= cx + R; gx++) for (let gz = cz - R; gz <= cz + R; gz++) { const l = RSG.get(gx * 100003 + gz); if (l) for (const sg of l) see(sg); }
      if (best && bd <= R * RC) return best; } };
  // donatının oturacağı yüzey: yükseltilmiş yolun (köprü, rampa) kenarındaysa yol yüksekliği, yarmanın içindeyse yol; değilse arazi
  const PSG = new Map(); for (const sg of RSL) if (sg[0].ys) for (let gx = Math.floor(Math.min(sg[1], sg[3]) / RC); gx <= Math.floor(Math.max(sg[1], sg[3]) / RC); gx++) for (let gz = Math.floor(Math.min(sg[2], sg[4]) / RC); gz <= Math.floor(Math.max(sg[2], sg[4]) / RC); gz++) { const k = gx * 100003 + gz; let l = PSG.get(k); if (!l) PSG.set(k, l = []); l.push(sg); }
  function surf(x, z) { const g = hl(x, z); if (!PSG.size) return g; const cx = Math.floor(x / RC), cz = Math.floor(z / RC); let bd = 1e9, by = g;
    for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gz = cz - 1; gz <= cz + 1; gz++) { const l = PSG.get(gx * 100003 + gz); if (l) for (const sg of l) { const dx = sg[3] - sg[1], dz = sg[4] - sg[2], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - sg[1]) * dx + (z - sg[2]) * dz) / l2)), d = Math.hypot(sg[1] + dx * t - x, sg[2] + dz * t - z) - sg[0].w / 2;
      if (d >= bd) continue; const ys = sg[0].ys, y = ys[sg[6] - 1] + (ys[sg[6]] - ys[sg[6] - 1]) * t; if (d < (y < g ? 0 : 1.6)) { bd = d; by = y; } } }
    return by; }
  const ang = (x, z) => { const n = nearRoad(x, z); return n ? n[0] : 0; };
  const toEdge = (x, z, ex) => { // yol üstündeki noktayı (OSM'de kavşak düğümü) en yakın kaldırım kenarına taşı
    const n = nearRoad(x, z); if (!n || n[1] > n[2].w / 2 + 0.3) return [x, z, n ? n[0] : 0];
    const a = n[0], dx = Math.sin(a), dz = Math.cos(a); let sx = dz, sz = -dx; const lx = x - n[3], lz = z - n[4]; if (n[1] > 0.2 && lx * sx + lz * sz < 0) { sx = -sx; sz = -sz; }
    let px = n[3] + sx * (n[2].w / 2 + ex), pz = n[4] + sz * (n[2].w / 2 + ex);
    for (let it = 0; it < 4; it++) { let hit = null, ho = 1e9; const cx = Math.floor(px / RC), cz = Math.floor(pz / RC); // başka bir yolun üstüne düştüyse (ızgaradan; tarama sırasındaki ilk yol)
      for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gz = cz - 1; gz <= cz + 1; gz++) { const l = RSG.get(gx * 100003 + gz); if (l) for (const sg of l) { if (sg[0] == n[2] || sg[5] >= ho) continue; const ddx = sg[3] - sg[1], ddz = sg[4] - sg[2], l2 = ddx * ddx + ddz * ddz || 1, t = Math.max(0, Math.min(1, ((px - sg[1]) * ddx + (pz - sg[2]) * ddz) / l2)), fx = sg[1] + ddx * t, fz = sg[2] + ddz * t; if (Math.hypot(fx - px, fz - pz) < sg[0].w / 2 + 0.8) { hit = [sg[0], fx, fz]; ho = sg[5]; } } }
      if (!hit) break; const sgn = ((px - hit[1]) * dx + (pz - hit[2]) * dz) >= 0 ? 1 : -1; px += dx * sgn * (hit[0].w / 2 + 1.5); pz += dz * sgn * (hit[0].w / 2 + 1.5); }
    return [px, pz, a];
  };
  if (btOver()) { yield; curAx = ax; curAz = az; }
  for (const k of KERB) { const rot = Math.atan2(-k[3], k[2]); if (k[4] == 0) add('lamp', k[0], k[1], rot); else if (k[4] == 2) add('bin', k[0], k[1]); else if (k[4] == 3) add('bench', k[0], k[1], rot - Math.PI / 2); else if (k[4] == 4) add('planter', k[0], k[1], rot);
    else if (k[4] == 1) { const y = surf(k[0], k[1]); MQ.push([BX(1.5, .05, 1.5), '#3a3d40', k[0], y + .03, k[1], 0, 0, rot], [BX(.9, .06, .9), '#5a4632', k[0], y + .035, k[1], 0, 0, rot]); } } // ağaç dibi ızgarası
  for (const q of PTS[21] || []) { const e = toEdge(q[0], q[1], 0.6); add('lamp', e[0], e[1], e[2] + Math.PI / 2); }
  const sigL = []; for (const q of PTS[22] || []) { const e = toEdge(q[0], q[1], 1.0); add('signal', e[0], e[1], e[2]); sigL.push([e[0], surf(e[0], e[1]), e[1], e[2], q[0] + ax, q[1] + az]); }
  if (sigL.length) { // kavşak kümeleri (35 m) ve yanan lamba katmanı
    tile.sig = sigL; tile.junc = []; for (const s of sigL) { let j = tile.junc.find(j => Math.hypot(j.x - s[4], j.z - s[5]) < 35); if (!j) { j = {x: s[4], z: s[5], off: hash(Math.round(s[4] / 7), Math.round(s[5] / 7)) * SIG_C, in: false}; tile.junc.push(j); gadd(juncGrid, j.x, j.z, j.x, j.z, j, tile.keysJ); } s.push(j); }
    tile.sigM = SIG_COL.map(c => { const im = new THREE.InstancedMesh(glowGeo, c, sigL.length); im.frustumCulled = false; const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < sigL.length; i++) im.setMatrixAt(i, z); grp.add(im); return im; }); }
  for (const q of PTS[41] || []) { const e = toEdge(q[0], q[1], 1.2); add('atm', e[0], e[1], e[2] + Math.PI / 2); }
  for (const q of PTS[23] || []) add('bollard', q[0], q[1]);
  for (const w of cemW) add('cemwall', w[0], w[1], w[2]);
  for (const g of graves) add(g[2] < .75 ? 'grave' : 'grave2', g[0], g[1], g[2] * 0.4 - 0.2);
  const busL = [], mL = [];
  for (const q of PTS[24] || []) { const e = toEdge(q[0], q[1], 1.6); add('bus', e[0], e[1], e[2] + Math.PI); busL.push([e[0], e[1], e[2] + Math.PI]);
    if (hash(Math.round(e[0]), Math.round(e[1])) < .6) { let bd = 1e9, bq = null; for (let ri = 0; ri < roadsPts.length; ri++) { const rp_ = roadsPts[ri], rd = tile.roads[ri]; if (!rd || rd.ys || rd.cls > 7 || rd.w < 6) continue; for (let i = 0; i < rp_.length - 1; i++) { const a = rp_[i], b = rp_[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((e[0] - a[0]) * dx + (e[1] - a[1]) * dz) / L2)), cx = a[0] + dx * t, cz = a[1] + dz * t, d = Math.hypot(e[0] - cx, e[1] - cz); if (d < bd) { bd = d; bq = [cx, cz, dx, dz, rd.w]; } } }
      if (bq && bd < 14 && bd > 2) { const L = Math.hypot(bq[2], bq[3]) || 1, sx = (e[0] - bq[0]) / bd, sz = (e[1] - bq[1]) / bd, o0 = Math.max(1.5, bq[4] / 2 - 1.55); let o = o0, hx = bq[2] / L, hz = bq[3] / L; if (-hz * sx + hx * sz < 0) { hx = -hx; hz = -hz; } // durak sağda kalacak yönde
        if (TRL.length) { while (o > -bq[4] / 2 && trD(bq[0] + sx * o, bq[1] + sz * o) < 3.4) o -= .5; if (o != o0 && QA.dbg) console.log('ZEB TRAMYOL durak otobüsü', key, iMZ(e[1] + az).toFixed(5) + ',' + iMX(e[0] + ax).toFixed(5), 'kaydırma', (o0 - o).toFixed(1), o > .4 - bq[4] / 2 ? 'şeride alındı' : 'atıldı'); } /* V-18: durakta bekleyen otobüs tramvay şeridine konmaz: taşıt şeridine kaydırılır, yer yoksa konmaz */
        if (o > .4 - bq[4] / 2) (tile.parkS = tile.parkS || []).push([bq[0] + sx * o + ax, bq[1] + sz * o + az, Math.atan2(hx, -hz), .5, 'otobus']); } } /* G6: durakta bekleyen otobüs */ if (QA && (window.__bus = window.__bus || []).length < 6) window.__bus.push([iMZ(e[1] + az).toFixed(5), iMX(e[0] + ax).toFixed(5), Math.round((e[2] + Math.PI) * 57.3)]); }
  for (const q of PTS[43] || []) { const e = toEdge(q[0], q[1], 3), r = e[2] + Math.PI / 2; add('mentry', e[0], e[1], r); mL.push([e[0], e[1], r]); }
  { const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), eu = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    const put = (list, mat, sx, sy, off, yw = 0) => { if (!list.length) return; const im = new THREE.InstancedMesh(signGeo, mat, list.length); list.forEach((b, i) => { eu.set(0, b[2], 0); qq.setFromEuler(eu); const o = new THREE.Vector3(off[0], off[1], off[2]).applyQuaternion(qq); eu.set(0, b[2] + yw, 0); qq.setFromEuler(eu); v.set(b[0] + o.x, hl(b[0], b[1]) + o.y, b[1] + o.z); sc.set(sx, sy, 1); m4.compose(v, qq, sc); im.setMatrixAt(i, m4); }); grp.add(im); };
    put(busL, durakMat, 3.2, 0.5, [0, 2.95, 0.76]); put(busL, durakMat, 3.2, 0.5, [0, 2.95, 0.76], Math.PI); put(busL, camDMat, 3.6, 1.9, [0, 1.35, -.7]); put(busL, camDMat, 1.4, 1.9, [-1.8, 1.35, 0], Math.PI / 2); put(busL, hatMat, .68, 1.24, [1.4, 1.5, .73]); put(mL, metroMat, 0.62, 0.62, [1.5, 3.5, 2.17]); }
  for (const m of T.m || []) if (m[0] == 44) { const q = decode(m, 2, ox, oy)[0]; if (!q) continue; const e = toEdge(q[0] - ax, q[1] - az, 2.5); add('totem', e[0], e[1], e[2] + Math.PI / 2);
    const pl = new THREE.Mesh(signGeo, stationMat(T.n[m[1]])); pl.scale.set(2.7, 0.75, 1); pl.position.set(e[0], hl(e[0], e[1]) + 3.5, e[1]); pl.rotation.y = e[2] + Math.PI / 2; pl.translateZ(0.08); grp.add(pl); }
  for (const q of PTS[26] || []) { const e = toEdge(q[0], q[1], 0.7); add('stop', e[0], e[1], e[2]); }
  for (const q of PTS[32] || []) { const e = toEdge(q[0], q[1], 0.7); add('sign', e[0], e[1], e[2]); }
  for (const q of PTS[27] || []) add('board', q[0], q[1], ang(q[0], q[1]) + Math.PI / 2);
  const ROT = q => ang(q[0], q[1]) + Math.PI / 2;
  const special = (lat, lon) => { const x = MX(lon) - ax, z = MZ(lat) - az; return [x, z]; };
  const TAKSIM = special(41.03695, 28.98515);
  const MNM = {28: 'monument', 34: 'bust', 35: 'obelisk', 36: 'horse', 37: 'plaque', 38: 'memorial'}, MH = {28: 1.3, 34: .9, 35: 1.5, 36: 1.8, 37: 0, 38: 2};
  const MW = {28: [3.2, 0], 34: [.75, 0], 35: [2, 0], 36: [4.2, 0], 38: [6, -0.4]};
  if (btOver()) { yield; curAx = ax; curAz = az; }
  for (const c in MNM) for (const q of PTS[c] || []) { if (Math.hypot(q[0] - TAKSIM[0], q[1] - TAKSIM[1]) < 40) continue; add(MNM[c], q[0], q[1], ROT(q)); }
  for (const m of T.m || []) { const c = m[0], q = decode(m, 2, ox, oy)[0]; if (!q || !MNM[c]) continue; const x = q[0] - ax, z = q[1] - az, r = ROT([x, z]);
    if (key == '9514_6191' && QA.noheykel != '1' && Math.hypot(x - (MX(29.06688) - ax), z - (MZ(40.18259) - az)) < 45) continue; /* Heykel meydanı elle kuruldu (V-13) */
    if (Math.hypot(x - TAKSIM[0], z - TAKSIM[1]) < 40) continue; add(MNM[c], x, z, r);
    const nm = T.n[m[1]]; if (!nm || !MW[c]) continue; const d = MW[c][0] / 2 + 0.03 + MW[c][1], pl = new THREE.Mesh(plateGeo, getNameMat(nm));
    pl.position.set(x + Math.sin(r) * d, hl(x, z) + MH[c], z + Math.cos(r) * d); pl.rotation.y = r; pl.scale.setScalar(c == 34 ? 0.6 : 1.4); grp.add(pl); }
  { const [x, z] = TAKSIM, ts = TWOPI_RE / 16384; if (x >= 0 && z >= 0 && x < ts && z < ts) add('cumhuriyet', x, z, 0.2); }
  if (btOver()) { yield; curAx = ax; curAz = az; }
  for (const q of PTS[29] || []) if (!q.sad) add('fountain', q[0], q[1]);
  if (QA.dbg && QA.nokta) { const [la, lo, rr] = QA.nokta.split(',').map(Number), nx = MX(lo) - ax, nz = MZ(la) - az, R = rr > 1 ? rr : 8; // QA: noktanın çevresindeki donatı ve elle parça dökümü
    for (const k in L) for (const e of L[k]) if (Math.hypot(e[0] - nx, e[2] - nz) < R) console.log('ZEB ŞEY donatı', k, iMZ(e[2] + az).toFixed(5), iMX(e[0] + ax).toFixed(5));
    for (const e of MQ) if (Math.hypot(e[2] - nx, e[4] - nz) < R) { e[0].computeBoundingBox(); const b = e[0].boundingBox; console.log('ZEB ŞEY parça', e[1], iMZ(e[4] + az).toFixed(5), iMX(e[2] + ax).toFixed(5), 'y', (e[3] - hl(e[2], e[4])).toFixed(1), 'boyut', (b.max.x - b.min.x).toFixed(1), (b.max.y - b.min.y).toFixed(1), (b.max.z - b.min.z).toFixed(1)); } }
  for (const q of PTS[30] || []) add('bench', q[0], q[1], ang(q[0], q[1]));
  for (const q of PTS[31] || []) add('bin', q[0], q[1]);
  for (const q of PTS[33] || []) add('hydrant', q[0], q[1]);
  for (let i = minarets.length - 1; i >= 0; i--) { const m = minarets[i]; if (!m[4] && HX.some(e => Math.hypot(m[0] - e[0], m[1] - e[1]) < e[2] * 1.3)) minarets.splice(i, 1); }
  if (CEM.length) for (let i = minarets.length - 1; i >= 0; i--) if (cemNear(minarets[i][0] + ax, minarets[i][1] + az, 35)) minarets.splice(i, 1);
  for (const m of minarets) add(m[3] == 3 ? 'minaret3' : m[3] == 2 ? 'minaret2' : 'minaret', m[0], m[1], 0, m[2] || 1, -0.5);
  for (const m of minarets) tile.mosq.push([m[0] + ax, m[1] + az]); // ezan sesi kaynakları
  if (btOver()) { yield; curAx = ax; curAz = az; }
  if (MQW.length) for (const b of chunkBy(MQW, 2, 4)) { const g = protoUV(b.L, 3), c = g.attributes.color.array; for (let i = 0; i < c.length; i += 3) { c[i] *= 1.55; c[i + 1] *= 1.44; c[i + 2] *= 1.2; } const m = new THREE.Mesh(g, ashlarMat); grp.add(m); chunkReg(grp, m, b, 0); }
  if (SGN.p.length) { if (!window.__sgnMat) window.__sgnMat = new THREE.MeshLambertMaterial({side: THREE.DoubleSide, map: ctex(1024, 512, (g, w, h) => { const N = ['KUMAŞÇI', 'HAVLUCU', 'ÇEYİZ EVİ', 'TUHAFİYE', 'İPEKÇİ', 'BAHARATÇI', 'KUYUMCU', 'BAKIRCI', 'TERZİ', 'MANİFATURA', 'PERDECİ', 'YORGANCI', 'AKTAR', 'SAATÇİ', 'ÇANTACI', 'ŞEKERCİ'], C = [['#f1ead6', '#5a1418'], ['#1f3d5c', '#f4f0e0'], ['#5a1418', '#f1e3b0'], ['#2d4a34', '#f4f0e0'], ['#e0b23a', '#2a2420'], ['#f4f4ee', '#1f3d5c'], ['#3a2a20', '#e8c96a'], ['#7a1f2a', '#ffffff']]; g.textAlign = 'center'; g.textBaseline = 'middle'; N.forEach((n, i) => { const x = (i % 4) * 256, y = (i >> 2) * 128, c = C[i % 8]; g.fillStyle = c[0]; g.fillRect(x, y, 256, 128); g.strokeStyle = c[1]; g.lineWidth = 4; g.strokeRect(x + 8, y + 8, 240, 112); g.fillStyle = c[1]; g.font = 'bold ' + (n.length > 8 ? 36 : 46) + 'px sans-serif'; g.fillText(n, x + 128, y + 66); }); })}); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(SGN.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(SGN.u, 2)); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, window.__sgnMat)); }
  if (MQG.length) for (const b of chunkBy(MQG, 2, 4)) { const g = protoUV(b.L, 3), c = g.attributes.color.array; for (let i = 0; i < c.length; i += 3) { c[i] *= 1.3; c[i + 1] *= 1.33; c[i + 2] *= 1.4; } const m = new THREE.Mesh(g, ashlarMat); grp.add(m); chunkReg(grp, m, b, 0); }
  if (MQS.length) for (const b of chunkBy(MQS, 2, 4)) { const m = new THREE.Mesh(protoUV(b.L, 3), ashlarMat); grp.add(m); chunkReg(grp, m, b, 0); if (btOver()) { yield; curAx = ax; curAz = az; } }
  if (MQ.length) for (const b of chunkBy(MQ, 2, 4)) { const m = new THREE.Mesh(proto(b.L), propMat); grp.add(m); chunkReg(grp, m, b, 0); if (btOver()) { yield; curAx = ax; curAz = az; } }
  if (btOver()) { yield; curAx = ax; curAz = az; }
  for (const m of T.m || []) if ((m[0] == 45 || m[0] == 46) && T.n[m[1]]) { const q = decode(m, 2, ox, oy)[0]; if (!q) continue; const e = toEdge(q[0] - ax, q[1] - az, 1.5);
    add('msign', e[0], e[1], e[2] + Math.PI / 2); for (const sd of [1, -1]) { const pl = new THREE.Mesh(signGeo, relSign(T.n[m[1]], m[0])); pl.scale.set(3.5, .82, 1); pl.position.set(e[0], hl(e[0], e[1]) + 2.6, e[1]); pl.rotation.y = e[2] + Math.PI / 2 + (sd < 0 ? Math.PI : 0); pl.translateZ(.07); grp.add(pl); } }
  if (btOver()) { yield; curAx = ax; curAz = az; }
  const cemDone = new Set();
  for (const m of T.m || []) if ((m[0] == 12 || m[0] == 47) && T.n[m[1]]) { const q = decode(m, 2, ox, oy)[0]; if (!q) continue; const e = toEdge(q[0] - ax, q[1] - az, 1.5), nm0 = T.n[m[1]];
    const cm = m[0] == 47 || /cem\s*-?\s*ev/i.test(nm0) ? (cemNear(q[0], q[1], 60) || {n: nm0}) : cemNear(q[0], q[1], 30); if (cm) cemDone.add(cm); else tile.mosq.push([q[0], q[1]]);
    const nm = cm ? (/cem\s*-?\s*ev/i.test(nm0) ? nm0 : /cem\s*-?\s*ev/i.test(cm.n || '') ? cm.n : nm0 + ' Cemevi') : /cami|mescid/i.test(nm0) ? nm0 : nm0 + ' Camii';
    add('msign', e[0], e[1], e[2] + Math.PI / 2); for (const sd of [0.07, -0.07]) { const pl = new THREE.Mesh(signGeo, cm ? cemSign(nm) : mosqueSign(nm)); pl.scale.set(3.5, .82, 1); pl.position.set(e[0], hl(e[0], e[1]) + 2.6, e[1]); pl.rotation.y = e[2] + Math.PI / 2 + (sd < 0 ? Math.PI : 0); pl.translateZ(.07); grp.add(pl); } }
  // OSM'de cami etiketi taşımayan cemevleri için de tabela
  for (const c of CEMT.get(key) || []) { if (cemDone.has(c)) continue; const e = toEdge(c.x - ax, c.z - az, 1.5), nm = /cem\s*-?\s*ev/i.test(c.n || '') ? c.n : (c.n ? c.n + ' Cemevi' : 'Cemevi');
    add('msign', e[0], e[1], e[2] + Math.PI / 2); for (const sd of [0.07, -0.07]) { const pl = new THREE.Mesh(signGeo, cemSign(nm)); pl.scale.set(3.5, .82, 1); pl.position.set(e[0], hl(e[0], e[1]) + 2.6, e[1]); pl.rotation.y = e[2] + Math.PI / 2 + (sd < 0 ? Math.PI : 0); pl.translateZ(.07); grp.add(pl); } }
  // yaya geçitleri: yola dik beyaz şeritler
  const zebra = {p: [], u: [], i: []};
  if (btOver()) { yield; curAx = ax; curAz = az; }
  for (const q of PTS[25] || []) { const n = nearRoad(q[0], q[1]); if (!n || n[1] > 8) continue; const a = n[0], w = n[2].w, ux = Math.sin(a), uz = Math.cos(a), vx = uz, vz = -ux;
    for (let k = -w / 2 + 0.4; k < w / 2 - 0.3; k += 1) { const cx = q[0] + vx * k, cz = q[1] + vz * k, y = 0.25 + surf(cx, cz), o = zebra.p.length / 3;
      for (const [s1, s2] of [[-1.5, 0], [1.5, 0], [1.5, 0.5], [-1.5, 0.5]]) zebra.p.push(cx + ux * s1 + vx * s2, y, cz + uz * s1 + vz * s2);
      zebra.u.push(0, 0, 0, 0, 0, 0, 0, 0); zebra.i.push(o, o + 2, o + 1, o, o + 3, o + 2); } }
  if (urban) { // üretilmiş yaya geçidi + dur çizgisi: kaldırımlı sokakların kavşak ağızlarında (OSM'de geçit yoksa). Kavşak = iki yolun geometrik kesişimi
    let nz = 0; const have = (PTS[25] || []).slice(), GC = 26, SG = new Map(), ok = ri => T.r[ri][0] <= 9 && !roadsH[ri] && !(T.r[ri][4] & 3) && tile.roads[ri];
    roadsPts.forEach((pts, ri) => { if (!pts || !ok(ri)) return; for (let i = 1; i < pts.length; i++) { const kx = Math.floor((pts[i][0] + pts[i - 1][0]) / 2 / GC), kz = Math.floor((pts[i][1] + pts[i - 1][1]) / 2 / GC), key = kx * 4096 + kz; let a = SG.get(key); if (!a) SG.set(key, a = []); a.push(ri, i); } });
    const quad = (cx, cz, ux, uz, vx, vz, a0, a1, b0, b1) => { const y = 0.31 + surf(cx, cz), o = zebra.p.length / 3; for (const [s1, s2] of [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]) zebra.p.push(cx + ux * s1 + vx * s2, y, cz + uz * s1 + vz * s2); zebra.u.push(0, 0, 0, 0, 0, 0, 0, 0); zebra.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    for (let ri = 0; ri < roadsPts.length && nz < 1600; ri++) { const r = T.r[ri], cls = r[0], pts = roadsPts[ri]; if (cls < 3 || cls > 7 || !pts || pts.length < 2 || !ok(ri)) continue; const w = tile.roads[ri].w, cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const L = cum[cum.length - 1]; if (L < 24) continue;
      const hits = [];
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], sl = cum[i] - cum[i - 1]; if (sl < .01) continue; const kx = Math.floor((a[0] + b[0]) / 2 / GC), kz = Math.floor((a[1] + b[1]) / 2 / GC);
        for (let gx = kx - 1; gx <= kx + 1; gx++) for (let gz = kz - 1; gz <= kz + 1; gz++) { const lst = SG.get(gx * 4096 + gz); if (!lst) continue;
          for (let n = 0; n < lst.length; n += 2) { const rj = lst[n]; if (rj == ri) continue; const q = roadsPts[rj], c = q[lst[n + 1] - 1], d = q[lst[n + 1]], ex = d[0] - c[0], ez = d[1] - c[1], el = Math.hypot(ex, ez); if (el < .01) continue;
            const den = dx * ez - dz * ex; if (Math.abs(den) < .45 * sl * el) continue; // koşut / devam eden yol kavşak değildir
            const t = ((c[0] - a[0]) * ez - (c[1] - a[1]) * ex) / den, u = ((c[0] - a[0]) * dz - (c[1] - a[1]) * dx) / den, et = 1.2 / sl, eu = 1.2 / el;
            if (t < -et || t > 1 + et || u < -eu || u > 1 + eu) continue; hits.push([cum[i - 1] + Math.max(0, Math.min(1, t)) * sl, tile.roads[rj].w]); } } }
      if (!hits.length) continue; hits.sort((p1, p2) => p1[0] - p2[0]); const J = []; for (const h of hits) { const l = J[J.length - 1]; if (l && h[0] - l[0] < 7) l[1] = Math.max(l[1], h[1]); else J.push(h.slice()); }
      for (const [sj, wo] of J) for (const sgn of [-1, 1]) { const d0 = wo / 2 + 4.2, s0 = sj + sgn * d0; if (s0 < 2 || s0 > L - 2 || J.some(o => o[0] != sj && Math.abs(o[0] - s0) < o[1] / 2 + 5)) continue;
        let i = 1; while (i < pts.length - 1 && cum[i] < s0) i++; const sl = cum[i] - cum[i - 1] || 1, t = (s0 - cum[i - 1]) / sl, zx = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, zz = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t, ux = sgn * (pts[i][0] - pts[i - 1][0]) / sl, uz = sgn * (pts[i][1] - pts[i - 1][1]) / sl, vx = uz, vz = -ux;
        if (have.some(h => Math.hypot(h[0] - zx, h[1] - zz) < 6)) continue; have.push([zx, zz]); nz++;
        for (let k = -w / 2 + 0.4; k < w / 2 - 0.3; k += 1) quad(zx + vx * k, zz + vz * k, ux, uz, vx, vz, -1.5, 1.5, 0, 0.5);
        if (s0 + sgn * 3 > 1 && s0 + sgn * 3 < L - 1) quad(zx + ux * 2.6, zz + uz * 2.6, ux, uz, vx, vz, 0, .4, -w / 2 + .3, w / 2 - .3); } } }
  if (QA.dbg) { const c = {}; roadsPts.forEach((pts, ri) => { const k = T.r[ri][0]; c[k] = (c[k] || 0) + 1; }); console.log('ZEB', JSON.stringify(c), zebra.p.length / 12); }
  if (zebra.p.length) addMesh(grp, zebra, zebraMat);
  // raylar (tren/metro/hafif raylı/tramvay) ve havalimanı pist/taksi yolları
  if (btOver()) { yield; curAx = ax; curAz = az; } btFrac = .9;
  { const RG = {track: {p: [], u: [], i: []}, tram: {p: [], u: [], i: []}, tramR: {p: [], u: [], i: []}, runway: {p: [], u: [], i: []}, taxi: {p: [], u: [], i: []}}; const poles = [];
    tile.rails = [];
    const LZ = T.lz || null, RLH = []; let li = -1; ST.wall = {p: [], u: [], i: []}; ST.deck = {p: [], u: [], i: []}; ST.fill = {p: [], u: [], i: []};
    LNS.forEach(([k0, ps0], i) => { const zl = LZ && LZ[i], k = k0 > 20 ? k0 - 20 : k0; if (!zl || k < 7 || k > 10) return; const ps = densify(ps0, 10); let d = 0;
      const bh = RLH[i] = ps.map((q, j) => { if (j) d += Math.hypot(q[0] - ps[j - 1][0], q[1] - ps[j - 1][1]); return (zl[0] & 1 ? 0 : hl(q[0], q[1])) + prof(zl, d); }); pgAdd(1e6 + i, ps, bh, (k == 10 ? 3 : 4.2) / 2 + 0.9); });
    for (const [k0, ps0] of LNS) { li++; if (k0 < 7 || (k0 >= 14 && k0 <= 17)) continue; const br = k0 > 20, k = br ? k0 - 20 : k0; const ps = densify(ps0, 10);
      const zl = LZ && LZ[li], [m, w, y] = k == 11 ? ['runway', 45, 0.14] : k == 12 ? ['taxi', 18, 0.13] : k == 10 ? (depOK ? ['tramR', 3.4, 0.215] : ['tram', 3, 0.215]) : ['track', 4.2, 0.12];
      let bh = RLH[li]; if (bh && k == 10 && depOK) { /* V-6: viyadükte ray yok (2026 sokak görüntüsü); tramvay bu kesimde baştan sona hemzemin — OSM köprü etiketi yoldan kopya */ bh = bh.map((h, i) => { const lo = iMX(ps[i][0] + ax), la = iMZ(ps[i][1] + az); return la < 40.18775 || la > 40.18895 || lo < 29.0568 || lo > 29.0601 ? h : hl(ps[i][0], ps[i][1]); }); }
      if (bh) structure([0, 0, 0, 0, 0], ps, w + 1.2, bh, zl, 1e6 + li);
      tile.rails.push([k, ps.map(p => [p[0] + ax, p[1] + az]), bh]); if (k == 13) continue; // yer altı metro: yalnızca haritada
      if (!bh && br) { const e0 = hl(ps[0][0], ps[0][1]), e1 = hl(ps[ps.length - 1][0], ps[ps.length - 1][1]); let L = 0; const cum = ps.map((q, i) => i ? (L += Math.hypot(q[0] - ps[i - 1][0], q[1] - ps[i - 1][1])) : 0); bh = cum.map(c => e0 + (e1 - e0) * (L ? c / L : 0) + y); }
      if (m == 'tramR' && QA.dbg) { const la = ps.map(p => iMZ(p[1] + az)), lo = ps.map(p => iMX(p[0] + ax)); if (Math.max(...lo) > 29.0568 && Math.min(...lo) < 29.0601 && Math.max(...la) > 40.18775 && Math.min(...la) < 40.18895) console.log('ZEB TRAM', li, 'bh', !!bh, 'br', br, 'n', ps.length, ps.map((p, i) => iMX(p[0] + ax) > 29.0568 && iMX(p[0] + ax) < 29.0601 ? iMX(p[0] + ax).toFixed(4).slice(4) + ':' + ((bh ? bh[i] : 0) - hl(p[0], p[1])).toFixed(1) : '').filter(Boolean).join(' ').slice(0, 600)); }
      if (m == 'tramR') { /* V-5b: kırmızı şerit yalnız tramvay sokakta giderken; yol dışında balastlı ray yatağı */
        const on = ps.map(p => { for (let ri = 0; ri < roadsPts.length; ri++) { const q = roadsPts[ri], r0 = T.r[ri]; if (!q || r0[0] > 8) continue; const hw2 = roadW(r0) / 2 + .8; for (let i = 1; i < q.length; i++) { const a = q[i - 1], c = q[i]; if (Math.min(a[0], c[0]) > p[0] + 20 || Math.max(a[0], c[0]) < p[0] - 20) continue; const dx = c[0] - a[0], dz = c[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t) < hw2) return 1; } } return 0; });
        { const KAT = []; /* V-6: katener — ~30 m'de bir ince çelik direk + konsol, üstte taşıyıcı ve temas teli */ const inRd = (x, z) => { for (let ri = 0; ri < roadsPts.length; ri++) { const q = roadsPts[ri], r0 = T.r[ri]; if (!q || r0[0] > 8) continue; const hw2 = roadW(r0) / 2 - .2; for (let i = 1; i < q.length; i++) { const a = q[i - 1], c = q[i]; if (Math.min(a[0], c[0]) > x + 20 || Math.max(a[0], c[0]) < x - 20) continue; const dx = c[0] - a[0], dz = c[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < hw2) return 1; } } return 0; };
          let acc = 15; for (let i = 1; i < ps.length; i++) { const a = ps[i - 1], b = ps[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .3) continue; const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, ya = bh ? bh[i - 1] : hl(a[0], a[1]) + y, yb = bh ? bh[i] : hl(b[0], b[1]) + y, ry = Math.atan2(-dz, dx), pit = Math.atan2(yb - ya, L), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, my = (ya + yb) / 2;
            KAT.push([BX(L + .05, .035, .035), '#2a2d30', mx, my + 5.5, mz, 0, pit, ry], [BX(L + .05, .03, .03), '#2a2d30', mx, my + 6.35, mz, 0, pit, ry]);
            acc += L; if (acc < 30) continue; for (const sd of [1, -1]) { const px = b[0] - dz * sd * 2.35, pz = b[1] + dx * sd * 2.35; if (inRd(px, pz)) continue; acc = 0; const py = Math.min(yb, hl(px, pz) + .2);
              KAT.push([CY(.07, .1, yb + 7 - py, 8), '#3a3f44', px, (py + yb + 7) / 2, pz, 0, 0, 0], [BX(.07, .07, 2.9), '#3a3f44', b[0] - dz * sd * 1.0, yb + 6.6, b[1] + dx * sd * 1.0, 0, 0, ry], [BX(.04, .9, .04), '#3a3f44', b[0], yb + 6.0, b[1], 0, 0, 0], [CY(.13, .16, .3, 8), '#55595d', px, py + .15, pz, 0, 0, 0]); break; } }  if (KAT.length) grp.add(new THREE.Mesh(proto(KAT), propMat)); }
        for (let i = 0; i < ps.length - 1;) { let j = i + 1; while (j < ps.length - 1 && on[j] == on[i]) j++; const run = ps.slice(i, j + 1); const bs = bh ? bh.slice(i, j + 1) : null; if (on[i]) ribbon(RG.tramR, run, w, y, w * 2, bs); else ribbon(RG.track, run, 3, 0.12, 6, bs); i = j; } }
      else ribbon(RG[m], ps, w, y, w * (m == 'runway' || m == 'taxi' ? 1.6 : 2), bh);
      if (k >= 7 && k <= 10) { let acc = 0; for (let i = 1; i < ps.length; i++) { const a = ps[i - 1], b = ps[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); acc += l; if (acc > 45) { acc = 0; const r = Math.atan2(dx, dz) + Math.PI / 2; poles.push([b[0] - dz / l * 2.6, (bh ? bh[i] : hl(b[0], b[1])), b[1] + dx / l * 2.6, r + Math.PI / 2, 1]); } } }
    }
    for (const m in RG) addMesh(grp, RG[m], CM(railMats[m])); addMesh(grp, ST.wall, wallCMat); addMesh(grp, ST.deck, bridgeMat); addMesh(grp, ST.fill, fillMat); instance(grp, PROTO.catpole, poles.slice(0, 600));
  }
  // çizgisel engeller
  const jcol = [];
  if (btOver()) { yield; curAx = ax; curAz = az; }
  for (const [k, ps] of LNS) { if (k == 5 || k > 6) continue; const nm = {1: 'jersey', 2: 'rail', 3: 'wall', 4: 'fence', 6: 'hedge'}[k], step = k == 2 ? 4 : 2;
    for (let i = 1; i < ps.length; i++) { const a = ps[i - 1], b = ps[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / step)), r = Math.atan2(-dz, dx);
      for (let t = 0; t < n && (L[nm] || []).length < 1500; t++) { const f = (t + 0.5) / n; add(nm, a[0] + dx * f, a[1] + dz * f, r, 1); if (k == 1) jcol.push(((L[nm].length) & 1) ? '#ffffff' : '#d42a2a'); } } }
  // turuncu plastik ayırıcılar ve sokak tabelaları
  let plates = 0; const plSeen = new Set();
  for (const rd of tile.roads) { if (btOver()) { yield; curAx = ax; curAz = az; }
    const p = rd.pts.map(q => [q[0] - ax, q[1] - az]);
    if (urban && !rd.ow && rd.cls >= 3 && rd.cls <= 5 && rd.w >= 10.5) for (const q of densify(p, 3)) if ((L.delin || []).length < 700) add('delin', q[0], q[1]);
    if (rd.name && rd.cls >= 3 && rd.cls <= 8 && urban) for (const e of [0, p.length - 1]) {
      const q = p[e], kk = Math.round(q[0] * 2) + ',' + Math.round(q[1] * 2); if (!(nodeCount.get(kk) > 1) || plates > 30) continue;
      const o = p[e ? e - 1 : 1], dx = o[0] - q[0], dz = o[1] - q[1], l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, side = rd.w / 2 + 1.4;
      const x = q[0] + ux * (side + 1) + uz * side, z = q[1] + uz * (side + 1) - ux * side, sk = rd.name + Math.round(x / 15) + ',' + Math.round(z / 15); if (plSeen.has(sk)) continue; plSeen.add(sk);
      add('platepost', x, z); const m = new THREE.Mesh(plateGeo, getPlateMat(rd.name)); m.position.set(x, surf(x, z) + 2.65, z); m.rotation.y = Math.atan2(uz, ux) + Math.PI / 2; grp.add(m); plates++;
    }
  }
  // dükkan tabelaları (isim yok, sadece tür)
  let signs = 0;
  if (btOver()) { yield; curAx = ax; curAz = az; }
  for (const [sx, sz, c] of SHOPP) { if (signs > 60) break;
    let best = null, bd = 18;
    for (const B of BL) { if (sx < B.x0 - 18 || sx > B.x1 + 18 || sz < B.z0 - 18 || sz > B.z1 + 18) continue;
      for (let i = 0; i < B.pts.length; i++) { const a = B.pts[i], b = B.pts[(i + 1) % B.pts.length], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz; if (l2 < 4) continue;
        const t = Math.max(0.15, Math.min(0.85, ((sx - a[0]) * dx + (sz - a[1]) * dz) / l2)), px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(px - sx, pz - sz);
        if (d < bd) { bd = d; best = [px, pz, dx, dz, Math.sqrt(l2), B]; } } }
    const m = new THREE.Mesh(signGeo, getSignMat(c));
    if (best) { const [px, pz, dx, dz, l, B] = best; let nx = dz / l, nz = -dx / l; if ((px - B.cx) * nx + (pz - B.cz) * nz < 0) { nx = -nx; nz = -nz; }
      const w = Math.min(l * 0.9, 6.5); m.scale.set(w, Math.min(1.1, w / 4), 1); m.position.set(px + nx * 0.12, B.b1 + 3.05, pz + nz * 0.12); m.rotation.y = Math.atan2(nx, nz); }
    else { m.scale.set(4, 0.8, 1); m.position.set(sx, hl(sx, sz) + 4.2, sz); m.rotation.y = ang(sx, sz) + Math.PI / 2; add('platepost', sx, sz, 0, 1.5); }
    grp.add(m); signs++; }
  // sokak hayvanları (temsili)
  if (btOver()) { yield; curAx = ax; curAz = az; } btFrac = .95;
  if (urban) { const sw = tile.roads.filter(r => r.cls >= 3 && r.cls <= 8);
    for (let i = 0; i < Math.min(14, sw.length * 2); i++) { const rd = sw[Math.floor(hash(i, ox) * sw.length)], p = rd.pts, k = Math.min(p.length - 2, Math.floor(hash(oy, i) * (p.length - 1))), a = p[k], b = p[k + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, f = hash(i, i + 7), sd = (hash(i, 99) < 0.5 ? -1 : 1) * (rd.w / 2 + 1.2);
      const x = a[0] + dx * f - dz / l * sd - ax, z = a[1] + dz * f + dx / l * sd - az, kind = i % 3 == 0 ? 'dog' : i % 3 == 1 ? 'cat' : 'pigeon';
      if (kind == 'pigeon') for (let j = 0; j < 6; j++) add('pigeon', x + (hash(i, j) - 0.5) * 3, z + (hash(j, i) - 0.5) * 3, hash(j, j + i) * 6, 1, 0.12);
      else add(kind, x, z, hash(i, 3) * 6, 1, 0.12); } }
  if (btOver()) { yield; curAx = ax; curAz = az; }
  for (const k in L) { instance(grp, PROTO[k], L[k], k == 'jersey' ? jcol : k == 'cat' ? L[k].map((_, i) => ['#e0a060', '#ffffff', '#5a5a5a', '#d9a86c'][i % 4]).map(c => c) : null); if (btOver()) { yield; curAx = ax; curAz = az; } }
  if (bridgeP.length) { const lows = roadsPts.map((pts, k) => [pts, roadsH[k], tile.roads[k].w / 2 + 1.7, T.r[k]]).concat((tile.rails || []).map(q => [q[1].map(p => [p[0] - ax, p[1] - az]), q[2] || null, 3.6, null]));
    for (const L of lows) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of L[0]) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); } L[4] = [a - L[2], b + L[2], c - L[2], d + L[2]]; }
    const blk = b => { let hit = false;
      for (const [pts, hk, lim, own, q] of lows) { if (own === b[4] || b[0] < q[0] || b[0] > q[1] || b[1] < q[2] || b[1] > q[3]) continue;
        for (let j = 1; j < pts.length; j++) { const A = pts[j - 1], B = pts[j], dx = B[0] - A[0], dz = B[1] - A[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((b[0] - A[0]) * dx + (b[1] - A[1]) * dz) / l2));
          if (Math.hypot(A[0] + dx * t - b[0], A[1] + dz * t - b[1]) < lim && (hk ? hk[j - 1] + (hk[j] - hk[j - 1]) * t : b[2]) < b[3] - 3) { hit = true; break; } }
        if (hit) break; } return hit; };
    for (let i = bridgeP.length - 1; i >= 0; i--) { const b = bridgeP[i]; if (!b[4]) continue; if (!blk(b)) continue;
      let ok = false; if (b[5]) for (const k of [1, -1, 2, -2, 3, -3]) { const q = b[5][b[6] + k]; if (!q) continue; const c = [q[0], q[1], hl(q[0], q[1]), b[7][b[6] + k], b[4]]; if (!blk(c)) { bridgeP[i] = c; ok = true; break; } } // V-1: viyadükte ayak alttaki yolun kenarına kayar, tümden kalkmaz
      if (!ok) bridgeP.splice(i, 1); } }
  if (bridgeP.length) { const im = new THREE.InstancedMesh(pillarGeo, bridgeMat, bridgeP.length), m4 = new THREE.Matrix4(); bridgeP.forEach((b, i) => { const lo = Math.min(b[2], -2); m4.makeScale(1, b[3] - lo - 0.8, 1); m4.setPosition(b[0], lo, b[1]); im.setMatrixAt(i, m4); }); grp.add(im); }
  if (domes.length) { const im = new THREE.InstancedMesh(domeGeo, domeMat, domes.length), m4 = new THREE.Matrix4(); domes.forEach((d, i) => { m4.makeScale(d[3], d[3], d[3]); m4.setPosition(d[0], d[1] - 0.2, d[2]); im.setMatrixAt(i, m4); }); grp.add(im); }
  // sahneye parça parça ekle: ekran kartına yükleme (ve ilk kez görülen malzemelerin derlenmesi) tek kareye yığılmasın
  { btFrac = .97; const kids = grp.children.filter(c => c.visible); for (const c of kids) c.visible = false; grp.position.set(ax - OX, 0, az - OZ); S.add(grp); let wgt = 0;
    for (const c of kids) { c.visible = true; const pa = c.geometry && c.geometry.attributes.position; wgt += (pa ? pa.count : 0) + 1500; if (!spawnPending && wgt > 120000 * Math.max(1, frameMs / 33)) { wgt = 0; yield; } } } // yavaş karede daha büyük lokma
  btFrac = 1; grp.position.set(ax - OX, 0, az - OZ); tiles.set(key, tile); // konum sonda: kurulurken başlangıç noktası kaymış olabilir (rebase)
}
function pip(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) != (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
function ribbon(G, pts, w, y, vs, bh) {
  let d = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    let sc = 1; if (i > 0 && i < pts.length - 1) { const d1x = p[0] - a[0], d1z = p[1] - a[1], l1 = Math.hypot(d1x, d1z) || 1; const cos = (d1x / l1) * dx + (d1z / l1) * dz; sc = 1 / Math.max(0.5, Math.sqrt((1 + cos) / 2)); }
    if (i) d += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    const nx = -dz * w / 2 * sc, nz = dx * w / 2 * sc, o = G.p.length / 3;
    G.p.push(p[0] + nx, y + (bh ? bh[i] : hl(p[0] + nx, p[1] + nz)), p[1] + nz, p[0] - nx, y + (bh ? bh[i] : hl(p[0] - nx, p[1] - nz)), p[1] - nz); G.u.push(0, d / vs, 1, d / vs);
    if (i) G.i.push(o - 2, o, o - 1, o - 1, o, o + 1);
  }
}
function strip(G, pts, o0, o1, ya, yb, vs, ok) { // yolun ekseninden o0..o1 yanal uzaklıkta şerit
  let d = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (i) d += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    const x0 = p[0] - dz * o0, z0 = p[1] + dx * o0, x1 = p[0] - dz * o1, z1 = p[1] + dx * o1, o = G.p.length / 3;
    G.p.push(x0, ya + hl(x0, z0), z0, x1, yb + hl(x1, z1), z1); G.u.push(0, d / vs, 1, d / vs); // her kenar kendi zemin yüksekliğinde: enine eğimde kaldırım gömülmez
    if (i && (!ok || (ok[i] && ok[i - 1]))) { if (o1 >= o0) G.i.push(o - 2, o - 1, o, o - 1, o + 1, o); if (o1 <= o0) G.i.push(o - 2, o, o - 1, o - 1, o, o + 1); } // yüz yukarı baksın (ters sarım normali sıfırlayıp şeridi karartıyordu)
  }
}
function disc(G, p, r, y, h) { y += h == null ? hl(p[0], p[1]) : h; const o = G.p.length / 3; G.p.push(p[0], y, p[1]); G.u.push(0.5, 0.5); for (let k = 0; k <= 14; k++) { const a = k / 14 * Math.PI * 2; G.p.push(p[0] + Math.cos(a) * r, y, p[1] + Math.sin(a) * r); G.u.push(0.5, 0.5); if (k) G.i.push(o, o + k + 1, o + k); } }
function addMesh(grp, G, mat) { if (!G.p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2)); g.setIndex(G.i); g.computeVertexNormals(); grp.add(new THREE.Mesh(g, mat)); }
function disposeTile(t) { // karonun sahnedeki ve ızgaralardaki her şeyini sil (yarım kurulmuş karo için de çalışır)
  S.remove(t.grp);
  t.grp.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose && o.dispose(); });
  if (t.gmTex) { t.gmTex.dispose(); t.gmTex = null; if (t.gmMat) t.gmMat.dispose(); t.gmMat = null; }
  if (t.cutTex) { const c = cutMats.get(t.cutTex); if (c) for (const m of c.values()) m.dispose(); t.cutTex.dispose(); t.cutTex = null; } // arazi kesim maskesi ve ona bağlı malzeme kopyaları
  gremove(segGrid, t.keysS, new Set(t.segs)); if (t.junc) gremove(juncGrid, t.keysJ, new Set(t.junc)); gremove(bldGrid, t.keysB, new Set(t.blds));
}
function dropTile(key) { const t = tiles.get(key); if (!t) return; disposeTile(t); tiles.delete(key); }
let wantKeys = [];
function updateTiles() {
  const lon = iMX(P.x), lat = iMZ(P.z), [tx, ty] = tileOf(lon, lat, 14);
  const want = []; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) want.push([tx + dx, ty + dy]);
  { const fx = (P.x / TWOPI_RE + .5) * 16384 - .5, fy = (P.z / TWOPI_RE + .5) * 16384 - .5, d = a => a[0] == tx && a[1] == ty ? -1 : Math.hypot(a[0] - fx, a[1] - fy); want.sort((a, b) => d(a) - d(b)); } // oyuncunun karosu, sonra konumuna en yakın komşular
  wantKeys = want;
  for (const k of [...tiles.keys()]) { const [x, y] = k.split('_').map(Number); if (Math.abs(x - tx) > 2 || Math.abs(y - ty) > 2) dropTile(k); }
  if (BGEN) { const [x, y] = btKey.split('_').map(Number); if (Math.abs(x - tx) > 2 || Math.abs(y - ty) > 2) btAbort(); }
  for (const k of [...bundles.keys()]) { const [x, y] = k.split('_').map(Number); if (Math.abs(x - (tx >> 2)) > 3 || Math.abs(y - (ty >> 2)) > 3) { bundles.delete(k); hE = null; } }
  if (INDEX && !spawnPending) { // gidilen yöne doğru 4 karo (≈10 km) ilerisini ve çevreyi şimdiden indir (açılışta değil: önce oyuncunun karosu insin)
    const fx = Math.sin(P.h), fz = Math.cos(P.h), seen = new Set();
    const ask = (x, y) => { const k = (x >> 2) + '_' + (y >> 2); if (seen.has(k)) return; seen.add(k); if (bundles.has(k) || !(k in INDEX.t)) return; prefetch(INDEX.t[k]); };
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) ask(tx + dx, ty + dy);
    for (let d = 1; d <= 5; d++) for (let s = -1; s <= 1; s++) ask(Math.round(tx + fx * d * 2 + s * fz), Math.round(ty - fz * d * 2 + s * fx));
    // yakın çevrenin karoları hazırsa belleğe de aç
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) getBundle(((tx + dx) >> 2) + '_' + ((ty + dy) >> 2));
  }
}
let BGEN = null, btTile = null, btDeadline = 0, btFrac = 0, btKey = '', btSlice = 0, frameMs = 16; const btOver = () => performance.now() > btDeadline;
function btBudget(k, base) { // bu karede karo kurulumuna ayrılan süre (ms). Açılışta geniş. Sürerken: karo oyuncuya yakınsa daha geniş; kare süresiyle orantılı (yavaş cihazda kurulum sürünmesin)
  if (spawnPending) return Math.max(100, Math.min(900, base * 1.5)); const [x, y] = k.split('_').map(Number), n = 2 ** 14, w = TWOPI_RE / n, ax = ((x / n) - 0.5) * TWOPI_RE, az = ((y / n) - 0.5) * TWOPI_RE;
  const d = Math.hypot(Math.max(ax - P.x, 0, P.x - ax - w), Math.max(az - P.z, 0, P.z - az - w)); if (base > 120) return Math.min(900, base * 1.5); /* v143: kare zaten 8 fps altındaysa (çizim ağır) dilim uzaklığa bakmadan kare süresinin 1,5 katı: yükleme çizim hızına takılmasın */ return Math.min(450, d < 500 ? Math.max(26, base) : d < 1100 ? Math.max(13, base * .6) : Math.max(7, base * .4)); } // F5: kare zaten yavaşsa (yazılım işleyici, zayıf cihaz) kurulum dilimi kare süresi kadar büyür; yükleme süresi kare hızına bağlı kalmaz
function btRun(base) { const t0 = performance.now(); btDeadline = t0 + btBudget(btKey, base); const done = BGEN.next().done; btSlice += performance.now() - t0; if (QA.dbg) { const W = window.__tt = window.__tt || {}, e = W[btKey] = W[btKey] || [0, 0, t0]; e[0] += performance.now() - t0; e[1]++; if (done) e[2] = Math.round(performance.now() - e[2]); } if (done) { BGEN = null; btTile = null; } return done; }
function btAbort() { if (!BGEN) return; BGEN = null; if (btTile) disposeTile(btTile); btTile = null; } // yarım karoyu bırak (ışınlanma / çok uzaklaşma)
function buildStep() { // her karede bir dilim: karo kurulumu karelere bölünür (oyun takılmasın)
  const base = Math.min(900, Math.max(0, frameMs - btSlice)); btSlice = 0; // oyunun kendi kare süresi (önceki karedeki kurulum dilimi hariç)
  if (BGEN && !btRun(base)) return 1;
  let missing = 0;
  const first = spawnPending && wantKeys.length && !tiles.has(wantKeys[0][0] + '_' + wantKeys[0][1]); // açılış: yalnız oyuncunun karosu (bant genişliği ona kalsın)
  for (const [x, y] of first ? wantKeys.slice(0, 1) : wantKeys) {
    const k = x + '_' + y; if (tiles.has(k)) continue;
    const B = getBundle((x >> 2) + '_' + (y >> 2)); if (!B) { missing++; continue; }
    if (B[k]) { btKey = k; btFrac = 0; BGEN = buildTileG(k, B[k]); btRun(base); return missing + 1; } else { // verisi olmayan karo: çoğunlukla açık deniz
      const t = {grp: new THREE.Group(), segs: [], blds: [], keysS: [], keysB: [], keysJ: [], roads: []}, n = 2 ** 14, ax = ((x / n) - 0.5) * TWOPI_RE, az = ((y / n) - 0.5) * TWOPI_RE, w = TWOPI_RE / n;
      const empty = !Object.keys(B).length, hc = empty ? -5 : H(ax + w / 2, az + w / 2);
      if (hc < 0.5) { const g = new THREE.PlaneGeometry(w * 1.01, w * 1.01); g.rotateX(-Math.PI / 2); g.translate(w / 2, 0.02, w / 2); t.grp.add(new THREE.Mesh(g, seaMat)); t.grp.position.set(ax - OX, 0, az - OZ); S.add(t.grp); }
      tiles.set(k, t); }
  }
  return missing;
}
// ---------- çizgi film arabalar
const softShadow = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.8)'); gr.addColorStop(.6, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
function makeCarOld(color) {
  const g = new THREE.Group(), body = new THREE.MeshLambertMaterial({color}), dark = new THREE.MeshLambertMaterial({color: '#20262c'}), white = new THREE.MeshBasicMaterial({color: '#fffbe0'}), redl = new THREE.MeshBasicMaterial({color: '#ff3030'}), tire = new THREE.MeshLambertMaterial({color: '#151515'}), rim = new THREE.MeshLambertMaterial({color: '#e8e8e8'});
  const B = (w, h, d, m, x, y, z, r) => { const geo = new THREE.BoxGeometry(w, h, d); const b = new THREE.Mesh(geo, m); b.position.set(x, y, z); if (r) b.rotation.x = r; g.add(b); return b; };
  B(2.0, 0.7, 4.2, body, 0, 0.75, 0); B(1.75, 0.65, 2.1, body, 0, 1.4, 0.25); B(1.8, 0.5, 1.9, dark, 0, 1.38, 0.25); B(1.9, 0.12, 0.4, body, 0, 1.73, 0.25);
  B(0.42, 0.22, 0.06, white, -0.6, 0.85, -2.11); B(0.42, 0.22, 0.06, white, 0.6, 0.85, -2.11); B(0.45, 0.2, 0.06, redl, -0.62, 0.9, 2.11); B(0.45, 0.2, 0.06, redl, 0.62, 0.9, 2.11);
  B(2.06, 0.18, 4.3, dark, 0, 0.42, 0);
  const tg = new THREE.CylinderGeometry(0.48, 0.48, 0.42, 14); tg.rotateZ(Math.PI / 2); const rg = new THREE.CylinderGeometry(0.26, 0.26, 0.44, 10); rg.rotateZ(Math.PI / 2);
  for (const [x, z] of [[-0.95, -1.35], [0.95, -1.35], [-0.95, 1.35], [0.95, 1.35]]) { const t = new THREE.Mesh(tg, tire); t.position.set(x, 0.48, z); g.add(t); const r = new THREE.Mesh(rg, rim); r.position.set(x, 0.48, z); g.add(r); }
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.6), new THREE.MeshBasicMaterial({map: softShadow, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4})); sh.scale.set(1.25, 1.15, 1); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.22; g.add(sh);
  return g;
}
const CAR_W = [['kirlangic', 3], ['atmaca', 4], ['ceylan', 3], ['marti', 3], ['yaban', 3], ['turna', 2], ['dogu', 1], ['kamyonet', 2]];
function makeCar(color, type, o) { const g = Cars.make(type || 'atmaca', color, o || {}), t = Cars.TYPES[g.userData.type];
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(t.W + .6, t.L + .6), new THREE.MeshBasicMaterial({map: softShadow, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4})); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.06; g.add(sh); return g; }
// G6: kaldırım kenarına park etmiş arabalar: oyuncunun çevresindeki en yakın yuvalar için küçük bir havuz (yuvalar karoda sabit, araba tipi yuvaya bağlı)
const KP = new Map(), KP_MAX = MOBILE ? 6 : 14;
const busCol = (x, z, seed) => { const lo = iMX(x), la = iMZ(z); if (!(lo > 28.75 && lo < 29.45 && la > 40.05 && la < 40.42)) return null; const q = seed == null ? Math.random() : hash(x * 3 | 0, z * 5 | 0); return q < .45 ? '#f2c21a' : q < .75 ? '#2f8f4e' : '#f2f2ee'; }; /* V-20/v144: Bursa belediye otobüsleri sarı, yeşil ve beyaz */
function kerbCars() { if (!place || typeof P == 'undefined') return; const near = [];
  for (const t of tiles.values()) if (t.parkS) for (const s of t.parkS) { const d = Math.hypot(s[0] - P.x, s[1] - P.z); if (d < (s[4] ? 170 : 130)) near.push([s[4] ? d * .4 : d, s]); }
  near.sort((a, b) => a[0] - b[0]); const want = new Map(); for (const [d, s] of near.slice(0, KP_MAX)) want.set(Math.round(s[0]) + '_' + Math.round(s[1]), s);
  for (const [k, c] of KP) if (!want.has(k)) { S.remove(c.m); c.m.traverse(o => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); }); KP.delete(k); }
  let made = 0; for (const [k, s] of want) if (!KP.has(k) && made < 2) { made++; const W = CAR_W.reduce((a, c) => a + c[1], 0); let n = s[3] * 2 * W % W, type = 'atmaca'; for (const [t, w] of CAR_W) if ((n -= w) < 0) { type = t; break; } if (s[4]) type = s[4];
    const m = s[4] == 'taksi' ? makeCar(null, 'turna', {taksi: 1}) : makeCar(s[4] ? (s[4] == 'otobus' ? busCol(s[0], s[1], 1) : null) : Cars.COLORS[Math.floor(s[3] * 977 % Cars.COLORS.length)], type); S.add(m); KP.set(k, {m, x: s[0], z: s[1], h: s[2], y: H(s[0], s[1]) + .2, bus: !!s[4] && s[4] != 'taksi'}); } }
setInterval(kerbCars, 600);
// G4b: yakın pencere geometrisi havuzu (LOD0, 60 m). Doku düz kalır; üstüne dışa taşan denizlik, söveler, lento ve girinti gölgesi örneklenir.
const WING = [[1.64, 1.69], [1.64, 1.69], [2.52, 1.45]].map(([w, h]) => proto([[BX(w + .4, .08, .34), '#bdb8a9', 0, -h / 2 - .1, .17], [BX(w + .4, .04, .36), '#807c72', 0, -h / 2 - .16, .18], [BX(w + .3, .15, .2), '#c9c4b6', 0, h / 2 + .11, .1], [BX(w + .3, .03, .22), '#8a867b', 0, h / 2 + .02, .11], [BX(.12, h + .1, .16), '#d6d2c5', -(w / 2 + .06), 0, .08], [BX(.12, h + .1, .16), '#d6d2c5', w / 2 + .06, 0, .08], [BX(w, .16, .02), '#141b21', 0, h / 2 - .08, .012], [BX(.11, h - .16, .02), '#1c252d', -(w / 2 - .055), -.08, .012], [BX(.05, h, .05), '#f1efe8', 0, 0, .03]])); /* G4b: denizlik ve lento daha çıkıntılı ve koyu */
const WINMAX = MOBILE ? 350 : 900, WINM = [0, 2].map(s => { const im = new THREE.InstancedMesh(WING[s], new THREE.MeshLambertMaterial({vertexColors: true}), WINMAX); im.count = 0; im.frustumCulled = false; im.castShadow = false; S.add(im); return im; });
function winLOD() { if (typeof P == 'undefined' || !tiles.size) return; const cx = cam.position.x + OX, cz = cam.position.z + OZ, R = 60, near = [[], []], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  for (const t of tiles.values()) { if (!t.win) continue; for (let i = Math.floor((cx - R) / 32); i <= Math.floor((cx + R) / 32); i++) for (let j = Math.floor((cz - R) / 32); j <= Math.floor((cz + R) / 32); j++) { const a = t.win.get(i + ',' + j); if (!a) continue;
      for (let k = 0; k < a.length; k += 6) { const d = Math.hypot(a[k] - cx, a[k + 2] - cz); if (d < R) near[a[k + 5] == 2 ? 1 : 0].push([d, a, k]); } } }
  near.forEach((L, s2) => { if (L.length > WINMAX) { L.sort((x, y) => x[0] - y[0]); L.length = WINMAX; } const im = WINM[s2]; L.forEach(([d, a, k], n) => { e.set(0, a[k + 3], 0); q.setFromEuler(e); v.set(a[k] - OX, a[k + 1], a[k + 2] - OZ); s.set(a[k + 4], 1, 1); m4.compose(v, q, s); im.setMatrixAt(n, m4); }); im.count = L.length; im.instanceMatrix.needsUpdate = true; });
  window.__winN = near.map(L => L.length); }
setInterval(winLOD, 350);
function randomCar(cls) { { const q = Math.random(); // toplu taşıma: geniş yolda otobüs, her yolda dolmuş/minibüs/servis
    if (q < .05 && cls <= 5) return [makeCar(busCol(P.x, P.z), 'otobus'), 0]; if (q < .11) return [makeCar(null, 'dolmus'), 0]; if (q < .15) return [makeCar(null, 'serce'), 0]; if (q < .18 && cls <= 6) return [makeCar(null, 'servis'), 0]; }
  let n = Math.random() * CAR_W.reduce((s, c) => s + c[1], 0), type = 'atmaca'; for (const [t, w] of CAR_W) if ((n -= w) < 0) { type = t; break; }
  const r = Math.random(); if (r < .07) return [makeCar(null, Math.random() < .5 ? 'yaban' : 'dogu', {polis: 1}), 1]; if (r < .27) return [makeCar(null, ['yaban', 'turna', 'dogu', 'yaban'][Math.floor(Math.random() * 4)], {taksi: 1}), 0]; if (r < .39 && Cars.TYPES.panelvan) return [makeCar('#f4f4f0', 'panelvan'), 0]; if (r < .5) return [makeCar(['#1c1f24', '#2a2d33', '#3a3f47', '#20262e'][Math.floor(Math.random() * 4)], ['yaban', 'dogu', 'turna'][Math.floor(Math.random() * 3)]), 0]; // D3: çok taksi, beyaz hafif ticari, koyu sedan
  return [makeCar(null, type), 0]; }
// ---------- kayıt: para ve galeri
const SAVE = (() => { try { return Object.assign({para: 2500, cars: ['kirlangic'], cur: 'kirlangic', renk: '#c8202a'}, JSON.parse(localStorage.getItem('ts_kayit') || '{}')); } catch (e) { return {para: 2500, cars: ['kirlangic'], cur: 'kirlangic', renk: '#c8202a'}; } })();
const saveGame = () => { try { localStorage.setItem('ts_kayit', JSON.stringify(SAVE)); } catch (e) {} };
const fmtTL = n => Math.floor(n).toLocaleString('tr-TR') + ' ₺';
let car = makeCar(SAVE.renk, SAVE.cur); S.add(car);
Cars.loadModels('models/').then(() => swapCar()).catch(() => {}); // gerçekçi gövdeler gelince oyuncunun arabası da değişir; gelmezse çizim gövdeler kalır
const carStat = () => Cars.TYPES[car.userData.type] || Cars.TYPES.atmaca;
const P = {y: 0, pitch: 0, x: 0, z: 0, h: 0, v: 0, steer: 0, nitro: 0.6, cam: 0, off: false, slip: 0};
// ---------- trafik
// İstanbul Adaları: motorlu araç yok — atlı faytonlar (iki at, siyah fayton, katlanır körük, arabacı)
const ADALAR = (x, z) => { const lon = iMX(x), lat = iMZ(z); return lat > 40.84 && lat < 40.92 && lon > 29.03 && lon < 29.14; };
const FAYTON = (() => { const P = [], brown = ['#5a3a22', '#7a5230', '#2e2420', '#c9b8a0'];
  P.push([BX(.07, .07, 3.0), '#3a2a1e', 0, 1.05, -2.2], [BX(1.3, .05, .05), '#3a2a1e', 0, 1.05, -1.0]); // ok ve kıyı (atlar Horse modülünden)
  P.push([BX(1.5, .7, 2.4), '#151515', 0, 1.05, .4], [BX(1.55, .08, 2.45), '#c9a24a', 0, 1.42, .4], [BX(1.3, .5, .9), '#6e1414', 0, 1.6, 1.0], [BX(1.05, .5, .5), '#151515', 0, 1.65, -.95], [BX(.9, .12, .4), '#6e1414', 0, 1.95, -.95],
    [new THREE.CylinderGeometry(.9, .9, 1.45, 12, 1, true, 0, Math.PI), '#1a1a1a', 0, 2.0, 1.2, 0, Math.PI / 2], [CY(.04, .04, 2.2), '#888', 0, 2.25, -1.45, 0, 0]);
  for (const [wx, wz, r] of [[-.82, 1.25, .62], [.82, 1.25, .62], [-.78, -.55, .42], [.78, -.55, .42]]) P.push([new THREE.TorusGeometry(r, .05, 5, 16), '#2a2a2a', wx, r + .02, wz, 0, 0, Math.PI / 2], [CY(.08, .08, .1, 8), '#c9a24a', wx, r + .02, wz, 0, Math.PI / 2]);
  const g = proto(P); g.userData.keep = true; return g; })();
window.__pos = () => [iMZ(P.z), iMX(P.x), P.y, H(P.x, P.z), P.lv ? P.lv[11] : -1, P.h];
window.__fay = () => { const f = traffic.find(c => c.ada); return f ? [iMZ(f.z), iMX(f.x)] : null; };
window.__dbg = () => JSON.stringify({ada: ADALAR(P.x, P.z), lat: iMZ(P.z), n: traffic.length, na: traffic.filter(c => c.ada).length, running, roads: [...tiles.values()].reduce((s, t) => s + t.roads.length, 0), cand: [...tiles.values()].reduce((s, t) => s + t.roads.filter(r => { const p = r.pts[0], d = Math.hypot(p[0] - P.x, p[1] - P.z); return d > 120 && d < 450; }).length, 0)});
function makeFayton() { const g = new THREE.Group(); g.add(new THREE.Mesh(FAYTON, propMat)); const hs = [];
  for (const hx of [-.48, .48]) { const h = Horse.make({harness: true}); h.g.position.set(hx, 0, -3.05); g.add(h.g); hs.push(h); } g.userData.horses = hs;
  // oturan çizim arabacı kaldırıldı (yalnız fotoğraf kişileri kullanılır)
  return g; }
window.__carY = () => traffic.map(c => { const rc = new THREE.Raycaster(new THREE.Vector3(c.x - OX, c.m.position.y + 30, c.z - OZ), new THREE.Vector3(0, -1, 0)); const hit = rc.intersectObjects(S.children, true).filter(h => { for (let o = h.object; o; o = o.parent) if (o == c.m) return false; return true; })[0]; return [+iMZ(c.z).toFixed(5), +iMX(c.x).toFixed(5), +c.m.position.y.toFixed(2), +H(c.x, c.z).toFixed(2), +GH(c.x, c.z, c.m.position.y).toFixed(2), hit ? +hit.point.y.toFixed(2) : null, c.r.ys ? 1 : 0, c.r.cls]; });
window.__traffic = null; const traffic = [], TCOL = ['#ffd23f', '#2f7de1', '#ffffff', '#3cbf5a', '#f28c28', '#9b59d0', '#1e1e1e', '#e8e8e8', '#ffcf00'];
const qaFront = (x, z) => { const c = window.__cam; if (!c) return true; const a = c[2] * Math.PI / 180; return (x - P.x) * Math.sin(a) - (z - P.z) * Math.cos(a) > 0; }; // QA: kameranın baktığı yarıda doğsun
function spawnTraffic() {
  if (QA.nonpc == '1') return;
  if (traffic.length >= 32) return;
  const cands = []; for (const t of tiles.values()) for (const r of t.roads) if (!r.tramOn && (r.cls <= 7 || (r.cls <= 9 && ADALAR(r.pts[0][0], r.pts[0][1]))) && r.pts.length > 1) { const p = r.pts[0]; const d = Math.hypot(p[0] - P.x, p[1] - P.z); if (d > (QA.cam ? 20 : 120) && d < (QA.cam ? 160 : 450) && qaFront(p[0], p[1])) { cands.push(r); if (r.cls <= 5) cands.push(r, r); } } // ana yollar üç kat ağırlıklı
  if (!cands.length) return;
  const r = cands[Math.floor(Math.random() * cands.length)], dir = r.ow ? 1 : (Math.random() < .5 ? 1 : -1);
  const ada = ADALAR(r.pts[0][0], r.pts[0][1]), [m, polis] = ada ? [makeFayton(), 0] : randomCar(r.cls); S.add(m);
  traffic.push({m, r, i: dir > 0 ? 0 : r.pts.length - 1, dir, t: 0, polis, v: ada ? 4.5 : r.cls <= 2 ? 26 : r.cls <= 4 ? 15 : 10, x: r.pts[dir > 0 ? 0 : r.pts.length - 1][0], z: r.pts[dir > 0 ? 0 : r.pts.length - 1][1], h: 0, ada});
}
function nextRoad(c) { // uç noktada bağlanan yolu seç
  const end = c.r.pts[c.i]; const opts = [];
  for (const t of tiles.values()) for (const r of t.roads) { if (r === c.r || r.tramOn || r.cls > (c.ada ? 9 : 7)) continue;
    const a = r.pts[0], b = r.pts[r.pts.length - 1];
    if (Math.abs(a[0] - end[0]) < 1 && Math.abs(a[1] - end[1]) < 1) opts.push([r, 1]);
    else if (!r.ow && Math.abs(b[0] - end[0]) < 1 && Math.abs(b[1] - end[1]) < 1) opts.push([r, -1]); }
  if (!opts.length) { if (c.r.ow) return false; c.dir *= -1; return true; }
  const [r, d] = opts[Math.floor(Math.random() * opts.length)]; c.r = r; c.dir = d; c.i = d > 0 ? 0 : r.pts.length - 1; return true;
}
function stepTraffic(dt) {
  for (let k = traffic.length - 1; k >= 0; k--) {
    const c = traffic[k];
    if (c.chase) { chaseStep(c, dt); continue; }
    let j = c.i + c.dir;
    if (j < 0 || j >= c.r.pts.length) { if (!nextRoad(c)) { S.remove(c.m); traffic.splice(k, 1); continue; } c.t = 0; j = c.i + c.dir; if (j < 0 || j >= c.r.pts.length) continue; }
    const a = c.r.pts[c.i], b = c.r.pts[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.01;
    const dp = Math.hypot(c.x - P.x, c.z - P.z), ahead = Math.sin(c.h) * (P.x - c.x) - Math.cos(c.h) * (P.z - c.z);
    let v = dp < 12 && ahead > 0 ? 0 : c.v;
    if (!c.ada && tick % 4 == (k & 3)) c.stop = redAhead(c.x, c.z, b[0] - a[0], b[1] - a[1], L); if (c.stop) v = 0;
    c.cv = (c.cv || 0) + (v - (c.cv || 0)) * Math.min(1, dt * 3); c.t += c.cv * dt / L; spin(c.m, c.cv * dt); if (c.m.userData.siren) siren(c.m, false); if (c.m.userData.horses && dp < 160) for (const h of c.m.userData.horses) Horse.pose(h, dt, c.cv);
    if (c.t >= 1) { c.t = 0; c.i = j; continue; }
    const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, off = c.r.ow ? 0 : c.r.w / 4;
    c.x = a[0] + (b[0] - a[0]) * c.t + nx * off; c.z = a[1] + (b[1] - a[1]) * c.t + nz * off;
    const th = Math.atan2(b[0] - a[0], -(b[1] - a[1])); let d = ((th - c.h + Math.PI * 3) % (Math.PI * 2)) - Math.PI; c.h += d * Math.min(1, dt * 8);
    { const ys = c.r.ys, sx = Math.sin(c.h) * 1.6, sz = -Math.cos(c.h) * 1.6, pt = ys ? Math.atan2((ys[j] - ys[c.i]), L) : Math.atan2(H(c.x + sx, c.z + sz) - H(c.x - sx, c.z - sz), 3.2); c.pt = (c.pt || 0) + (Math.max(-.35, Math.min(.35, pt)) - (c.pt || 0)) * Math.min(1, dt * 6); c.m.position.set(c.x - OX, (ys ? ys[c.i] + (ys[j] - ys[c.i]) * c.t : H(c.x, c.z)) + 0.19, c.z - OZ); c.m.rotation.order = 'YXZ'; c.m.rotation.x = c.pt; } c.m.rotation.y = -c.h; // F1: yokuşta araba eğime uyar
    if (dp > 650) { S.remove(c.m); traffic.splice(k, 1); continue; }
    const cr = onFoot ? 2.2 : 3.6; if (dp < cr) { const ux = (P.x - c.x) / (dp || 1), uz = (P.z - c.z) / (dp || 1); P.x += ux * (cr - dp); P.z += uz * (cr - dp); P.v *= 0.6; if (!onFoot) shake = 0.5; }
  }
}
// ---------- insanlar: oyuncu yaya modu (G: in / bin) ve kaldırımlarda yürüyen insanlar
let peopleLoaded = false; const loadPeople = () => { if (window.People) People.load('people/'); }; // harita açıldıktan sonra (yükleme hızı)
// Oyuncu da fotoğraf kişilerinden biridir (çizim insan yok). Kişiler yüklenene kadar boş bir grup durur.
let ME = {g: new THREE.Group()};
function meReady() { if (ME.photo || !window.People) return; const c = People.READY.filter(t => t.H >= 1.55 && !(t.m && (t.m.bolge == 'kirsal' || t.m.meslek_kiyafeti))); const tp = c[0] || People.READY.find(t => t.H >= 1.45); if (!tp) return;
  const h = People.make(tp); h.g.visible = ME.g.visible; S.remove(ME.g); ME = h; S.add(ME.g); }
ME.g.visible = false; S.add(ME.g);
let onFoot = false; const PK = {x: 0, z: 0, h: 0, y: 0, pitch: 0}; // inilen (park edilmiş) araba
const parked = []; // daha önce bırakılan arabalar {m, x, z, h, y}
const peds = [], PED_MAX = MOBILE ? 16 : 48;
function toast(t) { const e = $('st'); e.style.display = 'block'; e.textContent = t; clearTimeout(toast.k); toast.k = setTimeout(() => { e.style.display = 'none'; }, 2200); }
function walkY(x, z) { const g = GH(x, z, P.y - .2); if (LV) return g + .2; const [d, sg] = nearRoad(x, z, 1); if (sg && sg[10] && d > .02 && d < sg[10] + .3) return g + .37; if (sg && d <= .02) return g + .2; return g + .1; }
function freeHuman(h) { S.remove(h.g); h.g.traverse(o => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); }); }
// yaya üret: fotoğraf insan (varsa) ya da fotoğraf yüzlü / çizim insan
function mkPed(o = {}) { // yalnız fotoğraf kişileri; aynı kişi aynı sahnede iki kez bulunmaz; uygun kişi yoksa yaya üretilmez
  if (!window.People || !People.READY.length) return null;
  const used = new Set(peds.map(p => p.h.tp)); if (ME.tp) used.add(ME.tp);
  let nb = 0; for (const t of tiles.values()) nb += t.blds ? t.blds.length : 0;
  for (let k = 0; k < 10; k++) { let tp = People.pick({kid: !!o.kid, rural: nb < 400}); if (tp) tp = People.variant(tp, k < 3 && !used.has(tp) ? 0 : 1 + (Math.random() * 4 | 0)); if (tp && !used.has(tp)) return People.make(tp); } // aynı kimlik sahnedeyse çeşitlemesi gelir
  return null;
}
Human.make = () => { throw new Error('çizim insan yolu kapatıldı'); };
function toggleFoot() {
  if (!running) return;
  if (!onFoot) {
    if (Math.abs(P.v) > 3) { toast('Önce dur, sonra in'); return; }
    PK.x = P.x; PK.z = P.z; PK.h = P.h; PK.y = P.y; PK.pitch = P.pitch;
    let ex = P.x - Math.cos(P.h) * 1.7, ez = P.z - Math.sin(P.h) * 1.7; // sürücü kapısı: sol
    if (inBuilding(ex, ez)) { ex = P.x + Math.cos(P.h) * 1.7; ez = P.z + Math.sin(P.h) * 1.7; }
    P.x = ex; P.z = ez; P.v = 0; P.steer = 0; P.slip = 0; P.pitch = 0; onFoot = true; ME.g.visible = true; LOOK.yaw = 0; $('bg').textContent = '🚗 Arabaya bin (G)';
    return;
  }
  let best = null, bd = 4.2;
  { const d = Math.hypot(PK.x - P.x, PK.z - P.z); if (d < bd) { best = {own: 1}; bd = d; } }
  for (const c of parked) { const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < bd) { best = {pk: c}; bd = d; } }
  for (const c of traffic) { if (c.ada) continue; const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < bd) { best = {tr: c}; bd = d; } }
  if (!best) { toast('Bir arabaya yaklaş (4 m)'); return; }
  if (!best.own) { // başka arabaya geç: eski araba olduğu yerde park halinde kalır
    parked.push({m: car, x: PK.x, z: PK.z, h: PK.h, y: PK.y}); if (parked.length > 6) S.remove(parked.shift().m);
    const c = best.pk || best.tr;
    if (best.pk) parked.splice(parked.indexOf(c), 1);
    else { traffic.splice(traffic.indexOf(c), 1); const dh = mkPed(); if (dh) { dh.g.position.set(c.x - OX, 0, c.z - OZ); S.add(dh.g); } // sürücü iner, kaldırıma yürür
      if (dh) peds.push({h: dh, r: c.r, i: c.i, dir: c.dir, t: c.t, side: 1, v: 1.4, x: c.x - Math.cos(c.h) * 1.7, z: c.z - Math.sin(c.h) * 1.7, hd: c.h - Math.PI / 2, ox: 0, oz: 0, wait: 0, free: 3}); }
    car = c.m; PK.x = c.x; PK.z = c.z; PK.h = c.h;
  }
  P.x = PK.x; P.z = PK.z; P.h = PK.h; P.v = 0; onFoot = false; ME.g.visible = false; $('bg').textContent = '🚶 Arabadan in (G)';
}
function stepFoot(dt) {
  const f = K.w || K.arrowup || K.tf, b = K.s || K.arrowdown || K.tb, l = K.a || K.arrowleft || K.tl, r = K.d || K.arrowright || K.tr, run = K.shift || K.n || K.tn;
  const ana = Math.abs(K.ts || 0) > .05 ? K.ts : 0;
  P.h += (ana || ((r ? 1 : 0) - (l ? 1 : 0))) * 2.4 * dt;
  const tv = f ? (run ? 5.4 : 1.6) : b ? -1.1 : 0; P.v += (tv - P.v) * Math.min(1, dt * 5);
  const nx = P.x + Math.sin(P.h) * P.v * dt, nz = P.z - Math.cos(P.h) * P.v * dt;
  const gy = GH(nx, nz, P.y - .2), inTun = LV && (LV[11] & 2);
  let blocked = (!inTun && (inBuilding(nx, nz) || H(nx, nz) < -0.5 && !LV)) || Math.abs(gy - (P.y - .2)) > 1.3; // yüksek duvar / boşluk: yürünerek geçilmez
  if (!blocked) { const cs = [{x: PK.x, z: PK.z, h: PK.h}, ...parked, ...KP.values()]; for (const c of cs) { const dx = nx - c.x, dz = nz - c.z, fw = Math.abs(dx * Math.sin(c.h) - dz * Math.cos(c.h)), sd = Math.abs(dx * Math.cos(c.h) + dz * Math.sin(c.h)); if (fw < 2.3 && sd < 1.15) blocked = true; } }
  if (!blocked) { P.x = nx; P.z = nz; } else P.v *= .2;
  const [od, seg] = nearRoad(P.x, P.z); P.off = od > 3; if (seg && od < 4) { curName = seg[5]; curCls = seg[6]; } else { curName = ''; curCls = 0; }
  return false;
}
function spawnPed() {
  if (QA.nonpc == '1') return;
  if (peds.length >= PED_MAX) return;
  const cands = []; for (const t of tiles.values()) for (const r of t.roads) if ((r.sw || r.yaya) && r.pts.length > 1) { const p = r.pts[r.pts.length >> 1], d = Math.hypot(p[0] - P.x, p[1] - P.z); if (d > (QA.cam ? 5 : 25) && d < (QA.cam ? 95 : 120) && qaFront(p[0], p[1])) cands.push(r); }
  if (!cands.length) return;
  for (let k = 0; k < 3; k++) {
    const r = cands[Math.floor(Math.random() * cands.length)], i = Math.floor(Math.random() * (r.pts.length - 1)), dir = Math.random() < .5 ? 1 : -1, side = Math.random() < .5 ? 1 : -1, t = Math.random();
    const a = r.pts[i], b = r.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, off = r.yaya ? side * r.w * .22 : side * (r.w / 2 + Math.max(Math.min(1.15, r.sw - .35), r.sw * .6)); // F2: yaya yollarında yolun kendi üstünde yürünür
    const x = a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / L * off, z = a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / L * off;
    if (inBuilding(x, z) || Math.hypot(x - P.x, z - P.z) < (QA.cam ? 4 : 20)) continue;
    const h = mkPed(); if (!h) return; S.add(h.g); const ii = dir > 0 ? i : i + 1;
    peds.push({h, r, i: ii, dir, t: dir > 0 ? t : 1 - t, side, v: h.old ? .85 + Math.random() * .25 : 1.1 + Math.random() * .5, x, z, hd: 0, ox: 0, oz: 0, wait: Math.random() < .15 ? 4 + Math.random() * 10 : 0});
    const par = peds[peds.length - 1]; if (!h.kid && !h.old && Math.random() < .28) { const k = mkPed({kid: true}); if (k) { S.add(k.g); peds.push({h: k, follow: par, x, z, hd: 0, ox: 0, oz: 0, v: 0, wait: 0}); } } return;
  }
}
function pedNext(p) {
  const end = p.r.pts[p.i], opts = [];
  for (const t of tiles.values()) for (const r of t.roads) { if (r === p.r || !(r.sw || r.yaya)) continue; const a = r.pts[0], b = r.pts[r.pts.length - 1];
    if (Math.abs(a[0] - end[0]) < 1 && Math.abs(a[1] - end[1]) < 1) opts.push([r, 1]); else if (Math.abs(b[0] - end[0]) < 1 && Math.abs(b[1] - end[1]) < 1) opts.push([r, -1]); }
  if (!opts.length || Math.random() < .15) { p.dir *= -1; p.side *= -1; return; }
  const [r, d] = opts[Math.floor(Math.random() * opts.length)]; p.r = r; p.dir = d; p.i = d > 0 ? 0 : r.pts.length - 1;
}
window.__pedpos = () => peds.map(p => [Math.round(p.h.g.position.x - cam.position.x), Math.round((p.h.g.position.y - cam.position.y) * 10) / 10, Math.round(p.h.g.position.z - cam.position.z), p.h.g.visible ? 1 : 0, p.h.g.parent ? 1 : 0]).concat([[traffic.length]]);
window.__kot = (la, lo) => { const x = MX(lo), z = MZ(la), o = {H: +H(x, z).toFixed(1), oyma: +gkd(x, z).toFixed(1), GH: +GH(x, z, H(x, z) + gkd(x, z)).toFixed(1), seg: []}; for (const t of tiles.values()) for (const q of t.segs) { const dx = q[2] - q[0], dz = q[3] - q[1], tt = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(q[0] + dx * tt - x, q[1] + dz * tt - z); if (d < 14) o.seg.push([q[5], q[6], +d.toFixed(1), q[8] == null ? null : +(q[8] + (q[9] - q[8]) * tt).toFixed(1), q[11]]); } return o; }; // QA: noktadaki zemin ve yol kotları
window.__gen = () => { let n = 0; for (const t of tiles.values()) n += t.gen || 0; return n; }; // sahnedeki üretilmiş (OSM'de olmayan) bina sayısı
window.__peds = () => [peds.length, peds.filter(p => p.h.photo).length, !!ME.photo, window.People ? People.READY.length : 0]; // denetim: [yaya, fotoğraf yaya, oyuncu fotoğraf mı, hazır kişi]
window.__pedTest = deg => { for (const p of peds) freeHuman(p.h); peds.length = 0; const cd = cam.getWorldDirection(new THREE.Vector3()), PH = deg == null ? Math.atan2(cd.x, -cd.z) : deg * Math.PI / 180, fx = Math.sin(PH), fz = -Math.cos(PH); let n = 0; // QA: 5 yaya kameraya doğru, 5 yaya kameradan uzağa yürür
  for (let k = 0; k < 10; k++) { const h = mkPed(); if (!h) break; S.add(h.g); const to = k < 5, d = to ? 13 + (k % 5) * 1.2 : 5 + (k % 5) * 1.2, s = ((k % 5) - 2) * 1.5 + (to ? -.4 : .4), x = cam.position.x + OX + fx * d - fz * s, z = cam.position.z + OZ + fz * d + fx * s;
    peds.push({h, r: {pts: [[x, z]], w: 4, sw: 2}, i: 0, dir: 1, t: 0, side: 1, v: 1.2, x, z, hd: to ? PH + Math.PI : PH, ox: 0, oz: 0, wait: 0, free: 1e9}); n++; } return n; };
window.__pedDbg = () => { let n = 0, c = 0, md = 1e9; for (const t of tiles.values()) for (const r of t.roads) if (r.sw && r.pts.length > 1) { n++; const p = r.pts[r.pts.length >> 1], d = Math.hypot(p[0] - P.x, p[1] - P.z); md = Math.min(md, d); if (d > 5 && d < 60 && qaFront(p[0], p[1])) c++; } return [running, n, c, Math.round(md), peds.length, People.READY.length, PED_MAX]; };
window.__pedGeri = () => peds.filter(p => !p.follow && p.px != null).map(p => { const mx = p.x - p.px, mz = p.z - p.pz, m = Math.hypot(mx, mz); return m < .002 ? 0 : +((mx * Math.sin(p.hd) - mz * Math.cos(p.hd)) / m).toFixed(2); }); // her yaya: hareket yönü · bakış yönü (1 = ileri, -1 = geri)
window.__pedInfo = () => peds.map(p => [+(p.x - P.x).toFixed(1), +(p.z - P.z).toFixed(1), +p.h.g.position.y.toFixed(1), +P.y.toFixed(1), p.h.g.visible, +p.hd.toFixed(2), p.h.g.parent === S]).concat([[running, cam.position.x.toFixed(1), cam.position.y.toFixed(1), cam.position.z.toFixed(1), (P.x - OX).toFixed(1), (P.z - OZ).toFixed(1)]]);
window.__ped = () => { let b = null, bd = 1e9; for (const p of peds) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (p.wait <= 0 && (d - (p.h.photo ? 1000 : 0)) < bd) { bd = d - (p.h.photo ? 1000 : 0); b = p; } } return b ? [iMZ(b.z), iMX(b.x), peds.length, onFoot] : [0, 0, peds.length, onFoot]; };
function stepPeds(dt) {
  for (let k = peds.length - 1; k >= 0; k--) {
    const p = peds[k], dp = Math.hypot(p.x - P.x, p.z - P.z);
    if (dp > 170) { freeHuman(p.h); peds.splice(k, 1); continue; }
    if (p.follow) { const q = p.follow; if (!peds.includes(q)) { freeHuman(p.h); peds.splice(k, 1); continue; } // çocuk, ebeveyninin yanında yürür
      p.hd = q.hd; const tx = q.x + Math.cos(q.hd) * .75, tz = q.z + Math.sin(q.hd) * .75; p.x += (tx - p.x) * Math.min(1, dt * 5); p.z += (tz - p.z) * Math.min(1, dt * 5);
      const vis = dp < 110; p.h.g.visible = vis; if (vis) { p.h.g.position.set(p.x - OX, walkY(p.x, p.z), p.z - OZ); p.h.g.rotation.y = -p.hd; Human.pose(p.h, dt, (q.cur || 0) * 1.15); } continue; }
    let v = p.v;
    if (p.wait > 0) { p.wait -= dt; v = 0; }
    else if (p.free > 0) { p.free -= dt; const a = p.r.pts[p.i]; p.x += Math.sin(p.hd) * v * dt; p.z -= Math.cos(p.hd) * v * dt; if (p.free <= 0) { p.t = 0; p.i = Math.max(0, Math.min(p.r.pts.length - 1, p.i)); } }
    else {
      let j = p.i + p.dir; if (j < 0 || j >= p.r.pts.length) { pedNext(p); p.t = 0; j = p.i + p.dir; if (j < 0 || j >= p.r.pts.length) continue; }
      const a = p.r.pts[p.i], b = p.r.pts[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || .01;
      const lag = p.tx == null ? 0 : Math.hypot(p.tx - p.x, p.tz - p.z); if (lag < 1.2) p.t += v * dt / L; if (p.t >= 1) { p.t = 0; p.i = j; continue; } // hedef, yaya yetişmeden ilerlemez
      const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, off = p.side * p.dir * (p.r.yaya ? p.r.w * .22 : p.r.w / 2 + Math.max(Math.min(1.15, p.r.sw - .35), p.r.sw * .6));
      const tx = a[0] + (b[0] - a[0]) * p.t + nx * off, tz = a[1] + (b[1] - a[1]) * p.t + nz * off;
      if (inBuilding(tx, tz)) { p.dir *= -1; p.side *= -1; p.i = j; p.t = 1 - p.t; continue; }
      // N1: yaya hedefe doğru YÜRÜR (kaymaz): yönü gidiş yönüdür, adımı baktığı yöne atılır; geri geri / yan yan gitme olmaz
      if (p.tx == null) { p.x = tx; p.z = tz; p.hd = Math.atan2(b[0] - a[0], -(b[1] - a[1])); } p.tx = tx; p.tz = tz;
      const ex = tx - p.x, ez = tz - p.z, ed = Math.hypot(ex, ez), th = ed > .25 ? Math.atan2(ex, -ez) : Math.atan2(b[0] - a[0], -(b[1] - a[1]));
      const d = Math.atan2(Math.sin(th - p.hd), Math.cos(th - p.hd)); p.hd += d * Math.min(1, dt * 7);
      v = Math.abs(d) > 1.2 ? v * .25 : ed > 1 ? v * 1.3 : ed < .08 ? 0 : v; // keskin dönüşte yerinde döner, geride kaldıysa hızlanır
      const st = Math.min(ed, v * dt); p.x += Math.sin(p.hd) * st; p.z -= Math.cos(p.hd) * st;
    }
    // arabadan kaçınma: yaklaşan araba varsa kenara çekil
    if (!onFoot && dp < 4.5 && Math.abs(P.v) > 1.5) { const ux = (p.x - P.x) / (dp || 1), uz = (p.z - P.z) / (dp || 1); p.ox += ux * (4.5 - dp) * dt * 4; p.oz += uz * (4.5 - dp) * dt * 4; }
    p.ox *= 1 - Math.min(1, dt * .8); p.oz *= 1 - Math.min(1, dt * .8);
    p.px = p.qx; p.pz = p.qz; p.qx = p.x; p.qz = p.z; p.cur = v; const wx = p.x + p.ox, wz = p.z + p.oz, vis = dp < 110; p.h.g.visible = vis;
    if (vis) { p.h.g.position.set(wx - OX, walkY(wx, wz), wz - OZ); p.h.g.rotation.y = -p.hd; Human.pose(p.h, dt, v); }
    if (onFoot && dp < .7) { const ux = (P.x - p.x) / (dp || 1), uz = (P.z - p.z) / (dp || 1); P.x += ux * (.7 - dp); P.z += uz * (.7 - dp); }
  }
}
// ---------- tekerlek, siren, kırmızı ışık, polis
function spin(m, d) { const u = m.userData; if (!u || !u.wheels) return; for (const w of u.wheels) w.rotation.x -= d / u.r; }
function siren(m, on) { const s = m.userData.siren; if (!s) return; const f = on && Math.floor(performance.now() / 180) % 2; s[0].visible = !on || f; s[1].visible = !on || !f; s[0].material.color.set(on ? '#2a5cff' : '#1a2a55'); s[1].material.color.set(on ? '#ff2030' : '#551a1a'); }
const sigTime = () => performance.now() / 1000;
function juncNear(x, z, rad) { const out = [], i0 = Math.floor(x / GC), j0 = Math.floor(z / GC), r = Math.ceil(rad / GC); for (let i = i0 - r; i <= i0 + r; i++) for (let j = j0 - r; j <= j0 + r; j++) { const a = juncGrid.get(i + ',' + j); if (a) for (const q of a) if (!out.includes(q) && Math.hypot(q.x - x, q.z - z) < rad) out.push(q); } return out; }
function redAhead(x, z, dx, dz, L) { const ux = dx / L, uz = dz / L, ax = sigAxis(dx, dz), tm = sigTime(); for (const j of juncNear(x, z, 26)) { const f = (j.x - x) * ux + (j.z - z) * uz, sd = Math.abs((j.x - x) * uz - (j.z - z) * ux); if (f > 6 && f < 22 && sd < 14 && sigState(j, ax, tm) < 2) return true; } return false; }
window.__sig = () => { for (const t of tiles.values()) if (t.sig) { const s = t.sig[0]; return [iMZ(s[5]), iMX(s[4]), t.sig.length]; } return null; };
function updateSignals() { const tm = sigTime(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), zero = new THREE.Vector3(0, 0, 0);
  for (const t of tiles.values()) { if (!t.sigM) continue; const s0 = t.sig[0]; if (Math.hypot(s0[4] - P.x, s0[5] - P.z) > 1500) continue;
    t.sig.forEach((s, i) => { const st = sigState(s[6], sigAxis(Math.sin(s[3]), Math.cos(s[3])), tm); e.set(0, s[3], 0); q.setFromEuler(e);
      for (let c = 0; c < 3; c++) { const ly = [4.08, 3.75, 3.42][c]; v.set(.16 * Math.sin(s[3]), ly, .16 * Math.cos(s[3])); v.x += s[0]; v.y += s[1]; v.z += s[2]; m4.compose(v, q, (c == 0 && st == 0) || (c == 1 && st == 1) || (c == 2 && st == 2) ? one : zero); t.sigM[c].setMatrixAt(i, m4); } });
    for (const im of t.sigM) im.instanceMatrix.needsUpdate = true; } }
let wanted = null, distAcc = 0;
function checkRedLight(dt) {
  if (onFoot) return; const sp = Math.abs(P.v), tm = sigTime(), dx = Math.sin(P.h), dz = -Math.cos(P.h), ax = sigAxis(dx, dz);
  for (const j of juncNear(P.x, P.z, 40)) { const d = Math.hypot(j.x - P.x, j.z - P.z);
    if (d < 8 && !j.in) { j.in = true; if (sp > 3 && sigState(j, ax, tm) == 0 && !j.amber) violation(); }
    else if (d > 16 && j.in) j.in = false;
    j.amber = d > 8 && d < 30 && sigState(j, ax, tm) == 1 ? true : d > 30 ? false : j.amber; } // sarıda girene tolerans
}
function violation() {
  if (wanted) return;
  let cop = null, bd = 320; for (const c of traffic) if (c.polis) { const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < bd) { bd = d; cop = c; } }
  if (!cop && Math.random() < .5) { // yakındaki devriye: arkadan gelir
    const [m] = [makeCar(null, Math.random() < .5 ? 'yaban' : 'dogu', {polis: 1})]; S.add(m); const bx = P.x - Math.sin(P.h) * 140, bz = P.z + Math.cos(P.h) * 140;
    cop = {m, r: null, i: 0, dir: 1, t: 0, polis: 1, v: 20, x: bx, z: bz, h: P.h, ada: false}; traffic.push(cop); }
  if (!cop) { toast('🚦 Kırmızıda geçtin! Bu sefer yakında polis yoktu.'); return; }
  cop.chase = true; cop.ct = 0; wanted = cop; $('wanted').style.display = 'block'; toast('🚔 Kırmızı ışık ihlali! Polis seni durduruyor — kenara çek.');
}
function chaseStep(c, dt) {
  c.ct += dt; const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz) || 1;
  const th = Math.atan2(dx, -dz); let a = ((th - c.h + Math.PI * 3) % (Math.PI * 2)) - Math.PI; c.h += a * Math.min(1, dt * 3);
  const want = d < 12 ? Math.max(0, Math.abs(P.v) - 1) : Math.min(52, Math.max(20, Math.abs(P.v) * 1.12 + 6)); c.cv = (c.cv || 0) + (want - (c.cv || 0)) * Math.min(1, dt * 2);
  let nx = c.x + Math.sin(c.h) * c.cv * dt, nz = c.z - Math.cos(c.h) * c.cv * dt; if (d < 7) { nx = c.x; nz = c.z; } c.x = nx; c.z = nz;
  c.m.position.set(c.x - OX, H(c.x, c.z) + .15, c.z - OZ); c.m.rotation.y = -c.h; spin(c.m, c.cv * dt); siren(c.m, true);
  if ((d < 11 && Math.abs(P.v) < 4) || (onFoot && d < 14)) { const fine = Math.round(SAVE.para * .03); SAVE.para -= fine; saveGame(); endChase(c); toast('🚔 Polis yakaladı: kırmızı ışık cezası ' + fmtTL(fine) + ' (paranın %3\'ü)'); }
  else if (d > 520 || c.ct > 90) { endChase(c); toast('Polis izini kaybetti.'); }
}
function endChase(c) { c.chase = false; wanted = null; $('wanted').style.display = 'none'; siren(c.m, false); S.remove(c.m); const k = traffic.indexOf(c); if (k >= 0) traffic.splice(k, 1); }
function earn(dt) { if (onFoot || P.off || wanted) return; distAcc += Math.abs(P.v) * dt; if (distAcc >= 5) { const n = Math.floor(distAcc / 5); distAcc -= n * 5; SAVE.para += n; if (tick % 60 == 0) saveGame(); } }
// galeri
function openGarage() { running = false; $('menu').style.display = 'none'; const g = $('garage'); g.style.display = 'flex'; renderGarage(); }
function renderGarage() {
  $('gpara').textContent = fmtTL(SAVE.para);
  $('glist').innerHTML = Object.entries(Cars.TYPES).filter(e => !e[1].kamu).map(([k, t]) => { const own = SAVE.cars.includes(k), cur = SAVE.cur == k;
    return `<div class="gcar${cur ? ' cur' : ''}"><b>${t.ad}</b> <span class="small">${t.yil} · ${t.kapi} kapı · en yüksek ${Math.round(t.hiz * 52 / 50 * 3.6)} km/s</span><br>${own ? (cur ? '<span>✔ Şu an bu araba</span>' : `<button data-sel="${k}">Bu arabaya geç</button>`) : `<button data-buy="${k}"${SAVE.para < t.fiyat ? ' disabled' : ''}>Satın al · ${fmtTL(t.fiyat)}</button>`}</div>`; }).join('')
    + `<div class="gcar"><b>Renk</b><br>${Cars.COLORS.map(c => `<button data-col="${c}" style="background:${c};width:30px;height:30px;padding:0;border:2px solid ${c == SAVE.renk ? '#fff' : '#0000'}"></button>`).join(' ')}</div>`;
}
function swapCar() { const old = car, m = makeCar(SAVE.renk, SAVE.cur); m.position.copy(old.position); m.rotation.copy(old.rotation); S.remove(old); car = m; S.add(car); }
// ---------- girdi
const K = {};
addEventListener('keydown', e => { const k = e.key.toLowerCase(); K[k] = 1; if (k.startsWith('arrow') || k == ' ') e.preventDefault();
  if (k == 'm') toggleMap(); if (k == 'c') P.cam = (P.cam + 1) % 3; if (k == 'r') snapToRoad(); if (k == 'g' || k == 'enter') toggleFoot(); if (k == 'escape') { closeMap(); openMenu(); } });
addEventListener('keyup', e => K[e.key.toLowerCase()] = 0);
addEventListener('blur', () => { for (const k in K) K[k] = 0; });
for (const b of document.querySelectorAll('#touch button')) { const k = 't' + b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); K[k] = 1; if (navigator.vibrate) navigator.vibrate(8); }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => K[k] = 0); b.addEventListener('contextmenu', e => e.preventDefault()); }
{ const st = $('steer'), kn = $('knob'); let sid = null, sx = 0;
  let cx0 = 0; const upd = x => { const half = 70; const v = Math.max(-1, Math.min(1, (x - cx0) / half)); kn.style.transform = `translateX(${v * half}px)`; if (onFoot) { P.h += (x - sx) * .0085 * (SAVE.duy || 1); sx = x; K.ts = 0; LOOK.idle = 9; } else K.ts = v; };
  st.addEventListener('pointerdown', e => { e.preventDefault(); st.setPointerCapture(e.pointerId); sid = e.pointerId; const r = st.getBoundingClientRect(); cx0 = Math.max(r.left + 75, Math.min(r.right - 75, e.clientX)); kn.style.left = (cx0 - r.left) + 'px'; sx = e.clientX; upd(e.clientX); });
  st.addEventListener('pointermove', e => { if (e.pointerId === sid) upd(e.clientX); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) st.addEventListener(ev, e => { if (e.pointerId !== sid) return; sid = null; K.ts = 0; kn.style.transform = ''; kn.style.left = '50%'; }); }
$('mini').addEventListener('click', () => { if (place) openMap(); });
$('bgar').onclick = openGarage; $('gx').onclick = () => { $('garage').style.display = 'none'; if (place && !spawnPending) running = true; else openMenu(); };
$('glist').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.buy) { const t = Cars.TYPES[b.dataset.buy]; if (SAVE.para >= t.fiyat) { SAVE.para -= t.fiyat; SAVE.cars.push(b.dataset.buy); SAVE.cur = b.dataset.buy; saveGame(); if (!onFoot) swapCar(); toast(t.ad + ' senin! Hayırlı olsun.'); } }
  if (b.dataset.sel) { SAVE.cur = b.dataset.sel; saveGame(); if (!onFoot) swapCar(); } if (b.dataset.col) { SAVE.renk = b.dataset.col; saveGame(); if (!onFoot) swapCar(); } renderGarage(); };
$('bc').onclick = () => P.cam = (P.cam + 1) % 3; $('bg').onclick = toggleFoot; $('bm').onclick = openMenu; $('br').onclick = snapToRoad; $('bdl').onclick = e => downloadAll(e.currentTarget); $('bopen').onclick = () => { openMap(); };
// ---------- yol sorguları
function nearRoad(x, z, rad = 1) {
  let best = 1e9, seg = null; const i0 = Math.floor(x / GC), j0 = Math.floor(z / GC);
  for (let i = i0 - rad; i <= i0 + rad; i++) for (let j = j0 - rad; j <= j0 + rad; j++) { const a = segGrid.get(i + ',' + j); if (!a) continue;
    for (const s of a) { const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1; let t = ((x - s[0]) * dx + (z - s[1]) * dz) / l2; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(x - s[0] - t * dx, z - s[1] - t * dz) - s[4] / 2; if (d < best) { best = d; seg = s; } } }
  return [best, seg];
}
// Zemin yüksekliği. Köprü, rampa, alt geçit ve tünelde yol yüzeyi; değilse arazi. Üst üste yollarda yRef'e (bulunulan yükseklik) en yakın
// katman seçilir: köprünün altından geçen araba tabliyeye sıçramaz, tüneldeki araba yüzeye çıkmaz. yRef verilmezse en üstteki yol.
let LV = null; // son GH çağrısında üstünde bulunulan profilli yol parçası (yoksa null)
function GH(x, z, yRef) { const h = H(x, z); let cy = 0, cs = null, cd = 1e9, cut = false; const i0 = Math.floor(x / GC), j0 = Math.floor(z / GC);
  for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const a = segGrid.get(i + ',' + j); if (!a) continue;
    for (const s of a) { if (s[8] == null) continue; const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / l2));
      if (Math.hypot(x - s[0] - t * dx, z - s[1] - t * dz) - s[4] / 2 > 0.6) continue; const y = s[8] + (s[9] - s[8]) * t, e = yRef == null ? -y : Math.abs(y - yRef);
      if (s[11] & 1) cut = true; if (e < cd) { cd = e; cy = y; cs = s; } } }
  if (cs && (cut || yRef == null || cd < Math.abs(h - yRef))) { LV = cs; return cy; } LV = null; return h; }
function inBuilding(x, z) { const a = bldGrid.get(gkey(x, z)); if (!a) return false; for (const p of a) if (pip(p, x, z)) { if (p.cem) { const [d, sg] = nearRoad(x, z, 1); if (sg && d < sg[4] / 2 && sg[6] <= 8) continue; } return true; } return false; }
let spawnPending = false, lpMax = 0;
function snapToRoad() {
  let [d, s] = nearRoad(P.x, P.z, 6);
  if (!s) { // en yakın ana yolu bul
    let bd = 1e9; for (const t of tiles.values()) for (const q of t.segs) { const dd = Math.hypot((q[0] + q[2]) / 2 - P.x, (q[1] + q[3]) / 2 - P.z) / (q[6] <= 5 ? 3 : 1); if (dd < bd) { bd = dd; s = q; } }
  }
  if (!s) return false;
  P.x = (s[0] + s[2]) / 2; P.z = (s[1] + s[3]) / 2; P.h = Math.atan2(s[2] - s[0], -(s[3] - s[1])); P.v = 0;
  if (!s[7]) { P.x += Math.cos(P.h) * s[4] / 4; P.z += Math.sin(P.h) * s[4] / 4; }
  P.y = (s[8] != null ? (s[8] + s[9]) / 2 : H(P.x, P.z)) + 0.15; P.lv = s[8] != null ? s : null;
  return true;
}
// ---------- akış
let running = false, place = '', shake = 0;
function openMenu() { running = false; $('menu').style.display = 'flex'; ezanMenu(); }
function ezanMenu() { // menüde ezan ayarı ve bugünün gerçek vakitleri (oyuncunun konumuna göre)
  if (!window.Ezan || !$('ezvol')) return; $('ezvol').value = Ezan.vol; $('ezv').textContent = Ezan.vol ? '%' + Ezan.vol : 'kapalı';
  if (!place) { $('ezvt').textContent = ''; return; }
  const L = new Date(Date.now() + 3 * 3600e3), v = Ezan.vakitler(iMZ(P.z), iMX(P.x), L.getUTCFullYear(), L.getUTCMonth() + 1, L.getUTCDate());
  $('ezvt').textContent = 'Bugün ' + place + ': ' + Object.entries(v.ezan).map(([k, m]) => Ezan.NAMES[k] + ' ' + Ezan.fmt(m)).join(' · ') + (v.ramazan ? ' · Ramazan (sabah ezanı imsakta)' : v.kis && v.kis.uygula ? ' · Kış düzeni (sabah ezanı imsakta)' : '');
}
{ const s = $('duy'); if (s) { s.value = Math.round((SAVE.duy || 1) * 100); const w = () => { $('duyv').textContent = '%' + s.value; }; w(); s.oninput = () => { SAVE.duy = s.value / 100; saveGame(); w(); }; }
  const kb = $('bkay'), ky = $('kaynak'); if (kb && ky) { let dolu = 0; const esc = t => t.replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c])), lnk = t => esc(t).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u.length > 60 ? u.slice(0, 57) + '…' : u}</a>`);
    kb.onclick = () => { ky.style.display = 'flex'; if (dolu) return; dolu = 1; const el = $('kayic');
      const txt = u => fetch(u).then(r => r.ok ? r.text() : '').catch(() => '');
      Promise.all([txt('models/ATIF.txt?v=1'), txt('tex/LICENSE.txt?v=1'), fetch('data/foto_bursa.json?v=2').then(r => r.json()).catch(() => [])]).then(([m, t, f]) => {
        let h = '<h3>Harita verisi</h3><p>Yollar, binalar, alanlar: © OpenStreetMap katkıcıları, ODbL 1.0 — https://www.openstreetmap.org/copyright</p><p>Yükseklik: AWS Terrain Tiles (SRTM ve diğer açık kaynaklar) — https://registry.opendata.aws/terrain-tiles/</p>';
        h += '<h3>Ezan kaydı</h3><p>"Beautiful adhan.ogg" — Adam-synagda — CC0 — https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg</p>';
        h += '<h3>Araç modelleri</h3><p>' + m.trim().split('\n').filter(x => x.trim()).join('</p><p>') + '</p>';
        h += '<h3>Dokular</h3><p>' + (t.trim() || 'Poly Haven (polyhaven.com), CC0') + '</p>';
        h += '<h3>İnsan görselleri</h3><p>Yayalar ve yüzler bu oyun için yapay zekâ ile üretilmiş görsellerdir; gerçek kişileri göstermez.</p>';
        h += '<h3>Bina görünüşleri</h3><p>Bursa merkezindeki elle düzeltilmiş binalar için Panoramax sokak görüntüleri (katkıcıları, CC BY-SA 4.0) yalnızca bakılarak referans alındı; oyunda fotoğraf pikseli kullanılmaz — https://panoramax.fr</p>';
        h += '<h3>Yakındaki gerçek fotoğraflar kartı (Wikimedia Commons)</h3>' + f.map(x => `<p>"${x[2]}" — ${x[3]} — ${x[4]} — https://commons.wikimedia.org/wiki/File:${encodeURIComponent(x[2].replace(/ /g, '_'))}</p>`).join('');
        h += '<h3>Yazılım</h3><p>three.js r128 — MIT — https://threejs.org</p>';
        el.innerHTML = h.split(/(<[^>]+>)/).map(s => s[0] == '<' ? s : lnk(s)).join(''); }); };
    $('kaykap').onclick = () => { ky.style.display = 'none'; }; }
  if ($('surum')) $('surum').textContent = 'sürüm v' + window.__qaVersion; }
if ($('ezvol')) $('ezvol').oninput = e => { Ezan.setVol(+e.target.value); Ezan.unlock(); ezanMenu(); };
$('cities').innerHTML = Object.keys(CITIES).map(c => `<button data-c="${c}">${c}</button>`).join('');
$('cities').onclick = e => { const b = e.target.closest('button'); if (b) teleport(...CITIES[b.dataset.c], b.dataset.c); };
// ---------- denetim (QA) parametreleri: ?cam=enlem,boylam,yön,yükseklik&auto=1&nonpc=1&time=12:00
// Claude bağlantısında sorgu geçmediği için aynı şey # ile de yazılır: #cam-40p1839-29p0622-90-2-auto-nonpc-t1200 (p = ondalık nokta)
// yön: 0 kuzey, 90 doğu (derece); yükseklik: zeminden metre. Hazır olunca window.__qaReady = true olur.
const QA = (() => { const q = {}; for (const kv of location.search.slice(1).split('&')) { const i = kv.indexOf('='); if (kv) q[i < 0 ? kv : kv.slice(0, i)] = i < 0 ? '1' : decodeURIComponent(kv.slice(i + 1)); }
  const h = location.hash.slice(1), m = h.match(/cam-(\d+(?:p\d+)?)-(\d+(?:p\d+)?)-(\d+)-(\d+(?:p\d+)?)/); if (m) q.cam = m.slice(1).map(x => x.replace('p', '.')).join(',');
  if (/(^|-)auto(-|$)/.test(h)) q.auto = '1'; if (/(^|-)snap(-|$)/.test(h)) q.snap = '1'; { const la = h.match(/lookat-(\d+(?:p\d+)?)-(\d+(?:p\d+)?)/); if (la) q.lookat = la[1].replace('p', '.') + ',' + la[2].replace('p', '.'); } if (/(^|-)nonpc(-|$)/.test(h)) q.nonpc = '1'; const t = h.match(/(^|-)t(\d\d)(\d\d)(-|$)/); if (t) q.time = t[2] + ':' + t[3]; return q; })();
window.__H = (la, lo) => [+H(MX(lo), MZ(la)).toFixed(2), +Hn(MX(lo), MZ(la)).toFixed(2), PADS.map(p => p.y)];
window.__balc = () => { const o = []; for (const im of BCH) for (const q of im.userData.q || []) o.push([Math.hypot(q[0] - P.x, q[2] - P.z) | 0, +iMZ(q[2]).toFixed(5), +iMX(q[0]).toFixed(5), q[1] | 0, q[3], +(q[4] * 180 / Math.PI).toFixed(0), im.visible ? 1 : 0, im.count, +(q[1] - H(q[0], q[2])).toFixed(1)]); return o.sort((a, b) => a[0] - b[0]).slice(0, 12); };
window.__ray = (nx, ny) => { const rc = new THREE.Raycaster(); rc.setFromCamera({x: nx, y: ny}, cam); return rc.intersectObjects(S.children, true).slice(0, 4).map(h => { const ch = []; for (let o = h.object; o; o = o.parent) ch.push(o.type + ':' + (o.name || '')); const m = h.object.material; return {d: +h.distance.toFixed(1), p: [+(h.point.x + OX).toFixed(1), +h.point.y.toFixed(1), +(h.point.z + OZ).toFixed(1)], ll: [+iMZ(h.point.z + OZ).toFixed(6), +iMX(h.point.x + OX).toFixed(6)], ch: ch.join('<'), ud: Object.keys(h.object.userData), col: m && m.color ? m.color.getHexString() : null, map: !!(m && m.map), fi: h.faceIndex, n: h.face ? [+h.face.normal.x.toFixed(2), +h.face.normal.y.toFixed(2), +h.face.normal.z.toFixed(2)] : null, inst: h.instanceId}; }); }; window.__inb = (la, lo) => inBuilding(MX(lo), MZ(la)); window.__ph = () => [+P.h.toFixed(3), +LOOK.yaw.toFixed(3), onFoot, +P.v.toFixed(2)];
window.__gh = (la, lo, yRel) => { const x = MX(lo), z = MZ(la), g = H(x, z); return +(GH(x, z, yRel == null ? null : g + yRel) - g).toFixed(2); }; // QA: (enlem, boylam, başvuru yüksekliği) → zeminden yükseklik
if (QA.cam) { const c = QA.cam.split(',').map(Number); if (c.length >= 2 && c.every(isFinite)) { window.__cam = [c[0], c[1], c[2] || 0, c[3] == null ? 1.7 : c[3]]; if (QA.auto == null) QA.auto = '1'; } }
if (QA.auto == '1') { const iv = setInterval(() => { if (!INDEX || !document.querySelector('#cities button')) return; clearInterval(iv); const c = window.__cam; if (c) teleport(c[0], c[1]); else document.querySelector('#cities button').click();
  let ok = 0; const rv = setInterval(() => { ok = !spawnPending && !BGEN && !pending.size ? ok + 1 : 0; if (ok >= 6) { if (QA.snap == '1' && window.__cam) { // snap: en yakın yol eksenine, en çok 25 m; yön korunur
        let bd = 25, bx = null, bz = 0; for (const t of tiles.values()) for (const q of t.segs) { const dx = q[2] - q[0], dz = q[3] - q[1], l2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((P.x - q[0]) * dx + (P.z - q[1]) * dz) / l2)), fx = q[0] + dx * u, fz = q[1] + dz * u, d = Math.hypot(fx - P.x, fz - P.z); if (d < bd) { bd = d; bx = fx; bz = fz; } }
        if (bx != null) { P.x = bx; P.z = bz; window.__cam[0] = iMZ(P.z); window.__cam[1] = iMX(P.x); } }
      if (QA.lookat && window.__cam) { const t = QA.lookat.split(',').map(Number), c = window.__cam; if (t.length == 2 && t.every(isFinite)) c[2] = Math.atan2(MX(t[1]) - MX(c[1]), -(MZ(t[0]) - MZ(c[0]))) * 180 / Math.PI; }
      window.__qaReady = true; clearInterval(rv); } }, 500); }, 200); } // snap: kamera en yakın yolun eksenine oturur
function teleport(lat, lon, name) {
  btAbort(); for (const k of [...tiles.keys()]) dropTile(k); for (const c of traffic) S.remove(c.m); traffic.length = 0; for (const p of peds) freeHuman(p.h); peds.length = 0; for (const c of parked) S.remove(c.m); parked.length = 0; if (onFoot) { onFoot = false; ME.g.visible = false; $('bg').textContent = '🚶 Arabadan in (G)'; } if (wanted) { wanted = null; $('wanted').style.display = 'none'; }
  OX = MX(lon); OZ = MZ(lat); P.x = OX; P.z = OZ; P.v = 0; P.h = 0; place = name || (lat.toFixed(3) + '°K ' + lon.toFixed(3) + '°D');
  $('menu').style.display = 'none'; closeMap(); spawnPending = true; lpMax = 0; running = false; updateTiles();
  cam.position.set(0, 6, 12);
}
function rebase() { // kayan başlangıç: büyük koordinatlarda titremeyi önler
  if (Math.abs(P.x - OX) < 2000 && Math.abs(P.z - OZ) < 2000) return;
  const dx = P.x - OX, dz = P.z - OZ; OX = P.x; OZ = P.z;
  for (const t of tiles.values()) { t.grp.position.x -= dx; t.grp.position.z -= dz; }
  cam.position.x -= dx; cam.position.z -= dz;
}
// ---------- fizik
let tick = 0, curName = '', curCls = 0; const NNM = {x: 1e12, z: 0, n: ''}, nearNm = () => { if (Math.hypot(P.x - NNM.x, P.z - NNM.z) < 12) return NNM.n; NNM.x = P.x; NNM.z = P.z; let bd = 160, bn = ''; for (const t of tiles.values()) for (const r of t.roads || []) { if (!r.name) continue; for (let i = 0; i < r.pts.length; i += 2) { const d = Math.hypot(r.pts[i][0] - P.x, r.pts[i][1] - P.z); if (d < bd) { bd = d; bn = r.name; } } } return NNM.n = bn; }; /* adsız yolda genel ad yerine 70 m içindeki en yakın adlı yol */
function step(dt) {
  const f = K.w || K.arrowup || K.tf, b = K.s || K.arrowdown || K.tb, l = K.a || K.arrowleft || K.tl, r = K.d || K.arrowright || K.tr, hb = K[' '];
  const n = (K.shift || K.n || K.tn) && P.nitro > 0.02 && f;
  const [od, seg] = nearRoad(P.x, P.z); P.off = od > 2;
  const CS = carStat(), CK = CS.hiz / 50, vmax = (n ? 95 : P.off ? 22 : (seg && seg[6] <= 2 ? 70 : 52)) * CK;
  if (f) P.v += (n ? 24 : P.v < 0 ? 20 : (11 * (1 - P.v / vmax) + 2.5) * CS.ivme / 10) * dt;
  else if (b) P.v -= (P.v > 0 ? 26 : 7) * dt;
  else P.v -= Math.sign(P.v) * Math.min(Math.abs(P.v), 3.5 * dt);
  if (hb) P.v -= Math.sign(P.v) * Math.min(Math.abs(P.v), 14 * dt);
  if (P.v > vmax) P.v -= Math.min(P.v - vmax, (P.off ? 25 : 9) * dt);
  P.v = Math.max(-14, P.v);
  P.nitro = Math.max(0, Math.min(1, P.nitro + (n ? -0.24 : 0.04) * dt));
  const ana = Math.abs(K.ts || 0) > 0.05 ? Math.sign(K.ts) * Math.pow(Math.abs(K.ts), 1.4) : 0; const tgt = (ana || ((r ? 1 : 0) - (l ? 1 : 0))) / (1 + Math.abs(P.v) / 70); P.steer += (tgt - P.steer) * Math.min(1, dt * (ana ? 10 : 7));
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
  const gy = GH(nx, nz, P.y - .15), lv = LV, stepL = Math.hypot(nx - P.x, nz - P.z);
  if ((!(lv && (lv[11] & 2)) && (inBuilding(nx, nz) || H(nx, nz) < -0.5) && nearRoad(nx, nz)[0] > 0 && !lv) || Math.abs(gy - (P.y - .15)) > 1.2 + stepL * .6) { P.v *= -0.3; shake = 0.6; } // bina / deniz; ya da köprü-rampa kenarı, istinat duvarı
  else { P.x = nx; P.z = nz; }
  if (seg && !P.off) { curName = seg[5]; curCls = seg[6]; } else if (P.off) { curName = ''; curCls = 0; }
  return n;
}
const LOOK = {yaw: 0, pitch: 0, drag: null, idle: 0};
{ const cv = R.domElement; cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => { if (!place) return; cv.setPointerCapture(e.pointerId); LOOK.drag = [e.pointerId, e.clientX, e.clientY]; LOOK.idle = 0; });
  cv.addEventListener('pointermove', e => { if (!LOOK.drag || LOOK.drag[0] !== e.pointerId) return; LOOK.yaw += (e.clientX - LOOK.drag[1]) / innerWidth * Math.PI * 2 * (SAVE.duy || 1); LOOK.pitch = Math.max(-0.5, Math.min(0.9, LOOK.pitch + (e.clientY - LOOK.drag[2]) / innerHeight * 2)); LOOK.drag[1] = e.clientX; LOOK.drag[2] = e.clientY; LOOK.idle = 0; });
  for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, e => { if (LOOK.drag && LOOK.drag[0] === e.pointerId) LOOK.drag = null; });
  cv.addEventListener('dblclick', () => { LOOK.yaw = 0; LOOK.pitch = 0; }); let lt = 0; cv.addEventListener('pointerup', () => { const n = performance.now(); if (n - lt < 300) { LOOK.yaw = 0; LOOK.pitch = 0; } lt = n; });
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (k == 'q') { LOOK.yaw -= 0.15; LOOK.idle = 0; } if (k == 'e') { LOOK.yaw += 0.15; LOOK.idle = 0; } if (k == 'v') LOOK.yaw = 0; }); }
function camUpdate(dt, n) {
  const fx = Math.sin(P.h + LOOK.yaw), fz = -Math.cos(P.h + LOOK.yaw), sp = Math.abs(P.v), lx = P.x - OX, lz = P.z - OZ;
  const cfg = onFoot ? [[3.6, 1.95], [7.5, 3.6], [0.12, 1.62]][P.cam] : [[9, 3.6], [16, 7.5], [0.3, 1.25]][P.cam];
  if (!LOOK.drag) { LOOK.idle += dt; if (LOOK.idle > 1.6 && (sp > 1 || onFoot && sp > .3)) { const k = Math.min(1, dt * 2.2); LOOK.yaw -= (((LOOK.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * k; LOOK.pitch -= LOOK.pitch * k; } } // bakmayı bırakınca gidiş yönüne dön
  if (P.cam == 2) cam.position.set(lx + fx * 0.3, P.y + cfg[1], lz + fz * 0.3);
  else { const k = LOOK.drag ? 1 : Math.min(1, dt * 5), cp = Math.cos(LOOK.pitch); let cd = cfg[0] * cp, wallHit = false; for (let dd = Math.min(cd, 1); dd <= cd + .01; dd += .5) if (inBuilding(P.x - fx * dd, P.z - fz * dd)) { cd = Math.max(.5, dd - .7); wallHit = true; break; } // M-a: kamera duvarın içine girmez, oyuncuya doğru çekilir
    const kc = wallHit ? 1 : k; cam.position.x += (lx - fx * cd - cam.position.x) * kc; cam.position.z += (lz - fz * cd - cam.position.z) * kc; const under = P.lv && (P.lv[11] & 3); let cy = P.y + cfg[1] + Math.sin(LOOK.pitch) * cfg[0]; if (!under) cy = Math.max(cy, H(cam.position.x + OX, cam.position.z + OZ) + 1.5); else if (P.lv[11] & 2) cy = Math.min(cy, P.y + TUN_H - 1.1); cam.position.y += (cy - cam.position.y) * k; }
  if (shake > 0) { cam.position.x += (Math.random() - .5) * shake; cam.position.y += (Math.random() - .5) * shake * 0.5; shake = Math.max(0, shake - dt * 2); }
  cam.lookAt(lx + fx * 8, P.y + (onFoot ? 1.45 : 1.3) + Math.sin(P.pitch) * 8 - (P.cam == 2 ? Math.sin(LOOK.pitch) * 8 : 0), lz + fz * 8); if (window.__cam) { car.visible = false; if (ME.g) ME.g.visible = false; const f = window.__cam, cx = MX(f[1]) - OX, cz = MZ(f[0]) - OZ, a = f[2] * Math.PI / 180, y = GH(MX(f[1]), MZ(f[0]), f[3] < 4 ? H(MX(f[1]), MZ(f[0])) + gkd(MX(f[1]), MZ(f[0])) : null) + f[3]; /* V-21: vadide alçak QA kamerası köprü kotunda durur */ cam.position.set(cx, y, cz); if (QA.ust == '1') cam.lookAt(cx + Math.sin(a) * .5, y - 100, cz - Math.cos(a) * .5); else cam.lookAt(cx + Math.sin(a) * 50, y - (f[3] > 10 ? f[3] * .6 : 1), cz - Math.cos(a) * 50); } // ust=1: tam tepeden (kuzey yukarı)
  if (window.__fly) { const f = window.__fly; const [hx, hz] = [MX(f[1]) - OX, MZ(f[0]) - OZ]; cam.position.set(hx + f[3], H(MX(f[1]), MZ(f[0])) + f[2], hz + f[4]); cam.lookAt(hx, H(MX(f[1]), MZ(f[0])) + (f[2] < 20 ? 1.2 : 15), hz); }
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
  g.restore();
  { // bakış yönü: oktan ayrı, hafif parıltılı ışık konisi
    const R0 = w * .44, pul = .85 + Math.sin(performance.now() / 380) * .15, gr = g.createRadialGradient(w / 2, w / 2, 4, w / 2, w / 2, R0);
    gr.addColorStop(0, `rgba(255,246,190,${.75 * pul})`); gr.addColorStop(.45, `rgba(255,226,120,${.35 * pul})`); gr.addColorStop(1, 'rgba(255,214,90,0)');
    g.save(); g.translate(w / 2, w / 2); g.rotate(LOOK.yaw); g.translate(-w / 2, -w / 2); g.globalCompositeOperation = 'lighter'; g.shadowColor = 'rgba(255,230,140,.9)'; g.shadowBlur = 10;
    g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, w / 2); g.arc(w / 2, w / 2, R0, -Math.PI / 2 - .48, -Math.PI / 2 + .48); g.closePath(); g.fill(); g.restore(); }
  g.fillStyle = onFoot ? '#2f7de1' : '#e30a17'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, w / 2 - 9); g.lineTo(w / 2 + 7, w / 2 + 7); g.lineTo(w / 2 - 7, w / 2 + 7); g.closePath(); g.fill(); g.stroke();
}
// ---------- büyük harita (genel bakış verisi)
const OV = new Map(); let ovLoading = false, mapView = {cx: 35, cy: 39, s: 70};
const mc = $('mapc');
function loadOverview() {
  if (ovLoading || !INDEX) return; ovLoading = true;
  loadBin('data/ov.txt').then(all => { for (const k in all) { const j = all[k]; const roads = j.map(([cls, name, q]) => { const pts = []; let x = 0, y = 0; for (let i = 0; i < q.length; i += 2) { x += q[i]; y += q[i + 1]; pts.push([x / 1e5, y / 1e5]); } return {cls, pts}; }); OV.set(k, roads); } drawMap(); }).catch(() => { ovLoading = false; });
}
function openMap() { $('menu').style.display = 'none'; running = false; $('map').style.display = 'flex'; loadOverview(); if (place) { mapView.cx = iMX(P.x); mapView.cy = iMZ(P.z); mapView.s = 9000; } pick = null; $('mgo').style.display = 'none'; requestAnimationFrame(drawMap); }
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
  if (mapView.s > 2500) { g.strokeStyle = '#8fa4ae'; g.lineWidth = 1.2; g.beginPath(); for (const t of tiles.values()) for (const sg of t.segs) { const [x0, y0] = mproj(iMX(sg[0]), iMZ(sg[1]), W, H), [x1, y1] = mproj(iMX(sg[2]), iMZ(sg[3]), W, H); g.moveTo(x0, y0); g.lineTo(x1, y1); } g.stroke(); }
  if (mapView.s > 1200) for (const [kk, col, lw] of [[7, '#b9a6ff', 1.6], [13, '#e30a17', 2.4], [8, '#e30a17', 2.4], [9, '#ff7b29', 2], [10, '#2fb54a', 2], [11, '#ffffff', 4], [12, '#d9c56a', 1.4]]) { g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(kk == 13 ? [6, 4] : []); g.beginPath();
    for (const t of tiles.values()) for (const [k, ps] of t.rails || []) { if (k != kk) continue; ps.forEach((p, i) => { const [x, y] = mproj(iMX(p[0]), iMZ(p[1]), W, H); i ? g.lineTo(x, y) : g.moveTo(x, y); }); } g.stroke(); } g.setLineDash([]);
  if (pick) { const [x, y] = mproj(pick[1], pick[0], W, H); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(x, y); g.arc(x, y - 16, 9, Math.PI * 0.8, Math.PI * 2.2); g.closePath(); g.fill(); }
  if (place) { const [x, y] = mproj(iMX(P.x), iMZ(P.z), W, H); g.fillStyle = '#e30a17'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.stroke(); }
  if (!OV.size) { g.fillStyle = '#fff'; g.fillText('Yol ağı yükleniyor…', W / 2, H / 2); }
}
let drag = null, moved = 0; const ptrs = new Map();
mc.addEventListener('pointerdown', e => { mc.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); drag = [e.clientX, e.clientY]; moved = 0; });
mc.addEventListener('pointermove', e => { if (!ptrs.has(e.pointerId)) return; const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size == 2) { const [a, b] = [...ptrs.values()]; const others = [...ptrs.entries()].find(([k]) => k != e.pointerId)[1]; const d0 = Math.hypot(prev[0] - others[0], prev[1] - others[1]), d1 = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d0 > 0) mapView.s = Math.max(20, Math.min(60000, mapView.s * Math.pow(d1 / d0, 0.8))); moved += 10; pinched = true; }
  else if (!pinched) { const dx = e.clientX - prev[0], dy = e.clientY - prev[1]; moved += Math.abs(dx) + Math.abs(dy); mapView.cx -= dx / mapView.s; mapView.cy += dy / mapView.s / 1.3; }
  drawMap(); });
let pinched = false, pick = null;
mc.addEventListener('pointerup', e => { ptrs.delete(e.pointerId); if (ptrs.size) return; if (moved < 12 && !pinched) { const r = mc.getBoundingClientRect(), W = r.width, H = r.height; pick = [mapView.cy - (e.clientY - r.top - H / 2) / mapView.s / 1.3, mapView.cx + (e.clientX - r.left - W / 2) / mapView.s]; $('mgo').style.display = 'flex'; drawMap(); } pinched = false; });
mc.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); pinched = false; });
$('mgoy').onclick = () => { if (!pick) return; const p = pick; pick = null; $('mgo').style.display = 'none'; teleport(p[0], p[1]); };
$('mgon').onclick = () => { pick = null; $('mgo').style.display = 'none'; drawMap(); };
const mzoom = f => { mapView.s = Math.max(20, Math.min(60000, mapView.s * f)); drawMap(); };
$('mzi').onclick = () => mzoom(2); $('mzo').onclick = () => mzoom(0.5); $('mme').onclick = () => { if (place) { mapView.cx = iMX(P.x); mapView.cy = iMZ(P.z); mapView.s = Math.max(mapView.s, 8000); drawMap(); } };
mc.addEventListener('wheel', e => { e.preventDefault(); const f = Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0012); const r = mc.getBoundingClientRect(); const mx = (e.clientX - r.left - r.width / 2) / mapView.s, my = (e.clientY - r.top - r.height / 2) / mapView.s / 1.3; mapView.cx += mx * (1 - 1 / f); mapView.cy -= my * (1 - 1 / f); mapView.s = Math.max(20, Math.min(60000, mapView.s * f)); drawMap(); }, {passive: false});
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
      const r = await fetch(`https://graph.mapillary.com/images?access_token=${encodeURIComponent(tok)}&fields=id,computed_geometry,computed_compass_angle,captured_at,is_pano,camera_type&bbox=${lon - d},${lat - d},${lon + d},${lat + d}&limit=30`);
      const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || ('HTTP ' + r.status));
      let bd = 1e9; for (const im of j.data || []) { const c = im.computed_geometry && im.computed_geometry.coordinates; if (!c) continue;
        const wx = MX(c[0]), wz = MZ(c[1]), rd = nearRoad(wx, wz, 1)[0], dist = Math.hypot(wx - P.x, wz - P.z);
        if (rd > 6) continue; // yolda çekilmemiş (avlu, bina içi, park) fotoğrafları atla
        const hasA = im.computed_compass_angle != null, da = hasA ? Math.abs((((im.computed_compass_angle - P.h * 180 / Math.PI) % 360) + 540) % 360 - 180) / 180 : 0.6;
        const age = im.captured_at ? (Date.now() - im.captured_at) / 3.15e10 : 8;
        const sc = dist + (im.is_pano ? da * 8 : da * 40) + Math.max(0, rd) * 4 + Math.min(age, 12) * 2.5 + (im.camera_type == 'fisheye' ? 15 : 0);
        if (sc < bd) { bd = sc; best = im; } }
      if (best) break;
    }
    if (!photoOn) return;
    if (!best) { $('phs').textContent = 'Bu sokağın fotoğrafı henüz yok. Sağdaki tuşla sen ekleyebilirsin.'; return; }
    $('phs').textContent = 'Oklarla sokakta ilerle';
    if (!mlyViewer) { mlyViewer = new mapillary.Viewer({accessToken: tok, container: 'mly', imageId: best.id, component: {cover: false}}); addEventListener('resize', () => mlyViewer && mlyViewer.resize()); }
    else { mlyViewer.resize(); await mlyViewer.moveTo(best.id); }
  } catch (e) { $('phs').textContent = 'Hata: ' + e.message + (/token|OAuth|auth/i.test(e.message) ? ' (anahtarı kontrol et)' : ''); if (/token|OAuth|auth/i.test(e.message)) { try { localStorage.removeItem('mly_token'); } catch (x) {} } }
}
function closePhoto() { photoOn = false; $('photo').style.display = 'none'; if (place && !spawnPending) running = true; }
$('phx').onclick = closePhoto; $('phadd').onclick = () => $('phhelp').style.display = 'flex'; $('phhx').onclick = () => $('phhelp').style.display = 'none'; $('phcancel').onclick = closePhoto;
$('phsave').onclick = () => { const t = $('phtok').value.trim(); if (!t) return; try { localStorage.setItem('mly_token', t); } catch (e) {} openPhoto(); };
// fotoğraf modu (Mapillary) düğmesi ve F kısayolu kullanıcının isteğiyle kaldırıldı
if (INGAME_PHOTO) { const b = $('bph'); b.removeAttribute('href'); b.removeAttribute('target'); b.removeAttribute('rel'); b.style.cursor = 'pointer'; b.textContent = MOBILE ? '📷' : '📷 Fotoğraf (F)'; b.onclick = e => { e.preventDefault(); openPhoto(); }; }
// ---------- döngü
function loadProgress() { // açılış yükleme çubuğu: dizin → oyuncunun karosunun dosyası (indirme) → açma → kurulum
  let t = 'Harita yükleniyor…', f = .03;
  if (INDEX && wantKeys.length) { const bk = (wantKeys[0][0] >> 2) + '_' + (wantKeys[0][1] >> 2), fid = INDEX.t[bk], d = fid == null ? null : dlProg.get(fid);
    if (bundles.has(bk) || fid == null) { t = 'Şehir kuruluyor…'; f = .86 + .13 * btFrac; } else if (d == 1) { t = 'Harita açılıyor…'; f = .86; } else if (d != null) f = .05 + .78 * d; else f = .05; }
  lpMax = Math.max(lpMax, f); return [t, lpMax];
}
let last = performance.now(), loadWait = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); frameMs = now - last; last = now; let n = false;
  if (place) {
    if (window.__warp) { P.x += window.__warp[0]; P.z += window.__warp[1]; window.__warp = null; updateTiles(); rebase(); } // hata ayıklama: oyuncuyu metre cinsinden kaydır (karo akışı testi)
    const missing = buildStep();
    if (spawnPending) { const [lt, lf] = loadProgress(); $('st').style.display = 'block'; $('st').classList.add('ld'); $('st').textContent = lt + ' %' + Math.round(lf * 100); $('lb').style.display = 'block'; $('lb').firstChild.style.width = (lf * 100).toFixed(1) + '%'; loadWait += dt;
      if ((wantKeys.length && tiles.has(wantKeys[0][0] + '_' + wantKeys[0][1]) && tiles.get(wantKeys[0][0] + '_' + wantKeys[0][1]).segs.length) || (missing == 0 && wantKeys.every(([x, y]) => tiles.has(x + '_' + y))) || loadWait > 20) { spawnPending = false; loadWait = 0; $('lb').style.display = 'none'; $('st').classList.remove('ld'); if (!snapToRoad()) { $('st').textContent = 'Burada yol yok, haritadan başka bir yer seç.'; setTimeout(() => $('st').style.display = 'none', 3000); } else $('st').style.display = 'none'; running = true; } }
    else if (missing && !tiles.has(wantKeys[0][0] + '_' + wantKeys[0][1])) { $('st').style.display = 'block'; $('st').textContent = 'Bölge yükleniyor…'; } else $('st').style.display = 'none';
    if (!spawnPending && !peopleLoaded && missing == 0) { peopleLoaded = true; setTimeout(loadPeople, 1500); }
    if (running) { n = onFoot ? stepFoot(dt) : step(dt); checkRedLight(dt); earn(dt); if (tick % 6 == 0) updateSignals(); if (!onFoot) spin(car, P.v * dt); if (tick % (QA.cam ? 2 : peds.length < PED_MAX / 2 ? 8 : 25) == 0) spawnPed(); stepPeds(dt); if (tick % 20 == 0) { updateTiles(); rebase(); } if (tick % (QA.cam ? 3 : 40) == 0) spawnTraffic(); stepTraffic(dt); tick++; }
    if (onFoot) { P.y += (walkY(P.x, P.z) - P.y) * Math.min(1, dt * 12); P.lv = LV; P.pitch = 0; lastH = H(P.x, P.z);
      car.position.set(PK.x - OX, PK.y, PK.z - OZ); car.rotation.order = 'YXZ'; car.rotation.x = PK.pitch; car.rotation.y = -PK.h; car.rotation.z = 0;
      ME.g.position.set(P.x - OX, P.y, P.z - OZ); ME.g.rotation.y = -P.h; ME.g.visible = P.cam != 2; meReady(); if (ME.photo) People.pose(ME, dt, Math.abs(P.v)); }
    else { const yr = P.y - 0.15, gf = GH(P.x + Math.sin(P.h) * 2, P.z - Math.cos(P.h) * 2, yr), gb = GH(P.x - Math.sin(P.h) * 2, P.z + Math.cos(P.h) * 2, yr); P.y = GH(P.x, P.z, yr) + 0.15; P.lv = LV; lastH = H(P.x, P.z); P.pitch += (Math.atan2(gf - gb, 4) - P.pitch) * 0.3; P.pitch = Math.max(-.42, Math.min(.42, P.pitch));
    car.position.set(P.x - OX, P.y, P.z - OZ); car.rotation.order = 'YXZ'; car.rotation.x = P.pitch; car.rotation.y = -(P.h - P.slip); car.rotation.z = -P.steer * Math.min(1, Math.abs(P.v) / 40) * 0.06; }
    for (const c of KP.values()) { c.y = H(c.x, c.z) + .2; c.m.position.set(c.x - OX, c.y, c.z - OZ); if (c.pt == null) { const sx = Math.sin(c.h) * 1.6, sz = -Math.cos(c.h) * 1.6; c.pt = Math.max(-.35, Math.min(.35, Math.atan2(H(c.x + sx, c.z + sz) - H(c.x - sx, c.z - sz), 3.2))); } c.m.rotation.order = 'YXZ'; c.m.rotation.x = c.pt; c.m.rotation.y = -c.h; c.m.rotation.z = c.bus ? 0 : .02; if (!onFoot) { const dp = Math.hypot(P.x - c.x, P.z - c.z); if (dp < 2.6) { P.x += (P.x - c.x) / (dp || 1) * (2.6 - dp); P.z += (P.z - c.z) / (dp || 1) * (2.6 - dp); P.v *= .92; } } }
    for (const c of parked) { c.m.position.set(c.x - OX, c.y, c.z - OZ); c.m.rotation.y = -c.h; }
    camUpdate(dt, n); sun.position.set(P.x - OX + 300, 500, P.z - OZ + 150); sun.target.position.set(P.x - OX, 0, P.z - OZ); sun.target.updateMatrixWorld();
    ground.position.set(P.x - OX, P.y - 40, P.z - OZ);
    $('sv').textContent = Math.round(Math.abs(P.v) * 3.6); if (tick % 10 == 0) $('para').textContent = '💰 ' + fmtTL(SAVE.para); $('nf').style.width = (P.nitro * 100) + '%';
    $('ist').textContent = parkAd(P.x, P.z) || curName || (P.off ? 'Yol dışı' : nearNm() || NAMES[curCls] || place); $('isn').textContent = place + ' · ' + iMZ(P.z).toFixed(4) + '°K ' + iMX(P.x).toFixed(4) + '°D';
    mini();
    if (!INGAME_PHOTO && tick % 30 == 0) $('bph').href = 'https://www.mapillary.com/app/?lat=' + iMZ(P.z).toFixed(6) + '&lng=' + iMX(P.x).toFixed(6) + '&z=18';
  }
  if (place && window.Ezan) Ezan.update(dt, {lat: iMZ(P.z), lon: iMX(P.x), cam, OX, OZ, tiles});
  if (!(chkN++ % 2)) chunkVis();
  R.render(S, cam); requestAnimationFrame(loop);
}
cam.position.set(0, 50, 100); cam.lookAt(0, 0, 0);
requestAnimationFrame(loop);
}
