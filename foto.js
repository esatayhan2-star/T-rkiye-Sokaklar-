// Gerçek fotoğraf kutusu: oyuncunun yakınında çekilmiş, açık lisanslı Wikimedia Commons fotoğrafını küçük bir kartta gösterir.
// Fotoğraflar depoda tutulmaz; küçük resim Commons'tan doğrudan gelir, yazar ve lisans her zaman kartta yazar.
(() => {
  let L = null, cur = null, off = true, box, cells = null, btn; // kart varsayılan kapalı; yalnız Menü → "Yakındaki gerçek fotoğraflar" ile açılır
  const C = 0.002, key = (a, o) => Math.floor(a / C) + '_' + Math.floor(o / C);
  function ui() {
    box = document.createElement('div');
    box.style.cssText = 'position:fixed;right:14px;top:66px;width:min(36vw,250px);z-index:4;background:#0d1418e6;border-radius:10px;overflow:hidden;display:none;font:12px/1.3 system-ui,sans-serif;color:#dfe8ee;box-shadow:0 4px 14px #0008';
    box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 8px;font-weight:700;color:#ffd24a"><span>📷 Gerçek fotoğraf</span><b id="fotx" style="cursor:pointer;padding:0 4px">✕</b></div><a id="fota" target="_blank" rel="noopener"><img id="foti" alt="" style="display:block;width:100%;max-height:190px;object-fit:cover;background:#222"></a><div id="fott" style="padding:5px 8px 7px"></div>';
    document.body.appendChild(box);
    const lab = () => { btn.textContent = '📷 Yakındaki gerçek fotoğraflar: ' + (off ? 'kapalı' : 'açık'); };
    box.querySelector('#fotx').onclick = () => { off = true; box.style.display = 'none'; lab(); };
    const mb = document.querySelector('#menu .box'); btn = document.createElement('button'); btn.style.cssText = 'display:block;margin:10px auto 0;font-size:14px'; btn.title = 'Yakınında çekilmiş açık lisanslı Wikimedia Commons fotoğrafını, yazarı ve lisansıyla küçük bir kartta gösterir';
    btn.onclick = () => { off = !off; cur = null; if (off) box.style.display = 'none'; lab(); }; lab(); if (mb) mb.appendChild(btn);
  }
  function tick() {
    if (off || !L || !window.__pos || getComputedStyle(document.getElementById('menu')).display != 'none') { if (box) box.style.display = 'none'; return; }
    const p = window.__pos(); if (!p || !isFinite(p[0])) return;
    const la = p[0], lo = p[1], kx = Math.cos(la * Math.PI / 180); let best = null, bd = 70;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = cells[key(la + i * C, lo + j * C)]; if (a) for (const f of a) { const d = Math.hypot((f[0] - la) * 111000, (f[1] - lo) * 111000 * kx); if (d < bd) { bd = d; best = f; } } }
    if (!best) { if (cur && bd >= 70) { cur = null; box.style.display = 'none'; } return; }
    if (best == cur) return; cur = best;
    const t = best[2], page = 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(t.replace(/ /g, '_'));
    const im = box.querySelector('#foti'); im.onerror = () => { box.style.display = 'none'; }; im.onload = () => { if (!off) box.style.display = 'block'; };
    const u = encodeURIComponent(t.replace(/ /g, '_')); im.src = 'https://upload.wikimedia.org/wikipedia/commons/thumb/' + best[5][0] + '/' + best[5] + '/' + u + '/500px-' + u;
    box.querySelector('#fota').href = page;
    const d = box.querySelector('#fott'); d.textContent = ''; const b = document.createElement('div'); b.textContent = t.replace(/\.[a-z]+$/i, '').replace(/ - panoramio.*$/i, ''); b.style.fontWeight = '600';
    const s = document.createElement('div'); s.style.cssText = 'opacity:.75;font-size:11px;margin-top:2px'; s.textContent = '© ' + (best[3] || 'bilinmiyor') + ' · ' + best[4] + ' · Wikimedia Commons · ' + Math.round(bd) + ' m';
    d.appendChild(b); d.appendChild(s);
  }
  addEventListener('load', () => {
    fetch('data/foto_bursa.json?v=2').then(r => r.json()).then(j => { L = j; cells = {}; for (const f of L) (cells[key(f[0], f[1])] = cells[key(f[0], f[1])] || []).push(f); ui(); setInterval(tick, 1500); }).catch(() => {});
  });
})();
