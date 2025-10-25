# 🎬 Film / Dizi Arama Uygulaması

TMDB API ile arama yaparak film ve dizi kartlarını gösteren, favori ekleme (LocalStorage) özellikli, tek sayfalık web uygulaması.

## 🚀 Özellikler
- TMDB arama (film/dizi/hepsi)
- Poster, başlık, yıl, TMDB puanı
- Favorilere ekle/kaldır (LocalStorage tam anlamıyla çalışmıyor düzeltilecek.)
- Sayfalama ve URL senkronizasyonu
- Responsive kart grid tasarımı

## 🔑 Kurulum
1) Bu depoyu klonlayın veya dosyaları indirin.
2) `config.example.js` dosyasını aynı klasörde `config.js` olarak kopyalayın ve anahtarlarınızı girin:

```js
const TMDB_API_KEY = "TMDB_API_KEYINIZ";
const OMDB_API_KEY = "OMDB_API_KEYINIZ"; // opsiyonel
```

3) `index.html` dosyasını tarayıcıda açın. (Geliştirme için basit bir HTTP sunucusu önerilir.)

Not: İstemci tarafında API anahtarınızı kullanacağınız için TMDB panelinden domain/IP kısıtlamaları ekleyin.

## 🧩 Geliştirme
Basit bir sunucu ile çalıştırmak için (Python örneği):

```bash
# Python 3
python -m http.server 5500
```



## 📝 Yol Haritası
- IMDb puanını göstermek için OMDb entegrasyonu (TMDB external_ids ile)
- Ayrıntı modali (özet, türler, fragman)
- Sonsuz kaydırma opsiyonu




