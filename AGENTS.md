# STARBLADE — Codex

- Aktif dal: `main`. Kullanıcı değişikliklerini ezme; eski dalları topluca birleştirme/silme.
- Kaynak: `src/`, `assets/`. `index.html` ve `dist/` üretilmiş çıktılar; elle düzenleme. Yerelde `npm run dev`; gerekirse `npm run assemble` / `npm run build`. İzin verilmedikçe çalıştırma.
- Sistemler: `src/runtime/order.json` yükleme sırası; `core/` durum/rota/render; `flight/` oyuncu, bot, kare akışı; `course/` parkur; `map1/`, `map2/`, `map4/` haritalar; `ships/` gemiler; `combat/` ateşleme/efekt; `runtime/ui/`, `src/ui/styles/`, `src/ui/screens/` arayüz; `settings-audio.js` ses/ayarlar.
- Runtime tek klasik script olarak birleşir. `map2/course-build/` kalan inşa sırası ve ortak bağlamdır; bağımsız bina, bölge, terminal ve fizik yardımcıları `map2/` altındadır. CSS/HTML include sırasını ve ortak bağımlılıkları koru.
- Korunan kararlar: Map1 onaylı fizik/ortak rota, sarı kılavuz kaldırma; bağımsız Map2 / 175 km / üst devriye yok; Map4 mevcut erişim durumu.
- Tasarım: `MAP_DEVELOPMENT_PLAN.md`, `MAP2_KEEP_IT_LOW_DEMO_DESIGN_TR.md`, `MAP4_PLANETARY_DESIGN.md`, `UI_UX_MASTERPLAN.md`. Geçmiş: `ROADMAP_DECISIONS_PROGRESS.md`, `progress.md`, aşama belgeleri ve `docs/`; yalnız ilgili bölümü oku. `tools/map2-*.py` tarihsel index yamalarıdır, uyarlamadan çalıştırma. `.ignore` varsayılan rg aramasında arşiv ve dağıtımı atlar; açık yol veya `rg --no-ignore` ile eriş.
- Test altyapısını koru. İstenmedikçe test, benchmark, derleme, simülasyon, Actions çalıştırma. Doğrulanmamış davranışı çalışıyor diye sunma. Güvenli commit ve önemli engeli bildir.
- Dağıtım: https://github.com/zxc28tarik/daethlyspacerace2202/releases/download/playable-html-current/Uzay_Yarisi_Guncel_Oynanabilir.html — yayın ile kaynak commit'ini karıştırma.
