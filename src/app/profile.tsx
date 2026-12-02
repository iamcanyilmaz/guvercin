import { useState } from 'react';
import { Linking, Platform, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import { useStore, flash } from '@/store/store';
import { LIME, useTheme } from '@/store/theme';
import { Btn, Card, EmoBadge, Press, Row, Seg, T, Toggle } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { askPermission, buildReminders, syncReminders, testNotification } from '@/lib/notifications';
import { manageUrl, PLANS, BILLING_TEST_MODE } from '@/lib/billing';
import Constants from 'expo-constants';
import * as Clipboard from 'expo-clipboard';

export default function Profile() {
  const t = useTheme(); const router = useRouter();
  const s = useStore((x) => x.settings); const set = useStore((x) => x.set);
  const resetAll = useStore((x) => x.resetAll); const demo = useStore((x) => !!x.data.imported.demo);
  const [arm, setArm] = useState(false);
  const [restoreArm, setRestoreArm] = useState(false);
  const initials = (s.name || 'G').trim().split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toLocaleUpperCase('tr-TR');

  const toggleNotif = async () => {
    if (s.notif) { set({ notif: false }); syncReminders(); return; }
    const ok = await askPermission(); set({ notif: ok }); if (ok) syncReminders(); else flash('İzin verilmedi · telefon Ayarlar’ından aç');
  };
  const toggleLock = async () => {
    if (s.appLock) { set({ appLock: false }); return; }
    try {
      const has = await LocalAuthentication.hasHardwareAsync(); const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!has || !enrolled) { flash('Cihazda FaceID / parmak izi tanımlı değil'); return; }
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Uygulama kilidini aç' });
      if (r.success) { set({ appLock: true }); flash('🔐 Uygulama kilidi açık'); }
    } catch { flash('Bu cihazda desteklenmiyor'); }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Press label="Kapat" onPress={() => router.back()} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" color={t.text} size={18} /></Press>
        <T w="s" size={18}>Profil</T><View style={{ width: 44 }} />
      </Row>
      <Card style={{ marginTop: 14, borderRadius: 28, padding: 18 }}>
        <Row gap={14}>
          <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: t.ink, alignItems: 'center', justifyContent: 'center' }}><T w="b" size={20} color={t.inkFg}>{initials}</T></View>
          <View style={{ flex: 1 }}><T w="s" size={18}>{s.name || 'Güvercin kullanıcısı'}</T><T size={13} color={t.muted}>Hesapsız · veriler bu telefonda</T></View>
        </Row>
        <Press onPress={() => (s.pro ? Linking.openURL(manageUrl(Platform.OS)).catch(() => {}) : router.push('/paywall'))} style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingRight: 14, borderRadius: 20, backgroundColor: s.pro ? LIME : t.ink }}>
          <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: '#FFDF7E', alignItems: 'center', justifyContent: 'center' }}><T size={18}>👑</T></View>
          <View style={{ flex: 1 }}><T w="s" color={s.pro ? '#0B0B0C' : t.inkFg}>{s.pro ? 'Güvercin Pro · aktif' : 'Ücretsiz plan'}</T><T size={12} color={s.pro ? 'rgba(11,11,12,0.7)' : t.inkFg} style={{ opacity: 0.75 }}>{s.pro ? (s.proPlan === 'month' ? 'Aylık · ' + PLANS.month.price : 'Yıllık · kurucu üye fiyatı') + (BILLING_TEST_MODE ? ' · test' : '') : '2 kart · Pro’ya geç'}</T></View>
          <T w="s" size={12} color={s.pro ? '#0B0B0C' : t.inkFg} style={{ opacity: 0.7 }}>{s.pro ? 'Yönet' : ''}</T>
          <Icon name="next" color={s.pro ? '#0B0B0C' : t.inkFg} size={18} />
        </Press>
      </Card>

      <T w="s" size={13} color={t.sub} style={{ marginTop: 18, marginBottom: 8, marginLeft: 6 }}>Hızlı Ayarlar</T>
      <Card style={{ paddingVertical: 4 }}>
        {(Platform.OS === 'web' ? ([['ay', 'Koyu tema', s.theme === 'dark', () => set({ theme: s.theme === 'dark' ? 'light' : 'dark' })]] as const) : ([['zil', 'Ödeme & kesim hatırlatmaları', s.notif, toggleNotif], ['kilit', 'FaceID / Uygulama kilidi', s.appLock, toggleLock], ['ay', 'Koyu tema', s.theme === 'dark', () => set({ theme: s.theme === 'dark' ? 'light' : 'dark' })]] as const)).map(([e, l, on, fn], i) => (
          <Row key={l} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderColor: t.line }}><EmoBadge k={e} size={36} radius={12} /><T w="m" style={{ flex: 1 }}>{l}</T><Toggle on={on} onChange={fn} label={l} /></Row>
        ))}
      </Card>

      {Platform.OS === 'web' ? (
        <Card style={{ marginTop: 12 }}><T size={13} color={t.sub} style={{ lineHeight: 18 }}>🌐 Web sürümündesin. Ödeme hatırlatmaları ve FaceID mobil uygulamada olacak. Verilerin bu tarayıcıda saklanır; Safari’de <T w="s" size={13}>Paylaş → Ana Ekrana Ekle</T> ile uygulama gibi kullan.</T></Card>
      ) : (<>
      <T w="s" size={13} color={t.sub} style={{ marginTop: 18, marginBottom: 8, marginLeft: 6 }}>Hatırlatmalar</T>
      <Card style={{ gap: 10, opacity: s.notif ? 1 : 0.55 }}>
        <T size={13} color={t.sub}>Ne zaman</T>
        <Seg opts={[[0, 'Aynı gün'], [1, '1 gün önce'], [3, '3 gün önce']]} value={s.notifLead} onChange={(v) => set({ notifLead: v })} h={34} size={12} />
        <T size={13} color={t.sub}>Saat</T>
        <Seg opts={[['09:00', '09:00'], ['12:30', '12:30'], ['20:00', '20:00']]} value={s.notifTime} onChange={(v) => set({ notifTime: v })} h={34} size={12} />
        <Btn title="🔔 Deneme bildirimi gönder" kind="soft" h={44} size={13} onPress={async () => {
          const r = buildReminders()[0];
          const ok = s.notif && (await testNotification(r ? r.title : 'Güvercin', r ? r.body : 'Hatırlatmalar çalışıyor.'));
          flash(ok ? '2 saniye içinde bildirim gelecek' : 'Önce hatırlatmaları aç');
        }} />
        <T size={11} color={t.muted}>{s.notif ? buildReminders().length + ' hatırlatma planlandı · telefonda yerel olarak' : 'Kapalı'}</T>
      </Card>
      </>)}

      <T w="s" size={13} color={t.sub} style={{ marginTop: 18, marginBottom: 8, marginLeft: 6 }}>Veri &amp; Gizlilik</T>
      <Card style={{ paddingVertical: 4 }}>
        {[['📄', 'PDF’ler cihazında okunur, sonra silinir'], ['🙈', 'Banka ve e-Devlet şifren hiç istenmez'], ['🔒', 'Hesap yok · finansal veriler telefonunda kalır']].map(([e, l], i) => (
          <Row key={l} style={{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: t.line }}><T size={17}>{e}</T><T size={14} color={t.sub} style={{ flex: 1 }}>{l}</T></Row>
        ))}
      </Card>
      <Row gap={8} style={{ marginTop: 12 }}>
        <Btn title="📤 Yedeği kopyala" kind="outline" h={46} size={13} style={{ flex: 1 }} onPress={async () => {
          try { await Clipboard.setStringAsync(JSON.stringify({ app: 'guvercin', v: 1, at: new Date().toISOString(), data: useStore.getState().data })); flash('Yedek panoya kopyalandı · Notlar’a yapıştırıp sakla'); } catch { flash('Kopyalanamadı'); }
        }} />
        <Btn title={restoreArm ? 'Mevcut veri silinecek · tekrar dokun' : '📥 Yedeği yükle'} kind="outline" h={46} size={13} style={{ flex: 1 }} onPress={async () => {
          if (!restoreArm) { setRestoreArm(true); setTimeout(() => setRestoreArm(false), 4000); return; }
          setRestoreArm(false);
          try {
            const o = JSON.parse(await Clipboard.getStringAsync());
            if (o?.app !== 'guvercin' || !o.data || !Array.isArray(o.data.cards)) throw new Error('x');
            useStore.getState().patch(o.data); flash('✓ Yedek yüklendi');
          } catch { flash('Panoda geçerli bir Güvercin yedeği yok'); }
        }} />
      </Row>
      {demo && <Btn title="Örnek verileri sil, kendi verilerimle başla" kind="ink" h={48} size={14} style={{ marginTop: 12 }} onPress={() => { useStore.getState().patch(require('@/core/demo').emptyData()); flash('Örnek veriler silindi'); router.back(); }} />}

      <T w="s" size={13} color={t.sub} style={{ marginTop: 18, marginBottom: 8, marginLeft: 6 }}>Yasal</T>
      <Card style={{ paddingVertical: 4 }}>
        {([['📜', 'Kullanım Koşulları', 'terms'], ['🔏', 'Gizlilik Politikası', 'privacy'], ['🇹🇷', 'KVKK Aydınlatma Metni', 'kvkk']] as const).map(([e, l, k], i) => (
          <Press key={k} onPress={() => router.push(('/legal/' + k) as never)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderTopWidth: i ? 1 : 0, borderColor: t.line }}><T size={17}>{e}</T><T w="m" style={{ flex: 1 }}>{l}</T><Icon name="next" color={t.muted} size={18} /></Press>
        ))}
      </Card>
      <Btn title={arm ? '⚠️ Her şey silinsin mi? Tekrar dokun' : '⚠️ Tüm verileri sil'} kind="danger" h={52} size={15} style={{ marginTop: 12 }} onPress={() => {
        if (!arm) { setArm(true); setTimeout(() => setArm(false), 4000); return; }
        resetAll(); syncReminders(); flash('Tüm verilerin bu telefondan silindi'); router.replace('/onboarding');
      }} />
      <T size={11} color={t.muted} style={{ textAlign: 'center', marginTop: 16 }}>🕊️ Güvercin {Constants.expoConfig?.version || '1.0.0'}{BILLING_TEST_MODE ? ' · test sürümü' : ''}</T>
    </ScrollView>
  );
}
