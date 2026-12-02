# 📱 Bilgisayar olmadan, sadece iPhone ile çalıştır

Uygulama bir bulut bilgisayarda (GitHub Codespaces) çalışır, sen iPhone'daki **Expo Go** ile açarsın.

## Bir kerelik
1. **Expo hesabı aç** (ücretsiz): Expo Go uygulamasında sağ üstteki hesap simgesi → *Sign up*. Kullanıcı adını ve şifreni not et.
2. Expo Go'da bu hesapla **giriş yapılı** kalsın.

## Her seferinde
1. Safari'de **github.com/iamcanyilmaz/guvercin** → yeşil **Code** → **Codespaces** sekmesi → **Create codespace on main**.
   (Mobil sitede görünmezse Safari'de **aA → Masaüstü Web Sitesi İste**.)
2. Codespace açılınca kurulum kendiliğinden başlar (2–3 dk). Bitince alttaki **Terminal**'e şunu yaz:
   ```
   npx expo login
   ```
   Expo kullanıcı adın ve şifren.
3. Sonra:
   ```
   npm run phone
   ```
4. Terminalde `exp://....exp.direct` ile başlayan bir adres çıkar. **Adrese dokunup kopyala → Safari adres çubuğuna yapıştır → Git**. Expo Go açılır, Güvercin yüklenir.
   - "Expo Go sign-in required" derse: Expo Go'da aynı hesapla giriş yaptığını kontrol et, **Try Again**.
5. İşin bitince codespace'i durdur (30 dk boşta kalınca kendisi de durur): github.com/codespaces → ••• → **Stop codespace**.

## Bilmen gerekenler
- Kodda değişiklik yaptığımda (GitHub'a push), codespace terminalinde `Ctrl+C`, sonra `git pull` ve tekrar `npm run phone`.
- Tünel bağlantısı yerel ağdan yavaştır; ilk açılış 20–40 sn sürebilir.
- GitHub kişisel hesaplara Codespaces için aylık ücretsiz kullanım kotası verir; kullanmadığında durdur.
