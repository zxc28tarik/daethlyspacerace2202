# Arayüz ve sanat — geçerli tasarım yönü

## Arayüz
- Tek bakışta anlaşılır görev hedefi, hız/sıra/mesafe, kritik tehlike; ikincil telemetri ve rehber isteğe bağlı. Oyun sahnesinin ortası açık kalır; uzun teknik metinler ana akışı örtmez.
- Harita seçiminde yalnız gerçekten erişilebilir haritalar başlatılır. Altı slot ürün hedefi; Map1/Map2 açık, Map4 demo kapalı. Eski Map1/Map4 açık varsayımı geçersiz.
- Haritaya özgü brifing, HUD, sonuç ve arka plan. Geçerli sonuç/ DNF ayrımı; uydurma skor, zaman veya başarı yok. Pause/restart/menu bağlantıları ve DOM kimlikleri korunur.
- Gerçek ses/grafik ve erişilebilirlik ayarları; büyük HUD, kontrast, azaltılmış arayüz hareketi, sürümlü yerel tercih/reset. Var olan kontrol eşlemeleri korunur.
- Koyu lacivert/kömür, kontrollü cyan, enerji yeşili, tehlike amber, hasar kırmızısı; gereksiz neon/bloom yok. Kritik yazılar ve küçük ekranlarda okunabilirlik öncelikli. Ticari ad onaylanmış sayılmaz.

## Görsel yön
- Özgün bilimkurgu, fiziksel ağırlık, silüet > orta ölçek form > mikro detay; malzeme/ışık/atmosfer birlikte çalışır. Sanayi, arena, vadi ve yörünge ayrı kimlik taşır.
- Kullanıcı onaylı Map1 sahne, kamera, gemi ve orijinal mor kutu kimliği korunur; daha önce reddedilmiş alternatif metal/kristal ödül görünümüne otomatik dönülmez. Ayrıntılı kabul kayıtları tarihsel NEXT11C21G2–G6 ve sonraki Map1 raporlarındadır.
- Map2 sanat ve mimari kararları [map2.md](map2.md); Map4 dünya ve görev kuralları [map4.md](map4.md).
- Geometri/texture/materyal yeniden kullanımı, instancing, LOD, okunabilir çarpışma, kontrollü draw call ve kaynak yaşam döngüsü. Otomatik geçmiş başarı estetik puanı veya gerçek GPU FPS garantisi değildir.

Kaynak: `src/runtime/ui/`, `src/ui/styles/`, `src/ui/screens/`, `src/runtime/settings-audio.js`, `src/runtime/ships/`, ilgili harita modülleri.
Tarihsel ayrıntılar: [UI/UX master planı](../archive/UI_UX_MASTERPLAN.md), [grafik master planı](../archive/MAP4_GRAPHICS_MASTERPLAN_VQ04_PLUS.md), [görsel kalite yönü](../archive/MAP4_VISUAL_QUALITY_DIRECTION.md).
