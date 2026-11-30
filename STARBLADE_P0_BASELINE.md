# STARBLADE P0 — Başlangıç kaydı
30 Kasım 2026. Dayanak: STARBLADE_CORE_COZUM_PLANI.md v1.0, bölüm 0 ve 14.

## Değişmez referans / geri alma
- main: 3b248eed143141752890e5a4fe3e514f655745fd
- index.html: blob 360e7e6bc4b1c1fe0ce2272bf150b1cf7fe421ad, 9038053 bayt
- dist/Uzay_Yarisi_Guncel_Oynanabilir.html: blob 007ef2b32b49e0e15e3277a13ee5cf8533549d86, 14277772 bayt
- P0 test dalı: codex/starblade-p0-02-active-baseline; PR #188. Oyun kaynakları değiştirilmedi. Ana dala birleştirilmedi.

## Doğrulanmış bulgular
- MAP2 runtime, Chromium: 175000 m, 59 geçit, 598 fiziksel engel, 44 kaynak kökü, 2269 kaynak mesh, 7199 instance. Görsel parmak izi 1691 mesh / 7199 instance / d9c3562d; orijinal referansla eşit. Harita 4 dünya bölgesi 0. Kanıt: Actions run 46380477758, job 141718111063.
- MAP2 arşiv yok / DecompressionStream desteklenmiyor: her iki senaryoda başlangıç kilitleniyor ve Harita 4 oluşturulmuyor. Harita 1'e dönüş geçiyor. Aynı job.
- Offline build ve her iki HTML statik sözdizimi / alternatif rota HUD kontrolü: PASS (46380998916, job 141719803097). Bu kontrol tam çevrimdışı yarış testi değildir.
- P0-HUD-01: HYPER aktif olduğunda item-status display:none; active-bonus-status görünür görünüm kuralına geçse bile race-hud-details üst öğesi display:none. Dört çözünürlükte iki gösterge de fiilen görünmez. Kanıt: 46380046327, job 141716711998. P4'e açık kusur olarak aktar; kabul koşulu aktif HYPER geri bildiriminin görünür olması, sade HUD'ın korunması. Başka görsel/işitsel HYPER ipuçları hakkında bu test hüküm vermez.
- P0-DEBUG-01: MAP2_TEST_SHIELD_MULTIPLIER = 15 (runtime job 141718111063). Kullanıcıya ait test özelliği; normal kalkanla tam yarış kanıtı sayılmaz. P1/P6 normal kalkan ölçümü ayrı test ortamında, onaysız üretim ayarı değişikliği yok.
- P0-QA-01: eski Map1/Map4 Browser Smoke run 46016120312, job 140563567198, kilitli ve gizli #map-choice-4 tıklama zaman aşımı. Sonraki testler çalışmadı. Harita 4 açılmadı, eski suite silinmedi. Bağımsız P0 suite eklendi; başarısız sonuçlar PASS sayılmıyor.
- UIUX02 eski tüm HUD öğelerini görünür beklerken UIUX09 compact/detailed ayrımı eklemiş, UIUX10 ayar panelini ayrı açma düğmesine taşımış. Yeni test bu geçmişi dikkate alır; HYPER görünürlüğü koşulu korunur. Son Map1 çalışması 46380998916/job 141719803633 bu kayıt anında devam ediyor; nihai sonuç bilinmiyor.

## P1 aktarımı ve sınırlar
- P1 / 01.1: mevcut asteroid, bariyer, enkaz, kutu ve yüzey kalitesini doğrula; 320/97/8/49 önceki test beklentileridir, bu kayıt canlı sayım olarak sunmaz.
- P1 / 02.1–02.4: beş şehir bölgesinde kamera kanıtı; alternatif açıklık ile ayrı uzun rota ayrımı; fiziksel doğrulama ve 59 geçit, bağımsızlık, 598 engel referansı. Yeni rota veya zorluk azaltma yok.
- Tam 50/175 km normal kalkan yarışları, gerçek cihaz performansı, H1 güncel görsel/physics tam regresyonu, offline gerçek yarış, ayrıntılı HUD incelemesi henüz kabul edilmedi. P0 başlangıç referansı kayıtlı; nihai ürün kabulü değil.
- Yeni test dosyası ve workflow, oyun kodu yerine doğrulama altyapısıdır. Kalan test sonuçları ek kanıt olarak izlenir; hata listesinin eksiksiz olduğu iddia edilmez.
