# mekanbul

Yakınındaki kafe, restoran ve çalışma alanlarını keşfetmeni sağlayan çok dilli bir Next.js uygulaması.

## Özellikler

- **Mekan arama:** semt, şehir ya da mekan adına göre arama ve türe göre filtreleme (kafe, restoran, çalışma alanı, bar, fırın, kütüphane)
- **Konuma göre keşif:** tarayıcı konumuyla yakındaki popüler mekanlar
- **Mekan detayı:** fotoğraflar, puan, çalışma saatleri, iletişim bilgileri ve değerlendirmeler
- **Çok dilli (i18n):** Türkçe ve İngilizce, URL tabanlı (`/tr`, `/en`), [next-intl](https://next-intl.dev) ile
- **Tema:** açık, koyu ve sistem teması ([next-themes](https://github.com/pacocoursey/next-themes))
- **Yüklenebilir uygulama (PWA):** telefonda "Ana ekrana ekle" ile uygulama gibi açılır, internet yokken bilgilendirme sayfası gösterir
- **Güvenli API kullanımı:** Google Places istekleri yalnızca sunucuda yapılır, anahtar tarayıcıya hiç gönderilmez

## Teknolojiler

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · next-intl · next-themes · lucide-react

## Kurulum

```bash
npm install
cp .env.example .env.local   # GOOGLE_PLACES_API_KEY değerini doldurun
npm run dev
```

Uygulama http://localhost:3000 adresinde açılır ve tarayıcı diline göre `/tr` ya da `/en` adresine yönlendirir.

> Google Cloud Console'da **Places API (New)** servisinin etkin olması gerekir.

## Proje yapısı

```
messages/              Çeviri dosyaları (tr.json, en.json)
src/
  proxy.ts             Dil yönlendirmesi (Next.js 16'da middleware yerine proxy)
  i18n/                next-intl yapılandırması (routing, request, navigation)
  lib/places.ts        Google Places API istemcisi (yalnızca sunucu, "use cache" ile önbellekli)
  lib/place-types.ts   İstemcide de kullanılan sabitler
  app/[locale]/        Sayfalar (ana sayfa, mekan detayı, 404)
  app/api/photo/       Fotoğrafları anahtarsız URL'ye yönlendiren route
  components/          Arayüz bileşenleri
```

## PWA (telefona yükleme)

Uygulama bir Progressive Web App olarak telefona yüklenebilir:

- **Android (Chrome):** menü → **Uygulamayı yükle** / **Ana ekrana ekle**
- **iPhone (Safari):** Paylaş → **Ana Ekrana Ekle**

İlgili dosyalar: `src/app/manifest.ts` (ad, ikonlar, renkler), `public/sw.js` (service worker),
`public/offline.html` (çevrimdışı sayfası), `public/icons/` (ikonlar).

- Service worker yalnızca üretim modunda (`npm run build && npm start`) kaydolur, `npm run dev`'de devre dışıdır.
- Arama sonuçları ve fotoğraflar service worker tarafından önbelleğe **alınmaz**; Google Places kotası etkilenmez.
- Telefona yükleme için site HTTPS üzerinden yayında olmalıdır (`localhost` yalnızca bilgisayarda çalışır).

## Yeni dil eklemek

1. `messages/` altına yeni dosyayı ekleyin (ör. `de.json`), `tr.json`'daki tüm anahtarları çevirin.
2. `src/i18n/routing.ts` içindeki `locales` dizisine dil kodunu ekleyin.
3. `src/components/LanguageSwitcher.tsx` içindeki `LABELS` nesnesine dilin adını yazın.
