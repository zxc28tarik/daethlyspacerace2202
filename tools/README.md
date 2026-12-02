# Geliştirme araçları

Aktif kaynak akışı: `src/` + `assets/` → `assemble-source.cjs` → `index.html` → `build-gfx01-bundle.cjs` → `dist/`.

| Araç | Sorumluluk |
|---|---|
| `assemble-source.cjs` | Sıralı JavaScript, HTML, CSS ve gömülü varlık birleştirme |
| `dev-server.cjs` | Yerel kaynak önizlemesi; üretilmiş HTML'yi yazmaz |
| `build-gfx01-bundle.cjs` | Tek dosyalık çevrimdışı paket |
| `package-release.cjs` | Stage edilmiş kaynaklardan mevcut üreticiyle HTML oluşturur, manifest kimliğini ekler; commit yapmaz |
| `gfx01-assets.cjs`, `gfx01b-*.cjs`, `gfx01-tailwind.css` | Mevcut varlık ve dağıtım üretim zinciri |
| `map2-*.py` | Tarihsel geliştirme yamaları/inceleme araçları; eski monolitik HTML için |

Tarihsel araçların dosya yolları eski otomasyonlar ve geçmiş kararlar için korunur. `legacy_html_guard.py`, modüler kaynak bulunan depolarda tarihsel yazma yamalarını değişiklik yapmadan durdurur. Bunları yalnız eski revizyonlarında kullan. Tarihsel dallara yazan manuel MAP2 iş akışları kendi dallarıyla sınırlıdır. `index.html` değişiklikleri kanonik kaynağa aktarılmaz.

Güncel kod araması: `rg -n 'sembol' src/runtime`. Tarihsel araç gerektiğinde açık dosya yoluyla okunabilir. Test, regresyon, benchmark, simülasyon ve lint çalıştırılmaz. Her kaynak paketi için `npm run package` kullanılır; terminal erişimi yoksa yalnız `.github/workflows/package-playable-html.yml` çalıştırılabilir. Üretim için `build/playable-html-*` adlı bir dalı güncel main commit'inden veya onun tek ebeveynli doğrudan çocuk kaynak adayından oluşturmak yeterlidir. Main üzerinde manuel tetikleme yalnız mevcut kaynağı paketler. Aday kaynak ve üretilen çıktılar main'e tek yeni commit ile kaydedilir; force push yapılmaz. Üretim kendi yayın adımını tamamlar. `downloadable-game-html.yml` yalnız hazır ve eşleşen dağıtımı yayınlayan manuel/push yedek yoludur; periyodik çalışma yoktur.
