# 🕊️ Güvercin

Kartlarını değil, nakdini yönet. Türkiye için kredi kartı, kredi ve borç planlama uygulaması (Expo / React Native).

- **Hesap yok, sunucu yok:** tüm veriler telefonda (AsyncStorage).
- **PDF'ler cihazda okunur:** pdf.js gizli bir WebView içinde, internetsiz çalışır; okunan dosyanın kopyası silinir.
- **Banka / e-Devlet şifresi asla istenmez.**

### Kurulum akışı
1. **e-Devlet Risk Merkezi raporu** (ayda 1, tek PDF): tüm bankalardaki kartlar, krediler, ek hesaplar, kalan anapara ve son 6 ayın kredi başvuruları.
2. **Tek seferlik sorular:** her kartın kesim/son ödeme günü; her kredinin aylık taksiti ve kalan taksit sayısı → gerçek faiz oranı kalan anaparadan hesaplanır.
3. **Her ay:** kesim gününden sonra Kokpit'te kart başına tek rakam ("dönem borcu") ya da bankanın SMS'ini kopyala → **📋 SMS** ile yapıştır. Ekstre PDF'i şart değil.

## iPhone'da çalıştırma (Windows bilgisayar + Expo Go)

1. Bilgisayara [Node.js LTS](https://nodejs.org) kur.
2. iPhone'a App Store'dan **Expo Go** uygulamasını kur.
3. Terminalde:
   ```bash
   git clone https://github.com/iamcanyilmaz/guvercin.git
   cd guvercin
   npm install
   npx expo start
   ```
4. iPhone kamerasıyla terminaldeki QR kodu okut → Expo Go'da açılır.
   - Telefon ve bilgisayar aynı Wi-Fi'da olmalı. Olmuyorsa: `npx expo start --tunnel`.

Bilgisayar yoksa: **[TELEFONDAN.md](TELEFONDAN.md)** (GitHub Codespaces + Expo Go).

Tarayıcıda hızlı bakış: `npx expo start --web` (PDF okuma ve bildirimler web'de çalışmaz).

## Web uygulaması (VPS / Coolify)

Repo kökündeki `Dockerfile` web sürümünü derler ve nginx ile sunar (PWA, ana ekrana eklenebilir).

1. Coolify → **+ New → Application** → GitHub reposu `iamcanyilmaz/guvercin`, branch `main`.
2. **Build Pack: Dockerfile**, **Port: 80**, domain: örn. `https://guvercin.canyilmaz.cloud`.
3. **Deploy**. Her push'ta otomatik yeniden kurulsun istersen *Auto Deploy* açık kalsın.
4. iPhone Safari'de adresi aç → **Paylaş → Ana Ekrana Ekle**.

Web'de: PDF okuma çalışır (tarayıcı içinde). Bildirim ve FaceID yalnızca mobil uygulamada. Veriler o tarayıcıda saklanır; Profil'den **Yedeği kopyala / yükle**.

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npm start` | Geliştirme sunucusu |
| `npm test` | Hesaplama motoru ve PDF ayrıştırıcı testleri |
| `npm run typecheck` | TypeScript kontrolü |
| `npm run gen:pdfjs` | `src/lib/pdf/pdfjsCode.ts` dosyasını pdfjs-dist'ten yeniden üretir |
| `npx eas-cli build -p android --profile preview` | Android APK (Expo hesabı gerekir) |

## Yapı

```
src/
  app/            Ekranlar (Expo Router): onboarding, main (4 sekme), import, paywall, profile, legal/[doc]
  components/     ui.tsx (tasarım sistemi), tabs/ (Kokpit, Takvim, Plan, Kartlar), sheets/ (işlem, kart, borç)
  core/           Saf TypeScript: engine.ts (simülasyon, ay kapanışı, takvim), format.ts, banks.ts, legal.ts, demo.ts
  store/          zustand store (kalıcı), derived.ts (ekranlar için türetilmiş veri), theme.ts
  lib/            notifications.ts (yerel hatırlatmalar), billing.ts (abonelik — TEST MODU), pdf/ (okuyucu + ayrıştırıcı)
tests/            node:test birim testleri
```

## Yayın öncesi yapılacaklar

- [ ] **Abonelik:** `src/lib/billing.ts` şu an TEST MODUNDA (ödeme alınmaz). RevenueCat + App Store / Play ürünleri bağlanacak; bu adım development build gerektirir (Expo Go'da çalışmaz).
- [x] **Risk Merkezi raporu ayrıştırıcısı** (`src/lib/pdf/risk.ts`) — gerçek raporla doğrulandı; kart, kredi, KMH ve başvurular.
- [ ] **Banka ekstre PDF'leri:** isteğe bağlı. Genel ayrıştırıcı hazır; aylık ekstre tutarı için asıl yol SMS yapıştırma / tek rakam girişi.
- [ ] **Yasal metinler:** `src/core/legal.ts` taslak; `[köşeli parantez]` alanlar doldurulacak, avukat kontrolü.
- [ ] Uygulama ikonu ve splash görseli.
- [ ] Ana ekran widget'ları (native extension, development build).
