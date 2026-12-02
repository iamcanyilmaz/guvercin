// DRAFT texts — must be reviewed by a lawyer and placeholders in [brackets] filled before release.
export type LegalKey = 'terms' | 'privacy' | 'kvkk';
export const LEGAL_UPDATED = '2 Aralık 2026';

export const LEGAL: Record<LegalKey, { title: string; secs: [string, string][] }> = {
  terms: {
    title: 'Kullanım Koşulları',
    secs: [
      ['1. Taraflar', 'Bu koşullar, Güvercin mobil uygulamasını kullanan sen ile uygulamayı sunan [Ad Soyad / Şirket unvanı] (“Güvercin”) arasındadır. Uygulamayı kullanarak bu koşulları kabul etmiş olursun.'],
      ['2. Hizmetin niteliği', 'Güvercin; girdiğin ya da yüklediğin belgelerdeki bilgilerle kart, kredi ve bütçe takibi yapmanı sağlayan bir hesaplama ve hatırlatma aracıdır. Banka, ödeme kuruluşu veya yatırım kuruluşu değildir; senin adına ödeme yapmaz, banka hesabına erişmez, kredi aracılığı yapmaz.'],
      ['3. Bilgilendirme amacı', 'Planlar, senaryolar ve faiz hesapları genel bilgilendirme amaçlı tahminlerdir; yatırım danışmanlığı veya kişiye özel finansal tavsiye değildir. Kesin tutarlar için bankanın ekstresi ve sözleşmen esastır.'],
      ['4. Kullanım', 'Uygulamayı kullanmak için 18 yaşını doldurmuş olmalısın. Girdiğin bilgilerin doğruluğundan ve cihazının güvenliğinden sen sorumlusun. Uygulama hesap oluşturmadan çalışır; verilerin yalnızca cihazında tutulur.'],
      ['5. Abonelik', 'Güvercin Pro, App Store veya Google Play üzerinden satın alınan, otomatik yenilenen bir aboneliktir. Fiyat ve dönem satın alma ekranında gösterilir. Dönem bitmeden en az 24 saat önce iptal edilmezse aynı süre ve fiyatla yenilenir. Ücretsiz deneme bitmeden iptal etmezsen ücretlendirme başlar. İptal ve iade, ilgili mağazanın hesap ayarlarından ve kurallarına göre yapılır.'],
      ['6. Sorumluluk', 'Hesaplamalar girdiğin verilere ve bankaların değişebilen oranlarına dayanır. Kanunen sınırlandırılamayan haller saklı kalmak üzere, ödeme kararlarından ve gecikmelerden doğan zararlardan Güvercin sorumlu tutulamaz.'],
      ['7. Verilerin silinmesi', 'Profil › Tüm verileri sil ile cihazındaki tüm verileri istediğin zaman silebilirsin. Bu işlem mağaza aboneliğini iptal etmez; aboneliği mağaza ayarlarından ayrıca iptal etmelisin.'],
      ['8. Değişiklikler ve hukuk', 'Koşullar güncellenebilir; önemli değişiklikler uygulama içinden duyurulur. Türkiye Cumhuriyeti hukuku uygulanır; tüketici uyuşmazlıklarında Tüketici Hakem Heyetleri ve Tüketici Mahkemeleri yetkilidir.'],
      ['9. İletişim', '[destek e-postası]'],
    ],
  },
  privacy: {
    title: 'Gizlilik Politikası',
    secs: [
      ['Kısaca', 'Hesap yok, sunucu yok: finansal verilerin yalnızca telefonunda kalır. Banka ve e-Devlet şifreni hiçbir zaman istemeyiz. Verini satmayız, reklam için kullanmayız.'],
      ['Cihazında işlenenler', 'Yüklediğin ekstre ve rapor PDF’leri, kart limitleri, borç, taksit, bütçe ve harcama bilgileri. PDF cihazında okunur; çıkarılan rakamlar cihazında saklanır, PDF dosyasının kopyası okunduktan sonra silinir. Bu veriler bize gönderilmez.'],
      ['Abonelik', 'Pro satın aldığında ödeme App Store / Google Play tarafından alınır. Abonelik durumunu doğrulamak için abonelik yönetim altyapısı (RevenueCat) anonim bir kullanıcı kimliği ve satın alma kaydını işler; finansal verilerin bu altyapıya gönderilmez. Bu sağlayıcı yurt dışındadır; aktarım KVKK md. 9’a uygun yapılır.'],
      ['Bildirimler', 'Ödeme hatırlatmaları telefonunda yerel olarak planlanır; sunucu üzerinden gönderilmez.'],
      ['Silme', 'Profil › Tüm verileri sil ile verilerin cihazından hemen silinir. Uygulamayı kaldırmak da verileri siler.'],
      ['Güvenlik', 'Cihaz şifrelemesi ve isteğe bağlı uygulama kilidi (FaceID / parmak izi).'],
      ['Yaş sınırı', 'Uygulama 18 yaş altına yönelik değildir.'],
      ['İletişim', '[destek e-postası]'],
    ],
  },
  kvkk: {
    title: 'KVKK Aydınlatma Metni',
    secs: [
      ['Veri sorumlusu', '[Ad Soyad / Şirket unvanı] · [Adres] · [e-posta]. Bu metin 6698 sayılı Kişisel Verilerin Korunması Kanunu’nun 10. maddesi uyarınca hazırlanmıştır.'],
      ['İşlenen veriler', 'Kart, kredi, borç, bütçe ve harcama bilgilerin yalnızca cihazında işlenir; tarafımıza aktarılmaz. Pro aboneliğinde müşteri işlem verisi (anonim kullanıcı kimliği, abonelik durumu, satın alma kaydı) işlenir.'],
      ['Amaçlar', 'Uygulama hizmetinin sunulması, aboneliğin yürütülmesi, destek taleplerinin yanıtlanması ve hukuki yükümlülüklerin yerine getirilmesi.'],
      ['Hukuki sebepler', 'KVKK md. 5/2-c sözleşmenin kurulması ve ifası, md. 5/2-ç hukuki yükümlülük, md. 5/2-f meşru menfaat.'],
      ['Aktarım', 'Abonelik yönetimi hizmeti aldığımız sağlayıcıya ve uygulama mağazalarına; hukuken zorunlu hallerde yetkili kamu kurumlarına. Yurt dışındaki sağlayıcıya aktarım KVKK md. 9 kapsamında standart sözleşme ile yapılır.'],
      ['Toplama yöntemi', 'Uygulama içinde ve mağaza kayıtları aracılığıyla, elektronik ortamda.'],
      ['Hakların (md. 11)', 'Verilerinin işlenip işlenmediğini öğrenme, bilgi isteme, işleme amacını öğrenme, aktarıldığı kişileri bilme, düzeltilmesini ve silinmesini isteme, bu işlemlerin aktarılanlara bildirilmesini isteme, otomatik analiz sonucuna itiraz etme ve zararın giderilmesini talep etme.'],
      ['Başvuru', '[e-posta] adresine yazabilirsin. Başvurun en geç 30 gün içinde ücretsiz yanıtlanır.'],
    ],
  },
};
