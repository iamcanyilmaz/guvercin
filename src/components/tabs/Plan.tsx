import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore, flash } from '@/store/store';
import type { Derived } from '@/store/derived';
import { LIME, useTheme, F } from '@/store/theme';
import { BankBadge, Bar, Btn, Card, Check, EmoBadge, Money, Press, Row, Seg, T } from '../ui';
import { Icon } from '../Icon';
import { STRATS, minCardPay, nameAbs, parsePeriod, simulate, type Alloc } from '@/core/engine';
import { fmt, fmt0, MF, typeAmount, parseNum, daySuffix } from '@/core/format';
import type { Strategy } from '@/core/types';

type SegId = 'plan' | 'sim' | 'budget';

export function PlanTab({ X }: { X: Derived }) {
  const [seg, setSeg] = useState<SegId>(X.ps.has ? 'plan' : 'budget');
  return (
    <View style={{ gap: 12 }}>
      <Seg opts={[['plan', '🧭 Plan'], ['sim', '🛟 Simülatör'], ['budget', '🧾 Bütçe']]} value={seg} onChange={setSeg} />
      {seg === 'plan' && <PlanSeg X={X} toBudget={() => setSeg('budget')} />}
      {seg === 'sim' && <SimSeg X={X} />}
      {seg === 'budget' && <BudgetSeg X={X} />}
    </View>
  );
}

function PlanSeg({ X, toBudget }: { X: Derived; toBudget: () => void }) {
  const t = useTheme(); const router = useRouter();
  const d = useStore((s) => s.data); const pro = useStore((s) => s.settings.pro);
  const startPlan = useStore((s) => s.startPlan); const stopPlan = useStore((s) => s.stopPlan); const patch = useStore((s) => s.patch);
  const [pick, setPick] = useState<Strategy>('aval');
  const ps = X.ps; const dpr = ps.dpr;
  const minInt = Math.min(ps.SC.aval.interest, ps.SC.snow.interest, ps.SC.cons.interest);
  const minFirst = Math.min(...(['aval', 'snow', 'cons'] as Strategy[]).map((k) => ps.SC[k].first?.m ?? 99));

  return (
    <View style={{ gap: 12 }}>
      <CloseReportCard X={X} />
      {!ps.has && (
        <View style={{ gap: 12 }}>
          <View style={{ borderRadius: 30, padding: 22, backgroundColor: t.hero, alignItems: 'center' }}>
            <EmoBadge k="kupa" size={76} />
            <T w="s" size={26} color="#fff" style={{ marginTop: 14 }}>{d.plan ? 'Borçsuz güne ulaştın!' : 'Faizli borcun yok.'}</T>
            <T size={14} color="rgba(255,255,255,0.65)" style={{ marginTop: 4, textAlign: 'center' }}>{d.plan ? 'Plan tamamlandı. Şimdi aynı parayı kendine ayır.' : 'Güvercin seni bu tarafta tutar:'}</T>
          </View>
          <Card pad={16} style={{ paddingVertical: 4 }}>
            {[['💳', 'Kartları her ay tamamını öde', 'Kısmi ödeme = faiz başlar'], ['🧱', 'Taksit yükünü takip et', 'Kartlar › Taksit Duvarı'], ['➕', 'Ek hesabı kullanma', 'Günlük faiz işler, fark edilmez']].map((x, i) => (
              <Row key={x[1]} style={{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: t.line }}><T size={20}>{x[0]}</T><View style={{ flex: 1 }}><T w="s" size={14}>{x[1]}</T><T size={12} color={t.muted}>{x[2]}</T></View></Row>
            ))}
          </Card>
          <Btn title="🧾 Bütçemi düzenle" onPress={toBudget} />
          {!!d.plan && <Btn title="Planı arşivle" kind="outline" onPress={stopPlan} />}
        </View>
      )}

      {ps.has && !dpr && (
        <View style={{ gap: 12 }}>
          <Row gap={12}>
            <Card style={{ flex: 1, padding: 14 }}><T size={12} color={t.sub}>🔥 Faizli borç</T><T w="s" size={18} num color={t.neg} style={{ marginTop: 4 }}>{fmt0(ps.total)}</T></Card>
            <Card style={{ flex: 1, padding: 14 }}><T size={12} color={t.sub}>💸 Aylık ayırabildiğin</T><T w="s" size={18} num color={ps.bt.free0 <= 0 ? t.neg : t.text} style={{ marginTop: 4 }}>{fmt0(ps.bt.free0)}</T></Card>
          </Row>
          {ps.bt.free0 <= ps.SC.aval.mins0 && (
            <Card onPress={toBudget} style={{ backgroundColor: t.pRed }}>
              <T w="s" size={14} color={t.pRedInk}>⚠️ Bütçen asgari ödemeleri karşılamıyor</T>
              <T size={12} color={t.pRedInk} style={{ marginTop: 2, opacity: 0.8 }}>Asgari + taksitler {fmt0(ps.SC.aval.mins0)}. Gelir ve giderlerini Bütçe’den gir; plan buna göre kurulur.</T>
            </Card>
          )}
          <T w="s" size={18} style={{ paddingTop: 4, paddingHorizontal: 2 }}>Bir yol seç</T>
          {STRATS.map((s) => {
            const r = ps.SC[s.id]; const on = pick === s.id;
            const tag = r.interest === minInt ? '💰 En az faiz' : r.first && r.first.m === minFirst ? '⚡ İlk zafer en erken' : '';
            return (
              <Card key={s.id} onPress={() => setPick(s.id)} style={[{ gap: 14 }, on && { borderWidth: 2, borderColor: t.text }]}>
                <Row>
                  <EmoBadge k={s.emo} size={44} radius={14} />
                  <View style={{ flex: 1 }}><T w="s" size={16}>{s.name}</T><T size={12} color={t.muted}>{s.desc}</T></View>
                  <Check on={on} />
                </Row>
                <Row gap={8}>
                  {[['Süre', r.feasible ? r.months + ' ay' : '—'], ['Toplam faiz', fmt0(r.interest)], ['İlk kapanan', r.first ? r.first.name.replace(' Kart', '') + ' · ' + r.first.m + '. ay' : '—']].map(([l, v]) => (
                    <View key={l} style={{ flex: 1, padding: 10, borderRadius: 16, backgroundColor: t.card2 }}><T size={11} color={t.sub}>{l}</T><T w="s" size={13} num numberOfLines={1} style={{ marginTop: 3 }}>{v}</T></View>
                  ))}
                </Row>
                {!!tag && <View style={{ alignSelf: 'flex-start', height: 26, paddingHorizontal: 10, borderRadius: 13, backgroundColor: LIME, justifyContent: 'center' }}><T w="s" size={11} color="#0B0B0C">{tag}</T></View>}
              </Card>
            );
          })}
          <Btn title={(pro ? '' : '👑 ') + STRATS.find((s) => s.id === pick)!.name + ' ile başla'} onPress={() => {
            if (!pro) { router.push('/paywall'); flash('Plan başlatmak Pro · 7 gün ücretsiz'); return; }
            if (!ps.SC[pick].feasible) { flash('Bu bütçeyle borç kapanmıyor · önce bütçeyi düzenle'); return; }
            startPlan(pick); flash('🧭 Plan başladı · ' + ps.SC[pick].months + ' ay');
          }} />
        </View>
      )}

      {dpr && (
        <View style={{ gap: 12 }}>
          <View style={{ borderRadius: 30, padding: 20, backgroundColor: t.hero }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: LIME, justifyContent: 'center' }}><T w="s" size={12} color="#0B0B0C">🧭 {STRATS.find((s) => s.id === d.plan)!.short}</T></View>
              <Press onPress={stopPlan} style={{ height: 32, paddingHorizontal: 13, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', justifyContent: 'center' }}><T size={13} color="rgba(255,255,255,0.85)">Planı değiştir</T></Press>
            </Row>
            <T size={15} color="rgba(255,255,255,0.55)" style={{ marginTop: 18 }}>Borçsuz gün</T>
            <T w="s" size={40} color="#fff">{X.end()}</T>
            <Row gap={8} style={{ flexWrap: 'wrap', marginTop: 12 }}>
              {['⏱ ' + dpr.months + ' ay', '🔥 Faiz ' + fmt0(dpr.interest), '💸 ' + fmt0(ps.bt.free0) + '/ay'].map((s) => <View key={s} style={{ height: 32, paddingHorizontal: 13, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', justifyContent: 'center' }}><T size={13} color="rgba(255,255,255,0.85)" num>{s}</T></View>)}
            </Row>
            <View style={{ marginTop: 16 }}><Bar w={Math.max(4, 100 / Math.max(1, dpr.months))} color={LIME} track="rgba(255,255,255,0.12)" /></View>
            <Row style={{ justifyContent: 'space-between', marginTop: 8 }}>
              <T size={12} color="rgba(255,255,255,0.6)">1. ay · {dpr.target0 ? '🎯 ' + dpr.target0.name : ''}</T>
              <T size={12} color="rgba(255,255,255,0.6)">{dpr.first ? '🏁 ' + dpr.first.name + ' ' + dpr.first.m + '. ay' : ''}</T>
            </Row>
          </View>
          {!!X.note && <View style={{ flexDirection: 'row', gap: 10, padding: 14, borderRadius: 22, backgroundColor: t.pGreen }}><T size={18}>🔄</T><T w="m" size={13} color={t.pGreenFg} style={{ flex: 1, lineHeight: 19 }}>{X.note}</T></View>}
          <Card style={{ paddingBottom: 6 }}>
            <Row style={{ justifyContent: 'space-between' }}><T w="s" size={16}>Bu ayın dağılımı</T><T w="s" size={12} color={t.sub} num>Bu ay {fmt0(ps.bt.free0)}</T></Row>
            {dpr.alloc0.map((a, i) => <PayRow key={a.id} a={a} first={i === 0} target={!!dpr.target0 && dpr.target0.id === a.id} />)}
          </Card>
          <MonthCard X={X} />
          {d.budget.some((b) => b.variable) && (
            <Card onPress={toBudget}>
              <Row><EmoBadge k="harclik" size={40} /><View style={{ flex: 1 }}><T w="s" size={14}>Prim / değişken gelir geldi mi?</T><T size={12} color={t.muted}>Gir, plan kendini güncellesin</T></View><Icon name="next" color={t.muted} size={18} /></Row>
            </Card>
          )}
          <TodosCard X={X} />
        </View>
      )}
      <T size={11} color={t.muted} style={{ textAlign: 'center' }}>Tahmini hesaplamadır · genel bilgilendirme amaçlıdır</T>
    </View>
  );
}

function PayRow({ a, first, target, full }: { a: Alloc; first: boolean; target: boolean; full?: { stmt: number } }) {
  const t = useTheme();
  const d = useStore((s) => s.data); const setPaid = useStore((s) => s.setPaid);
  const [edit, setEdit] = useState<string | null>(null);
  const plan = full ? full.stmt : a.amt;
  const p = d.mPaid[a.id]; const has = p != null; const short = has && p < plan - 0.5;
  const evKey = d.period + ':' + (a.kind === 'card' ? 'due-' : a.kind === 'kmh' ? 'kmh-' : 'loan-') + a.id;
  const kindTxt = full ? 'Tamamını öde · faizsiz kalsın' : target ? (a.kind === 'kmh' ? 'Faiz + tüm ekstra' : a.pay ? 'Taksit + erken kapama' : 'Asgari + tüm ekstra') : a.kind === 'kmh' ? 'Ek hesap · faiz' : a.kind === 'avans' ? 'Nakit avans taksiti' : a.pay ? 'Sabit taksit' : 'Asgari ödeme';
  return (
    <View style={{ paddingVertical: 10, borderTopWidth: first ? 0 : 1, borderColor: t.line }}>
      <Row>
        <BankBadge bank={a.bank} size={34} radius={11} />
        <View style={{ flex: 1 }}><T w="s" size={14}>{a.name}</T><T size={11} color={t.muted}>{kindTxt}</T></View>
        {target && <View style={{ height: 24, paddingHorizontal: 9, borderRadius: 12, backgroundColor: LIME, justifyContent: 'center' }}><T w="s" size={11} color="#0B0B0C">🎯 Hedef</T></View>}
        <T w="s" size={14} num>{fmt0(plan)}</T>
      </Row>
      {edit == null && !has && (
        <Row gap={8} style={{ marginTop: 8, marginLeft: 46 }}>
          <Btn title="✓ Plana göre ödedim" kind="ink" h={32} size={12} onPress={() => { setPaid(a.id, plan, evKey); flash('✓ ' + a.name + ' · ' + fmt0(plan)); }} />
          <Btn title="Farklı tutar" kind="soft" h={32} size={12} onPress={() => setEdit(typeAmount(String(Math.round(plan))))} />
        </Row>
      )}
      {edit == null && has && (
        <Press onPress={() => setEdit(typeAmount(String(Math.round(p!))))} style={{ alignSelf: 'flex-start', marginTop: 8, marginLeft: 46, height: 32, paddingHorizontal: 12, borderRadius: 16, justifyContent: 'center', backgroundColor: short ? t.pRed : t.pGreen }}>
          <T w="s" size={12} num color={short ? t.pRedFg : t.pGreenFg}>{short ? (full ? '⚠ Eksik · faiz başlar' : '⚠ ' + fmt0(p!) + ' ödendi · ' + fmt0(plan - p!) + ' eksik') : full ? '✓ Tamamı ödendi' : '✓ Ödendi · ' + fmt0(p!)} · değiştir</T>
        </Press>
      )}
      {edit != null && (
        <Row gap={8} style={{ marginTop: 10, marginLeft: 46 }}>
          <View style={{ flex: 1, height: 44, paddingHorizontal: 12, borderRadius: 14, backgroundColor: t.card2, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <T size={11} color={t.sub}>Ödediğin</T>
            <TextInput value={edit} onChangeText={(v) => setEdit(typeAmount(v, 7))} keyboardType="number-pad" autoFocus accessibilityLabel="Ödediğin tutar" style={{ flex: 1, textAlign: 'right', fontFamily: F.s, fontSize: 15, color: t.text }} />
            <T size={13} color={t.sub}>₺</T>
          </View>
          <Btn title="Kaydet" kind="ink" h={44} size={14} onPress={() => { const v = parseNum(edit); setPaid(a.id, v, evKey); setEdit(null); flash('✓ Ödeme kaydedildi · ' + fmt0(v)); }} />
        </Row>
      )}
    </View>
  );
}

function MonthCard({ X }: { X: Derived }) {
  const t = useTheme();
  const d = useStore((s) => s.data); const closeMonth = useStore((s) => s.closeMonth); const patch = useStore((s) => s.patch);
  const pp = parsePeriod(d.period);
  const ids = Object.keys(X.ps.alloc);
  const planned = ids.reduce((s, id) => s + X.ps.alloc[id], 0);
  const paid = ids.reduce((s, id) => s + (d.mPaid[id] || 0), 0);
  const n = ids.filter((id) => d.mPaid[id] != null).length;
  const fullCards = X.cards.filter((c) => !c.revolve && c.stmt > 0.5);
  const [arm, setArm] = useState(false);
  const today = new Date(); const early = today.getFullYear() * 12 + today.getMonth() <= pp.y * 12 + pp.m && today.getDate() < 25;
  const fillAll = () => {
    const mPaid = { ...d.mPaid }; const paidFlags = { ...d.paidFlags };
    X.ps.dpr!.alloc0.forEach((a) => { if (mPaid[a.id] == null) { mPaid[a.id] = a.amt; paidFlags[d.period + ':' + (a.kind === 'card' ? 'due-' : a.kind === 'kmh' ? 'kmh-' : 'loan-') + a.id] = true; } });
    fullCards.forEach((c) => { if (mPaid[c.id] == null) { mPaid[c.id] = c.stmt; paidFlags[d.period + ':due-' + c.id] = true; } });
    patch({ mPaid, paidFlags }); flash('✓ Hepsi plana göre işaretlendi');
  };
  return (
    <Card>
      <Row><EmoBadge k="kapanis" size={40} /><View style={{ flex: 1 }}><T w="s" size={16}>{MF[pp.m]} kapanışı</T><T size={12} color={t.muted} num>Plan {fmt0(planned)} · ödenen {fmt0(paid)}</T></View><T w="s" size={12} color={t.sub} num>{n}/{ids.length} girildi</T></Row>
      <View style={{ marginTop: 12 }}><Bar w={planned ? (paid / planned) * 100 : 0} /></View>
      {fullCards.length > 0 && (
        <View style={{ marginTop: 14 }}>
          <T w="s" size={12} color={t.sub}>Faizsiz kartlar · tamamı</T>
          {fullCards.map((c, i) => <PayRow key={c.id} first={i === 0} target={false} full={{ stmt: c.stmt }} a={{ id: c.id, kind: 'card', name: c.name, bank: c.bank, amt: c.stmt, pay: false }} />)}
        </View>
      )}
      <T size={12} color={t.muted} style={{ marginTop: 10, lineHeight: 17 }}>{n < ids.length ? 'Girilmeyen ödemeler “ödenmedi” sayılır; plan buna göre yeniden kurulur.' : 'Hepsi girildi. Kapatınca kalan borçlar ve bitiş tarihi güncellenir.'}{early ? ' Ay bitmeden kapatıyorsun; son ödemeleri girdiğinden emin ol.' : ''}</T>
      <Row gap={8} style={{ marginTop: 12 }}>
        <Btn title="Hepsi plana göre" kind="outline" h={48} size={13} style={{ flex: 1 }} onPress={fillAll} />
        <Btn title={arm ? 'Emin misin? Kapat' : 'Ayı kapat → ' + MF[(pp.m + 1) % 12]} kind="ink" h={48} size={13} style={{ flex: 1.2 }} onPress={() => {
          if (!arm) { setArm(true); setTimeout(() => setArm(false), 3500); return; }
          closeMonth(); setArm(false); flash('📅 ' + MF[pp.m] + ' kapandı · ' + MF[(pp.m + 1) % 12] + ' başladı');
        }} />
      </Row>
    </Card>
  );
}

function CloseReportCard({ X }: { X: Derived }) {
  const t = useTheme(); const L = useStore((s) => s.data.lastClose); const patch = useStore((s) => s.patch);
  if (!L) return null;
  const shortBy = L.planned - L.paid; const newEnd = X.ps.endAbs; const dlt = newEnd != null && L.oldEnd != null ? newEnd - L.oldEnd : 0;
  const line = !X.ps.has ? '🎉 Tüm faizli borçlar kapandı!' : dlt > 0 ? '⏩ Bitiş ' + dlt + ' ay ileri kaydı · ' + nameAbs(newEnd!) : dlt < 0 ? '⚡ Bitiş ' + -dlt + ' ay öne geldi · ' + nameAbs(newEnd!) : '✅ Bitiş değişmedi · ' + (newEnd != null ? nameAbs(newEnd) : '');
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}><T w="s" size={17}>📅 {L.month} kapandı</T><Press label="Kapanış özetini kapat" onPress={() => patch({ lastClose: null })} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" color={t.muted} size={16} /></Press></Row>
      <Row gap={8} style={{ marginTop: 10 }}>
        {[['Plana göre', fmt0(L.planned)], ['Ödediğin', fmt0(L.paid)], [shortBy > 0.5 ? 'Eksik' : 'Fark', shortBy > 0.5 ? '−' + fmt0(shortBy) : L.paid - L.planned > 0.5 ? '+' + fmt0(L.paid - L.planned) : '0 ₺']].map(([l, v]) => (
          <View key={l} style={{ flex: 1, padding: 10, borderRadius: 16, backgroundColor: t.card2 }}><T size={11} color={t.sub}>{l}</T><T w="s" size={14} num style={{ marginTop: 3 }}>{v}</T></View>
        ))}
      </Row>
      <View style={{ marginTop: 10, padding: 12, borderRadius: 16, backgroundColor: dlt > 0 ? t.pRed : t.pGreen }}><T w="s" size={13} num color={dlt > 0 ? t.pRedFg : t.pGreenFg}>{line}</T></View>
      {L.closed.concat(L.late).length > 0 && <View style={{ gap: 6, marginTop: 10 }}>{L.closed.map((x) => <T key={x} size={13} color={t.sub}>🏁 {x} kapandı</T>)}{L.late.map((x) => <T key={x} size={13} color={t.sub}>⚠️ {x}</T>)}</View>}
    </Card>
  );
}

function TodosCard({ X }: { X: Derived }) {
  const t = useTheme(); const toggleTodo = useStore((s) => s.toggleTodo); const d = { todo: X.todo };
  const [tab, setTab] = useState<'day' | 'week' | 'month'>('day');
  const list = X.TD[tab];
  return (
    <Card style={{ paddingBottom: 6 }}>
      <Row style={{ justifyContent: 'space-between' }}><T w="s" size={16}>✅ Görevlerim</T><T w="s" size={12} color={t.sub} num>{list.filter((x) => d.todo[x[0]]).length}/{list.length}</T></Row>
      <View style={{ marginVertical: 10 }}><Seg opts={[['day', 'Günlük'], ['week', 'Haftalık'], ['month', 'Aylık']]} value={tab} onChange={setTab} h={36} /></View>
      {list.map((x, i) => (
        <Press key={x[0]} onPress={() => toggleTodo(x[0])} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderColor: t.line }}>
          <Check on={!!d.todo[x[0]]} /><T size={17}>{x[1]}</T>
          <T w="m" size={14} color={d.todo[x[0]] ? t.muted : t.text} style={{ flex: 1, textDecorationLine: d.todo[x[0]] ? 'line-through' : 'none' }}>{x[2]}</T>
        </Press>
      ))}
    </Card>
  );
}

// ---------- simulator ----------
function SimSeg({ X }: { X: Derived }) {
  const t = useTheme();
  const revs = X.cards.filter((c) => c.revolve && c.stmt > 0.5);
  const [cardId, setCardId] = useState<string>('all');
  const [pct, setPct] = useState(35);
  const debt = cardId === 'all' ? X.revolveTotal : X.cards.find((c) => c.id === cardId)?.stmt || 0;
  const rate = cardId === 'all' ? (revs.length ? revs.reduce((s, c) => s + c.rate * c.stmt, 0) / Math.max(1, X.revolveTotal) : 0.0425) : X.cards.find((c) => c.id === cardId)!.rate;
  const payV = (debt * pct) / 100; const rem = debt - payV; const intr = rem * rate; const tax = intr * 0.3; const cost = intr + tax;
  const minP = debt > 0 ? (minCardPay(debt) / debt) * 100 : 20;
  if (!revs.length) return <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 26 }}><EmoBadge k="kalkan" size={60} /><T w="s" size={18}>Faizli kart borcun yok</T><T size={13} color={t.sub} style={{ textAlign: 'center' }}>Ekstresini tam ödemediğin bir kart olursa ne kadar faiz ödeyeceğini burada görürsün.</T></Card>;
  // what-if: how many months & interest if you pay this share every month
  const months = (() => { const r = simulate([{ id: 'x', kind: 'card', name: 'x', bank: 'diger', bal: debt, r: rate }], 'aval', payV, payV); return r.feasible ? r : null; })();
  return (
    <View style={{ gap: 12 }}>
      {revs.length > 1 && <Seg opts={[['all', 'Tümü'], ...revs.slice(0, 3).map((c): [string, string] => [c.id, c.name])]} value={cardId} onChange={setCardId} h={36} size={12} />}
      <View style={{ borderRadius: 30, padding: 20, backgroundColor: t.hero }}>
        <T size={13} color="rgba(255,255,255,0.6)">Faizli kart borcu</T>
        <T w="s" size={22} color="#fff" num>{fmt(debt)}</T>
        <T size={13} color="rgba(255,255,255,0.6)" style={{ marginTop: 16 }}>Bu ay ödersen</T>
        <Money n={payV} size={44} color="#fff" />
        <Row gap={8} style={{ marginTop: 14 }}>
          <Press label="Azalt" onPress={() => setPct(Math.max(Math.round(minP), pct - 5))} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}><T w="s" size={20} color="#fff">−</T></Press>
          <View style={{ flex: 1 }}><Bar w={pct} color={LIME} track="rgba(255,255,255,0.12)" h={8} /><T size={12} color="rgba(255,255,255,0.6)" num style={{ marginTop: 6, textAlign: 'center' }}>Borcun %{pct}’i</T></View>
          <Press label="Artır" onPress={() => setPct(Math.min(100, pct + 5))} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}><T w="s" size={20} color="#fff">+</T></Press>
        </Row>
        <Row gap={8} style={{ marginTop: 12 }}>
          {[['Asgari', Math.ceil(minP)], ['%50', 50], ['%75', 75], ['Tamamı', 100]].map(([l, v]) => {
            const on = pct === v;
            return <Press key={l as string} onPress={() => setPct(v as number)} style={{ flex: 1, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? '#fff' : 'transparent', borderWidth: 1, borderColor: on ? '#fff' : 'rgba(255,255,255,0.2)' }}><T w="s" size={12} color={on ? '#0B0B0C' : '#fff'}>{l}</T></Press>;
          })}
        </Row>
      </View>
      <Card style={{ paddingVertical: 6 }}>
        {[['📉', 'Kalan borç', fmt(rem)], ['📊', 'Akdi faiz (%' + String(Math.round(rate * 10000) / 100).replace('.', ',') + ')', fmt(intr)], ['🏛️', 'KKDF + BSMV', fmt(tax)], ['🔥', 'Bu ayki maliyet', fmt(cost)]].map(([e, l, v], i) => (
          <Row key={l} style={{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: t.line }}><T size={18}>{e}</T><T w="m" size={14} style={{ flex: 1 }}>{l}</T><T w="s" num color={i === 3 && cost > 0.01 ? t.neg : t.text}>{v}</T></Row>
        ))}
      </Card>
      {cost > 0.01 ? (
        <View style={{ padding: 16, borderRadius: 24, backgroundColor: t.pRed }}>
          <T w="s" size={15} color={t.pRedInk}>Bankaya {fmt0(cost)} faiz bağışlamış olursun.</T>
          <T size={13} color={t.pRedInk} style={{ marginTop: 4, opacity: 0.8 }} num>{months ? 'Her ay bu kadar ödersen ' + months.months + ' ayda biter, toplam faiz ' + fmt0(months.interest) + '.' : 'Bu ödemeyle borç kapanmıyor; faiz ödemeden büyük.'}</T>
        </View>
      ) : (
        <View style={{ padding: 16, borderRadius: 24, backgroundColor: t.pGreen }}><T w="s" size={15} color={t.pGreenFg}>✅ Tamamını ödersen faiz yok.</T></View>
      )}
      <T size={11} color={t.muted} style={{ textAlign: 'center' }}>Kartlarındaki oranlarla · KKDF %15 + BSMV %15 dahil · tahmini</T>
    </View>
  );
}

// ---------- budget ----------
function BudgetSeg({ X }: { X: Derived }) {
  const t = useTheme(); const d = useStore((s) => s.data);
  const addBudget = useStore((s) => s.addBudget);
  const [edit, setEdit] = useState<string | null>(null);
  const bt = X.ps.bt;
  const inc = d.budget.filter((b) => b.kind === 'inc'); const exp = d.budget.filter((b) => b.kind === 'exp');
  return (
    <View style={{ gap: 12 }}>
      <Row gap={8}>
        {[['Gelir (bu ay)', fmt0(bt.inc0), t.pos], ['Sabit gider', fmt0(bt.expTot), t.text], ['Borca ayrılan', (bt.free0 < 0 ? '−' : '') + fmt0(bt.free0), bt.free0 < 0 ? t.neg : t.text]].map(([l, v, c]) => (
          <Card key={l} pad={12} style={{ flex: 1, borderRadius: 20 }}><T size={11} color={t.sub}>{l}</T><T w="s" size={15} num color={c} style={{ marginTop: 4 }}>{v}</T></Card>
        ))}
      </Row>
      {!!X.note && <View style={{ flexDirection: 'row', gap: 10, padding: 14, borderRadius: 22, backgroundColor: t.pGreen }}><T size={18}>🔄</T><T w="m" size={13} color={t.pGreenFg} style={{ flex: 1, lineHeight: 19 }}>{X.note}</T></View>}
      {([['💰 Gelirlerim', inc, 'inc', '+ Gelir ekle'], ['🧾 Sabit giderlerim', exp, 'exp', '+ Gider ekle']] as const).map(([title, list, kind, add]) => (
        <Card key={kind} style={{ paddingBottom: 8 }}>
          <Row style={{ justifyContent: 'space-between' }}><T w="s" size={16}>{title}</T><Btn title={add} kind="soft" h={36} size={12} onPress={() => setEdit(addBudget(kind) + ':new')} /></Row>
          {list.map((b, i) => <BudgetRow key={b.id} id={b.id} first={i === 0} edit={edit} setEdit={setEdit} />)}
        </Card>
      ))}
      <T size={11} color={t.muted} style={{ textAlign: 'center' }}>Değişken gelirin geldikçe gir; plan bozulmaz, güncellenir.</T>
    </View>
  );
}

export function BudgetRow({ id, first, edit, setEdit }: { id: string; first: boolean; edit: string | null; setEdit: (s: string | null) => void }) {
  const t = useTheme();
  const b = useStore((s) => s.data.budget.find((x) => x.id === id));
  const setBudget = useStore((s) => s.setBudget); const delBudget = useStore((s) => s.delBudget); const plan = useStore((s) => s.data.plan);
  const [val, setVal] = useState(''); const [name, setName] = useState('');
  if (!b) return null;
  const mode = edit?.startsWith(id + ':') ? edit.split(':')[1] : null; // 'amt' | 'actual' | 'new'
  const hasAct = b.variable && b.actual != null;
  const open = (m: string) => { setVal(typeAmount(String(m === 'actual' ? (b.actual ?? b.amt) : b.amt || ''))); setName(b.name); setEdit(id + ':' + m); };
  const save = () => {
    const v = parseNum(val);
    if (mode === 'actual') setBudget(id, { actual: v }); else setBudget(id, { amt: v, name: name.trim() || b.name });
    setEdit(null); flash(plan ? '🔄 Plan güncellendi' : '✓ Kaydedildi');
  };
  const editing = mode != null;
  return (
    <View style={{ paddingVertical: 10, borderTopWidth: first ? 0 : 1, borderColor: t.line }}>
      <Row>
        <EmoBadge k={b.emo} size={38} radius={12} />
        <View style={{ flex: 1 }}><T w="s" size={14}>{b.name}</T><T size={11} color={t.muted} num>{b.kind === 'inc' ? (b.variable ? 'Değişken · ortalama ' + fmt0(b.amt) : 'Sabit' + (b.day ? ' · ayın ' + b.day + daySuffix(b.day) : '')) : 'Aylık' + (b.day ? ' · ayın ' + b.day + daySuffix(b.day) : '')}</T></View>
        <T w="s" num color={b.kind === 'inc' ? t.pos : t.text}>{(b.kind === 'inc' ? '+' : '−') + fmt0(hasAct ? b.actual! : b.amt)}</T>
        <Press label={b.name + ' düzenle'} onPress={() => (editing ? setEdit(null) : open('amt'))} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}><Icon name="edit" size={15} color={t.sub} stroke={2} /></Press>
      </Row>
      {b.variable && !editing && (
        <Press onPress={() => open('actual')} style={{ alignSelf: 'flex-start', marginTop: 8, marginLeft: 50, height: 32, paddingHorizontal: 12, borderRadius: 16, justifyContent: 'center', backgroundColor: hasAct ? t.pGreen : t.card2 }}>
          <T w="s" size={12} num color={hasAct ? t.pGreenFg : t.text}>{hasAct ? '✓ Bu ay ' + fmt0(b.actual!) + ' geldi · değiştir' : '📥 Bu ay geleni gir'}</T>
        </Press>
      )}
      {editing && (
        <View style={{ gap: 8, marginTop: 10, marginLeft: 50 }}>
          {mode !== 'actual' && <TextInput value={name} onChangeText={setName} placeholder="Ad" placeholderTextColor={t.faint} accessibilityLabel="Kalem adı" style={{ height: 44, paddingHorizontal: 12, borderRadius: 14, backgroundColor: t.card2, fontFamily: F.m, fontSize: 15, color: t.text }} />}
          <Row gap={8}>
            <View style={{ flex: 1, height: 44, paddingHorizontal: 12, borderRadius: 14, backgroundColor: t.card2, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <T size={11} color={t.sub}>{mode === 'actual' ? 'Bu ay gelen' : b.variable ? 'Ortalama' : 'Aylık tutar'}</T>
              <TextInput value={val} onChangeText={(v) => setVal(typeAmount(v, 7))} keyboardType="number-pad" autoFocus={mode !== 'new'} accessibilityLabel="Tutar" style={{ flex: 1, textAlign: 'right', fontFamily: F.s, fontSize: 15, color: t.text }} />
              <T size={13} color={t.sub}>₺</T>
            </View>
            <Btn title="Kaydet" kind="ink" h={44} size={14} onPress={save} />
          </Row>
          {mode !== 'actual' && (
            <Row gap={8}>
              {b.kind === 'inc' && <Btn title={b.variable ? 'Değişken ✓' : 'Sabit gelir'} kind="soft" h={34} size={12} onPress={() => setBudget(id, { variable: !b.variable, actual: null })} />}
              <Btn title="Sil" kind="ghost" h={34} size={12} onPress={() => { delBudget(id); setEdit(null); }} />
            </Row>
          )}
        </View>
      )}
    </View>
  );
}
