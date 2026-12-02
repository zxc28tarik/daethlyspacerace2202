# STARBLADE — Deathly Space Race

Yerel geliştirme: GitHub'dan `main` dalını indir. Node.js 20 önerilir.

```sh
npm install
npm run dev
```

Tarayıcı: http://127.0.0.1:8080. Sunucu kanonik kaynakları istek sırasında birleştirir ve dağıtım dosyalarını yazmaz. Sayfayı yenilemek kaynak değişikliklerini alır. Bu giriş mevcut CDN bağımlılıklarını kullanır. Tek dosyalık çevrimdışı dağıtım için `npm run build`.

Kaynak: `src/runtime/`, `src/ui/`, `src/maps/`, `assets/`. Runtime sırası `src/runtime/order.json`; Codex rehberi [AGENTS.md](AGENTS.md). Tasarım [harita planında](MAP_DEVELOPMENT_PLAN.md), tarihsel kararlar [karar geçmişinde](ROADMAP_DECISIONS_PROGRESS.md) saklanır. [Araç rehberi](tools/README.md): aktif birleştirme, yerel sunucu ve çevrimdışı paket ile tarihsel Python yamalarının ayrımı. Eski Python yamalarının ve testlerin yolları tarihsel uyumluluk için korunur. Tarihsel HTML yazma yamaları modüler depoda engellenir. `index.html` ve `dist/` dağıtım çıktılarıdır; son kaynak commit'inden eski olabilir. Güncel geliştirme sürümü için yerel sunucuyu kullan. Dağıtımın kaynak kimliği `dist/gfx01-build-manifest.json` içindeki `sourceCommit` ve `sourceFingerprint` alanlarında kayıtlıdır.

[Yayınlanmış oynanabilir HTML](https://github.com/zxc28tarik/daethlyspacerace2202/releases/download/playable-html-current/Uzay_Yarisi_Guncel_Oynanabilir.html)
