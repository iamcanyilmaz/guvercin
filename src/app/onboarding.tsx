import { useState } from 'react';
import { Platform, ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore, flash } from '@/store/store';
import { useDerived } from '@/store/derived';
import { LIME, useTheme, F } from '@/store/theme';
import { Btn, Card, EmoBadge, Heading, Press, Row, T } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { BudgetRow } from '@/components/tabs/Plan';
import { CardSheet } from '@/components/sheets/CardSheet';
import { askPermission, syncReminders } from '@/lib/notifications';
import { fmt0 } from '@/core/format';

export default function Onboarding() {
  const t = useTheme(); const ins = useSafeAreaInsets(); const router = useRouter();
  const settings = useStore((s) => s.settings); const set = useStore((s) => s.set);
  const d = useStore((s) => s.data); const loadDemo = useStore((s) => s.loadDemo); const addBudget = useStore((s) => s.addBudget);
  const X = useDerived();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(settings.name);
  const [cardOpen, setCardOpen] = useState(false);
  const [edit, setEdit] = useState<string | null>(null);
  const finish = () => { set({ onboarded: true, name: name.trim() }); router.replace('/main'); };
  const count = d.cards.length + d.loans.length + d.kmh.length;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: ins.top + 12, paddingBottom: ins.bottom + 24, paddingHorizontal: 20 }} keyboardShouldPersistTaps="handled">
        {step > 0 && (
          <Row style={{ minHeight: 40 }}>
            <Press label="Geri" onPress={() => setStep(step - 1)} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}><Icon name="back" color={t.text} /></Press>
            <View style={{ flex: 1, flexDirection: 'row', gap: 6 }}>{[1, 2, 3].map((i) => <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? t.text : t.track }} />)}</View>
            {step < 3 ? <Press onPress={finish} style={{ height: 40, paddingHorizontal: 6, justifyContent: 'center' }}><T w="s" size={14} color={t.sub}>Atla</T></Press> : <View style={{ width: 40 }} />}
          </Row>
        )}

        {step === 0 && (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <View style={{ width: 96, height: 96, borderRadius: 30, backgroundColor: t.ink, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' }}><Icon name="dove" size={46} color={LIME} stroke={1.6} /></View>
            <View style={{ marginTop: 28 }}><Heading a="Kartlarını değil," b="nakdini yönet." size={40} /></View>
            <T size={16} color={t.sub} style={{ marginTop: 14, lineHeight: 23 }}>Hangi kartla harcayacağını, borcun ne zaman biteceğini ve bankaya ne kadar faiz ödediğini tek ekranda gör.</T>
            <View style={{ gap: 10, marginTop: 24 }}>
              {[['🔐', 'Banka ve e-Devlet şifren hiç istenmez'], ['📱', 'Hesap yok · verilerin sadece bu cihazda'], ['📄', 'PDF’ler cihazında okunur, sonra silinir']].map(([e, s]) => <Row key={s} gap={10}><T size={16}>{e}</T><T w="m" size={14} color={t.sub}>{s}</T></Row>)}
            </View>
            <View style={{ flex: 1, minHeight: 24 }} />
            <View style={{ height: 60, borderRadius: 20, backgroundColor: t.card, paddingHorizontal: 16, justifyContent: 'center', marginBottom: 12 }}>
              <T size={12} color={t.sub}>Sana nasıl hitap edelim? (isteğe bağlı)</T>
              <TextInput value={name} onChangeText={setName} placeholder="Adın" placeholderTextColor={t.faint} accessibilityLabel="Adın" style={{ fontFamily: F.s, fontSize: 17, color: t.text, paddingVertical: 2 }} />
            </View>
            <Btn title="Başlayalım" onPress={() => setStep(1)} />
            <Press onPress={() => router.push('/legal/kvkk')} style={{ alignSelf: 'center', padding: 10 }}><T size={12} color={t.muted} style={{ textDecorationLine: 'underline' }}>KVKK Aydınlatma Metni · Kullanım Koşulları</T></Press>
          </View>
        )}

        {step === 1 && (
          <View style={{ flex: 1 }}>
            <View style={{ marginTop: 18 }}><Heading a={(name.trim() ? 'Merhaba ' + name.trim().split(' ')[0] + ',' : 'Merhaba,')} b="kartlarını ekleyelim." size={30} /></View>
            <View style={{ gap: 10, marginTop: 22 }}>
              <Card onPress={() => router.push('/import')}>
                <Row gap={14}><EmoBadge k="edevlet" size={52} radius={17} /><View style={{ flex: 1 }}><T w="s" size={16}>PDF ile otomatik kur</T><T size={12} color={t.muted}>e-Devlet risk raporu + ekstreler</T></View><View style={{ height: 26, paddingHorizontal: 10, borderRadius: 13, backgroundColor: LIME, justifyContent: 'center' }}><T w="s" size={11} color="#0B0B0C">⭐ Önerilen</T></View></Row>
              </Card>
              <Card onPress={() => setCardOpen(true)}>
                <Row gap={14}><EmoBadge k="kart" size={52} radius={17} /><View style={{ flex: 1 }}><T w="s" size={16}>Kartı elle ekle</T><T size={12} color={t.muted}>Limit, kesim ve son ödeme günü · 30 saniye</T></View><Icon name="next" color={t.muted} size={18} /></Row>
              </Card>
              <Card onPress={() => { loadDemo(); flash('Örnek veriler yüklendi'); setStep(2); }}>
                <Row gap={14}><EmoBadge k="parti" size={52} radius={17} /><View style={{ flex: 1 }}><T w="s" size={16}>Örnek verilerle gez</T><T size={12} color={t.muted}>Sonra Profil’den tek dokunuşla silersin</T></View><Icon name="next" color={t.muted} size={18} /></Row>
              </Card>
            </View>
            {count > 0 && <View style={{ marginTop: 14, alignSelf: 'center', height: 32, paddingHorizontal: 14, borderRadius: 16, backgroundColor: t.pGreen, justifyContent: 'center' }}><T w="s" size={12} color={t.pGreenFg}>✓ {d.cards.length} kart · {d.loans.length + d.kmh.length} borç eklendi</T></View>}
            <View style={{ flex: 1, minHeight: 24 }} />
            <Btn title={count ? 'Devam' : 'Şimdilik atla'} onPress={() => setStep(2)} />
          </View>
        )}

        {step === 2 && (
          <View style={{ flex: 1, gap: 12 }}>
            <View style={{ marginTop: 18 }}><Heading a="Gelir ve giderin" b="Plan buna göre kurulur." size={30} /></View>
            <Row gap={8} style={{ marginTop: 6 }}>
              {[['Gelir', fmt0(X.ps.bt.incAvg), t.pos], ['Sabit gider', fmt0(X.ps.bt.expTot), t.text], ['Borca kalan', (X.ps.bt.freeAvg < 0 ? '−' : '') + fmt0(X.ps.bt.freeAvg), X.ps.bt.freeAvg < 0 ? t.neg : t.text]].map(([l, v, c]) => <Card key={l} pad={12} style={{ flex: 1, borderRadius: 20 }}><T size={11} color={t.sub}>{l}</T><T w="s" size={15} num color={c} style={{ marginTop: 4 }}>{v}</T></Card>)}
            </Row>
            {(['inc', 'exp'] as const).map((k) => (
              <Card key={k} style={{ paddingBottom: 8 }}>
                <Row style={{ justifyContent: 'space-between' }}><T w="s" size={16}>{k === 'inc' ? '💰 Gelirlerim' : '🧾 Sabit giderlerim'}</T><Btn title="+ Ekle" kind="soft" h={36} size={12} onPress={() => setEdit(addBudget(k) + ':new')} /></Row>
                {d.budget.filter((b) => b.kind === k).map((b, i) => <BudgetRow key={b.id} id={b.id} first={i === 0} edit={edit} setEdit={setEdit} />)}
              </Card>
            ))}
            <T size={12} color={t.muted} style={{ textAlign: 'center' }}>Prim gibi değişen gelirleri ortalamayla gir; her ay geleni ayrıca yazarsın.</T>
            <Btn title="Doğru, devam" onPress={() => setStep(3)} style={{ marginTop: 6 }} />
          </View>
        )}

        {step === 3 && (
          <View style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ marginTop: 40 }}><EmoBadge k="parti" size={100} radius={32} /></View>
            <T w="s" size={40} style={{ marginTop: 22 }}>Hazırsın!</T>
            <T w="m" size={26} color={t.faint} num style={{ textAlign: 'center', marginTop: 4 }}>{X.ps.has ? 'Borçsuz güne ' + X.dRes.months + ' ay.' : count ? 'Faizli borcun yok.' : 'Kartlarını sonra eklersin.'}</T>
            <Row gap={8} style={{ flexWrap: 'wrap', justifyContent: 'center', marginTop: 20 }}>
              {[count ? '💳 ' + d.cards.length + ' kart' : '⚡ Sonra kurarsın', '💸 Aylık ' + fmt0(X.ps.bt.freeAvg) + ' borca', X.best ? '🏆 Bugün ' + X.best.name : ''].filter(Boolean).map((s) => <View key={s} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: t.card, justifyContent: 'center' }}><T w="s" size={13} num>{s}</T></View>)}
            </Row>
            {Platform.OS !== 'web' && <Card style={{ alignSelf: 'stretch', marginTop: 22 }}>
              <Row>
                <EmoBadge k="zil" size={44} radius={14} />
                <View style={{ flex: 1 }}><T w="s">Ödeme günlerinde hatırlatalım</T><T size={12} color={t.sub}>Kesim ve son ödeme günleri · faiz yakma</T></View>
                <Btn title={settings.notif ? '✓ Açık' : 'İzin ver'} kind={settings.notif ? 'soft' : 'lime'} h={40} size={13} onPress={async () => { const ok = await askPermission(); set({ notif: ok }); if (ok) { syncReminders(); flash('🔔 Hatırlatmalar açık'); } else flash('İzin verilmedi · Ayarlar’dan açabilirsin'); }} />
              </Row>
            </Card>}
            <View style={{ flex: 1, minHeight: 24 }} />
            <Btn title="Kokpite geç →" onPress={finish} style={{ alignSelf: 'stretch' }} />
          </View>
        )}
      </ScrollView>
      <CardSheet visible={cardOpen} onClose={() => setCardOpen(false)} />
    </View>
  );
}
