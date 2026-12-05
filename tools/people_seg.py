"""Gemini/fotoğraf kişi görsellerini (düz açık gri arka plan) people/ biçimine çevirir.
Kullanım: python3 tools/people_seg.py <kaynak_klasör> <önek> [ilk_id]
Kaynak: kisi_NN_{on,yan,arka}.png  ->  people/pNNNNN_{on,yan,arka}.webp (RGBA, 512 px yükseklik, kişiye kırpılmış) + people.json kaydı
"""
import sys, os, json, glob, re
import numpy as np
from PIL import Image
from scipy import ndimage as nd

def bg_model(a, mask):
    """arka planı ikinci derece 2B polinomla modelle (kanal başına)"""
    h, w, _ = a.shape
    yy, xx = np.mgrid[0:h, 0:w]; X = xx / w; Y = yy / h
    A = np.stack([np.ones_like(X), X, Y, X * X, Y * Y, X * Y], -1)
    idx = np.where(mask.ravel())[0]
    if len(idx) > 40000: idx = idx[np.random.default_rng(0).choice(len(idx), 40000, replace=False)]
    M = A.reshape(-1, 6)[idx]; out = np.zeros_like(a)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(M, a.reshape(-1, 3)[idx, c], rcond=None); out[..., c] = A @ coef
    return out

def segment(path):
    im = Image.open(path).convert('RGB'); a = np.asarray(im).astype(np.float32); h, w, _ = a.shape
    # arka plan: her satırda sol ve sağ kenar şeridinin medyanı, aradaki x için doğrusal geçiş
    k = max(6, w // 25)
    Lc = np.median(a[:, :k], 1); Rc = np.median(a[:, -k:], 1)
    Lc = nd.median_filter(Lc, size=(5, 1)); Rc = nd.median_filter(Rc, size=(5, 1))
    t = (np.arange(w) / (w - 1))[None, :, None]
    bg = Lc[:, None, :] * (1 - t) + Rc[:, None, :] * t
    drow = np.sqrt(((a - bg) ** 2).sum(-1))
    m = np.zeros((h, w), bool); m[:, :12] = m[:, -12:] = True; m[:10] = True
    for _ in range(3):
        bgp = bg_model(a, m); d = np.sqrt(((a - bgp) ** 2).sum(-1)); m = (d < 14) & (np.arange(h)[:, None] < h * .72)
    lum, blum = a.mean(-1), bg.mean(-1)
    chroma = np.abs((a - a.mean(-1, keepdims=True)) - (bg - bg.mean(-1, keepdims=True))).sum(-1)
    low = np.arange(h)[:, None] > h * .72
    # gölge ve zemin: renk tonu nötr, yalnız alt bölgede; koyu gölge ya da açık zemin
    shadow = low & (chroma < 14) & (lum > blum * .55) & (lum < blum * 1.25)
    gx = np.abs(nd.sobel(lum, 1)) + np.abs(nd.sobel(lum, 0))
    # yerel doku: düz arka plan çok pürüzsüz; beyaz önlük gibi arka planla aynı renkte giysi kıvrım/kenar taşır
    mu = nd.uniform_filter(lum, 5); sd5 = np.sqrt(np.maximum(nd.uniform_filter(lum * lum, 5) - mu * mu, 0))
    dark = (shadow & (lum < blum * .97)) | ((np.arange(h)[:, None] > h * .86) & (chroma < 10) & (lum > blum * .85) & (lum < blum * 1.2) & (sd5 < 6) & (gx < 60))  # gölge ve açık zemin            # gölge: arka plandan koyu (önlük/beyaz giysi değil)
    cand = (((d < 16) & (gx < 40)) | (low & (drow < 18) & (gx < 45)) | (shadow & (gx < 45))) & (sd5 < 2.5) | dark
    # kenardan bağlı arka plan
    # dar kanalları kes (önlük gibi arka planla aynı renkli giysiye sızma olmasın), sonra kenardan bağlı olanı geri büyüt
    co = nd.binary_opening(cand, iterations=3)
    lab, _ = nd.label(co)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bgm = np.isin(lab, list(border))
    for _ in range(4): bgm = nd.binary_dilation(bgm) & cand
    # alt bölge (bacak arası zemin): kanal kesmeden, kenara/arka plana bağlı aday bölgeler
    lab2, _ = nd.label(cand & low)
    hit = set(np.unique(lab2[bgm & low])) | set(np.unique(np.concatenate([lab2[-1], lab2[:, 0], lab2[:, -1]])))
    hit.discard(0); bgm |= np.isin(lab2, list(hit))
    # zemin lekeleri: alt bölgede, bacak hizasının dışındaki nötr açık pikseller
    ys = int(h * .84); cols = np.where(~bgm[ys])[0]
    if len(cols):
        mg = int(h * .08); out = np.ones(w, bool); out[max(0, cols.min() - mg):cols.max() + mg] = False
        bgm |= low & (chroma < 14) & (lum > blum * .85) & out[None, :]
    fg = ~bgm
    fg = nd.binary_opening(fg, iterations=1)
    # alt bölgede ince yatay çizgiler (zemin-duvar birleşimi) gitsin
    thin = fg & ~nd.binary_opening(fg, structure=np.ones((7, 1), bool)); fg &= ~(thin & low)
    lab, n = nd.label(fg)
    if n == 0: raise RuntimeError('kişi yok ' + path)
    sizes = nd.sum(fg, lab, range(1, n + 1)); fg = lab == (1 + int(np.argmax(sizes)))
    fg = nd.binary_fill_holes(fg)
    # yumuşak kenar alfa
    alpha = nd.gaussian_filter(fg.astype(np.float32), .7)
    alpha = np.clip((alpha - .15) / .7, 0, 1)
    return a.astype(np.uint8), (alpha * 255).astype(np.uint8)

def to_people(rgb, al, H=512):
    ys, xs = np.where(al > 40); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    pad = 4; x0 = max(0, x0 - pad); x1 = min(rgb.shape[1], x1 + pad)
    rgba = np.dstack([rgb, al])[y0:y1, x0:x1]
    img = Image.fromarray(rgba, 'RGBA'); s = H / img.height
    img = img.resize((max(8, round(img.width * s)), H), Image.LANCZOS)
    return img, y1 - y0

if __name__ == '__main__':
    src, pref = sys.argv[1], sys.argv[2]; first = int(sys.argv[3]) if len(sys.argv) > 3 else None
    out = os.path.join(os.path.dirname(__file__), '..', 'people'); jf = os.path.join(out, 'people.json')
    L = json.load(open(jf)); nid = first if first is not None else max([e['id'] for e in L] + [-1]) + 1
    keys = sorted({re.match(r'(.*)_(on|yan|arka)\.png$', os.path.basename(f)).group(1) for f in glob.glob(src + '/*_on.png')})
    dbg = []
    for k in keys:
        ent = {'id': nid, 'src': f'{pref}:{k}', 'v': {}}; hp = []
        for v in ('on', 'yan', 'arka'):
            rgb, al = segment(f'{src}/{k}_{v}.png'); img, hpx = to_people(rgb, al)
            fn = f'p{nid:05d}_{v}.webp'; img.save(os.path.join(out, fn), 'WEBP', quality=88, method=6)
            ent['v'][v] = [fn, img.width]; hp.append(hpx); dbg.append(img)
        ent['hpx'] = int(np.median(hp)); ent['ph'] = 400.0; ent['r'] = round(ent['hpx'] / 400, 3)
        L = [e for e in L if e['id'] != nid] + [ent]; print(k, '->', nid, ent['v']); nid += 1
    json.dump(L, open(jf, 'w'), ensure_ascii=False)
    # kontrol sayfası: dama tahtası üstünde
    W = sum(i.width // 2 for i in dbg); S = Image.new('RGB', (W, 256), (255, 0, 255)); x = 0
    for i in dbg: t = i.resize((i.width // 2, 256)); S.paste(t, (x, 0), t); x += t.width
    S.save('/tmp/people_check.png')
