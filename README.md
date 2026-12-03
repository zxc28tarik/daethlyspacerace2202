# STARBLADE — Deathly Space Race

Yerel geliştirme: GitHub'dan `main` dalını indir. Node.js 20 önerilir.

```sh
npm ci --ignore-scripts
npm run dev
```

Tarayıcı: http://127.0.0.1:8080. Sunucu kanonik kaynakları istek sırasında birleştirir ve dağıtım dosyalarını yazmaz. Sayfayı yenilemek kaynak değişikliklerini alır. Bu giriş mevcut CDN bağımlılıklarını kullanır. Geçici çevrimdışı çıktı için `npm run build`; commit edilecek sürüm için aşağıdaki paketleme akışı.

Kaynak: `src/runtime/`, `src/ui/`, `src/maps/`, `assets/`. Runtime sırası `src/runtime/order.json`; Codex rehberi [AGENTS.md](AGENTS.md). Güncel [ürün kararları](docs/decisions.md), [Harita 2](docs/design/map2.md), [Harita 4](docs/design/map4.md), [arayüz ve sanat](docs/design/ui-and-art.md) ve [açık geliştirme işleri](docs/plans.md). Eski kararlar ve aşama kanıtları [arşivde](docs/archive/) özgün halleriyle korunur; eski durumlar güncel talimat değildir. Sadece belge değişikliklerinde paketleme gerekmez. [Araç rehberi](tools/README.md): aktif birleştirme, yerel sunucu ve çevrimdışı paket ile tarihsel Python yamalarının ayrımı. Eski Python yamalarının ve testlerin yolları tarihsel uyumluluk için korunur. Tarihsel HTML yazma yamaları modüler depoda engellenir. `index.html` ve `dist/` dağıtım çıktılarıdır; son kaynak commit'inden eski olabilir. Güncel geliştirme sürümü için yerel sunucuyu kullan. Dağıtımın kaynak kimliği `dist/gfx01-build-manifest.json` içindedir. Yeni paketleme kaynak ağacının parmak izini ve iki HTML'nin SHA-256 kimliğini kaydeder. Eski manifestlerdeki `sourceCommit` tarihsel referanstır.

## Kaynak ve dağıtımı birlikte kaydet

Bağımlılıklar `package-lock.json` ile kilitlidir; normal kurulumda `npm ci --ignore-scripts` kullan. Bağımlılık değişikliği gerektiğinde kilit dosyasını da güncelle. Amaçlanan `src/`, `assets/`, üretim araçları ve paket yapılandırması değişikliklerini stage ettikten sonra:

```sh
npm run package
git add index.html dist/Uzay_Yarisi_Guncel_Oynanabilir.html dist/gfx01-build-manifest.json
git commit -m "Game source and matching playable HTML [skip ci]"
```

Paketleyici, stage edilmemiş kaynak değişiklikleri varsa durur; test veya commit çalıştırmaz. GitHub yayın iş akışı yalnız eşleşen hazır paketi yayınlar, kaynak kodu değiştirmez. Terminal erişimi yoksa yalnız `package-playable-html.yml` üretim iş akışı kullanılır. `main` üzerindeki kaynak ve HTML aynı paketle güncellenir. Yayın iş akışı zamanlanmış olarak tekrar çalışmaz.

[Yayınlanmış oynanabilir HTML](https://github.com/zxc28tarik/daethlyspacerace2202/releases/download/playable-html-current/Uzay_Yarisi_Guncel_Oynanabilir.html)
