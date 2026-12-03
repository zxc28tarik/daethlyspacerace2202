# STARBLADE — güncel ürün kararları

Bu belge yalnız ürünün geçerli kararlarını ve ana dalda görülen erişim durumunu özetler. Uygulama gerçeği kaynak koddan, kullanıcı kabulü ise açık kullanıcı kararından anlaşılır. Arşivdeki eski planlar güncel talimat değildir.

## Ürün ve kapsam
- Nihai hedef altı oynanabilir harita; tek haritayla yayıncı sunumu yapılmaz. En az üç oynanabilir harita ilk yayıncı sunumu hedefidir; mevcut iki harita bu hedefin tamamlandığı anlamına gelmez.
- Güncel demo önceliği Map1 ve Map2; 24 Kasım kararı eski Map1/3/4 önceliğini demo için geçersiz kılar. Diğer haritaların sonraki sırası yeniden kesinleştirilmedi.
- Haritalar bağımsız ve sırayla geliştirilir; bir haritadaki mekanik, model veya fizik değişikliği diğerini yanlışlıkla değiştirmemeli.
- Ticari ad için nihai onay varsayılmaz. Oyun özgün bilimkurgu yarış/çatışma kimliği taşır.
- Tek oynanabilir HTML teslimi korunur; kaynak ve dağıtım kimliği eşleştirilir. Oyun kaynakları değişmeyen belge görevinde HTML üretilmez.

## Haritalar
| Harita | Karar | Ana dal erişimi |
| --- | --- | --- |
| 1 | Saf hız yarışı; 5 rakip, eşit temel hız, fizik/rota ve ödül sistemi korunur; rakiplere saldırma yok. Sarı kılavuz kaldırma kararı korunur. | Açık |
| 2 | KEEP IT LOW, 175 km tek tur, mimari geçit ve fiziksel engeller; silah ve hava devriyesi yok. | Açık |
| 3 | Ana üs çekirdeğine son ölümcül darbeyi indirme; yarışçıların birbirini vurması/engellemesi yok. | Kapalı / tasarım hedefi |
| 4 | Dört bölgeli gezegen geçişi, avcı puanı, süre ve irtifa koşulu; korunur, demo erişimi geçici kapalı. | Kapalı |
| 5 | Süre içinde küçük ve ağır hedef avı, en yüksek puan; ayrıntı yeniden doğrulanmalı. | Kapalı / tasarım hedefi |
| 6 | Silahsız sıralama ardından mesafeli başlangıç, 3 can, 10 turluk hayatta kalma. | Kapalı / tasarım hedefi |

Map1 onaylı kilometre taşı: 18 Ekim 2026, `7bc3b75905b369f417384136e5a384ecbb567dd3`, `milestone/map1-approved-2026-10-18`. Sonraki iyileştirmelerin kullanıcı kabulü ayrı değerlendirilir.
Erişim kaynağı: `src/runtime/core/session-rules.js`, `MAP_AVAILABLE` ve `DEMO_MAP4_ENABLED=false`.

## Koruma ve çalışma
- Onaylanmış fizik, AI, çarpışma, hasar, ses, kamera, ödül, puan ve sahne içeriklerini talep olmadan değiştirme.
- Estetik kabul, gerçek GPU performansı ve otomatik geçmiş test sonuçları birbirinin yerine geçmez.
- Eski görev kimlikleri/kanıtlar [karar geçmişinde](archive/ROADMAP_DECISIONS_PROGRESS.md), [Harita 2 uygulama geçmişinde](archive/progress.md) ve aynı arşivdeki aşama belgelerinde saklanır. Eski dal/PR bilgileri kendi tarihine aittir.
- Çalışma ve paketleme kuralları [AGENTS.md](../AGENTS.md); test altyapısı korunur, test/benchmark/simülasyon/Actions elle çalıştırılmaz.
