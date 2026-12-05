"""admin/admin_full.json -> oyun deposu data/sabah_ezani.json (sabah ezanı kış düzeni bölgeleri; sınırlar © OpenStreetMap katkıcıları, ODbL)"""
import json, sys
sys.path.insert(0, '.')
A = json.load(open('admin/admin_full.json'))
def dp(pts, tol):
    n = len(pts)
    if n < 5: return pts
    keep = [False] * n; keep[0] = keep[-1] = True; st = [(0, n - 1)]
    while st:
        a, b = st.pop()
        if b <= a + 1: continue
        ax, ay = pts[a]; bx, by = pts[b]; dx, dy = bx - ax, by - ay; l2 = dx * dx + dy * dy; md, mi = -1, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            if l2 == 0: d = (px - ax) ** 2 + (py - ay) ** 2
            else:
                t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / l2)); d = (px - ax - dx * t) ** 2 + (py - ay - dy * t) ** 2
            if d > md: md, mi = d, i
        if md > tol * tol: keep[mi] = True; st.append((a, mi)); st.append((mi, b))
    return [p for p, k in zip(pts, keep) if k]
def simp(r, tol, nd):
    h = len(r) // 2; s = dp(r[:h + 1], tol)[:-1] + dp(r[h:], tol)
    return [[round(x, nd), round(y, nd)] for x, y in s]
def rings(names, lvl, tol, nd, within=None):
    out = []
    for n in names:
        m = [a for a in A if a['ad'] == n and a['seviye'] == lvl]
        if within:  # aynı adlı ilçeler: il sınır kutusu içinde olanı al
            m = [a for a in m if within[0] <= a['halkalar'][0][0][0] <= within[2] and within[1] <= a['halkalar'][0][0][1] <= within[3]]
        assert len(m) == 1, (n, len(m))
        for r in m[0]['halkalar']:
            s = simp(r, tol, nd)
            if len(s) >= 4: out.append(s)
    return out
def kutu(hs):
    xs = [p[0] for r in hs for p in r]; ys = [p[1] for r in hs for p in r]
    return [round(min(xs) - .001, 3), round(min(ys) - .001, 3), round(max(xs) + .001, 3), round(max(ys) + .001, 3)]
bursa_il = rings(['Bursa'], 4, 0.003, 3); bk = kutu(bursa_il)
B = []
def add(ad, hs, **kw):
    B.append(dict(ad=ad, **kw, kutu=kutu(hs), halkalar=hs))
add('Bursa merkez ilçeleri (Osmangazi, Yıldırım, Nilüfer, Gürsu, Kestel)', rings(['Osmangazi', 'Yıldırım', 'Nilüfer', 'Gürsu', 'Kestel'], 6, 0.0012, 4, bk),
    uygula=True, bas='11-01', donem={'2025': ['2025-11-01', '2026-03-20'], '2026': ['2026-11-01', '2027-03-09']},
    kaynak=['https://www.bursahakimiyet.com.tr/bursa/bursa-da-sabah-ezani-saatleri-degisiyor-1-kasim-da-5-ilcede-baslayacak-1738988',
            'https://www.bursahayat.com.tr/bursa/bursa-nin-5-ilcesinde-kis-uygulamasi-sabah-ezani-imsak-vaktinde-okunacak-774176',
            'https://www.bursadabugun.com/haber/bursa-da-sabah-namazi-imsak-vaktinde-okunacak-sabah-namazina-yarim-saat-sonra-durulacak-1759401.html'],
    dogrulama='2026-27 (1 Kasım 2026 Pazar – 9 Mart 2027 Salı, yalnız bu 5 ilçe, cemaatle namaz ezandan 30 dk sonra): açılıp okunan iki haber sayfası (28.10.2026, İHA kaynaklı). '
              '2025-26 (1 Kasım 2025 – 20 Mart 2026): yalnız arama özeti, sayfa açılıp doğrulanmadı')
add('Bursa diğer ilçeler (12 ilçe)', bursa_il, uygula=False, kesinlik='kaynaklı',
    kaynak=['https://www.bursahakimiyet.com.tr/bursa/bursa-da-sabah-ezani-saatleri-degisiyor-1-kasim-da-5-ilcede-baslayacak-1738988'],
    dogrulama='açılıp okunan haber sayfası (28.10.2026): "Bursa\'nın diğer 12 ilçesi ise açıklanan uygulama kapsamına dahil edilmedi"')
def il(ad, bas, donem, kaynak, dog):
    add(ad, rings([ad], 4, 0.004, 3), uygula=True, bas=bas, donem=donem, kaynak=kaynak, dogrulama=dog)
il('İstanbul', '11-04', {'2024': ['2024-11-05', '2025-03-30'], '2025': ['2025-11-03', '2026-03-20']},
   ['https://www.haber7.com/guncel/haber/3475604-istanbulda-namaz-saatine-duzenleme', 'https://ilkha.com/guncel/istanbulda-sabah-namazi-saatlerinde-duzenleme!-425747'],
   'arama özeti (sayfa açılmadı), İstanbul İl Müftülüğü duyurusu: 5 Kasım 2024 – 29 Mart 2025; 3 Kasım 2025 – 19 Mart 2026. 2026-27 duyurusu bulunamadı, başlangıç tahmini')
il('Sakarya', '11-07', {'2024': ['2025-01-01', '2025-03-30'], '2026': ['2026-11-07', '2027-03-09']},
   ['https://www.bizimsakarya.com.tr/sakarya-muftulugu-duyurdu-sabah-ezani-saatleri-degisti-iste-yeni-uygulama', 'https://www.yenisakarya.com/sakarya-muftulugu-duyurdu-sabah-ezaninin-vakti-degisiyor'],
   'arama özeti (sayfa açılmadı): 1 Ocak 2025 – Ramazan Bayramı sabahı; 7 Kasım 2026 – 9 Mart 2027, tüm camiler')
il('Kocaeli', '11-09', {'2026': ['2026-11-09', '2027-03-09']},
   ['https://demokratkocaeli.com/haber/29133197/kocaelideki-tum-camilerde-degisti', 'https://www.ozgunkocaeli.com.tr/kocaelide-sabah-namazi-saatleri-degisti'], 'arama özeti (sayfa açılmadı): 9 Kasım 2026 – 9 Mart 2027')
il('Denizli', '11-11', {'2026': ['2026-11-11', None]},
   ['https://gazetesehir.com/haber/29140472/denizli-muftulugunden-sabah-ezani-karari', 'https://www.haberdenizli.com/denizlide-sabah-ezani-ve-namaz-saatlerinde-kis-duzenlemesi'], 'arama özeti (sayfa açılmadı): 11 Kasım 2026 – Ramazan Bayramı')
il('Osmaniye', '11-16', {'2026': ['2026-11-16', '2027-03-09']},
   ['https://www.silagazetesi.com.tr/osmaniye-il-muftulugunden-sabah-ezani-ve-namazi-vakitlerinde-kis-duzenlemesi/'], 'arama özeti (sayfa açılmadı): 16 Kasım 2026 – 9 Mart 2027')
il('Bilecik', '11-07', {'2025': ['2025-11-29', '2026-03-20'], '2026': ['2026-11-07', '2027-03-09']},
   ['https://www.trtv.net/2026/11/06/bilecikte-sabah-ezani-vakti-degisiyor/'], 'arama özeti (sayfa açılmadı): 29 Kasım 2025 – Ramazan Bayramı sabahı; 7 Kasım 2026’dan itibaren')
il('Kütahya', '11-11', {'2024': ['2024-11-11', '2025-03-01']},
   ['https://kutahya.diyanet.gov.tr/sayfalar/contentdetail.aspx?MenuCategory=Kurumsal&ContentId=2832'], 'arama özeti (resmî müftülük sayfası, açılmadı): 11 Kasım 2024 – 1 Mart 2025')
doc = {
 '_not': 'Sabah ezanı düzeni. Ramazan ayında ve il müftülüklerinin her yıl ayrı ayrı ilan ettiği kış düzeninde sabah ezanı imsak vaktinde okunur; cemaatle sabah namazı ezandan 30 dk sonra kılınır. '
         'Yılın geri kalanında (olağan düzen) ezan imsaktan sonra, yaklaşık bir saat sonra okunur. Kış düzeni çoğu ilde kasım başı–ortasında başlar ve Ramazan Bayramı sabahına kadar sürer '
         '(Ramazan şubat–nisan arasında bitmiyorsa 1 Mart’a kadar; 2019-20’de ülke genelinde 20.11.2019–01.03.2020). Tarihler ve kapsam ilden ile, yıldan yıla değişir. '
         'donem: kışın başladığı yıl -> [ilk gün, olağan düzene dönülen gün]. donem yoksa "bas" (AA-GG) ve bayram kuralı kullanılır (tahmini). '
         'dogrulama alanı her kaydın nasıl doğrulandığını söyler; "arama özeti" olanlar sayfası açılıp okunmamış kayıtlardır ve resmî müftülük duyurusundan doğrulanmalıdır. Sınırlar: © OpenStreetMap katkıcıları (ODbL), sadeleştirilmiş.',
 'genelKaynak': ['https://www.milligazete.com.tr/sabah-ezani-neden-imsak-vaktinde-okunmuyor', 'https://www.yenisafak.com/sabah-ezani-saat-kacta-okunuyor-il-il-sabah-namazi-vakitleri-h-3409234'],
 'varsayilan': {'ad': 'Diğer iller (duyurusu aranmadı)', 'batiSinir': 37, 'uygula': True, 'bas': '11-10', 'kesinlik': 'tahmini',
                'aciklama': 'Duyurusu bulunan iller batı ve güneyde (en doğusu Osmaniye, 36,2° D). Sabit UTC+3 yüzünden kışın sabah geç olan 37° doğu boylamının batısında kış düzeni var sayılır (10 Kasım → Ramazan Bayramı); doğusunda olağan düzen. Bu bir tahmindir.'},
 'bolgeler': B}
json.dump(doc, open('/home/user/t-rkiye-sokaklar-/data/sabah_ezani.json', 'w'), ensure_ascii=False, separators=(',', ':'))
import os
print('yazıldı', os.path.getsize('/home/user/t-rkiye-sokaklar-/data/sabah_ezani.json'), 'bayt;', [(b['ad'][:18], sum(len(r) for r in b['halkalar'])) for b in B])
