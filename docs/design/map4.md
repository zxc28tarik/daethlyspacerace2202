# Harita 4 — gezegen geçişi (demo dışında korunacak)

## Geçerli tasarım
- Tek bağlı dünya ve dört evre: doğal vadi (~40 sn), şehir avcı savaşı (60 sn), sanayi/bina kaçınma (~85 sn), üs ve yörünge yükselişi (~95 sn). Hedef 4–5 dakika, gerçek limit 300 sn. Geçerli çıkış için yerel irtifa en az 850; geçerli varışta avcı puanı öncelikli, eşitlikte süre. Normal/elit avcı +1/+3. Eski 120 sn ve avcı başına süre indirimi geçersiz.
- 23 Kasım CITY01 kararı eski sabit ileri ilerleme kilidini değiştirir: 60 sn şehir arenasında W/S ileri/geri hareket, yanal/dikey manevra, görünmez üç boyutlu sınır; arena dışına erken çıkış yok. Yakın, okunabilir avcılar, gerçek bina çarpışması/görüş engeli, süre bitince doğal geçiş. CITY02 ve sonraki kodun kesin parametreleri kaynakta; eski rapor ölçüleri güncel sabit olarak kopyalanmaz.
- 5 rakip, ortak gerçek avcı hedefleri, adil puan/hasar, aynı fizik. Doğal kanyonda ve sanayide farklı risk/ödül hatları; görünür yapı ve collider eşleşmesi. Eski dünya planındaki güvenli/hızlı/avcı hatları korunacak tasarım niyetidir.
- Demo erişimi `DEMO_MAP4_ENABLED=false` ile kapalı; harita kaynakları/varlıkları silinmez. Map2 artık bağımsız varlık kütüphanesi kullanır.
- Kullanıcı onayı, gerçek oynanış ve GPU performansı ayrı kabul konularıdır. Önceki otomatik PASS sonuçları güncel kabul değildir.

## Kaynak girişleri
`src/runtime/core/session-rules.js`, `map4/mission-phase-rules.js`, `map4/mission-progression.js`, `map4/airspace-rules.js`, `map4/arena-city.js`, `map4/world-construction.js` (son yollar `src/runtime/` altında). Görsel üretim ayrıntıları ilgili map4 modüllerinde.

## Tarihsel kaynaklar (yalnız gerektiğinde)
[Gezegen tasarımı](../archive/MAP4_PLANETARY_DESIGN.md), [şehir arena kararı](../archive/MAP4_CITY_ARENA_REDESIGN.md), [dünya içerik planı](../archive/MAP4_WORLD_CONTENT_ROADMAP.md), [grafik master planı](../archive/MAP4_GRAPHICS_MASTERPLAN_VQ04_PLUS.md), [sanat yönü](../archive/MAP4_VISUAL_QUALITY_DIRECTION.md). Eski W/GFX/NEXT raporları aynı arşivde özgün adlarıyla bulunur.
