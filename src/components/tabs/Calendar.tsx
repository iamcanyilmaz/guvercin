import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useStore, flash } from '@/store/store';
import type { Derived } from '@/store/derived';
import { useTheme } from '@/store/theme';
import { BankBadge, Bar, Card, EmoBadge, Money, Press, Row, T } from '../ui';
import { Icon } from '../Icon';
import { absOf, eventsFor, parsePeriod, type Ev } from '@/core/engine';
import { fmt0, MF } from '@/core/format';

export function CalendarTab({ X, onHead }: { X: Derived; onHead: (s: string) => void }) {
  const t = useTheme();
  const d = useStore((s) => s.data); const toggleEvent = useStore((s) => s.toggleEvent);
  const today = new Date();
  const pp = parsePeriod(d.period);
  const [off, setOff] = useState(0); // relative to the open period
  const a = absOf(pp.y, pp.m) + off; const y = Math.floor(a / 12), m = a % 12;
  const isTodayMonth = today.getFullYear() === y && today.getMonth() === m;
  const [day, setDay] = useState(isTodayMonth ? today.getDate() : 1);
  const planOn = !!X.ps.dpr;
  const EV = useMemo(() => eventsFor(d, y, m, X.ps.alloc, planOn), [d, y, m, X.ps.alloc, planOn]);
  const key = (id: string) => y + '-' + String(m + 1).padStart(2, '0') + ':' + id;
  const isPast = (dd: number) => new Date(y, m, dd, 23, 59) < today;
  const eff = (e: Ev) => (e.planAmt != null ? e.planAmt : e.amt);
  let rem = 0, paid = 0, inc = 0;
  EV.forEach((e) => {
    if (e.type === 'pay') { if (d.paidFlags[key(e.id)]) paid += off === 0 && e.did && d.mPaid[e.did] != null ? d.mPaid[e.did] : eff(e); else if (!isPast(e.d)) rem += eff(e); }
    if (e.type === 'inc' && !isPast(e.d)) inc += e.amt;
  });
  useEffect(() => { onHead((planOn && off === 0 ? 'Plana göre ' : 'Kalan ') + fmt0(rem)); }, [rem, planOn, off, onHead]);
  const dim = new Date(y, m + 1, 0).getDate();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const cells: (number | null)[] = Array(lead).fill(null).concat(Array.from({ length: dim }, (_, i) => i + 1));
  while (cells.length % 7) cells.push(null);
  const dayEvs = EV.filter((e) => e.d === day);
  const tot = rem + paid;

  return (
    <View style={{ gap: 12 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Press label="Önceki ay" onPress={() => { if (off > -1) { setOff(off - 1); setDay(1); } }} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center', opacity: off > -1 ? 1 : 0.4 }}><Icon name="back" color={t.text} /></Press>
        <T w="s" size={17} num>{MF[m]} {y}</T>
        <Press label="Sonraki ay" onPress={() => { if (off < 5) { setOff(off + 1); setDay(1); } }} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center', opacity: off < 5 ? 1 : 0.4 }}><Icon name="next" color={t.text} /></Press>
      </Row>
      <Row gap={12} style={{ alignItems: 'stretch' }}>
        <Card style={{ flex: 1, padding: 14, borderRadius: 24 }}>
          <Row gap={9}><EmoBadge k="odeme" size={34} radius={11} /><T size={12} color={t.sub}>{planOn && off === 0 ? 'Plana göre' : 'Kalan Ödeme'}</T></Row>
          <View style={{ marginTop: 10 }}><Money n={rem} size={20} color={t.neg} /></View>
          <View style={{ marginTop: 10 }}><Bar h={5} w={tot ? (paid / tot) * 100 : 0} /></View>
          <T size={11} color={t.muted} num style={{ marginTop: 6 }}>%{Math.round(tot ? (paid / tot) * 100 : 0)} ödendi</T>
        </Card>
        <Card style={{ flex: 1, padding: 14, borderRadius: 24 }}>
          <Row gap={9}><EmoBadge k="gelir" size={34} radius={11} /><T size={12} color={t.sub}>Beklenen Gelir</T></Row>
          <View style={{ marginTop: 10 }}><Money n={inc} size={20} color={t.pos} /></View>
          <View style={{ marginTop: 10 }}><Bar h={5} color={t.pos} w={rem ? Math.min(100, (inc / rem) * 100) : 100} /></View>
          <T size={11} color={t.muted} num style={{ marginTop: 6 }}>{rem ? 'Ödemelerin %' + Math.round(Math.min(100, (inc / rem) * 100)) + '’i' : 'Ödeme kalmadı 🎉'}</T>
        </Card>
      </Row>
      <Card style={{ borderRadius: 28, paddingHorizontal: 12, paddingTop: 16, paddingBottom: 14 }}>
        <View style={{ flexDirection: 'row' }}>{['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((s) => <T key={s} w="m" size={11} color={t.muted} style={{ flex: 1, textAlign: 'center' }}>{s}</T>)}</View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
          {cells.map((c, i) => {
            if (!c) return <View key={'b' + i} style={{ width: '14.285%', height: 48 }} />;
            const evs = EV.filter((e) => e.d === c); const pays = evs.filter((e) => e.type === 'pay');
            const dots: string[] = [];
            if (pays.length) dots.push(pays.every((e) => d.paidFlags[key(e.id)]) ? '#B5B5BA' : '#E5484D');
            if (evs.some((e) => e.type === 'inc')) dots.push('#22A55A');
            if (evs.some((e) => e.type === 'cut')) dots.push('#3B82F6');
            const sel = c === day; const isToday = isTodayMonth && c === today.getDate();
            return (
              <Press key={c} label={c + ' ' + MF[m] + (evs.length ? ', ' + evs.length + ' işlem' : '')} onPress={() => setDay(c)} style={{ width: '14.285%', height: 48, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? t.ink : 'transparent', borderWidth: isToday && !sel ? 1.5 : 0, borderColor: t.text }}>
                  <T w={sel || isToday ? 'b' : 'm'} size={14} num color={sel ? t.inkFg : isPast(c) ? t.faint : t.text}>{c}</T>
                </View>
                <View style={{ flexDirection: 'row', gap: 3, height: 5 }}>{dots.map((dc, k) => <View key={k} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: dc }} />)}</View>
              </Press>
            );
          })}
        </View>
        <Row gap={16} style={{ justifyContent: 'center', marginTop: 10 }}>
          {[['#E5484D', 'Ödeme'], ['#22A55A', 'Gelir'], ['#3B82F6', 'Kesim']].map(([c, l]) => <Row key={l} gap={5}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c }} /><T size={11} color={t.sub}>{l}</T></Row>)}
        </Row>
      </Card>
      <Card style={{ borderRadius: 28, paddingBottom: 6 }}>
        <Row style={{ justifyContent: 'space-between', paddingBottom: 6 }}><T w="s" size={16} num>{day} {MF[m]}</T><T size={12} color={t.muted} num>{dayEvs.length ? dayEvs.length + ' işlem' : ''}</T></Row>
        {!dayEvs.length && <T size={14} color={t.sub} style={{ textAlign: 'center', paddingVertical: 18 }}>🌤️ Bu gün boş</T>}
        {dayEvs.map((e) => {
          const k = key(e.id); const done = !!d.paidFlags[k];
          const partial = done && off === 0 && e.did && d.mPaid[e.did] != null && d.mPaid[e.did] < eff(e) - 0.5;
          let sub = e.type === 'cut' ? (e.est ? 'Tahmini · ekstre ekle, kesinleşsin' : 'Hesap kesim günü') : e.type === 'inc' ? 'Gelir' : isPast(e.d) ? 'Ödeme · geçti' : 'Ödeme';
          if (e.planAmt != null) sub = (e.kind === 'card' ? 'Ekstre ' : e.kind === 'kmh' ? 'Faiz ' : 'Taksit ') + fmt0(e.amt) + ' · plana göre öde';
          else if (e.kind === 'card' && e.future) sub = 'Kesinleşen taksitler (en az)';
          else if (e.kind === 'card' && e.card && !e.card.revolve) sub = 'Tamamını öde · faizsiz';
          else if (e.kind === 'loan') sub = 'Kredi taksiti';
          else if (e.kind === 'avans') sub = 'Taksitli nakit avans · ekstrede';
          else if (e.kind === 'kmh') sub = 'Ek hesap faizi · hesaptan çekilir';
          return (
            <Row key={e.id} style={{ paddingVertical: 10, borderTopWidth: 1, borderColor: t.line, opacity: done ? 0.55 : 1 }}>
              {e.bank ? <BankBadge bank={e.bank} size={42} radius={13} /> : <EmoBadge k={e.emo || 'diger'} size={42} radius={13} />}
              <View style={{ flex: 1 }}>
                <T w="s" size={14} numberOfLines={1} style={{ textDecorationLine: done ? 'line-through' : 'none' }}>{e.title}</T>
                <T size={12} color={t.muted}>{done ? (partial ? '⚠ Kısmi · ' + fmt0(d.mPaid[e.did!]) + ' ödendi' : 'Ödendi ✓') : sub}</T>
              </View>
              <T w="s" size={14} num color={e.type === 'cut' ? '#3B82F6' : e.type === 'inc' ? t.pos : t.text}>{e.type === 'cut' ? 'Kesim' : (e.type === 'inc' ? '+' : '−') + fmt0(eff(e))}</T>
              {e.type === 'pay' && (
                <Press haptic label={done ? e.title + ', ödenmedi olarak işaretle' : e.title + ', ödendi olarak işaretle'} onPress={() => { toggleEvent(k, e.did, eff(e), off === 0); if (!done) flash('Ödendi ✓ · ' + fmt0(eff(e))); }} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? '#D4F36B' : 'transparent', borderWidth: done ? 0 : 1.5, borderColor: t.line2 }}><Icon name="check" size={15} stroke={2.8} color={done ? '#0B0B0C' : t.faint} /></View>
                </Press>
              )}
            </Row>
          );
        })}
      </Card>
    </View>
  );
}
