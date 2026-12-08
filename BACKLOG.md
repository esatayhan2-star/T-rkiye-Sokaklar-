# BACKLOG

Yayın kanalı: Claude bağlantısı (https://claude.ai/artifact/F5SWC5RcQ4g8KGa9zAA8T9). Depo yalnızca kaynak denetimi.

## Bitti
- P0 yükleme performansı (v32)
- P9 sabah ezanı vakti (v33)
- Köprü, viyadük, alt geçit, tünel katları — bütün Türkiye (v34)
- "Gerçek fotoğraf" kartı (v35), fotoğraftan cephe rengi altyapısı (v36)
- Yeşil Türbe, Emir Sultan, Yeşil Cami minareleri (v37)
- Mapillary düğmesi kaldırıldı; denetim parametreleri ?cam / #cam-…, auto, nonpc (v38)
- Claude bağlantısında oyunun kendisi (273 dosya, 249,9 MiB; 24 uzak doğu bölgesi dışarıda)
- Çizim insanlar tamamen kaldırıldı, oyuncu dahil (v39)

- v42: QA `snap` seçeneği (`&snap=1` / `-snap`); bağlama göre zemin (bina ve yol çevresi parke, boş parsel çim + ağaç); kaldırımlar gri parke ve doğru aydınlanıyor (kararan "etek" şeritleri giderildi), kaldırım kenarları kendi zemin yüksekliğinde.

- v43: kişi çeşitleme katmanları (giysi rengi, saç tonu, gözlük, kasket); aynı kimlik sahnedeyse çeşitlemesi gelir; yaya üst sınırı 18 → 32 (mobil 12). Bıyık / sakal kapalı: yüz hattı verisi olmadan konumu tutmuyor.

- v44: üretilmiş dolgu binalar (OSM'de bina olmayan, çevresi yapılı sokak kenarlarına 4-6 katlı apartman; `b.gen` işaretli, `window.__gen()` sayar, `&noinfill=1` kapatır). v45: yol payı hatası düzeltildi, büyük boş parseller de doluyor. Eksik: dolgu binanın çevresi parke değil çim.

- v46: güneş gölgeleri (oyuncuyu izleyen 2048 gölge haritası, mobilde kapalı, `&noshadow=1`), `window.__qaVersion`. ACES ton eşleme denendi, renkleri soldurduğu için alınmadı. Sırada: AO, gerçekçi ağaçlar, çim/toprak dokusu, çatı dokusu ve çatı eşyaları, dolgu bina zemini; sonra simge yapılar; yüz işaretleri (bıyık/sakal).

- v47: yapraklı ağaçlar (çınar, ıhlamur, geniş yapraklı) top yerine yaprak dokulu kart kümeleri, gölge düşürüyor; QA kamerasında oyuncu aracı gizli. Kozalaklı, servi ve palmiye eski biçimde.

- v48: çatı eşyaları (su deposu, güneş enerjili termosifon, çanak anten, klima dış ünitesi) ve parapet; karo başına en çok 500 bina. Çatı dokusu hâlâ düz renk.

- v49: apartmanlarda balkonlar (her katta, 7 m akslarda; karo başına en çok 22.000, mobilde kapalı). Üretilmiş dolgu binalarda sınır dolduğu için çoğunlukla çıkmıyor. `tools/foto_gerekli_bursa.md`: Bursa için fotoğraf gereken kareler.

- v50: QA kamerasında yaya ve trafik hızlı doğar ve kameranın baktığı yarıda doğar (yazılım WebGL'de kare hızı düşük olduğu için boş görünüyordu); `window.__pedpos()`.

- v51: QA snap en çok 25 m ve yönü korur; `lookat` (`&lookat=lat,lon` / `-lookat-<lat>-<lon>`); yaprak dokusu yumuşatıldı; "Gerçek fotoğraf" kartı yalnız yapı / sokak fotoğrafları (1.995 → 539; kişi, yemek, iç mekân, marka adı geçenler çıkarıldı).

- v52: elle modellenen camilerin gövdesi (Ulu Cami dahil): payandalar, iki sıra pencere, taç kapı. Taş dokusu, şadırvan ve avlu döşemesi yok.

- v53: balkonlar pencere sütununa hizalı, ince döşeme + yarım duvar + korkuluk, duvar tonunda; dolgu binalarda da var; gölge düşürmez; `&nobalc=1`. Yazılım WebGL'de hazır olma süresi: balkonsuz 31 sn, balkonlu 57 sn (hedef +%10 tutmadı), gölgesiz 20 sn.

- v54: balkonlar 300 m'lik parçalara bölündü, yalnız kameraya 520 m'den yakın olanlar çizilir; yazılım WebGL'de hazır olma 57 sn → 37 sn (balkonsuz 31 sn, +%19).

## Sürüyor
1. Serbest lisanslı fotoğraf indirme (Bursa, 1.995 fotoğraf; arka planda, bekçi süreçli; Wikimedia 429 ile yavaşlatıyor)

## Sırada
3. Fotoğraf → bina eşleştirme, cepheye yapıştırma, "fotoğraf gerekli" listesi; kişi çeşitleme katmanları (bıyık, gözlük, sakal, şapka, renk)
4. Görsel kalite turu: yollar, şeritler, ağaçlar, ışık, sokak mobilyası
5. Bursa gerçeklik denetimi (Haşim İşcan viyadüğü ↔ Tophane/Saat Kulesi dahil)
6. Gerçekçi yürüyüş: iskeletli 3B insanlar + fotoğraf kimlikleri
7. Simge yapılar (Koza Han, stadyumlar, Saat Kulesi, Korupark, Gar)
8. Zemin kat dükkanları, kimlik havuzu, araçlar, AVM içleri + bowling
9. Hayvanlar (sokak hayvanları, fayton, barınaklar, pet shop), tarım ve hayvancılık

## Engeller
- Wikimedia toplu küçük resim indirme: iletişim adresli User-Agent istiyor
- Claude bağlantısı tek sürümde en çok 256 MiB tutuyor; oyun verisi 270 MB
- Haşim İşcan Caddesi (40.1873–40.1888 K, 29.0609–29.0702 D) OSM'de köprü/katman etiketi taşımıyor: viyadük oyunda yok; açık görüntüyle doğrulanınca elle eklenecek
- Kişi havuzunda 30 kimlik var (43 değil); çeşitleme katmanları henüz yok
- Bursa'da OSM'de binası olmayan mahalleler var (ör. 40.1925 K, 29.0560 D çevresi): yalnız yollar görünüyor
- Uzak doğudaki 24 bölge Claude bağlantısına sığmadı (ikili paketleme gerekiyor)

## v55
- Kavşaklarda üretilmiş yaya geçidi + dur çizgisi: kavşak, iki yolun geometrik kesişimiyle bulunur (veride ortak düğüm sadeleşmiş olabiliyor). Sınıf 3–7 yollar, köprü/tünel hariç, OSM geçidi varsa yinelemez. Karo başına en çok 1600 geçit.
- Bilinen sınır: ışıklı kavşak ayrımı yok; çok dar açılı birleşmelerde geçit konmaz.

## v56
- R5 çim kenarı: düzensiz (dokuya bağlı) sınır, çim ile kaplama arasında toprak şeridi ve ince bordür tonu, çimde geniş ölçekli ton farkı.
- Üretilmiş yaya geçidi şeritleri: tek yönlü üçgen (gölge hatası giderildi), yol yüzeyinden 6 cm daha yukarıda.
- Bilinen sınır: zemin maskesi karo başına 512 px (≈3,6 m/px); bordür şeridi bu yüzden çok ince ve yer yer kayboluyor.

## v57
- Q2 zemin katlar: 8 akslı zemin kat atlası (kepenk, BAKKAL/FIRIN/ECZANE/KUAFÖR/MANAV vitrinleri, apartman girişi, parmaklıklı konut penceresi). Dükkânlı binalarda aks aks rastgele vitrin; şehirde 3+ katlı konutlarda zemin kat + en uzun cephede giriş kapısı.
- Bilinen sınır: giriş kapısı en uzun cephede, sokağa bakıp bakmadığı denetlenmiyor; tabelalar 5 genel tür; kapı/vitrin düz doku (derinlik yok).

## v58
- Koza Han (elle model, OSM taban izi + avlu deliği üzerine): iki katlı sivri kemerli revak, galeri döşemesi, korkuluk, oda kapıları, her aks üstünde kurşun kubbecik, bacalar, kiremit çatı, avlu ortasında şadırvanlı köşk mescit, kuzeyde turkuaz çini bordürlü taç kapı.
- Bilinen sınırlar: avluya yürüyerek girilemiyor (dış çizgi çarpışması); avlu zemini eğimli arazide düz platform; ağaçlar ve çay bahçesi yok; dış cephe genel kesme taş dokusu (tuğla-taş almaşık örgü değil); ölçüler OSM izinden, yükseklikler tahmini (4,6 + 4,4 m).

## v59
- Ulu Cami Q10–Q13: işlemsel kesme taş (açık bej kireçtaşı) dokusu gövdede; üst sıra pencereler sivri kemerli, koyu camlı, demir şebekeli; kubbeler kurşun grisi #8a8f94 + 8 dilim çizgisi; cami çevresinde 7 m taş döşeli meydan (seki duvarlı).
- Öndeki sundurmalar OSM'de çatı (building=roof) etiketli: korundu, 80 m² altı sundurmalar ince sac çatı + 11 cm direk.
- Kesme taş dokusu rengi verilmemiş diğer elle yapılmış camilere de uygulandı (Sultanahmet, Selimiye vb.) — oralarda bakılmadı.

## v60
- Çatı yüzeyleri: işlemsel doku (karo-yerel koordinat) — kırmızı tonlu çatılarda kiremit sıraları, gri çatılarda membran/çakıl + ek yerleri; 45–150 m arasında söner, geniş ölçekli ton farkı.
- Bilinen sınır: çatılar hâlâ düz (eğimli kırma çatı geometrisi yok); kiremit sıraları her binada aynı yöne bakıyor.

## v61
- Q20 Koza Han: kiremit yerine kurşun grisi; her kanatta alçak kırma çatı; bacalar alçaltıldı.
- Q21 Ulu Cami şadırvanı: çeşmeli küçük sundurma → sekizgen mermer havuz, musluklar, oturma taşları, 8 ince sütun, kurşun külah, alem.
- Q22 Ulu Cami taç kapı: kademeli sivri kemerli niş, ahşap çift kanat kapı, kitabe levhası.
- Q14 yol çizgileri: aşınma gürültüsü %80 → ~%15. Q16 yayalar bordürden ≥1 m içeride. Q17 toprak şeridi yalnız yakında gerçek çim varsa. Q18 eğim tabanı nötr taş tonu, bina yamaca kısmen gömülü (taban daha kısa).
- Düz yüzeyler artık dokusuz malzemede (eskiden dükkân dokusunun alt satırı sızıyordu).
- Dolgu binaların çevresi zemin maskesine işleniyor.

## v62
- Fotoğraf cepheleri (ilk adım): tools/foto_cephe.py — elle seçilmiş, elle köşe işaretli fotoğraflardan perspektifi düzeltilmiş cephe dokusu (tex/cephe/*.webp + ATIF.txt, data/cephe_bursa.json). Oyunda: fotoğraf noktasına ≤45 m'deki en yakın bina duvarına giydirilir; bina izi yoksa en yakın sokağın karşı kenarına fotoğraf cepheli ev konur.
- Kapsam (dürüst): süzülmüş 539 fotoğraftan 244 küçük resim inebildi (Wikimedia 429), 149'u Bursa merkezinde; cepheye uygun (dik bakış, yüz/plaka yok) yalnız 5, kalitesi yeten 3. Üçünün de 45 m içinde OSM bina izi yok → üçü de sokak kenarına yerleştirilmiş ev (konum yaklaşık).
- tex/cephe/c03.webp ve c04.webp kullanılmıyor (düşük kalite); silme komutu güvenlik denetimine takıldı, dosyalar duruyor — elle silinebilir.
- Yüz/plaka bulanıklaştırma aracı yok (cv2 yok); şimdilik kırpılan alanda yüz/plaka olmayan fotoğraflar seçiliyor.

## v63
- Toplu taşıma araçları: minibüs (Serçe), sarı dolmuş, okul servisi, 11,4 m belediye otobüsü (kurgusal, logosuz). Trafikte: otobüs %5 (geniş yol), dolmuş %6, minibüs %4, servis %3. Galeride satılmaz.
- Sırada: trafik yoğunluğu/görünürlüğü, sıva/pencere çeşitliliği, iğne yapraklı/selvi/palmiye, yüz işaretleri → bıyık/sakal.

## v64
- Cephe dokuları 4 aks × 2 kat (1024×512): her pencere ayrı — perde, stor, ışıklı oda, klima dış ünitesi, çanak anten, balkonda çamaşır, sıva ton farkı, denizlik akıntı izi.
- Trafik: üst sınır 22→32, ana yollar üç kat ağırlıklı.
- Sırada: iğne yapraklı/selvi/palmiye, yüz işaretleri → bıyık/sakal, saç halesi, AO.

## v65
- Ağaçlar: çam (koni yerine sarkık dal kartları), selvi (ince sütun + kart), fıstık çamı (şemsiye taç kartları), palmiye (halkalı eğik gövde, 14 sarkan yaprak). QA: `agac=1` yedi türü kameranın 40 m kuzeyine dizer.
- Sırada: yüz işaretleri → bıyık/sakal, saç halesi, AO.

## v66
- Q23: fotoğraf kartı yalnız insan içermeyen fotoğrafları gösterir. 539 kayıttan küçük resmi inen 165 tanesi yüz/profil/gövde (Haar) + HOG insan algılayıcısından geçirildi (tools/foto_yuz.py), 68 temiz çıktı; elle bakılıp 12 tanesi daha (küçük yaya, yakın plaka) çıkarıldı → 56. Küçük resmi inmemiş 374 kayıt denetlenene kadar listede değil.

## v67
- V1/V2: gerçekçi araç gövdeleri. Sketchfab CC BY modelleri (MaG80: 80ler sedanı, 90lar sedanı, 80ler hatchback, küçük minibüs, panelvan, belediye otobüsü; Dr.Livsi: Fiat-124 soyundan sedan) tools/arac_model.py ile plaka/rozet/iç mekân atılarak ≤8k üçgene indirildi, doku yerine köşe rengi; models/arac.json 0,9 MB (base64), atıf models/ATIF.txt ve alt bilgi satırında. Boya ayrı ağ: oyuncu rengi, sarı taksi (tavan levhası), sarı dolmuş (levha), otobüs hat tabelası. Çizim gövde yalnız model yüklenene kadar, polis ve okul servisi için kalır.
- Açık: polis ve servis modeli, station/pikap, uzak LOD, Q24, kırma çatı.

## v68
- Q24: cephe atlası bina başına yatay/dikey kaydırılır, duvar başına aynalanır (aks paritesi korunur).
- Sırada: kırma çatı geometrisi (uzun eksene göre), sokak düzeyi fotoğraf kaynakları (Panoramax/KartaView/Mapillary, kırpmadan önce bulanıklaştırma), polis/servis/station/pikap modelleri, uzak LOD.

## v69
- Kiremitli yapılarda kırma çatı: 4–8 köşeli, avlusuz, yönlü kutusunu ≥%80 dolduran yapılarda uzun eksen boyunca mahya, 45 cm saçak; kiremit sıraları eğim yönünde (gölgelendirici normalden okur). Bu yapılarda çatı eşyası konmaz.

## v70
- Sokak panoramalarından cephe: Panoramax (CC BY-SA 4.0, burakonder) 360° panoları tools/pano_cephe.py ile yola dik bakışa çevrilir, zemin kat (tabela/marka/insan/araç) kesilir, yüz ve plaka bulanıklaştırılır; elle seçilen 12 cephe (p000–p011) Bursa merkezinde en yakın duvara oturur, zemin kat düz kalır. Künye tex/cephe/ATIF.txt.
- V3–V5: araçlarda MeshStandard boya + işlemsel gök küpü yansıması, koyu yansıtıcı cam, alt panel gölgesi, araca göre toz/matlık; V4: mavi TR şeritli kurgusal rastgele plaka.
- Açık: V6 station/pikap, polis/servis modeli, uzak LOD; pano cephelerini çoğaltma (150 panodan 41 aday çıktı), Görükle/Korupark; KartaView ağı kapalı, Mapillary bekliyor.

## v71
- V6 (kısmi): pikap modeli (Pivoga "Old Pickup Truck", CC BY) → "Yörük kamyonet", trafikte. Polis artık gerçek gövdede: beyaz boya, yan POLİS şeridi, tepe lambası. Station wagon: denenen model dönem dışı ve sadeleştirmede bozuldu, eklenmedi.

## v72
- Panorama cepheleri gerçek uzaklıkla: pano konumu + bakış yönü saklanır; oyun ışını bina izlerine atar, ilk çarpan duvara (<45 m) fotoğrafı gerçek uzaklığa göre ölçekleyip ışının değdiği yere koyar, duvara kırpar, döşemez. Duvarın kalanı ve zemin kat (dükkân/giriş atlası) işlemsel. 347 panodan 66 aday, elle 17 seçildi (p000–p016).
- Sırada: Görükle, Mapillary (yalnız derleme aracından), station, servis, uzak LOD.

## v73
- R1: bina–yol çakışması. Karo üretiminde tünel/köprü olmayan her yolun (yarı genişlik + kaldırım) tamponu ızgaraya yazılır; her bina izi örneklenir: %60'tan fazlası tampondaysa (üretilmiş dolgu binada %8) bina atılır, değilse taşan köşeler tampon kenarına itilir; 12 m²'nin altına düşen atılır. Ölçüm (cam=40.1850,29.0700 karoları): 3069 binadan 1318 kırpıldı, 33 atıldı. `window.__r1` sayaçları verir.
- Sırada: R2 Haşim İşcan viyadüğü, Q25–Q27.

## v74
- Q25: "OTOBÜS DURAĞI" tabelası iki yüzlü; arkadan da düz okunur (iki tek yüzlü kopya).
- Q27: durak yeniden: ince çerçeve, yarı saydam arka ve yan cam, ayaklı arkalıklı bank, "HATLAR" panosu (kurgusal hat numaraları).
- R2 beklemede: Panoramax'ta Haşim İşcan üzerinde (29.0609–29.0700) hiç pano yok; tabliye uçları kanıtsız çizilmedi.
- Bilinen: bazı duraklar geniş caddede asfaltın üstüne düşüyor (ör. 40.18997,29.05257 Altıparmak).

## v75
- Fotoğraf yamaları tümüyle kaldırıldı (20 cephe; Q26 iptal). tex/cephe dosyaları ve data/cephe_bursa.json artık oyunda yüklenmiyor (dosyalar depoda duruyor; silme kullanıcıya bırakıldı).
- B serisi (ilk tur): data/bina_bursa.json = [pano enlem, boylam, bakış yönü, {k: kat, km: en az kat, c: duvar rengi, b: balkon 0/1/2, r: çatı k=kiremit d=düz}]. Değerler başvuru panolarına bakılarak elle yazıldı, piksel yok. Bakış ışını bir OSM binasına ya da dolgu binasına çarparsa o bina bu veriyle kurulur; çarpmazsa ışın üstündeki ilk boş yere 14×12 m bina üretilir. 17 kayıttan 12'si merkez karolarında uygulandı (4 OSM, 8 yeni).
- Bulgu: tarihî merkezde (Atatürk Cad. güneyi, 40.1833,29.0642 çevresi) küçük haritada bina izi görünen geniş adalar oyunda çim; neden henüz bulunmadı.
- İptal: M1–M4 (yanlış gönderilmiş).

## v76 (Pages'te; yapıt yayını yönetici onayını bekliyor)
- U4 (kısmi): Bursa tarihî merkezinde (40.185,29.063 çevresi 3,2 km) dolgu bina sınırı 350→2200, yoğunluk koşulu yok, yaya sokakları da cephe alır, ada içine 3 sıraya kadar arka bina. Neden: karo başına sınır dolduğu için adalar çim kalıyordu.
- Süreç: bundan sonra önce main'e (Pages) gönder, kameraları yöneticiye yolla, "GO" gelince yapıtı yayınla.
- Sırada: B serisi ayrıntı (aks, pencere, dükkân; overrides), U1–U7 Ulu Cami.

## v77 (Pages'te; onay bekliyor)
- U1: Ulu Cami'de iç şadırvanın üstündeki kubbe camlı fener (kapıdan ikinci sıra, orta); cami çevresindeki (75 m) sundurmalar köşk şadırvana dönüşmez (U5'teki artık kiriş de buradan geliyordu, doğrulanacak).
- U2: kasnaklar duvardan koyu kireçtaşı; kubbeler arası çatı kurşun grisi.
- U3 (kısmi): taş meydan 7→18 m, etek 9 m derin (yamaçta havada kalmaz). Kademeli meydan kenarı yapılmadı.
- U6: minareler kuzey köşelerde; batı 45 m 2 şerefe, doğu 39 m 1 şerefe.
- U7: cami izlerinin 25 m çevresine dolgu bina konmaz.

## v78 (Pages'te; onay bekliyor)
- B serisi: veri overrides/bursa.json'a taşındı (nesne biçimi; osm_id alanı şimdilik boş, karolarda OSM kimliği yok; seçim pano ışınıyla). Yeni alanlar: s pencere düzeni (0 tek, 1 balkon kapılı, 2 bant), d zemin kat dükkân.
- Yapıt yayınında data/bina_bursa.json kaldırılacak.
- Açık: aks sayısı/pencere dizilişi bina başına, çıkma, klima; merkezdeki bütün panoların işlenmesi; osm_id eşlemesi (pbf taraması).

## v79 (Pages'te; onay bekliyor) — v76 NO-GO düzeltmeleri
- X1: elle modellenen yapıların (cami + avlu) dolgu yasağı 4→10 m; cami izlerinde 25 m. Not: avlulu büyük bloklar dolgu değil, OSM'deki hanlar; genel apartman gibi çiziliyordu.
- X2: Ulu Cami çevresi 600 m: yüksekliği bilinmeyen OSM yapıları en çok 2–3 kat, kiremit çatı; dolgu 9–13 m cephe, 2–3 kat, tek arka sıra. Dışında 4–7 kat.
- X3: dolgu binalar arası yan boşluk en az 4 m, arka sıra boşluğu 5 m.
- Merkezde dolgu sınırı 3200. Açık: cami batısındaki çim, han tipolojisi (kubbeli revak) yalnız Koza Han'da.

## v80 (Pages'te; onay bekliyor)
- v78 yapıtta yayınlandı (yönetici onayı).
- U5: Ulu Cami'nin 75 m çevresindeki bütün building=roof sundurmaları çizilmez (kubbelerin önünden geçen kiriş). U2b: kasnaklar %15 koyu.
- Açık: U4b (Atatürk Cd güneyi ve cami doğusundaki çim).

## v81 (Pages'te; onay bekliyor)
- v80 yapıtta yayınlandı (yönetici onayı).
- Havuzlu Park (Ulu Cami doğusu): taş zemin, uzun fıskiyeli havuz (9 jet), çiçek tarhları, banklar, lambalar, iki sıra ağaç. Elle yerleşim (cami eksenine göre), OSM park sınırı kullanılmadı.
- Açık: parkın güneyinde ve Atatürk Cd güneyinde kalan çim; ağaç türü (çınar/ıhlamur ayrımı yok).
- Sıra (yönetici, B serisinden sonra): 2–3 CC0/CC-BY iskeletli, yürüme döngülü insan modeli indir (Sketchfab ya da Mixamo uyumlu CC0), yeniden hedefle, yüzlerimizi işle; kullanıcının öbür oturumuyla paylaşılabilir tut.
- R2 bulgu: viyadük Haşim İşcan'ın batı ucunda, Veled-i Saray Camii yanında (pano 59bca50d, 40.18815,29.05829: tramvaylı cadde tabliyenin altından geçiyor). Oyunda burada profilli yollar var (yol 161 köprü bayraklı, tepe ~18,7 m; 855 ~10,9 m; 19 ~7,3 m) ama tabliye ve alt cadde tek asfalt kütlesi gibi görünüyor. `?dbg=1&nokta=enlem,boylam` yakın yolları döker.

## v82 (Pages'te; onay bekliyor)
- v81 yapıtta yayınlandı (yönetici onayı).
- R2 Çatalfırın viyadüğü: yol (40.18858,29.05999 → 40.18738,29.05889, Veled-i Saray Camii çevresindeki kıvrım) elle profil alır: doğu ucunda 75 m rampa, ortada zeminden 6,5 m tabliye, güney ucunda 70 m rampa; uç duvarları yok; tramvaylı Cemal Nadir Caddesi altından geçer. Ayaklar 24 m'de bir (alttaki yola denk gelenler atılır).
- QA kamerası 4 m'nin altındaysa tabliyeye değil alttaki sokağa oturur.
- Açık: U5 (kol/direk; sokak mobilyası olabilir, ışın atımıyla bulunacak), tabliye korkuluğu ince beton şerit değil düz duvar, Tophane yamacı/sur yok.

## v83 (Pages'te; onay bekliyor) — R2 ikinci tur
- v82'deki elle rampa geri alındı: komşu yol parçaları zaten rampa (doğuda 3,5→5,7 m, güneyde 5,7→0 m); 161 numaralı parça 5,7–6,8 m arasında tutulur, uç duvarları yok. Ölçüm (`__gh`): tabliye boyunca 3,5 → 4,8 → 5,8 → 6,5 → 7,1 → 7,2 → 6,1 → 5,7 → 4,7 → 2,9 → 2,2 m kesintisiz; altındaki zemin 0 m.
- Kıvrım yumuşatıldı (Chaikin ×2, 4 m adım), korkuluk üstü küpeşte, tabliye üstünde lambalar, ayak aralığı 24 m.
- Veled-i Saray Camii bahçesi: çim/toprak zemin, 5 ağaç, alçak avlu duvarı ve kapı.
- Yayalar (NPC) profilli yollarda zaten doğmuyor (kaldırım genişliği 0); trafik kullanır.
- Açık: araçla gerçek sürüş testi (yalnız yükseklik sürekliliği ölçüldü), ayak tabanları, tabliye alın profili, Tophane yamacı ve sur.

## v84 (Pages'te; onay bekliyor)
- V-1: viyadükte ayaklar alttaki yola denk gelirse kaldırılmaz, tabliye boyunca en yakın boş yere kayar (aralık 20 m).
- M-a/M-d (kısmi): üçüncü kişi kamerası bina izinin içine giremez; duvara gelince oyuncuya doğru çekilir. Direk gibi ince nesneler için kamera çarpışması yok.
- Açık: V-1 açık gri alın, V-3 Tophane suru + saat kulesi + renkli Osmanlı evleri sırası, M-b (beyaz leke yaya) yeniden üretilemedi, M-c doğrulanacak, oyuncunun kemerli revak içine girmesi.

## v85 (Pages'te; onay bekliyor)
- v83 yapıtta yayınlandı (yönetici onayı).
- "Gerçek fotoğraf" kartı varsayılan kapalı; yalnız Menü → "Yakındaki gerçek fotoğraflar" düğmesiyle açılır (yazar ve lisans kartta).
- V-1b: viyadük çevresindeki (190 m) profilli yollar 2,5 m üstünde ayaklı döşeme, altında dolgu duvar. V-1c: ayaklar kayarak yerleşir. V-1d: açık beton alın (#b9b6ae) + koyu damlalık.
- Açık: V-3 Tophane suru, saat kulesi, renkli ev sırası; ayak tabanları.

## v86
- C1: yaya iken sol pad parmak kaydırma = dönüş (kaydırma miktarıyla orantılı, yürürken çalışır); menüde "Dönüş / bakış duyarlılığı" ayarı (kayıtlı).
- C2: ekranı sürükleyerek bakış yönü düzeltildi (sağa sürükle → sağa bak); Q sola, E sağa.
- C3: kol sallama genliği artırıldı, koşarken daha geniş (yalnız kolu gövdeden ayrı çıkan kişilerde kol var).
- Menü: "Kaynaklar ve lisanslar" ekranı (ATIF dosyalarından), sürüm etiketi.
- QA: window.__inb(lat,lon), window.__ph().
- Açık: M-b beyaz yaya lekesi, M-d kırmızı çubuk tekrar üretilemedi; M-c köşk v85'te zaten yok. V-3 Tophane, B serisi sırada.

## v87
- N1: yayalar artık hedefe doğru yürüyor (konum kaydırma yok): yön = gidiş yönü, adım baktığı yöne. Benzetim: eski mantıkta karelerin %1,4'ü geri, %0,6'sı yan gidiş; yenide 0. Arabadan inen sürücünün yönü düzeltildi. QA: __pedTest(), __pedGeri(), __pedDbg().
- N2: Ulu Cami OSM taban izine (yol 26434413) oturtuldu: merkez 40.183925/29.06188, yön 173,5° (eskiden 155°), 60,5×70,5 m; minareler OSM düğümlerinde; arazi yastığı (PADS) ile alan Atatürk Cd kotuna düzlendi, istinat eteği kalktı; meydan payı kenar başına; Havuzlu Park doğuya (iki yaya sokağı arası) taşındı; kuzeydeki iki örtülü şadırvan (OSM) geri geldi.
- N2: karo verisinde hiç olmayan yaya sokakları (Ulucami Cd, Kutucular Boğazı, çarşı sokakları; 59 OSM yolu) overrides/bursa.json "y" ile yol olarak ekleniyor (sınıf 9).
- QA: ust=1 (tam tepeden kamera).
- Açık: OSM'de meydan/park alanı çokgeni yok (yalnız yaya yolları); batıdaki çim adacık; pasaj/tünel (building_passage) sokakları eklenmedi; kuzey merdiveni düz geçiş.

## Sıra (yönetici, 06.12): Sokak görsel kalite geçişi — vitrin koridoru Atatürk Cd (Heykel → Ulu Cami), sonra Altıparmak
- G1 ışık (gökyüzü/ortam, ACES, sRGB, yumuşak gölge, AO, alacakaranlıkta bloom, sis rengi)
- G2 malzeme (Standard, asfalt normal/yama/çatlak/rögar, kaldırım, pahlı bordür, oluk)
- G3 sokak mobilyası yoğunluğu (çöp kutusu, bank, baba, levha, büfe, park etmiş araç, saksı, tramvay teli, tente, tabela, klima)
- G4 cephe derinliği (60 m içinde girintili pencere, denizlik, korniş, vitrin içi)
- G5 bitki (ağaç ızgarası, çit, çiçek tarhı)  - G6 hayat (yoğun yaya, park + akan trafik, durakta otobüs)
- Bütçe: masaüstü 60 fps, orta telefon 30 fps; önce/sonra kameraları.

## v88 (görsel kalite geçişi, 1. adım)
- G1: gökyüzü kubbesi (ufuk pusu → koyu mavi, güneş halesi), sis rengi ufukla eş. ACES denemesi renkleri soldurdu (sRGB hattı yok) → yalnız ?ton=1 ile; varsayılan kapalı.
- G3/G5: Bursa merkezinde kaldırımlı caddelerde üretilmiş donatı: 28 m'de bir direk, ızgaralı cadde ağacı, çöp kutusu, bank, çiçekli saksı (ana caddeler öncelikli; kavşak ağzı ve cami çevresi boş).
- G6: kaldırıma yarım çıkmış park etmiş arabalar (sınıf 5–8 sokakların bir yanı; oyuncu çevresinde 14, mobilde 6 araçlık havuz; yaya ve araba çarpışması var).
- Kalan: G2 malzemeler (Standard + normal harita), G4 cephe derinliği, AO, gölge yumuşatma, tente/tabela/klima, tramvay teli, durakta otobüs, yoğun yaya, Altıparmak; fps ölçümü gerçek GPU'da yapılmadı.

## v89 (Ulu Cami cilası P1–P5)
- P1: tarihî çarşı binalarının kiremit çatısında çatı eşyası (depo, çanak) yok. P2: "bej pano" taç kapı kütlesinin yan yüzüydü; rengi duvar tonuna çekildi.
- P3: çarşı alanı (cami merkezli 165 m) baştan sona taş döşeli; arazi yastığı 125/200 m; Hn önbellek dalında hOK düzeltmesi.
- P4: eklenen yaya sokakları OSM adlarını taşıyor (adsızlar "Yaya yolu").
- P5: yaya sokaklarında dükkânlar sokağa yanaşıyor (pay 3 m, doluluk maskesi dar), elle modellenen caminin dolgu yasağı 25 m → 8 m.

## v90
- G3: dükkân tenteleri (eğik renkli branda, tabelanın altında; karo başına en çok 700).

## v91
- Ulu Cami kuzey şeridi ve yan kenarlar: ızgaralı çınarlar, banklar, lambalar, iki büfe (el yapımı cami girdisinde).
- Kaldırım donatısı sınırları yükseltildi (6500 yuva, 1100 ağaç); ara sokaklarda da çöp kutusu/lamba.
- B1: park etmiş arabaların yüksekliği her karede zeminden alınır, yan yatma .02; oyuncu arabası eğimi ±24° ile sınırlı.
- P2 "levha": yakın planlarda bağımsız parça bulunamadı; yönetici kamerasından tekrar doğrulanacak.
- P2 kapandı: "levha" hata değil. QA kamerası (40.18470,29.06185) bir binanın içindeydi; görülen, o binanın güney cephesindeki girintinin doğuya bakan yüzü (40.184385,29.061757). `__ray(ndcx,ndcy)` QA kancası eklendi.

## v92
- G2 (ilk adım): asfalt dokusuna yıpranma — yama, çatlak, rögar kapağı, teker izi, yağ lekesi, kenar oluğu kiri ve ızgara.
- B1 gerçek neden: s124 modelinde "tekerlek" diye işaretli parçalar gövde parçasıydı ve dönüyordu (araba takla atmış görünüyordu). cars.js: tekerlek ayrımı tutarsız modelde döndürme kapalı.
- Kalan G2: Standard malzeme + normal harita, pahlı bordür.

## v93
- R3: Çatalfırın viyadüğü doğu yaklaşımı. Veride kavşak (40.18875,29.06066) ve ona bağlanan yan sokaklar 2–3,5 m yükseltilmişti (üst üste eğik döşemeler, dolgu duvarları). Artık kavşak ve yan sokaklar zeminde; yalnız 40.18867,29.06036 → köprü başı arası rampa (1,6 m → tabliye), oradan ayrılan iki yol 28 m'de zemine iner.
- R4: tekerlek tutarlılık testi — yalnız s124 başarısız (iz genişliği 0,28/0,56 m, aks 0,65 m); diğer 7 modelin tekerlekleri dönüyor.

## v94
- G4 (ilk adım): Bursa merkezinde düz cepheli çok katlı binalara gerçek geometriyle saçak kornişi (38 cm), zemin kat üstü silme (20 cm) ve kat silmeleri (10 cm). Sınır 5200 cephe/karo.
- Kalan G4: girintili pencere, denizlik, vitrin içi. s124 modeline standart tekerlek takılacak (düşük öncelik).

## v95
- G6: otobüs duraklarının ~%60'ında yol kenarında bekleyen belediye otobüsü (durak sağda kalacak yönde, şerit kenarında; park arabası havuzuyla aynı çarpışma). Yaya üst sınırı 32→48 (mobil 12→16).
- Kalan: durakta bekleyen yayalar, otobüsün kalkıp gitmesi; fps gerçek cihazda ölçülmedi.

## Kuyruk (kullanıcının araç kamerası gözlemleri; görüntüler depoya girmez)
- V-3 Tophane yamacı: eteğinde taş istinat duvarı + siyah demir parmaklık, yeşil korkuluklu merdiven, yamaca yaslı beyaz yüksek otel yapısı ("OTEL" harfleri), etekte 1–2 katlı kiremitli eski evler, "30" levhalı dar sokak; saat kulesi tepede.
- VD1 viyadük korkuluğu: alçak beton + koyu yeşil (#2f4a3a) dikey çubuklu demir korkuluk (~1,1 m). VD2 alın düz açık beton, kenarda yeşil/beyaz boyalı bordür; zemin yol bordürleri de yeşil/beyaz. VD3 tabliye altı koyu, ~5 m. VD4 yeşil şerit + koyu yeşil korkuluk, tuğla/taş süs ayağı; somon 6 katlı blok.
- D1 Haşim İşcan/Atatürk Cd orta refüj: koyu demir korkuluk, alçak çit, sedir/çam. D4 ada burnunda şevron levha.
- D3 trafik karışımı: daha çok sarı taksi, beyaz hafif ticari, koyu sedan, kasalı motokurye; yol ortasından geçen yayalar.
- VD5 hava seçeneği: yağmur (ıslak yol yansıması, koyu gök, serpinti).
- G4b: LOD0 (≤60 m) pencere geometrisi — girinti 15–20 cm, denizlik, kasa, vitrin girintisi; doku ızgarasıyla hizalı, örneklenmiş (instanced).
- s124: sahte tekerlek parçaları gizlenip standart tekerlek takılacak.

## v96
- VD1/VD2: Çatalfırın viyadüğü ve rampaları — alçak açık beton kenar (35 cm) + koyu yeşil dikey çubuklu demir korkuluk (1,3 m'ye kadar), yol hizasında yeşil/beyaz boyalı bordür şeridi.
- D3: trafik karışımı — taksi payı artırıldı (bozuk s124 gövdesi takside kullanılmıyor), beyaz panelvan (yeni tür, yalnız trafikte), koyu renk sedanlar.
- Kalan: V-3 Tophane yamacı, VD4 yeşil şerit/süs ayağı, D1 refüj bitkilendirme, D4 şevron, motokurye, zemin yol bordürlerinde yeşil/beyaz boya.

## v97
- V-3 (ilk adım) Tophane kuzey yamacı: etek boyunca taş istinat duvarı (2,2 m) + siyah demir parmaklık (yamaç tarafındaki yol kenarını izler, viyadük dahil); yamaca ~70 sedir/çam/çınar; OSM'deki üç merdiven yoluna basamak + yeşil korkuluk.
- Kalan V-3: yamaca yaslı beyaz otel yapısı, etekteki 1–2 katlı kiremitli evler, "30" levhalı dar sokak, kale suru, VD4 yeşil şerit korkuluğu ve süs ayağı. Arazi verisi kaba (235 m hücre): yamaç gerçekte olduğundan yumuşak.

## v98
- F1: "havada taksi" — ölçüm: arabalar yol yüzeyindeydi ama yokuşta (İnebey Cd ~%9) yatay kalıyorlardı; trafik ve park arabaları artık eğime uyuyor (±20°), yükseklik +4 cm.
- F3: kameraya 3,2 m'den yakın yaprak kartları çizilmiyor.
- Açık: F2 (o görünümde yaya yok), F5 (Altıparmak yükleme profili), motokurye modeli.

## v99
- F2: yayalar artık yaya yollarında (yaya=1) da doğar ve yürür (yolun kendi üstünde); yaya sayısı sınırın yarısının altındayken doğma aralığı 25 → 8 kare.
- F5 ölçüm (Altıparmak, yazılım işleyicide): hazır olma 111 s; 9 karonun toplam kurulum CPU süresi 9,6 s (en ağırları 2,3 s ve 1,8 s), 100 dilim. Yavaşlık kurulumun kare başına dilimlenmesinden: yazılım işleyici ~1 kare/s verdiği için dilimler ~85 s'ye yayılıyor. Gerçek GPU'da beklenen ~10–15 s (ölçülmedi).

## v100
- F5: karo kurulum dilimi kare süresiyle birlikte büyür (üst sınır 120 → 450 ms); yazılım işleyicide Altıparmak hazır olma 111 s → 58 s. Hızlı cihazda davranış aynı (en az 26 ms).
- V-3: Tophane merdivenlerinde taş renkli gerçek kademeler (0,42 m basamak, rıht yüzleri görünür). Bursa kalesi suru (OSM yolu 253507002): 6,5 m taş duvar + mazgal dişleri.
- Kalan V-3: yamaca yaslı otel ve etekteki küçük evler (yerleri için veri yok; OSM'de bina olarak varsa mevcut bina üretimiyle çıkıyor), "30" levhalı sokak.

## v101 (düzeltme)
- v98'deki yaprak gizleme kodu tüm yaprak kartlarını siliyordu (Lambert parça gölgelendiricisinde vViewPosition kullanılamıyor): v98–v100'de yapraklı ağaçlar çıplak görünüyordu. Uzaklık artık gl_FragCoord.w ile; eşik 5 m.
- Sırada: sur dokusu/bozuk uç, otel (~40.1884,29.0583) ve etek evleri (40.1880–40.1886 / 29.0586–29.0595), G4b.

## v102
- V-3: yamaca yaslı beyaz otel (9 kat, koyu pencere bantları, çatıda "OTEL"), istinat duvarının yamaç tarafında ~40.1884,29.0583'e en yakın duvar parçasının arkasında. Etekte 2 katlı kiremitli ev sırası (en çok 7, 29.0586–29.0596 arası duvar boyunca) — görüntüde doğrulanmadı.
- Kale suru: koyu taş etek bandı, ara silme, koyu başlık, düzensiz mazgal yükseklikleri, güney ucunda yıkık kademe.

## v103
- Etek evleri: kural gevşetildi (yoldan ≥3 m, tüm duvar boyunca, en çok 8), OSM bina ayak izleriyle çakışma denetimi eklendi (otel için de) — görüntüde doğrulandı.
- Kale suru: daha koyu etek bandı/silme/başlık, daha yüksek ve geniş mazgal dişleri. Yaprak gizleme eşiği 5 → 8 m.
- Kalan: otelde tek tek pencere + çarpışma, "30" levhası, G4b.

## v129 — Tophane Parkı rötuş (yönetici v127 notu)
- Patika ve teras: kilit taşı dokusu, gri-bej (düz krem şerit yerine).
- Kulenin batısındaki boş çimene 12 ağaç + 30 çalı (çift küre, koyu yeşil).
- Gösterge: oyuncu park çokgeninin içindeyken yol adı yerine "Tophane Parkı" (`PARKLAR` listesi + `parkAd`). Karo verisinde park adı taşınmıyor; liste elle, şimdilik tek park.
- Dürüst sınırlar: gösterge adı oyun içinde ekranda doğrulanmadı (QA kamerasında oyuncu konumu kameradan ayrı; işlev tek başına 4 noktada sınandı: içeride ad, dışarıda boş). "Adı olan her park" için veri hattına park adı eklenmesi gerekiyor — yapılmadı.

## v128 — viyadük altı zemin (V-11)
- Yükseltilmiş tabliyenin (zeminden ≥ 2,2 m) izdüşümünde, tabliye genişliği + 1,4 m, kaplama yerine toprak/çim dokulu şerit (ortası toprak tonu, kenarı yeşile dönük). Hemzemin yol ve kaldırımın geçtiği hücreler boş bırakılır. 9514_6191 karosunda 373 hücre. `dbg=1` → `ZEB TABLIYE-ZEMIN`.
- Cami bahçesi (R2: çim/toprak daire, alçak duvar, kapı) aynen duruyor.
- Dürüst sınırlar: şerit tabliyenin tam altını izler; cami çevresindeki geniş kaplamalı alanın tamamını bahçeye çevirmez. Ağaç eklenmedi. Gerçekte tabliye altında ne olduğu (toprak mı, otopark mı) yalnız kullanıcı notuna dayanıyor.

## v127 — Tophane Parkı içi (V-10)
- OSM'den (park yolu 766840027 içi; ODbL, oyun içi atıf zaten var) 12 patika + 5 merdiven: taş kaplama şerit (2,6 m / 2,2 m). Veri game.js içinde küçük bir sayı dizisi (karo verisinde bu patikalar yok).
- Kuzey kenarda (iki kenar, ~67 m) seyir terası: 6,8 m taş kaplama, koyu yeşil korkuluk + taş etek; 8 çay bahçesi masası (4'er sandalye).
- 58 büyük ağaç (çınar ~%60, çam ~%40; patika, teras, saat kulesi, havuz, toplar, kafe çevresi boş), patika boyunca 29 bank.
- Türbe avlusu: iki türbeyi çevreleyen 0,9 m taş duvar (güney ve kuzeyde geçit), içte serviler; OSM ağaç sıraları servi.
- `nopark=1` kapatır; `dbg=1` → `ZEB PARK`.
- Dürüst sınırlar: teras, masalar ve avlu duvarı elle yerleştirildi (fotoğraftan ölçülmedi); avlu duvarı dikdörtgen, gerçek avlu biçimi doğrulanmadı ve duvarın OSM binalarıyla kesişmediği tek üst görünümle kontrol edildi; banklar patikaya dönük olmayabilir; patikalar araziye 7 cm bindirilmiş düz şerit (basamak yok); yaya çarpışması yok.

## v126 — "30" hız levhası (V-3)
- Otelin sol köşesinde, istinat duvarı dibinde direk + yuvarlak "30" levhası (kırmızı halka, beyaz zemin), caddeye bakar. `dbg=1` → `ZEB 30`.
- Dürüst sınır: araç kamerası notundaki "otelin solundan tırmanan dar sokak" karo verisinde yok (45 m içinde sınıf 5–9 yol bulunamadı); levha sokağın başı yerine duvar dibine kondu, sokak çizilmedi. Kod, veri gelirse levhayı sokağın sağ kenarına taşır.

## v125 — Tophane Parkı dolgu yasağı, cami/türbe 15 m, cumba + ahşap saçak (yönetici v122/v123 notu 2–3)
- Tophane Parkı: dolgu maskesine sert çokgen — OSM yol 766840027 (leisure=park; saat kulesi ve iki türbe içinde) + sur içi tepe kutusu 40.1858–40.1878 / 29.0555–29.0590. Yalnız dolgu binaları etkiler; OSM binaları yerinde.
- Cami (tür 5) ve türbe (tür 15) ayak izi çevresinde en az 15 m dolgu yok (elle yapılmış alandaki camilerde 8 m idi → 15 m; diğer camilerde 25 m aynı).
- Eski mahalle evleri: hepsinde ahşap saçak (koyu kahve, 0,35–0,65 m taşma); ön sıranın ~%50'sinde sokağa bakan cumba (0,75 m çıkma, cephenin %55–75'i, üst katlar), altı koyu + 3 ahşap payanda, kat başına 2 pencere. Mobilde yok.
- Sayılar: 9514_6191 eski mahalle evi 906 → 855 (Tophane yasağı), 9515_6191 715 → 708.
- Dürüst sınırlar: arka sıra evlerde cumba/saçak yok; cumba pencereleri kutu (doku değil); yükleme süresi yeniden ölçülmedi; kutu tüm sur içi tepeyi kapattığı için gerçekte ev olan Hisar sokaklarında da dolgu çıkmıyor (OSM'de bina yoksa boş).

## v124 — kavşak adası malzemeleri (yönetici v122 notu)
- Çim: zemin çim dokusu (yerel UV/5 m), koyu doğal yeşil; bordürün 0,28 m içinden başlar. Bordür: açık gri taş, üst kenarı görünür.
- Çiçek: düz bant yok; kahverengi toprak şerit üstünde dağınık küçük öbekler (kırmızı, sarı, beyaz, mor + yaprak), ~%80 doluluk.
- Çit: 0,66 m, üstü pahlı/yuvarlatılmış, köşe bazlı ton farkı ve üstte alçak öbekler; keskin duvar değil.
- Üçgen: ada başına ~1–1,7 bin; en yoğun karoda 71 bin (43 ada). Süre tipik 85–180 ms (yazılım işleyici, gürültülü) — 0,1 sn hedefinin üstüne çıkabiliyor.
- Dürüst sınırlar: öbekler küçük piramit (yakından geometrik); sivri köşede içe öteleme küçük bir üçgen artığı bırakabiliyor.

## v123 — eski mahalle bölgesi (V-9, ilk adım)
- Dört bölge (daire): Muradiye (40.1905,29.0465 r380), Hisar/Tophane (40.1868,29.0570 r280), Kayhan (40.1828,29.0665 r300), Yeşil (40.1819,29.0745 r320). Bölge içinde dolgu binaları: cephe 6–9,5 m, derinlik 8–11,5 m, 2–3 kat, kaldırımın hemen arkasında (kaldırım + 0,4 m), bir öncekine bitişik zincir (ara sıra 3–5 m geçit), tek arka sıra.
- Görünüm: hepsi kiremit kırma çatı, sıva renkleri (beyaz, aşı sarısı, gül kurusu, açık mavi-gri), apartman balkonu yok.
- Sayılar (`dbg=1`, `ZEB DOLGU … eski mahalle n bitişik m`): 9513_6191 633/450, 9514_6191 906/626, 9515_6191 715/485. Dolgu üst sınırı 3200 → 4200.
- Dürüst sınırlar: bölgeler elle çizilmiş daireler (gerçek mahalle sınırı değil); cumba/çıkma yok (yalnız V-6 sırasında var); köşe başlarında ve kavşaklarda boşluk kalıyor; eğri sokakta bitişik evler arasında kama boşluk/örtüşme olabilir; OSM binaları değişmedi; park/yeşil alan verisi olmayan yerde ev çıkabilir.

## v122 — kavşak adaları yeniden (düzgün kenar, varsayılan açık; `noada=1` kapatır)
- Adalar ızgara kutuları yerine çokgenden kuruluyor: 4 m kaba ızgarada aday bulunur, her aday 0,7 m ızgarada yeniden çizilir, kenar izlenir, Douglas–Peucker (0,8 m) + Chaikin ile yumuşatılır; yol kenarından 0,3 m içeride. Bordür, çim, çiçek bandı, çit çekirdeği ve alçak korkuluk bu çokgenden.
- Hariç: köprü/viyadük/rampa yanı ve altı (yükseltilmiş yol genişliği/2 + 1 m), binalar, dolgu binaları, OSM alan çokgenleri (park, meydan), raylar, elle yapılmış alanlar; 25 m² altı ve 2A/çevre < 2,5 m şeritler; 400 m² üstü.
- Süre: yoğun karoda tipik 73–106 ms (yazılım işleyicili başsız tarayıcı), ara sıra 150–170 ms sıçrama; `dbg=1` ile `ZEB ADA` satırı ada/aday/ms verir. Merkez 6 karoda 0–43 ada.
- Hata düzeltmesi: ara sıra görülen `isInterleavedBufferAttribute` çizim hatası — aynı malzemeyi (propMat) paylaşan örnekli ağların bir kısmında örnek rengi yoktu (three r128 bunu ayırt etmiyor); artık hepsinde var.
- Dürüst sınırlar: 4 m'den dar boşluklar kaba ızgarada kaçabilir; adanın gerçekte yeşil mi kaplama mı olduğu doğrulanmıyor (hepsi yeşil); gerçek cihazda süre ölçülmedi.

## v121 — kavşak adaları varsayılan kapalı

- Yönetici v119'u reddetti (kare kare görünüm, rampa altına taşma, +%30 yükleme). Adalar `ada=1` ile açılır, varsayılan kapalı.
- Açmadan önce gereken: marching squares + Douglas–Peucker (~0,5 m) + 0,3 m içe çekme ile düzgün kenar; tabliye/rampa izdüşümü + 1 m içinde ada yok; 25 m² altı ve 2,5 m'den dar şeritler atılır; çokgenler karo verisine önceden yazılır ya da çalışma süresi < 0,1 s/karo.

## v120 — cumbalı sıra cilası

- Zemin kat: ışıklı vitrin (kayıtlı), renkli alınlık, tente çeşidi (tam boy / vitrin boyu / yok). Çıkma altı koyu + 5 ahşap payanda. Her üç evden birinde ince koyu kepenk.

## v119 — V-8: kavşak adaları (çekirdek geneli)

- Yolların (kaldırım dahil) çevrelediği, bina/ray içermeyen 10–600 m² boşluklar ada olur: taş bordür, çim, şimşir halkası, ortada çiçek tarhı (4 renk), 70 m² üstünde küçük kozalaklı, kenarda siyah alçak dikmeler. Karo başına 1,5 m ızgarada taşkın doldurma; tek hafif ağ (kutu yok).
- Çekirdekte karo başına 2–152 ada, en çok ~84 bin üçgen, hesap ~0,4 s/karo. `noada=1` kapatır; `dbg=1` "ZEB ADA" yazar.
- Projektör direği inceltildi (0,12–0,2 m). v118'deki halka dikimi kaldırıldı.
- Açık: ada kenarı 1,5 m basamaklı (çapraz yollarda testere dişi); siyah korkuluk yalnız dikmeler; yazılım tarayıcıda yükleme 136 → 178 s ölçüldü (gerçek GPU'da ölçülmedi).
- Sıradaki cila (yönetici): cumbalı sıranın zemin katı (ışıklı vitrin, renkli alınlık, tente çeşidi), çıkma altı koyu + payanda, bazı evlerde ince koyu kepenk.

## v118 — V-7: viyadük kıvrımı çevresi

- Kıvrımın dış korkuluğunda reklam panosu arkası: 12 × 6 m çelik kafes çerçeve (pano yüzü boş).
- Kıvrım içinde 24 m projektör direği, 4 lambalı başlık.
- Kıvrım altındaki adada şimşir çit + sarı çiçek tarhı (yol dışı kalan yerlere); cami çevresinde alçak çit ve büyük çınar.
- Açık: ada bitkilendirmesi seyrek (ada geometrisi yok, halka örneklemesi); siyah alçak çit yalnız çit üstünde bir çizgi.

## v117 — tramvay viyadük kesiminde baştan sona hemzemin

- 2026 sokak görüntüleri: viyadükte ray yok, kırmızı şerit aşağıda sokak seviyesinde. Bu kesimde (29.0568–29.0601) tramvayın OSM köprü profili yok sayılır; şerit zemini izler, dolgu duvarı çizilmez.
- Sırada: kavşak adaları (şimşir, sarı çiçek), viyadük batı kıvrımında reklam panosu çerçevesi (12 × 6 m kafes), 4 lambalı projektör direği, cami bahçesi çiti ve çınar; sonra eski mahalle bölgesi.

## v116 — V-6: viyadük inişi (Altıparmak / Cemal Nadir)

- Yamaçtaki penceresiz kutu ev sırası kaldırıldı. Yerine tramvay kaldırımına bitişik 11 yapılık 3 katlı cumbalı sıra (üst katlar 0,8 m çıkma, saçak, kırma kiremit çatı, iki kanatlı dik pencereler, zeminde dükkân, 8 renk); doğu ucunda krem taş, kemerli revaklı köşe yapısı + demir balkon. OSM'de bu adada bina yok; sıra elle, 2026 sokak görüntülerine göre (yalnız başvuru).
- Otel: arka ve yan cephelerde de pencere bantları ve dikmeler.
- İniş düz kavşak: zemindeki yaklaşımda korkuluk/yeşil-beyaz bordür yok (yükseklik < 0,6 m); tramvay profili 29.0580'e kadar zeminle hemyüz, yükselme sonra başlıyor.
- Katener: çekirdekte kırmızı tramvay şeridi boyunca ~30 m'de bir direk + konsol, taşıyıcı ve temas teli.
- Açık: OSM profiline göre tramvay 29.0590'da 4,2 m'ye çıkıyor (viyadük); gerçekte çıkıp çıkmadığı sokak görüntüsünden doğrulanmalı. Kavşak adaları (çit, şimşir), reklam panosu, projektör direği, tuğla cami bahçesi yapılmadı.

## v115 — R1d: eksen kaydırma, cami kavşağı, yamaç mahallesi dolgusu

- Ekseni cepheye 4,2 m'den yakın yol noktası boş tarafa kayar (en çok 4 m; yalnız konuma bağlı, kavşak düğümü ortak kayar; karo kenarına 10 m kala sıfıra iner). Çekirdek sayım: taşıt yoluna giren OSM binası 2056 → 539 (v114) → 255 / 5644. 2924 nokta kaydı.
- Alacahırka Camii (OSM yolu 1372897154, gerçek yapı; kavşak düğümü köşesine yapışık): ibadethane sıkıştırıyorsa 3.–4. sınıf cadde de daralır; tek minare yola gelmeyen köşeye konur.
- Yamaç mahalleleri: dolgu eğim sınırı 2,5 → 6 m (bina taş kaideyle yamaca oturur). Eğim > %7 olan sokaklarda 2–3 katlı, sık aralıklı ev kipi. Dolgu: 9513_6191 275 → 1257, 9514_6191 2149 → 2835.
- Açık: adalar hâlâ tam dolu değil (yol maskesi 6 m geri çekme istiyor, ada içi 3 sıra); karo kenarındaki kavşaklarda kaydırma zayıf.

## v114 — R1c: yol, cepheler arasındaki gerçek boşluğa sığar

- Ön geçiş: her taşıt yolu (sınıf ≤ 8, köprü/tünel/profilli değil) için eksenden OSM bina kenarına en küçük açıklık ölçülür. Sığmıyorsa önce kaldırım daralır (en az 1,2 m), sonra şerit; ara sokaklarda kaldırımsız paylaşımlı yüzey (en az 2,6 m).
- Bölünmüş ana cadde gidişleri (tek yön, sınıf ≤ 4) daraltılmaz (refüj bozuluyordu). 3.–4. sınıfta tek köşe (< 12 m) için cadde daralmaz.
- Sayım (çekirdek 25 karo, 5644 OSM binası): taşıt yoluna giren bina 2056 → 539. 1118 yol parçası daraltıldı (173 yalnız kaldırım, 345 genişlik, 315 paylaşımlı, 285 tabanda).
- Kalan 539: eksen cepheye < 1,3 m (OSM ekseni duvara yapışık) ya da daraltılmayan ana cadde; bunlarda eski R1 kuralı binanın köşesini kırpıyor. Sonraki adım: ekseni boş tarafa kaydırmak.
- `nodar=1` daraltmayı kapatır; `dbg=1` "ZEB TASIT" satırı karo başına sayıları yazar.

## v113
- R1b: dolgu (üretilmiş) bina ray eksenine 4,5 m'den yakın ya da taşıt yolu + kaldırım tamponunun içinde ise üretilmez. Ray çizgileri karolar arası ortak kayıtta (RAILREG): çizgi verisi komşu karoda dursa da görülür; ray sonradan gelen karodaysa etkilenen komşu karo bir kez yeniden kurulur.
- Kök neden (40.1957,29.0603): iki dolgu apartman gerçek T1 tramvay hattının üstüne konmuştu (hat komşu karonun verisindeydi). OSM'de orada bina yok (yalnız Kent Meydanı AVM).
- V-5c (binaya yakın tramvayı gizleme) kaldırıldı; tramvay orada yeniden çiziliyor, yol dışında balastlı yatak olarak.
- QA: dbg=1 → "ZEB BINA-YOL" (karo başına sayım), nokta ile "ZEB BINA?" (binanın kaynağı).
- Bilinen: yeniden kurulan karolar yükleme süresini uzatır (Kent Meydanı çevresinde 3 karo).

## v112
- V-5b: kırmızı tramvay şeridi yalnız çizgi bir yolun (sınıf ≤ 8) üstündeyken; yol dışında balastlı ray yatağı (tren rayı dokusu, 3 m).
- V-5c: herhangi bir noktası bina tabanına 2 m'den yakın olan tramvay çizgisi yüzeyde hiç çizilmez (40.1957,29.0603: iki binanın içinden geçen çizgi; muhtemelen tünel/hatalı hizalama).
- HUD: adsız yolda genel sınıf adı yerine 160 m içindeki en yakın adlı yol; yoksa eski genel ad kalır.
- Bilinen: 40.1957,29.0603'te aynı iki binanın altından geçen dar bir yol (sınıf 3, adsız) hâlâ çiziliyor; orada 160 m içinde adlı yol olmadığından HUD "Ana cadde" diyor.

## v111
- Park cebinde kaldırım mobilyası (bank, ağaç, direk) yok.
- Viyadük ve yaklaşımının HUD adı "Çatalfırın Viyadüğü".
- G5c: 3B balkon konabilen binalarda boyalı balkonlu cephe dokusu (stil 1) yerine düz pencereli doku (çift balkon yok); bu binalar pencere çerçevesi geometrisini de alır. Mobilde eski hali.
- Bekleyen: inişteki çitli refüj (yeri belirsiz, yöneticiden konum istendi).

## v110
- V-5: Bursa merkezinde hemzemin tramvay şeridi kırmızı zeminli, sarı kenar çizgili (3,4 m). Viyadük iniş bölgesinde şeridin taşıt tarafına turuncu delinatör, yaya tarafına yuvarlak taş baba.
- Kalan: inişteki çitli refüj, cepteki bank, tabliye altı zemin.

## v109
- G5b: balkon geometrisi yenilendi — (a) dolu parapetli tip: döşeme + alt gölge + üç yanı parapet + harpuşta + boru korkuluk; (b) demir parmaklıklı tip (binaların ~%42'si).
- HATA DÜZELTME (eski): karo kurulurken (sahneye eklenmeden önce) balkon parçaları görünürlük listesinden düşüyor ve o karonun 3B balkonları kalıcı kayboluyordu; artık düşmüyor. Sonuç: balkonlar çok daha fazla yerde görünür (çizim yükü artabilir; gerçek cihazda fps ölçülmedi).
- QA kancası: __balc() (kameraya en yakın 12 balkon).
- Bilinen: balkonlu doku tipinde (stil 1) boyalı balkonun önüne 3B balkon biniyor.

## v108
- G5: dükkân vitrini girintisi (Bursa merkezi, karo başına en çok 1600 aks): tabela bandı ve yan ayaklar cephe düzleminde, vitrin/kepenk 0,45 m içeride; yan yüzler, tavan ve eşik gerçek geometri (koyu gölgeli).
- Kapsam dışı: 3,2 m'den dar cepheler ve tek parça dükkân dokulu duvarlar (W[3]); tente ve tabelalar eski konumunda.
- Sıradaki: balkonlu cephe tipi.

## v107
- V-4c: viyadük kıvrımının dış kenarına sarı-siyah viraj (şevron) levhaları (en çok 5).
- G4b: pencere denizliği/lentosu daha çıkıntılı ve koyu (yakında okunur).
- Ulu Cami batısındaki manav/kiralık binası ölçüldü: cami duvarına 10–12 m uzakta, değişiklik yapılmadı.
- Sıradaki: dükkân vitrini girintisi, balkonlu cephe tipi; sonra kırmızı tramvay şeridi, taş babalar, delinatörler.

## v106 (V-4b: kullanıcı düzeltmesi — viyadük tek şerit, yanında 2 şeritli cadde, park cebi)
- Viyadük (OSM 26491451) ve yaklaşımı (724025357): tek şerit, 4,6 m (şerit çizgisiz düz asfalt), iki yanda yeşil/beyaz bordür ve yeşil korkuluk.
- Hemzemin cadde 26430484: 2 şerit 7 m; kuzey kaldırımında 32 m park cebi (bordür 2,3 m içeride, cepte paralel park etmiş arabalar, arkada 1,5 m kaldırım).
- Rampa/tabliye çevresinde (16 m) refüj çizilmez; koridorda parke yalnız kaldırım şeridi kadar.
- Kalan: cepteki kaldırım mobilyası (bank) taşınmadı; tabliye altı şerit açık gri beton; kırmızı tramvay şeridi (T2) ve taş babalar/turuncu delinatörler henüz yok (sıraya alındı).

## v105 (V-4: viyadük koridoru — yönetici NO-GO düzeltmesi)
- Kök neden: hemzemin Ahmet Hamdi Tanpınar Cd. (OSM 26430484) "viyadük rampası" kuralına (vyn) takılıp korkuluklu ayaklı döşeme çiziliyordu; ayrıca üç tek yönlü taşıt yolu (26430484, köprü 26491451, 343184088) 11 m varsayılan genişlikle, eksenleri 5–8 m arayla iç içe giriyordu.
- Düzeltme: 26430484 ve 343184088 zeminde (profil yok, kaldırımlı, 2 şerit 7–7,5 m); viyadük ve yaklaşımı 7,5 m (2 şerit); çatal (J2) zeminde, yaklaşım 33 m'de 2,2 m, tabliye 62 m'de tam yüksekliğe çıkar.
- Koridorda (40.1879–40.18955 / 29.0569–29.0601) taş döşeme yalnız kaldırım şeridinde; bina çevresi payı 1,5 m; kalan boşluk çim/toprak.
- Refüj, kaldırım ve boş parsel ağaçları viyadük/rampa eksenine 8–11 m'den yakın dikilmez.
- Dürüst sınırlar: OSM'de 26430484 için şerit sayısı yok (2 varsayıldı); köprü OSM'de lanes=1, oyunda 2 şerit; viyadük altındaki boşluk çim/toprak (gerçekte ne olduğu doğrulanmadı); rampanın ilk 60 m'si alçak ayaklı döşeme (dolgu duvarı değil).

## v104
- G4b (ilk adım): Bursa merkezinde kamera çevresi 60 m içindeki düz cepheli binaların üst kat pencerelerine örneklenmiş (instanced) geometri — dışa taşan denizlik, iki söve, lento, orta kayıt ve girinti gölgesi; doku ızgarasıyla hizalı (3,5 m aks × 3 m kat). Havuz 2×900 (mobil 2×350), 350 ms'de bir güncellenir.
- Kapsam dışı: balkonlu cephe tipi (1), zemin kat vitrinleri, cami/AVM/elle yapılmış binalar; cam gerçekten içeri girmiyor (duvar kesilmedi), girinti gölgeyle taklit ediliyor. fps gerçek cihazda ölçülmedi.

- v130: Veled-i Saray Camii çevresi yollara ve tabliye kenarına kadar toprak/çim avlu (1.515 m²), dış kenarda alçak taş duvar + kapı babaları (`noavlu=1` kapatır, dbg: ZEB AVLU).

- v131: Heykel meydanı elle (V-13): kiremit kenarlı taş zemin, 4 çim teras (kırmızı-beyaz çiçek sırası, siyah parmaklık), basamaklı platform, yüksek kaide + atlı heykel (1,55 kat), 2 bayrak direği, sedir/palmiye; varsayılan anıt bu noktada atlanır; dolgu bina yasak (`noheykel=1` kapatır, dbg: ZEB HEYKEL). Kalan: çevre binaları (valilik vb.) ve Atatürk Cd batı kesimi.

- v132: Veled-i Saray Camii yapıya özel (V-14): almaşık tuğla-taş duvar, tuğla kemerli pencereler, kırma kiremit çatı, kısa tuğla minare (21 m, tek şerefe); avlu duvarı eskimiş gri taş (`novs=1` kapatır, dbg: ZEB VS).

- v133: Heykel çevresi kamu binaları (V-13b): krem valilik (3 kat, zemin revak), beyaz müze (2 kat, sütunlu giriş, alınlık, küçük kule), doğu blok (3 kat, sütunlu giriş); kiremit çatı; çim yüzeyi yükseltildi (uzaktan soluk görünüyordu). Kalan: batıdaki cam ofis bloğu, Atatürk Cd batı kesimi, meydanda bank/lamba.

- v134: Heykel 2. geçiş: yükseltilmiş çim teraslar, dolu kırmızı-beyaz çiçek halıları (kenar kuşakları + kıvrımlı halka/göbek), sıcak bej taş, dar platform, 9 büyük sedir (1,7–2,3 kat); Heykel çevresi 300 m şehir merkezi dokusu (5–8 kat, düz gri çatı), Heykel eski mahalle bölgesinden çıkarıldı. Kalan: batıdaki cam ofis bloğu (hangi bina olduğu veride belli değil), Atatürk Cd batı.

- v135: Atatürk Cd (Heykel batısı, 29.0625–29.0668) cadde cephesi dolgusu (V-15): bitişik nizam 6–8 kat, zemin dükkân, düz çatı, 19 bina (`nocad=1` kapatır). Kalan: kuzeydeki açık meydana ağaç/büfe/masa, tramvay şeridi korkuluğu.

- v136: Atlas sediri türü (A: kısa gövde, 6 yatay düz kat, mavi-yeşil), Heykel sedirleri bu türe çevrildi; Uludağ etekleri (kırsal karoda 240–1350 m, kentte 420 m üstü) koyu orman yeşili (V-16).

- v137: Atatürk Cd kuzey meydanı (V-17): ızgara düzeninde 11 çınar + yuvarlak döküm ızgara, 6 bank, 2 masalı büfe, 3 yaya lambası; tramvay şeridinin kaldırım kenarında siyah süslü korkuluk (121 parça, yan sokak/geçitte boşluk) (`nomeydan=1` kapatır, dbg: ZEB MEYDAN). Not: büfe sayısı 4 hedefti, yer 2 taneye yetti.

- v138: (V-18) durakta bekleyen otobüs tramvay şeridine konmaz (taşıt şeridine kaydırılır; bu karoda 12 otobüs düzeldi); tramvay hattıyla çakışan yol trafik ağından çıkarılır (NPC doğmaz, dönmez) (dbg: ZEB TRAMYOL).

- v139: Atlas sediri 3 çeşit (V-16b): düzensiz kat yarıçapı/aralığı, yana kaçık ince yatay katlar, alt katlar geniş ve sarkık, ara dal öbekleri.

- v140: Altıparmak Cd koridoru (V-19, 29.0500–29.0568): cadde boyunca yüksekliği bilinmeyen yapılar 7–10 kat, zemin dükkân, düz çatı; yazısız gelinlikçi vitrini dokusu (dükkân akslarının ~%60ı); cadde cephesi dolgusu (bitişik 7–10 kat); tramvay kaldırım kenarında siyah süslü korkuluk; bordür dibinde yuvarlak taş babalar (`noalt=1` kapatır). Kalan: çatı korkulukları, köşe pahları/kavisli cam cephe, sarı belediye otobüsü, şeridin ortada olması (veride kenarda).

- v141: (V-19b) Altıparmak ve Atatürk Cd cadde bloklarında düz çatı parapeti + koyu korkuluk.

- v142: (V-20) Bursa bölgesinde belediye otobüsü sarı (durakta bekleyen ve trafikteki).

## v143 — yükleme/çizim performansı (F6)
- Ölçüm (yazılım işleyici, cam=40.18941,29.05442,290,2): v138 157,3 s · v142 154,6 s · v143 66,6 s. Sürüm kaynaklı gerileme yoktu; süre çizime bağlıydı (kare başına 11,5 milyon üçgen, 2,5 s/kare).
- Kurulum dilimi: kare 8 fps altındaysa dilim = kare süresinin 1,5 katı (uzaklığa bakmadan); açılışta da aynı.
- Karo içi parçalama (256 m hücre): küçük ayrıntılar (MQ), çatı/ayrıntı ağı, ağaçlar, sokak nesneleri; uzak ve görüş dışı hücreler çizilmez (chunkVis).
- Ağaç ve balkon için sade uzak model (ağaç ~84 üçgen, balkon 12–24 üçgen); balkon hücresi 128 m.
- Sonuç: 11,5 → 4,0 milyon üçgen, kare 2,5 s → 0,8 s (yazılım işleyici).
- Kalan: duvar ağı karo başına tek parça; ilk doku/gölgelendirici yüklemeleri.

## v144
- Bursa belediye otobüsleri sarı/yeşil/beyaz karışık (yönetici isteği).
- Sıradaki: Setbaşı / Gökdere — Irgandı Köprüsü, 10–15 m derin ağaçlı vadi, köprü korkuluk + bayraklar, çınarlı yol, taksi durağı, ahşap cumbalı yapı, kafe terasları. Doğrulama: 40.18103,29.06952 ve 40.18183,29.07236.
- V-21 Gökdere vadisi: arazi eksen boyunca 13 birim oyulur (H içinde gkd), vadi çevresi arazi hücreleri 10x10 inceltilir, park çimleri incelir.
- Setbaşı Köprüsü doğal kotta tabliye, taş kaldırım, siyah demir korkuluk, bayrak dizisi. Irgandı Köprüsü yaya yolu olarak eklendi: taş kemer, iki sıra kiremit çatılı dükkân, uçlarda taş kapı.
- Vadi sık yapraklı ağaçla dolu; kenarda yeşil demir çit; çevre yollarda çınar; taksi durağı (3 taksi + ahşap kulübe); cumbalı ahşap yapı; iki kafe terası.
- Eksik: katlı otopark (sarı-siyah bant) yok; 40.18183,29.07236 konumunda çınar/kulübe görüntüde doğrulanamadı; Irgandı girişindeki sahanlık basamak yapıyor; vadideki OSM binaları vadi tabanına oturabilir.

## v145
- Önbellek: v144 iki kez aynı ?v etiketiyle gönderilmişti; sürüm 145'e çıkarıldı.
- Irgandı: yuvarlak kemerli taş kapı, basamaklı taş sahanlık, dükkânlar altta taş kemerli göz + üstte ahşap kat ve küçük pencereler.
- Setbaşı Köprüsü çevresi (~300 m, Yeşil eski mahallesi hariç): şehir merkezi dokusu, 5–8 kat, düz gri çatı; yamaç/eski mahalle evi dolgusu yok.
- v145 yayında (1796619636-0b9b). Kural: her gönderimde ?v= etiketi artırılır.
- Sonraya: Irgandı basamak ve kapısında taş dokusu. Sıradaki alan: Çekirge Caddesi (Kültürpark → Çekirge, 40.1960–40.1990, 29.0300–29.0450); yönetici referans gönderecek.

## v146 — Çekirge Caddesi (V-22)
- Kuşak (29.028–29.0455, 40.193–40.1998): yüksekliği bilinmeyen yapılar 2–3 kat villa; oturumu 1500'den büyük yapı 7–8 kat (otel); dolgu yapılar 2–3 kat.
- Büyük park alanları (Kültürpark): yol kenarında alçak taş duvar + budanmış çit, kenar boyunca 3 sıra ve içeride sık ağaç.
- Cadde boyunca çim yataklar ve genç ağaçlar; bölünmüş yolda geniş refüj taş döşeli (beyaz/kırmızı çizgi), kot farkı olan refüjde taş etek + çalı.
- Eksik: kavisli kaplıca oteli ve mavi cam kule modeli yok; refüj döşemesi 40.19442,29.04089'da görünmedi; villa bahçe duvarları yok.
- v146 yayında (1796620480-669f).

## v147 — Çekirge ikinci geçiş
- Kesintisiz çim şerit, iki kenarı bordürlü; villa bahçe duvarı + demir parmaklık (cadde boyunca, kavşak ve yapı önü hariç).
- 40.19676,29.03862 çevresinde en büyük oturum: 7 kat krem otel, her katta kesintisiz balkon bandı, camlı zemin kat; ikinci büyük: 8 kat mavi cam giydirme kule. Ad/tabela yok.
- Yükleme (yazılım işleyici): 40.19442,29.04089 → 44,4 s; 40.19676,29.03862 → 63,1 s.
- Eksik: otel kavisli değil (OSM oturumunu izliyor); bahçe duvarı paralel yollarda çift sıra çıkabiliyor.

## v148
- Çekirge yol kenarı yeşil şeritler: neon düz renk yerine çim dokusu (adalarla aynı), daha koyu doğal yeşil, bordürlü.
- Bahçe duvarlarında çift paralel sıra temizlendi (yakın duvarlar tekilleştirildi).
- Taş doku: park/bahçe duvarları, Irgandı kapısı ve basamakları (MQS, kesme taş malzeme).
- Açık: Irgandı kapısı taş dokuyla griye döndü (krem ton istenirse ayrı malzeme gerekir); otel kavisli değil; FSM Bulvarı referansları bekleniyor.

## v149
- Sokak donatısı (çöp kutusu, bank, direk, ağaç) başka bir yolun taşıt yoluna düşüyorsa atılır (yol kenarına 0,5 m pay).
- Irgandı kapısı ve basamakları sıcak krem kesme taş (MQW).

## v150 (V-23 Nilüfer arteri, ilk sürüm)
- Nilüfer kuşağında (boylam 28.93–29.022, enlem 40.195–40.245) ana yollar (trunk/primary): çelik bariyer, yer yer turuncu esnek dikme, çim kenar, pembe çiçek tarhı, çift kollu aydınlatma direği.
- Köprü/rampa kenarlarında yeşil korkuluk, dolgu duvarlarında yeşil kabartma panel.
- Cephede 2–3 katlı mağaza kutuları (cam zemin kat, boş tabela bandı, boş totem), ara sıra beyaz sütunlu neoklasik mağaza; arkada 10–20 katlı kuleler. Ad/marka yok. Kapatma: `nonil=1`.
- Açık: servis yolu üretilmiyor (yalnız OSM'de varsa); kutular çoğunlukla küçük (24×16) kalıyor; stadyum çatısı ele alınmadı; referans noktaları kavşak içinde, cephe az.

## v151
- Nilüfer mağaza kutuları: sığan yerde 40–70 m'lik uzun cephe (önce büyük ayak izi denenir).
- Nilüfer arterinde eski üretilmiş kaldırım donatısı (tek kollu direk, ağaç, çöp kutusu) kaldırıldı.
- Kutuların yan ve arka duvarları düz kaplama + yatay derz.
- Açık: OSM'den gelen çit çizgileri ve lamba noktaları (ör. Yeni Stadyum Cd) gerçek veri olduğu için duruyor.

## v152 (V-24 FSM Bulvarı, ilk sürüm)
- FSM Bulvarı (40.2150–40.2240, 28.960–28.995): bulvara 110 birim içindeki konut/iş yapıları 10–20 kat (zemin kat dükkânlı); bariyer/dikme/çiçek tarhı bu bulvarda yok.
- Kaldırımda camlı otobüs durakları (boş levha), 420 birimde bir yaya üst geçidi (mavi korkuluk, üstü örtülü, iki uçta merdiven), refüjde çift kollu direk.
- En büyük oturum (>5000) = AVM bloğu: düz kaplama, cam zemin kat, cam atrium; ad yok.
- Açık: üst geçitte çarpışma/yürünebilirlik yok; AVM gerçek AVM konumu değil, en büyük oturum; refüj çimi hâlâ parlak yeşil; yalnız adı FSM olan yol ele alındı.

## v153
- Genel: yol refüjlerindeki düz parlak yeşil çim, ada/kenar çimiyle aynı fotoğraf dokusuna ve doğal koyu yeşile geçti (medGrass).
- Sırada: tarihî merkez (Ulu Cami / Koza Han / Kapalıçarşı) sokak seviyesi turu; referans bekleniyor.

## v154 (V-25 Ulu Cami / Atatürk Cd, ilk sürüm)
- Atatürk Cd üstündeki büyük eski oturumlar: taş kaplı erken cumhuriyet yapısı (3–4 kat, rustik zemin kat, pencere söveleri, saçak, caddeye bakan cephede girinti balkonlu giriş). Ulu Cami karşısındaki üretilmiş yapı da buna döndü.
- Cemal Nadir / Cumhuriyet kavşağı doğusundaki büyük çarşı bloğu ve Ulu Cami batısındaki küçük dükkânlar: 2 katlı kemerli taş çarşı cephesi. Kapatma: `noata=1`.
- Açık: meydan babaları ve siyah lamba direkleri yok; kemer sırası tek büyük blokta; taş tonu sarımsı; banka cephesi kavisli değil; durak eklenmedi.

## v155 (V-25b, v154 NO-GO düzeltmeleri)
- Cemal Nadir / Ulu Cami meydanı: soluk gri granit kaplama, yol kenarı bordür, taş babalar, ~16 m'de bir siyah lamba, saksılı ağaç + bank, çitli 5 bahçe adası; meydanda park etmiş araç yok.
- Meydan çevresi yapıları: kat (2–5) ve cephe rengi çeşitlendi, zemin katlar dükkân.
- Taş tonu: soluk gri kireçtaşı (MQG). Ulu Cami güneyinde camlı durak.
- Açık: yol kenarında bej kaldırım şeridi duruyor; kemer sırası tek blok; banka cephesi kavisli değil.

## v156
- Meydan: kavşak ağızlarında bordür/baba/lamba yok (yamuk bordür ve üstündeki lamba kalktı); granit kaplama 2,5 birimlik hücrelerle yol kenarına kadar, kaldırımın üstünde (+0,37).
- h3'teki "beyaz kama": yakından görülen yaya geçidi şeridi (hata değil).
- Açık: ana yol kenarında ön planda küçük bej üçgen; banka cephesi kavisi, kemer sırasını bölme, lamba seyreltme sırada.

## v157
- Banka yapısı: caddeye bakan cephe hafif kavisli (7 parçalı yay), giriş + girinti balkon yayın ortasında.
- Kemerli çarşı sırası 3 kemerlik gözlere bölündü (tam boy payeler, gözden göze değişen parapet).
- Meydan lambaları: 9 birimden dar yollarda yalnız tek kenarda.
- Açık (denendi, düzelmedi): h2 ön plandaki bej üçgen (Cemal Nadir Cd'nin haritadaki genişliği içinde kalıyor, asfalt orada daha dar çiziliyor); yan yolda basamaklı bordür.

## v158 (V-26 Koza Han / Kapalıçarşı, ilk sürüm)
- Koza Parkı: koyu taş havuz + donuk su, külah fıskiyeler yerine sekizgen taş çeşme, renkli bloklar yerine alçak çit.
- Çarşı bölgesi (40.1837–40.1857, 29.0612–29.0650): balkonlu konutlar yerine krem sıvalı ticaret yapısı (taş köşe, saçak, turkuaz/kiremit şerit, kırmızı tente, boş tabela); büyük avlulu bloklar taş han; büyük dolu oturumlar küçük kubbe sıralı taş bedesten.
- Sokaklar: koyu gri-yeşil küp taş + krem mermer bant; yaya sokaklarında kumaş tezgâhı, askılık, 3 el arabası; park etmiş araç yok. Kapatma: `nobz=1`.
- Açık: tabelalarda ad yok (boş); Koza Han elle modeli değişmedi; pano 2 konumunda kamera dar sokakta duvara sıkışıyor; araç trafiği yaya sokaklarından ayrıca engellenmedi.

## v159 (v158 NO-GO düzeltmeleri)
- Çarşı kaplaması: küp taşlar ~3,5 kat küçük; genel ızgara yerine sokak yönünde iki kenar bandı + ~8 m'de bir enine bant (donuk krem). Meydanlarda bant yok.
- Çatılar: düz çatılar koyu bitüm + parapet + su deposu/klima/çanak; ticaret yapılarının yarısı kırmızı kiremit.
- Sırada: tabela adları, Atatürk Cd kaldırımında kiremit bantlar + alçak siyah korkuluk, Koza Han taç kapı yönü, pano 2 sokağında kullanılabilir kamera.

## v160 (V-27)
- Çarşı tabelalarında uydurma esnaf adları (16 ad, 8 renk; marka yok) — tek doku atlası, tek mesh.
- Atatürk Cd kaldırımında kiremit rengi enine bantlar (66) + Koza Parkı kenarında alçak siyah korkuluk (20 parça).
- Açık meydanda cephelerden ~4 m içeride tek çerçeve bandı (479 hücre).
- Koza Han taç kapı: kodda kuzey cephede (portal z=-34, z güneye artar). Parka (güneye) bakmıyor; tarihî taç kapı kuzeyde bilindiği için değiştirilmedi, yönetici kararı bekleniyor.
- Açık: p3 karesinde meydanda bej bir levha (kaynağı araştırılmadı); korkuluk direkleri seyrek (6 birimde bir).

## v161 (V-27 düzeltme)
- Meydandaki bej levha = çerçeve bandı hücreleriydi; artık zeminle aynı düzlemde ~0,6 m'lik ince bant, daha koyu ton.
- Atatürk Cd: kiremit bantlar bordürden binaya/parka kadar tam genişlikte, ~2,5 m'de bir; bordür boyunca taş babalar; korkuluk uç uca bağlanıyor.
- Koza Han: taç kapı kuzeyde kaldı, park cephesine sade ikinci kapı (kamerayla doğrulanmadı).
- Açık: kiremit bantlar korkuluğun ötesine, park zeminine taşıyor; babalar biraz iri.

## v162 (V-27 p1 düzeltme)
- Kiremit bantlar zeminle aynı düzlemde (1 cm), park tarafında korkulukta bitiyor; babalar Ulu Cami meydanı modeli (yuvarlak taş), ~5 m'de bir; korkuluk incesi.
- Açık: bantların bir kısmı kaldırım yüzeyinin altında kalıp görünmüyor; yaya geçidi ağzındaki babalar yalnız yol uçlarına 9 birim kuralıyla eleniyor, yol ortasındaki geçitte hâlâ var.

## v163
- Kiremit bantlar tuğla kırmızısına çekildi; yükseklik çarşı parke hücresine göre seçiliyor (gizli bant kalmasın).
- Babalar: başka bir yolun ekseni (genişlik/2 + 8,2) veya OSM geçit noktası (4,5) yakınında konmuyor → yaya geçidi ağızları boş.

## v164 (V-28 başlangıç: Altıparmak yuvarlak köşeler)
- Altıparmak koridorunda (altC) iki farklı yöndeki yola bakan, komşu binaya bitişik olmayan ~90° dışbükey köşeler taban çokgeninde 6 noktalı yayla yuvarlatılıyor (R ≤ 4,2). İlk karoda 15 köşe. `noyuv=1` kapatır.
- Açık: yakın kamerayla doğrulanmadı; yuvarlak balkon/parapet yok; yay kenarlarında pencere/dükkân yerleşimi kontrol edilmedi.

## v165 (V-28 Altıparmak yuvarlak köşeler)
- Köşe açısı 60–120°, R ≤ 5 birim (~3,8 m); zemin katta köşeyi dönen koyu vitrin camı + kat silmesi, üst katlarda yuvarlak balkon yığını (döşeme + dolu parapet + cam), çatı parapeti yayı izliyor.
- Açık: koridor hâlâ 29.0500–29.0568 ve tek karo (9514_6191); bazı köşelerde zemin kat camı yerine vitrin dokusu görünüyor; balkon diski teğet noktalarında düz cepheye saplanıyor.

## v166 (V-28 düzeltme)
- Hata: bina döngüsü iki geçişte çalışıyor, yuvarlatma yalnız ilkinde uygulanıp duvarlar keskin kalıyordu → yuvarlatılmış taban b._rp'de saklanıp her geçişte kullanılıyor. Artık gövde gerçekten yuvarlak.
- R ≤ 7,2 birim (~5,5 m), 10 parçalı yay; yalnız Altıparmak Cd'ye bakan köşeler (14); yay üzerinde pencere doğramaları + duvar payeleri.
- Açık: zemin kat köşe camı düz koyu (doğrama yok); tek karo / 29.0500–29.0568.

## v167 (V-28b)
- Yuvarlak köşe balkonları yaya kırpıldı (dilim geometri); köşelerin ~yarısında dolu parapet yerine siyah korkuluk; ~1/3 köşe pahlı + cumbalı; kapsam 29.0490–29.0580, karo kısıtı yok.
- Koza Han park kapısı kamerayla doğrulandı (cam 40.18395,29.06361,0,2.2).
- Açık: aynı karede meydan çerçeve bandı kesik kesik ve açık renkli parçalar halinde görünüyor; pahlı köşe hiçbir karede doğrulanmadı; komşu karolar çekilmedi.

## v168
- Köşe vitrin camında açık renkli doğramalar + ortada kapı; köşe testinde servis yolları (sınıf 9) da sayılıyor.
- Açık: c2 (40.18962,29.05365,45) sağdaki bina hâlâ keskin olabilir — neden kesin bulunmadı (dbg 'yok' kaydı o bina için çıkmadı: muhtemelen ov/flat ya da komşuya bitişik sayıldı). Eğri balkonlar düz balkonlarla birleşmiyor. Altıparmak yükleme süresi yeniden ölçülmedi.

## v169
- Koza Han önü: çerçeve bandı han çevresinde (80 birim) kaldırıldı; yaya sokağı kenar/enine bantları açık meydanda (açıklık > 5,2) çizilmiyor, renk #7f7969, 2 cm.
- Açık: han kapısı önünde iki küçük krem bant ucu kaldı.
- Sıradaki: stadyum (nostad=1 anahtarı ile genel kabuk).

## v170 (V-29 stadyum, ilk kabuk)
- 40.21078,29.00947 delikli dev taban (yarı eksen 115×142 birim, delik 48×61) artık apartman değil: eğik oval kabuk (koyu yeşil/gri-beyaz çapraz bantlar, 42 birim), halka çatı, iki kademeli tribün + ara kat bandı, gerçek ölçülü çizgili saha + çizgiler + kaleler, gri meydan, 8 turnike kapısı (yazısız), 16 aydınlatma direği. `nostad=1` kapatır. Marka/logo/yazı yok.
- Açık: iç (tribün/saha) hiçbir karede doğrulanmadı — QA kamerası en yakın yola yapışıyor; otopark eklenmedi (denenen yer yol ve binalarla çakıştı); meydan halkası komşu binaların ve yolların altına/üstüne taşabilir; kabuk bantları basamaklı, dalgalı değil.

## v171 (V-29b)
- Stadyum çanağı ve meydanındaki ağaçlar ağaç örgüsünden önce eleniyor (önceki eleme geç kalıyordu). İç görünüm doğrulandı: cam=40.21150,29.00947,180,34 (snap'siz).
- Not: QA kamerası yalnız snap=1 ile yola yapışır; iç mekân/çanak kareleri snap'siz çekilmeli.
- Açık: otopark yok; meydan halkası komşu yapı/yollarla çakışabilir; içeri yürünemiyor.

## v172 (V-29c)
- Stadyum: çatı kenarları ve koltuk sıraları daha parlak beyaz; meydan halkası yol ve bina üstünde çizilmiyor; çevrede yol/bina olmayan ilk boş alana çizgili otopark + sade araç kutuları (40.20942,29.00783). OSM otopark çokgeni karo verisinde yok.
- Açık: otopark gerçek otopark konumu değil; araçlar basit kutu; meydan kırpması ~8 birimlik karelerle, kenarı tırtıklı.

## v173 (V-29d)
- Stadyum: tribünlerde sıra çizgileri (24 sıra, iki ton), iç çatı kenarında projektör şeritleri, yazısız skor ekranı.
- Yükleme ölçümü (yazılım işleyici, betik toplam süresi, tek koşu): stadyum açık 50,7 s, nostad=1 ile 47,3 s.
- Açık: projektör şeritleri karede görülmedi; otopark OSM çokgeninde değil (veride yok).

## c2 sağ bina teşhisi (kod değişmedi)
- 40.18970,29.05402 (9 kat, 7 köşe, 171 alan) kurala giriyor ama eleniyor: 2 köşe kısa kenar, 2 köşe açı dışı, 3 köşe "iki farklı yönde yol" testinden kalıyor. O aralıkta yan sokak yok (binalar arası çimli boşluk), yani kavşak köşesi değil.
- Denenen gevşetme (yan yol yoksa açık boşluğa bakan köşe de sayılır) hedef binayı düzeltmedi, köşe sayısını 14 → 41 yaptı; geri alındı.

## v174 (stadyum çatı girişim çizgileri — ÇÖZÜLMEDİ)
- Denenenler (her biri havadan karede çekildi, çizgiler aynı kaldı): örgü kendi gölgesini almıyor; Phong+düz gölgeleme yerine mat Lambert; gölge düşürme kapalı. Ayrıca "çift örgü" şüphesi çürütüldü (ikinci geçişi atlayınca stadyum tümden kayboluyor: görünen tek örgü var).
- Kalan şüpheler: derinlik hassasiyeti (yakın düzlem çok küçük) ya da yazılım işleyicinin örnekleme deseni; gerçek GPU'da doğrulanmalı.
- Kodda kalan: mat malzeme, receiveShadow=false.

## v175 (stadyum çatı çizgileri — ÇÖZÜLDÜ)
- Neden: sahne her 300 ms'de taranıp userData.sh'siz tüm örgülere castShadow/receiveShadow=true zorlanıyor; stadyumdaki receiveShadow=false eziliyordu → eğik çatıda gölge sivilcesi. Çözüm: stadyum örgüsünde userData.sh=1 + receiveShadow=false.
- Not (genel): bir örgünün gölge bayraklarını elle ayarlamak için userData.sh=1 şart.
- Yan değişiklikler: mat Lambert malzeme, çatı halkası 16 sıraya bölündü, yalnız merkezi içeren karo kurar.
- Açık: tribünlere ve saha çevresine çatı gölgesi düşmüyor.

## v176
- Altıparmak: eğri köşe balkonları iki cephede ~3,5 m düz balkon olarak devam ediyor (parapet/korkuluk türü köşeyle aynı).
- Yeşil temel görüntü (kod değişmedi): cam=40.18200,29.07450,0,35 (snap'siz) ve cam=40.18250,29.07450,0,2.2. Yeşil Cami genel cami şablonu: düz gri çatı levhası, tek kubbe, iki ince minare; türbe ayırt edilmiyor; çevre 2–3 katlı kiremit çatılı evler.

## v177 (V-30 Yeşil Türbe, ilk geçiş)
- 40.18141,29.07488'deki sekizgen taban (tür 15, alan 309) artık el modeli: taş platform + mermer basamaklar, turkuaz çini gövde, mermer köşe payeleri ve saçak, her yüzde mermer çerçeveli pano + parmaklıklı alt pencere + üst pencere, kuzey yüzde mermer taç kapı (koyu niş, kapı), soluk turkuaz kasnak, kurşun külah, alem; çevrede servi/şimşir (prop), önde gri taş levha + drenaj şeridi + kısa aydınlatma babaları. `noyesil=1` kapatır.
- Açık: sivri kemer biçimleri yok (dikdörtgen panolar); çini tonu referanstan koyu mavi; üst kısım (kasnak/külah) karede görülmedi; taç kapı yönü "kuzey" varsayımı; meydan levhası çimin üstünde düz bir dikdörtgen; Yeşil Cami ve evler sırası başlanmadı.

## v178 (V-30b)
- Eski HAND 'Yeşil Türbe' kaydı (40.18153,29.07422 — gerçek sekizgenin 48 m batısında ikinci bir türbe çiziyordu) kaldırıldı (noyesil=1 ile geri gelir). Yeşil Camii: tek kısa minare.
- Havadan doğrulama: cam=40.18090,29.07480,0,45 (snap'siz) — türbe + kasnak, arkada iki kubbeli cami.
- Not: cami türbenin KUZEYİNDE (40.18219), güneyinde değil.
- Açık: cami hâlâ düz çatılı kutu + iki kubbe (revak, taç kapı yok); kısa minare karede seçilmiyor; evler sırası başlanmadı.

## v179 (V-30 Yeşil Türbe düzeltmeleri + Yeşil Cami)
- Türbe: yüz panelleri, üst pencereler ve kapı sivri kemerli; derin taç kapı nişi; çini açık turkuaz, mermer krem; parlak ön döşeme kalktı, basamaktan kuzeye 1,3 birimlik gri taş karo yol; bina çevresindeki parke maskesi inceltildi (çim).
- Yeşil Cami: krem taş, mermer taç kapı + turkuaz çini kuşak, minarede turkuaz kuşak, kubbe arası çatı krem; taç kapının önündeki apartman kaldırıldı (clr).
- Açık: türbenin kuzeyindeki gri oval OSM yaya yolu (duruyor); karo yol yolu geçip Akyokuş Sokak'a kadar devam ediyor; cami hâlâ kutu planlı (ters T değil); ev sırası başlamadı.

## v180 (V-31 Yeşil ahşap ev sırası)
- Türbe çevresinde ~130 m içindeki küçük yapılar: 2 kat, sarı/yeşil/kırmızı cephe, kahverengi köşe dikmesi ve kat kuşağı, geniş saçak, çiçeklikler.
- Açık: hediyelik dükkânlar ve uydurma tabelalar yok, pişmiş toprak ön avlular yok; çiçeklikler pencerelere hizalı değil; evler OSM'de olmayan üretilmiş dolgu binalar (gerçek parsellere oturmuyor).

## v181 (Yeşil takip düzeltmeleri)
- Çeşme suyu koyu gri-yeşil (#3d5a58) (genel çeşme prototipi; Havuzlu Park zaten koyuydu).
- Türbe: çini bir ton daha açık, kasnak üstünde kurşun kubbe; "gri oval" aslında yamaçta havada kalan platformun altıydı: platform zemine iner, merdiven zemine kadar uzar; çevrede gri taş levha halka.
- Açık: merdiven kapı yüzünün normaline göre hafif batıya dönük, karo yol ise tam kuzeye gidiyor (hizasız).

## v182 (çarşıdaki sahte kubbeli yapılar)
- V-26 boyut kuralı (büyük dolu oturum = kubbe sıralı bedesten) 7 bina üretiyordu: 40.18383,29.06457; 40.18448,29.06227; 40.18460,29.06171; 40.18514,29.06411; 40.18515,29.06290; 40.18525,29.06211; 40.18551,29.06166. Yalnız Bedesten (40.18448,29.06227) kaldı; diğer 6'sı düz çatılı taş han tipine döndü.
- Cami/minare kaynakları: HAND (elle, doğrulanmış), kind 5 = OSM amenity=place_of_worship + religion=muslim, OSM minare düğümleri (PTS[13]), OSM yüksek külahlı bina parçaları. Etiketli caminin minare düğümü yoksa minare sayısı alandan tahmin ediliyor (etiketsiz yapıya değil).
- Açık: etiketli camilerde tahmini minare sayısının şehir çapı sayımı yapılmadı.

## v183 (türbe merdiveni)
- Merdiven ~3 m (4 birim) genişlikte: sahanlık + 6 yüksek basamak + basamak başına alçak taş korkuluk; karo yol kapı yüzünün normali boyunca, merdiven genişliğinde (3 levha), babalar yol kenarında.
- Not: sekizgende "en kuzeydeki" yüz kuzeybatıya bakıyor; kapı, merdiven ve yol bu eksende.

## v184 (palmiyeler)
- Kaynak: (1) Heykel meydanında elle konmuş 2 palmiye (V-13 listesi, 'Y') → çınar; (2) OSM ağaç noktalarında taxon/species palm/phoenix/washingtonia/trachycarpus/chamaerops/hurma ise 'Y' → Bursa (~±23 km) içinde küçük ıhlamur (ölçek ≤ .5). Rastgele havuzda palmiye yok. Bursa dışında (Antalya vb.) palmiye kalır.
- QA: &yolara=<regex> yüklenen karolardaki yol uçlarını ve OSM palmiye noktalarını konsola yazar.
- Sırada: dar konut sokaklarında 3–5 m genç ağaç (genel kural), Sketchfab ağaç/hayvan modelleri.

## v185 (dar sokak ağaçları)
- Kaldırım ağacı yuvası yol genişliğini taşır; genişlik < 10 birim (~7,6 m) olan sokaklarda 'G' genç ağaç: ıhlamur/yaprak döken, ölçek .55–.85 (≈3–5 m), yuva aralığı 28 birim (~21 m; istenen 8–10 m'den seyrek). Geniş caddeler, meydan ve parklarda büyük çınar kalır.

## v186 (Yeşil hediyelik dükkânlar + cumba)
- Yola bakan yüzlerde (türbeye ≤95 birim, ev başına ≤2 yüz): ahşap vitrin çerçevesi, koyu cam, uydurma tabela atlası (HEDİYELİK, İPEK EVİ, ÇİNİCİ, KESTANE ŞEKERİ, KAHVECİ, ÇARŞI HEDİYELİK, BAKIR EVİ, LOKUM), pişmiş toprak saksı + ahşap çiçeklik, krem derzli pişmiş toprak ön döşeme.
- ~%45 yola bakan yüzde cumba: üst kat 0,8 birim (~0,6 m) taşar, ahşap konsollar.
- Açık: eğimli sokakta ön döşeme karoları basamaklı; çiçeklikler hâlâ pencereye hizalı değil (pencereler dokuda); vitrin önündeki gri yatay bantlar genel dükkân sistemi.
- tools/sf_indir.py: Sketchfab indirici (CC0/CC-BY, ham dosya depo dışında). 16 aday indi (ağaç 8, kedi 2, köpek 2, güvercin 2, martı 2).

## v187 (Sketchfab ağaçları, 1. adım)
- tools/agac_model.py → models/agac.json (174 KiB) + models/agac_yaprak.png (82 KiB, işlenmiş) + models/ATIF_agac.txt.
- Varyantlar: broad 3 (afcm ×2, Aroy-Art meşe), conifer 2 (afcm), cypress 3 (afcm ×2, nenjo), plane 1 + linden 1 (Sereib; yaprak kartları %30'a indirildi). Üçgen: 70–1180/ağaç; uzak LOD mevcut treeLod ile yeni modelden üretiliyor.
- Yüklenince TREE/FOL'a 'tür#n' eklenir, ağaç seçiminde varyant karışık; &noagac=1 eski prosedürel ağaçlar.
- Yükleme: Heykel kamerasında 60,6 s (yeni) / 73,5 s (eski, noagac) — iki çalıştırma eşzamanlıydı, fark gürültü içinde; ek indirme 256 KiB.
- Açık: çınar/ıhlamur tek varyant (istenen 3-4), fıstık çamı ve kavak yok (prosedürel), hayvanlar yok.

## v188 (ağaç varyantları)
- Ek: ie-niels Sycamore (çınar ailesi, kaynak arşivdeki palet dokusundan renk), ie-niels Chestnut (at kestanesi → broad), polyone Free Pack (çınar 2, ıhlamur 3, yaprak döken 1). Şimdi: plane 4, linden 4, broad 5, conifer 2, cypress 3. agac.json 390 KiB.
- Açık: low-poly katı taçlar (sycamore, polyone) Sereib kartlarından daha "oyuncak"; fıstık çamı, kavak ve hayvanlar sırada.

## v189 (ortam hayvanları)
- Sketchfab CC-BY kedi/köpek/güvercin/martı (tools/hayvan_model.py → models/hayvan.json 59 KiB, atıf ATIF_hayvan.txt).
- Kaldırımda kedi (≤6) ve köpek (≤2); Ulu Cami/Koza Han/Heykel/Yeşil'de güvercin sürüleri (gagalama, oyuncu yaklaşınca kaçış); 4 martı daire çiziyor. Saldırı ve zarar yok.
- Arazi verisi geç gelirse hayvanlar 20 tikte bir yere yeniden oturtulur. QA: nohayvan=1, window.__hayvan().

## v190 (yalnız Bursa ili)
- Kullanıcı isteği: Bursa dışındaki tüm iller silindi. Son tüm-Türkiye hali: `pre-bursa-only` dalı (73c0962; etiket gönderimi 403 verdi, dal olarak saklandı).
- Silinen: 637 bölge dosyası (data/p + data/g), 13 elle camii (İstanbul, Edirne, Ankara, Adana), şehir menüsü. Karo dizini 14142 → 342; genel yol ağı 145613 → 6122 yol.
- data: 276.7 MB → 19.6 MB; paket (art): ~250 MiB → 24.7 MiB. index.json 233 KB → 6 KB, ov.txt 4.27 MB → 185 KB.
- Menü artık Bursa ilçeleri: Osmangazi · Heykel (varsayılan), Yıldırım · Emir Sultan, Nilüfer, Mudanya, Gemlik, İnegöl. Harita açılışta Bursa'ya odaklı.
- Not: fayton (Adalar) kodu ölü durumda kaldı; zararsız, sonra temizlenebilir.

## v191 (v186 engelleri)
- Ön döşeme: 30 cm (0,39 birim) pişmiş toprak #a0553c/#97503a karolar, krem derz, kaldırım düzleminde (+.405), her karo zemin eğimini izler; eski 70 cm kabarık levhalar kalktı.
- Park eden araç: Yeşil çevresinde (260 birim) kaldırıma yarım çıkma yok, araç taşıt yolunda (rd.w/2-1.6); taksi durağı da yola alındı. Şehrin geri kalanında G6 yarım-kaldırım parkı aynı.
- Tabela: cumba altındaki alın tahtasına indi (b1+2.42), vitrin camı kısaltıldı; ters (ayna) görünen tabela düzeltildi.

## v192 (ağaç: afcm geniş yapraklı çıktı)
- afcm Tree_1/Tree_2 (palmiyeye benzeyen) "broad" varyantlarından çıkarıldı; broad artık 3 varyant (meşe, at kestanesi, polyone 01). afcm çam ve servi kaldı.
- Sereib ağaçlarında yaprak kartlarının %55'i kalıyor (önce %30), büyütme 1,2 (önce 1,45): daha dolu, daha az "yelpaze".
- agac.json ?v=3 (396 KiB).

## v193 (park: her yerde taşıt yolunda)
- Veride parking:lane etiketi yok (çıkarım betikleri okumuyor) → kaldırıma yarım çıkma kaldırıldı; park eden araç her yerde taşıt yolunda (rd.w/2-1.6). 7 birimden dar yollarda kenar parkı yok.
- Not: Yeşil'deki dar sokakta artık park eden araç yok.

## v194 (Kazım Baykal fidanları)
- Sketchfab ıhlamur varyantları (polyone 05/06/07, Sereib) seyrek/eğri, palmiye ya da kuru fidan gibi duruyordu → 'linden' türü yeniden yerleşik dolu taçlı ıhlamura döndü (AGV linden kullanılmıyor). Sereib ağaçları yalnız çınar ('plane') varyantı. agac.json ?v=4.

## v195 (Heykel sedirleri)
- Üst üste diskli prosedürel sedir yerine Sketchfab "Cedar Of Lebanon" (Valery.Li, CC BY): iğne kartlarının %6'sı ×1,8, gövde + en uzun kollar; 2 varyant (~10k üçgen). 'A' türü (cedar/cedar1/cedar2) bunu kullanır.
- Yaprak atlası 512×256: sol Sereib yaprağı, sağ sedir iğnesi; Sereib UV u×0,5.
- agac.json 396 → 909 KiB (?v=5), agac_yaprak.png 82 → 196 KiB. Jenerikte Valery.Li.

## v196 (park yoğunluğu + polyone ağaçları çıktı)
- Park: kaldırımlı yollarda (sınıf ≥4) %92 tek yan park, yuva doluluğu %82, 5 birimden geniş her yol; ko = max(1,3, w/2-1,35). Geniş yolda (w ≥ 10, tramvay yok) öbür yanda donatı olmayan yuvalarda da park (%70). Yakında gösterilen araç sınırı 14 → 26 (mobil 6 → 10).
- Sınır: kaldırımsız sokaklarda (rd.sw yok) hâlâ kenar parkı yok; tramvaylı Altıparmak'ta park yok.
- polyone (SM_FreeTree_01/02/04/05/06/07) tüm havuzlardan çıktı: zikzak gövdeli seyrek "palmiye/kuru fidan" görünümü bunlardandı (Altıparmak sağdaki ağaç = broad#polyone01). broad: meşe + at kestanesi; plane: Sereib ×2 + sycamore. agac.json 751 KiB (?v=6). Jenerikten polyone çıktı.

## v197 (sokak ağaç havuzu, kaldırım-bina arası çim)
- Sokak/sıra ağacı (S, R ve diğer): yalnız ıhlamur (%60) ya da çınar; 'G' kerb fidanı yalnız ıhlamur. Sokakta iğne yapraklı, fıstık çamı ve meşe yok. afcm 'conifer' AGV'den çıktı (iğne yapraklı yalnız park/orman/mezarlıkta, yerleşik koni modeliyle).
- Zemin maskesi: kentte yol şeridi en az w+22 (11 birim/yan) kaplama: kaldırımla bina cephesi arasındaki çim şeridi kalktı. Ortalama genişliği ~2 m'den dar OSM çim/park poligonları kentte çizilmez.

## v198 (kaldırımsız sokakta park)
- Kaldırımsız (rd.sw yok), sınıf 5–8, w ≥ 6, tramvaysız yollarda tek yanda taşıt yolunda park (%72 doluluk, kavşak ağzında yok). Not: kentsel karolarda 3–8 sınıf yolların hepsine kaldırım üretildiği için bu kural çoğunlukla kent dışı/seyrek karolarda devreye girer ve yalnız merkez donatı alanında (4,5 km) çalışır.

## v199 (Teleferik — Teferrüç)
- OSM'den (yerel turkey.osm.pbf; Overpass erişilemedi): istasyon "Bursa Teleferik - Teferrüç" 40.17115,29.08330; hat "Bursa Teferrüç-Kurbağakaya Uludağ Teleferiği" (cable_car) Teferrüç → Kadıyayla → Sarıalan, 23 nokta (60 birimden yakın ara noktalar birleştirildi).
- Alt istasyon elle: cam duvarlı çelik salon, eğik çatı, giriş saçağı, bullwheel kulübesi, taş meydan, bırakma cebi babaları, küçük otopark, lambalar; OSM gri kutu bastırıldı; 60 birim içinde ağaç yok.
- Hat: her ara noktada kafes görünümlü konik direk + travers (18 birim), iki halat (±2,5); 8 jenerik kabin (kırmızı-beyaz, yazısız) 5 birim/sn gidip gelir (çıkış bir halatta, iniş öbüründe). QA: notlf=1.
- Sınır: sürüş yok; kabinler sadece oyuncu 2,6 km içindeyken; direkler kafes değil konik; istasyon çatısı sade.

## v200 (Merinos Parkı)
- Not: önceki "Merinos" taban kamerası (40.195,29.0445) aslında Reşat Oyal Kültür Parkı'ydı. Merinos Parkı: 40.1971–40.2015, 29.0489–29.0575 (OSM).
- OSM (yerel pbf) park sınırı (53 nokta), 29 yaya yolu (RDP), 2 gölet game.js'e gömülü (MRN).
- Park içi ağaçların %30'u kalır, yalnız yerleşik ıhlamur/çınar (Sketchfab yok): çim alanlarda öbekler.
- Taş yaya yolları (3,4 birim, #bdb3a0), 30 birimde bir ahşap bank, 38 birimde bir lamba; göletlere taş kenar.
- Tekstil müzesi düğümünde (40.19969,29.05157) elle tuğla sanayi salonu: 56×26, testere çatı + cam ışıklık, beyaz çerçeveli pencereler, 46 birim tuğla baca; yerindeki jenerik bina bastırıldı.
- Sınır: AKKM (kongre merkezi) hâlâ jenerik gri kutu; müze gerçek taban izine göre değil; göletin suyu oyunun mevcut su çizimi.

- v202: Kent Meydanı AVM — cam giydirme bantları (2 kat), dikmeler, korniş; giriş saçağı + markasız tabela şeridi; site sınırı bina olmaktan çıkarıldı → desenli taş meydan, havuzlu çeşme, 8 bank, 6 lamba; meydan ağaçsız. QA: nokmy=1.
- v203: Kent Meydanı QA — kendi meydan döşemesi kaldırıldı (oyunun gri döşeme dokusu site çokgenine temiz kırpılı) + 6 birimde bir gri granit bant; çeşme suyu ortak #3d5a58, çeşme halkası; AVM çatıları gri (#6f7275) + parapet + çatı üniteleri. flatG(): düz çokgen (MQ0 girişi merkezde olmalı; 0,0 konumu HTin ile eleniyor). Kenar: bantlar eğimde hafif kırık.
- Sonra: Kent Meydanı granit bantları göz hizasında kabarık ve kırık; döşemeyle aynı seviyeye indir.
- v204: Teleferik — istasyon iki katlı (16 birim dikme, ara kat, çatı 16.4, halat ucu 13.5), eğimde beton kaide; kafes direkler (4 eğik ayak, 2.6 birimde kuşak + çapraz); 64×54 meydan, araziye eğilen 4 birimlik levhalar.
- v205: Teleferik QA — cam kutu köşelerden kapalı (eski duvarlar 90° dönüktü), kuşaklar, ara kat flatG, çatı hizalı, kaide derin; meydan istasyona kadar, kalın levha bordür; yola 4 genişlik yürüme yolu. AKKM ilk taslak (noakm): doğu ucu müzeye bırakıldı, tam boy cam + kanat, gri çatı, park cephesinde konsol saçak, ön meydan; içindeki ağaçlar kaldırıldı. QA bekliyor.
- v206 ACİL: (A) Çatalfırın rampası — VY yollarda gönye uzaması 1.08 ile sınırlı (korkuluk komşu yola taşmıyordu), rampa zemine inerken (hi<1.2) ve kavşağa kıvrılırken korkuluk biter; viyadük yollarının 9 birim yakınında yaya geçidi üretilmez. (B) Tramvay: k==10 raylarda profil yüksekliği/structure kaldırıldı (yalnız >4 birimlik gerçek köprü kalır) → raylar yol hizasında, duvar/yatak yok. Kalan: fotoğraftaki tabliye ayrıntıları (yeşil boru korkuluk, kemerli taş istinat, X çit, yeşil-beyaz bordür) ayrı iş.
- v207: tramvay yatağı gri asfalt (#4e5052), sarı kenar çizgileri ve kırmızı yatak kaldırıldı; iki çelik ray + koyu oluk.
- v208: Fomara Meydanı (OSM "Osman Gazi Heykeli" düğümü 40.188601,29.060796): Sketchfab CC-BY atlı heykel (awesomeartist420, şahlanan at + süvari, genel figür) → models/heykel.json (tools/heykel_model.py, 33k üçgen), bronz Phong çift yüz + mızrak; 5,2 birimlik koyu taş kaide (korniş, bronz plakalar), yükseltilmiş çim ada, alçak çit halkası, koyu çalılar, kırmızı-beyaz bordür, 3 beyaz LED direk; adada ağaç yok, genel anıt propu bastırıldı. QA: nofom=1.
- v209: Fomara heykeli yeniden: köşe birleştirme + 100k üçgen (yumuşak normal, indeksli, çift yüz), eklenen mızrak kaldırıldı (modelin kendi kılıcı), koyu bronz. Palmiyeler: Fevzi Çakmak Cd iki tek yön kolu arası (6–16 m) refüj, ~9 m aralık, 44 adet, 3–5 m, Sketchfab CC BY "Date Palm Tree" (neutralize) gövde+yaprak (tools/palmiye_model.py, game.js içine gömülü); refüjde başka ağaç yok. QA: nopalm=1.
- v210: tramvay rayına 3.8 birimden yakın park yeri (parkS) atılır; v207 yayımlandı (1796678147-a585).
- v211: oyuncu–araba çarpışması (park, bırakılan, trafikteki; 5.9×2.5 birim kutu); yayalar araba kutusundan yana itilir; yaya zemin yüksekliği oyuncunun değil kendi zeminine göre (viyadük güvertesine çıkmaz); QA `foot=1` (yaya üçüncü şahıs). Açık: Fomara kavşağındaki çim kama / kademeli kaldırım bulgusu render'da yeniden üretilemedi; yol kenarındaki çiçek kutusu; sinyalli yaya geçitleri; "BEYAZ EŞYA" tabelası.
- SIRADA (acil düzeltmelerden sonra): Tophane — saat kulesi (ince 6 katlı, ~33 m, dört yüzde saat, açık köşk + kurşun külah), OSM sur hattı araziye oturmuş (dendan, yuvarlak burç, sarı aydınlatma), yamaç yeşil, terasta beyaz küre lambalar, 4–6 jenerik top (ahşap/taş kundak, dekoratif); viyadük altındaki küçük mescit (OSM'den: tuğla minare ~15 m şerefe + kurşun külah, beyaz sıvalı kırma çatılı harim); viyadük kenarı koyu yeşil top başlıklı korkuluk (1.0 m, yeşil-beyaz bordür); Dörtyol→Kent Meydanı bulvarı alçak halka motifli çit, çim şerit + genç ağaçlar, sürekli dükkanlı cephe.
- v212: Fomara viyadük kavşağı: Veled-i Saray Camii çevresindeki elle avlu dolgusu (V-12) ve bahçe dairesi (R2) kavşağa taşıyordu (çim/toprak kama, 0,6 m duvar, yol üstünde kapı babası) — ikisi de kapalı (`avlu=1` ile açılır); viyadük koridorunda kavşak adası yok; taşıt yolu üstüne anıt kaidesi konmaz. Mescit: beyaz sıvalı harim + taş subasman (almaşık bant kaldırıldı), kiremit kırma çatı, tuğla minare korundu. Prosedürel ağaç yaprak kartları kenardan görününce çizilmez (palmiye yaprağı gibi sivri çizgiler); Sketchfab ağaçlarında uzun ince yaprak üçgenleri atılır. QA ışın testi `window.__D`.
- Açık: mescit önünde kısa yol parçası üst üste biniyor (40.18812,29.05900 bakış 250); eski avlu alanı OSM alan dokusuyla çim/toprak (zemin hizasında).
- v213: viyadük rampası ~1,5 m altında korkuluk/parapet yok; Fevzi Çakmak orta refüjü Fomara geçidine (40.18921,29.060715) kadar uzadı (bordür + çim), uçta 6 birim boy, 6 birim en kaldırım kotu yaya adası, uzayan kısımda ~12 birimde bir palmiye; refüj çizgisine 4 birimden yakın palmiye dışı ağaçlar kaldırıldı (yalnız palmiye).
- Açık: rampa tabliyesi ile sokak asfaltının tek parça birleşmesi (malzeme/UV ek yeri); refüj ucunda ve iki kaldırımda sinyal direkleri + yaya ışıkları; eski avlu yamalı kenarı; mescit önü yol parçası; yuvarlak kavşak sinyalli geçitleri; BEYAZ EŞYA; Tophane.
- v214: refüj ve yaya adası yol yüzeyine oturtuldu (önceden araziye gömülüydü), 15 cm bordür + açık taş üst; Fevzi Çakmak boyunca (kaldırımlar dahil, 16 birim) palmiye dışı ağaç yok.
- v214b: Fomara geçidinde 6 sinyal direği (iki dış kaldırım, refüj burnu çift yüzlü, güney karşı kaldırım); yaya adası tonu koyulaştırıldı, en 4,5 m. Yaya ışığı ayrı modeli yok (araç sinyali kullanılıyor).
- v215: viyadük rampası zemin kotuna inince (<0,45 birim) tabliye sokak asfaltının altına iner: kavşakta rampanın eğri kenarı/açık gri yaması kalkar, sokak çizgileri görünür. Açık: eşik noktasında kısa bir eğim kırığı görünüyor; tabliye ile sokağın tek ağ olması (ortak UV) yapılmadı.
- v215b: mescit çevresi (V-4 koridor istisnası) zemin maskesinde 24 birim yarıçaplı tek tip taş kaplama — lekeli toprak/çim kenar kalktı; mescit önündeki kısa üst üste binen yol parçası ve kavşak diski çizilmiyor (r.noRib). Açık: aynı noktada koyu gri bir asfalt lekesi kaldı.
- v216: mescit kısa yol filtresi geri alındı (Cemal Nadir parçasını gizliyordu); taş disk 24 → 15 birim; rampa gömme yalnız yolun iki uç noktasında (zemindeki sokak gövdesi gömülmez). QA: window.__D tiles/MX/MZ/H, rl.js yol listesi.
- SIRADA: Fevzi Çakmak refüj adası kilit taşı (desenli doku, derz), refüj bordürüyle birleşik 15 cm bordür, yuvarlak burun, geçitte düşük bordürlü yürüme yolu, zebra bordürde biter, sinyal 0,5 m içeride; tüm Bursa refüj adaları aynı malzeme. Refüj iki uzun kenarında halka motifli alçak çit (geçitlerde boşluk). Çatalfırın viyadüğü altı/çevresi adalar: koyu yeşil X panelli korkuluk (0,95 m, 1,8 m direk, üst/alt lama, çapraz X, ince dikmeler; bordürün 10 cm gerisinde; sarı-beyaz bordür, viyadük tarafı yeşil-beyaz; ayrı kutu geometri, instancing, doku yok).
- v217: Fomara refüj adası kilit taşı dokulu (derzli, dönüşümlü dizim), granit gri bordür; uzayan refüj boyunca iki kenarda halka motifli alçak süs çiti (0,8 m, direk + topuz, iki lama, dikmeler, alt halka dizisi), yaya adası açık. Açık: yuvarlak burun, geçitte düşük bordür yolu, kuzeydeki eski refüjde çit, diğer Bursa refüjleri, viyadük çevresi X panelli korkuluk.
- v217b: Fomara adası çevresinde koyu yeşil X panelli korkuluk (direk 6 cm/1,8 m, lama 4–5 cm, çapraz X, 3 dikme; ayrı kutular, dokusuz), bordür sarı-beyaz. Açık: mescit köşesi ve viyadük altı diğer adalar (otomatik adalar koridorda kapalı).

- v218: Fevzi Çakmak orta refüjü gerçek orta çizgiye taşındı (ayrı mesh, artık görünür); heykel adasından X korkuluk kaldırıldı (kırmızı-beyaz bordür geri); viyadük altı toprak şeritleri yeşil-beyaz bordür + X korkuluk; çıplak toprak rengi.
- SIRADA (ÖNCELİK): viyadük rampa ucu kesiti (3 şerit + T1 + rampa şeridi + dar kaldırım + büfe sırası; birleşme sonrası 4 şerit + sağda T1).
- v219: viyadük rampa ucu kesiti (norf=1 kapatır): sol kaldırım | 3 şerit | T1 (asfalta gömülü ray) | rampa şeridi | 1,5 m kaldırım | büfe sırası; birleşmeden sonra 4 şerit, T1 S kıvrımıyla sağ kaldırıma. Kesik/düz çizgi ve birleşme çizgisi. Sınır: büfe derinliği 2,2 m (güney yola sığması için).
- v218 YAYINDA (1796756440-7b19).
- v220: yaya oyuncu viyadük altında gömülmüyordu düzeltmesi (walkY referansı max(P.y-.2, H+.6)).
- v221: kesit QA: eski çizgiler/kavşak kapakları kesit asfaltı altında (13 cm), görünür T1 rayları (çelik baş + oluk, ayrı kutu), rampa tabliyesi kesitte zemin altına, eski saksı/donatı kesitte yok.
- v221 YAYINDA (1796757245-4e8a).
- v222: kesit asfaltı uçlarda 4 m boyunca komşu yol kotuna iner; raylar daha parlak, iki yanda koyu oluk.
- v222 YAYINDA (1796757566-c08c).
