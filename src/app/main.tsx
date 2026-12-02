import { useRef, useState } from 'react';
import { ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore } from '@/store/store';
import { useDerived } from '@/store/derived';
import { LIME, useTheme } from '@/store/theme';
import { Heading, Press, Row, T, sh } from '@/components/ui';
import { fmt0, MF, WD } from '@/core/format';
import { HomeTab } from '@/components/tabs/Home';
import { CalendarTab } from '@/components/tabs/Calendar';
import { PlanTab } from '@/components/tabs/Plan';
import { CardsTab } from '@/components/tabs/Cards';
import { TxSheet } from '@/components/sheets/TxSheet';
import type { Tx } from '@/core/types';
import { Icon } from '@/components/Icon';

export type TabId = 'home' | 'cal' | 'plan' | 'cards';
const NAV: [TabId, string, string][] = [['home', 'Kokpit', 'home'], ['cal', 'Takvim', 'cal'], ['plan', 'Plan', 'plan'], ['cards', 'Kartlar', 'cards']];

export default function Main() {
  const t = useTheme(); const ins = useSafeAreaInsets(); const router = useRouter();
  const [tab, setTab] = useState<TabId>('home');
  const [sheet, setSheet] = useState<{ open: boolean; edit?: Tx }>({ open: false });
  const [calHead, setCalHead] = useState('');
  const sc = useRef<ScrollViewInstance>(null);
  const X = useDerived();
  const pro = useStore((s) => s.settings.pro);
  const name = useStore((s) => s.settings.name);
  const plan = useStore((s) => s.data.plan);
  const go = (id: TabId) => { setTab(id); sc.current?.scrollTo({ y: 0, animated: false }); };
  const now = new Date();
  const heads: Record<TabId, [string, string]> = {
    home: ['Kokpit', WD[now.getDay()] + ', ' + now.getDate() + ' ' + MF[now.getMonth()]],
    cal: ['Takvim', calHead],
    plan: ['Planım', !X.ps.has ? 'Faizli borç yok.' : X.ps.dpr ? 'Borçsuz: ' + X.end() : 'Bir yol seç.'],
    cards: ['Kartlar', 'Borç ' + fmt0(X.debtAll)],
  };
  const initials = (name || 'G').trim().split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toLocaleUpperCase('tr-TR');

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView ref={sc} contentContainerStyle={{ paddingTop: ins.top + 6, paddingBottom: ins.bottom + 120 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: 20 }}>
          <Row gap={9}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.ink, alignItems: 'center', justifyContent: 'center' }}><Icon name="dove" size={20} color={t.inkFg} /></View>
            <T w="s" size={18}>Güvercin</T>
          </Row>
          <Row gap={8}>
            <Press haptic label="PDF ile otomatik kurulum" onPress={() => router.push('/import')} style={{ height: 44, paddingLeft: 6, paddingRight: 14, borderRadius: 22, backgroundColor: t.ink, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <LinearGradient colors={['#F4FCD6', LIME]} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}><T size={15}>📄</T></LinearGradient>
              <T w="s" size={13} color={t.inkFg}>Aktar</T>
            </Press>
            <Press haptic label="Profil ve ayarlar" onPress={() => router.push('/profile')} style={[{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center' }, !t.dark && sh.card]}>
              <T w="b" size={14}>{initials}</T>
              {pro && <View style={{ position: 'absolute', bottom: -3, right: -3, width: 20, height: 20, borderRadius: 10, backgroundColor: LIME, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: t.bg }}><T size={10}>👑</T></View>}
            </Press>
          </Row>
        </Row>
        <View style={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16 }}><Heading a={heads[tab][0]} b={heads[tab][1]} /></View>
        <View style={{ paddingHorizontal: 20, gap: 12 }}>
          {tab === 'home' && <HomeTab X={X} go={go} onEditTx={(x) => setSheet({ open: true, edit: x })} />}
          {tab === 'cal' && <CalendarTab X={X} onHead={setCalHead} />}
          {tab === 'plan' && <PlanTab X={X} key={plan || 'none'} />}
          {tab === 'cards' && <CardsTab X={X} />}
        </View>
      </ScrollView>

      <View style={[{ position: 'absolute', left: 14, right: 14, bottom: Math.max(ins.bottom, 12) + 8, height: 68, borderRadius: 34, padding: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: t.nav }, sh.nav, t.dark && { borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }]}>
        {NAV.slice(0, 2).map((n) => <NavBtn key={n[0]} n={n} on={tab === n[0]} onPress={() => go(n[0])} />)}
        <Press haptic label="Hızlı ekle" onPress={() => setSheet({ open: true })} style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: LIME, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={24} color="#0B0B0C" stroke={2.2} /></Press>
        {NAV.slice(2).map((n) => <NavBtn key={n[0]} n={n} on={tab === n[0]} onPress={() => go(n[0])} />)}
      </View>
      <TxSheet visible={sheet.open} edit={sheet.edit} onClose={() => setSheet({ open: false })} cards={X.cards} />
    </View>
  );
}

function NavBtn({ n, on, onPress }: { n: [TabId, string, string]; on: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Press haptic label={n[1]} onPress={onPress} style={{ height: 54, minWidth: 50, paddingHorizontal: on ? 14 : 0, borderRadius: 27, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: on ? t.ink : 'transparent' }}>
      <Icon name={n[2]} size={21} color={on ? t.inkFg : t.muted} />
      {on && <T w="s" size={13} color={t.inkFg}>{n[1]}</T>}
    </Press>
  );
}
