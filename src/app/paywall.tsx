import { useState } from 'react';
import { Linking, Platform, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { flash } from '@/store/store';
import { LIME } from '@/store/theme';
import { EmoBadge, Press, Row, T } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { PLANS, purchase, restore, BILLING_TEST_MODE, type PlanId } from '@/lib/billing';

const FEATS: [string, string][] = [['hedef', 'Borç planı + ay sonu takibi'], ['harclik', 'Değişken gelirle güncellenen plan'], ['banka', 'Sınırsız kart & ekstre aktarımı'], ['duvar', '6 aylık taksit duvarı'], ['takvim', 'Günlük, haftalık, aylık görevler']];

export default function Paywall() {
  const router = useRouter(); const ins = useSafeAreaInsets();
  const [plan, setPlan] = useState<PlanId>('year'); const [busy, setBusy] = useState(false);
  const buy = async () => {
    setBusy(true); const r = await purchase(plan); setBusy(false); flash(r.message);
    if (r.ok) router.back();
  };
  return (
    <View style={{ flex: 1, backgroundColor: '#0B0B0C' }}>
      <LinearGradient colors={['rgba(212,243,107,0.22)', 'rgba(212,243,107,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 320 }} />
      <ScrollView contentContainerStyle={{ paddingTop: ins.top + 8, paddingBottom: ins.bottom + 24, paddingHorizontal: 20 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Press label="Kapat" onPress={() => router.back()} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}><Icon name="close" color="#fff" size={18} /></Press>
          <Press onPress={async () => { const r = await restore(); flash(r.message); if (r.ok) router.back(); }} style={{ height: 44, paddingHorizontal: 8, justifyContent: 'center' }}><T w="s" size={13} color="rgba(255,255,255,0.6)">Satın alımı geri yükle</T></Press>
        </Row>
        <View style={{ alignItems: 'center', marginTop: 4 }}>
          <EmoBadge k="kupa" size={80} radius={26} emoji="👑" />
          <T w="b" size={13} color={LIME} style={{ marginTop: 16, letterSpacing: 1 }}>GÜVERCİN PRO</T>
          <T w="s" size={27} color="#fff" style={{ textAlign: 'center', marginTop: 8 }}>Bir aylık kart faizinden <T w="s" size={27} color={LIME}>daha ucuz.</T></T>
        </View>
        <View style={{ marginTop: 22, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.06)' }}>
          {FEATS.map(([e, l], i) => (
            <Row key={l} style={{ paddingVertical: 9, borderTopWidth: i ? 1 : 0, borderColor: 'rgba(255,255,255,0.08)' }}><EmoBadge k={e === 'takvim' ? 'kapanis' : e} size={34} radius={11} /><T w="m" color="#fff" style={{ flex: 1 }}>{l}</T><Icon name="check" color={LIME} size={16} stroke={2.6} /></Row>
          ))}
        </View>
        <Row gap={10} style={{ marginTop: 16, alignItems: 'stretch' }}>
          {(['year', 'month'] as PlanId[]).map((id) => {
            const p = PLANS[id]; const on = plan === id;
            return (
              <Press key={id} onPress={() => setPlan(id)} style={{ flex: 1, minHeight: 148, padding: 14, borderRadius: 22, justifyContent: 'space-between', backgroundColor: on ? '#fff' : 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: on ? '#fff' : 'rgba(255,255,255,0.12)' }}>
                {!!p.badge && <View style={{ position: 'absolute', top: -10, left: 12, height: 20, paddingHorizontal: 8, borderRadius: 10, backgroundColor: LIME, justifyContent: 'center' }}><T w="b" size={10} color="#0B0B0C">{p.badge}</T></View>}
                <Row style={{ justifyContent: 'space-between' }}><T w="s" color={on ? '#0B0B0C' : '#fff'}>{p.name}</T><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: on ? '#0B0B0C' : 'transparent', borderWidth: on ? 0 : 1.5, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="check" color="#fff" size={12} stroke={3.2} />}</View></Row>
                <View>
                  {!!p.old && <T size={12} color={on ? '#0B0B0C' : '#fff'} style={{ textDecorationLine: 'line-through', opacity: 0.5 }} num>{p.old}</T>}
                  <T num><T w="s" size={22} color={on ? '#0B0B0C' : '#fff'}>{p.price}</T><T size={12} color={on ? '#0B0B0C' : '#fff'} style={{ opacity: 0.65 }}> {p.per}</T></T>
                </View>
                <T w="s" size={11} color={on ? '#0B0B0C' : '#fff'} style={{ opacity: 0.75 }} num>{p.note}</T>
              </Press>
            );
          })}
        </Row>
        <Press haptic disabled={busy} onPress={buy} style={{ height: 58, marginTop: 18, borderRadius: 29, backgroundColor: LIME, alignItems: 'center', justifyContent: 'center' }}>
          <T w="s" size={17} color="#0B0B0C">{plan === 'year' ? '7 Gün Ücretsiz Dene' : 'Aylık Başla · ' + PLANS.month.price}</T>
        </Press>
        <T size={12} color="rgba(255,255,255,0.6)" num style={{ textAlign: 'center', marginTop: 10 }}>{plan === 'year' ? '7 gün ücretsiz, sonra ' + PLANS.year.price + ' / yıl · bitmeden 2 gün önce hatırlatırız' : PLANS.month.price + ' / ay · hemen başlar'}</T>
        <T size={11} color="rgba(255,255,255,0.55)" style={{ textAlign: 'center', marginTop: 10, lineHeight: 16 }}>Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse aynı fiyattan otomatik yenilenir. Yönetim ve iptal: {Platform.OS === 'ios' ? 'App Store › Abonelikler' : 'Google Play › Abonelikler'}.</T>
        <Row gap={6} style={{ justifyContent: 'center', marginTop: 4 }}>
          <Press onPress={() => router.push('/legal/terms')} style={{ padding: 8 }}><T w="s" size={12} color="rgba(255,255,255,0.75)" style={{ textDecorationLine: 'underline' }}>Kullanım Koşulları</T></Press>
          <Press onPress={() => router.push('/legal/privacy')} style={{ padding: 8 }}><T w="s" size={12} color="rgba(255,255,255,0.75)" style={{ textDecorationLine: 'underline' }}>Gizlilik Politikası</T></Press>
        </Row>
        {BILLING_TEST_MODE && <T size={11} color="#FFDF7E" style={{ textAlign: 'center', marginTop: 8 }}>Test sürümü: ödeme alınmaz, Pro yalnızca bu telefonda açılır.</T>}
      </ScrollView>
    </View>
  );
}
