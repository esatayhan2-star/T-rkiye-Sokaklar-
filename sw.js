// Türkiye Sokakları — Service Worker: oyun dosyaları, dokular, yüzler, kişiler ve sesler cihazda saklanır.
// İkinci açılış internetten beklemez. Harita verisi (data/p) oyunun kendi Cache API deposunda ('ts-harita') durur.
// Sürüm, kayıt adresindeki ?v= değerinden gelir (index.html'deki sürümle aynı): sürüm değişince eski depo silinir.
const VER = new URL(location.href).searchParams.get('v') || '0', V = 'ts-static-v' + VER;
const CORE = ['./', 'index.html', ...['config', 'human', 'horse', 'cars', 'ezan', 'people', 'game', 'foto'].map(n => n + '.js?v=' + VER),
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ts-static-') && k != V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const same = u => u.origin == location.origin;
const keep = (req, r) => { if (r.ok) { const cl = r.clone(); caches.open(V).then(c => c.put(req, cl)).catch(() => {}); } return r; };
// değişmeyen içerik: önce önbellek (sürümlü betikler, dokular, yüzler, kişiler, sesler, three.js, yazı tipleri)
const immutable = u => (same(u) && (/\.(webp|jpg|png|mp3|ogg|woff2?)$/.test(u.pathname) || /[?&]v=\d+/.test(u.search))) || /cdnjs\.cloudflare\.com|fonts\.gstatic\.com/.test(u.host);
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method != 'GET' || e.request.headers.has('range') || /\/data\/p\//.test(u.pathname) || /\/sw\.js$/.test(u.pathname)) return;
  if (immutable(u)) e.respondWith(caches.match(e.request).then(h => h || fetch(e.request).then(r => keep(e.request, r))));
  else if (same(u)) // html, json, sürümsüz dosya: önce ağ, çevrimdışıysa önbellek
    e.respondWith(fetch(e.request).then(r => keep(e.request, r)).catch(() => caches.match(e.request).then(h => h || new Response('', {status: 504}))));
});
