import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore, flash } from '@/store/store';
import { useTheme } from '@/store/theme';
import { BankBadge, Btn, Field, Press, Row, Seg, Sheet, Stepper, T } from '../ui';
import { BANKS } from '@/core/banks';
import { fmt0, parseNum, pct, typeAmount, typeRate } from '@/core/format';
import { pvLoan, uid } from '@/core/engine';
import { impliedRate } from '@/core/risk';
import type { BankId, Kmh, Loan } from '@/core/types';

export type DebtKind = 'kredi' | 'avans' | 'kmh';
const BANK_LIST: BankId[] = ['garanti', 'akbank', 'yk', 'is', 'ziraat', 'vakif', 'halk', 'qnb', 'deniz', 'teb', 'enpara', 'odea'];

export function DebtSheet({ visible, onClose, kind: kind0, loan, kmh }: { visible: boolean; onClose: () => void; kind?: DebtKind; loan?: Loan; kmh?: Kmh }) {
  const t = useTheme();
  const cards = useStore((s) => s.data.cards); const plan = useStore((s) => s.data.plan);
  const upsertLoan = useStore((s) => s.upsertLoan); const upsertKmh = useStore((s) => s.upsertKmh); const delDebt = useStore((s) => s.delDebt);
  const [kind, setKind] = useState<DebtKind>('kredi');
  const [bank, setBank] = useState<BankId>('garanti');
  const [card, setCard] = useState('');
  const [pay, setPay] = useState(''); const [left, setLeft] = useState(12); const [total, setTotal] = useState(12); const [day, setDay] = useState(15);
  const [rate, setRate] = useState('3,5'); const [limit, setLimit] = useState(''); const [bal, setBal] = useState('');
  const [arm, setArm] = useState(false);
  const [auto, setAuto] = useState(false);
  const editing = !!(loan || kmh);
  const principal = loan?.principal;

  useEffect(() => {
    if (!visible) return;
    setArm(false);
    if (loan) { setKind(loan.type); setBank(loan.bank); setCard(loan.card || cards[0]?.id || ''); setPay(loan.src === 'risk' ? '' : typeAmount(String(Math.round(loan.pay)))); setLeft(loan.left); setTotal(loan.total); setDay(loan.day); setRate(pct(loan.rate)); setAuto(!!loan.principal && loan.src === 'risk'); }
    else if (kmh) { setKind('kmh'); setBank(kmh.bank); setLimit(typeAmount(String(Math.round(kmh.limit)))); setBal(typeAmount(String(Math.round(kmh.bal)))); setRate(pct(kmh.rate)); }
    else { setAuto(false); setKind(kind0 || 'kredi'); setBank('garanti'); setCard(cards[0]?.id || ''); setPay(''); setLeft(12); setTotal(12); setDay(15); setRate(kind0 === 'kredi' || !kind0 ? '3,5' : '4,25'); setLimit(''); setBal(''); }
  }, [visible, loan, kmh, kind0]); // eslint-disable-line react-hooks/exhaustive-deps

  const p = parseNum(pay);
  const implied = auto && principal ? impliedRate(principal, p, left) : null;
  const r = implied != null ? implied : parseNum(rate) / 100; const lim = parseNum(limit); const b = parseNum(bal);
  let prev: [string, string][] = [];
  if (kind === 'kmh') { if (b > 0 && r > 0) prev = [['Aylık faiz (≈)', fmt0(b * r)], ['Günlük maliyet', fmt0((b * r) / 30)], ['Yıllık (vergiler hariç)', fmt0(b * (Math.pow(1 + r, 12) - 1))]]; }
  else if (p > 0 && r > 0 && left > 0) { const pv = pvLoan({ pay: p, rate: r, left }); prev = [['Kalan anapara (≈)', fmt0(pv)], ['Toplam ödenecek', fmt0(p * left)], ['İçindeki faiz', fmt0(p * left - pv)]]; }

  const save = () => {
    if (auto && principal && p < 100) { flash('Aylık taksit tutarını gir · banka uygulamasındaki ödeme planında yazar'); return; }
    if (!(auto && implied != null) && (r <= 0 || r > 0.1)) { flash('Aylık faiz oranını gir (örn. 3,5)'); return; }
    if (auto && implied != null && implied > 0.1) { flash('Taksit × kalan sayısı anaparaya göre çok yüksek · değerleri kontrol et'); return; }
    if (kind === 'kmh') {
      if (lim < 500) { flash('Ek hesap limitini gir'); return; }
      if (b > lim) { flash('Kullanılan, limitten büyük olamaz'); return; }
      upsertKmh({ id: kmh?.id || uid('k'), bank, name: BANKS[bank].short + ' Ek Hesap', limit: lim, bal: b, rate: r, src: 'manual' });
    } else {
      if (p < 100) { flash('Aylık taksit tutarını gir'); return; }
      if (left > total) { flash('Kalan taksit, toplamdan büyük olamaz'); return; }
      const c = cards.find((x) => x.id === card);
      if (kind === 'avans' && !c) { flash('Önce nakit avansın olduğu kartı ekle'); return; }
      const name = kind === 'avans' ? c!.name + ' nakit avans' : loan && loan.type === 'kredi' && loan.bank === bank ? loan.name : BANKS[bank].short + ' ihtiyaç kredisi';
      upsertLoan({ ...(loan || {}), id: loan?.id || uid('l'), type: kind, bank: kind === 'avans' ? c!.bank : bank, card: kind === 'avans' ? c!.id : undefined, name, pay: p, left, total: Math.max(total, left), rate: r, day: kind === 'avans' ? c!.due : day, src: 'manual' });
    }
    flash((editing ? '✓ Borç güncellendi' : '🧾 Borç eklendi') + (plan ? ' · plan yeniden hesaplandı' : '')); onClose();
  };
  const titles = { kredi: 'Kredi', avans: 'Nakit avans', kmh: 'Artı hesap' };

  return (
    <Sheet visible={visible} onClose={onClose} title={(editing ? '✏️ ' : '🧾 ') + titles[kind] + (editing ? ' düzenle' : ' ekle')}>
      {!editing && <Seg opts={[['kredi', '🧾 Kredi'], ['avans', '🏧 Nakit avans'], ['kmh', '➕ Artı hesap']]} value={kind} onChange={setKind} h={40} size={12} />}
      <T size={12} color={t.muted} style={{ marginTop: 10, marginHorizontal: 4, lineHeight: 17 }}>{kind === 'avans' ? 'Taksitli nakit avans kartın ekstresine yansır; asgari ödemeden ayrı, her ay tam ödenmelidir.' : kind === 'kmh' ? 'Artı/ek hesap (KMH) faizi günlük işler ve ay sonunda hesaptan çekilir.' : (principal ? 'Rapordan gelen tahmini onayla: banka uygulamasındaki ödeme planından aylık taksiti ve kalan taksit sayısını gir.' : 'Banka uygulamasındaki ödeme planından taksit ve kalan sayısını gir.')}</T>
      {kind === 'avans' ? (
        <>
          <T w="s" size={13} color={t.sub} style={{ marginTop: 14, marginBottom: 8, marginLeft: 4 }}>Hangi kartta?</T>
          {cards.length === 0 && <T size={13} color={t.neg}>Önce kartını ekle.</T>}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
            {cards.map((c) => { const on = card === c.id; return (
              <Press key={c.id} onPress={() => setCard(c.id)} style={{ height: 40, paddingLeft: 9, paddingRight: 14, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: on ? t.ink : 'transparent', borderWidth: 1, borderColor: on ? t.ink : t.line2 }}>
                <LinearGradient colors={[BANKS[c.bank].c2, BANKS[c.bank].c]} style={{ width: 24, height: 16, borderRadius: 4 }} /><T w="s" size={13} color={on ? t.inkFg : t.text}>{c.name}</T>
              </Press>); })}
          </ScrollView>
        </>
      ) : (
        <>
          <T w="s" size={13} color={t.sub} style={{ marginTop: 14, marginBottom: 8, marginLeft: 4 }}>Banka</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {BANK_LIST.map((id) => (
              <Press key={id} onPress={() => setBank(id)} style={{ width: '23%', height: 64, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: t.card2, borderWidth: 2, borderColor: bank === id ? t.text : 'transparent' }}>
                <BankBadge bank={id} size={28} radius={9} /><T w="s" size={10} numberOfLines={1}>{BANKS[id].short}</T>
              </Press>
            ))}
          </View>
        </>
      )}
      <View style={{ gap: 10, marginTop: 14 }}>
        {kind === 'kmh' ? (
          <Row gap={10}><Field label="Limit (₺)" value={limit} onChange={(v) => setLimit(typeAmount(v))} placeholder="10.000" /><Field label="Kullanılan (₺)" value={bal} onChange={(v) => setBal(typeAmount(v))} placeholder="0" /></Row>
        ) : (
          <>
            <Row gap={10}><Field label="Aylık taksit (₺)" value={pay} onChange={(v) => setPay(typeAmount(v))} placeholder={loan?.src === 'risk' ? '≈ ' + typeAmount(String(Math.round(loan.pay))) : '4.180'} /><Stepper label="Kalan taksit" value={left} onMinus={() => setLeft(Math.max(1, left - 1))} onPlus={() => { const v = Math.min(120, left + 1); setLeft(v); if (v > total) setTotal(v); }} /></Row>
            <Row gap={10}><Stepper label="Toplam vade" value={total} onMinus={() => { const v = Math.max(1, total - 1); setTotal(v); setLeft(Math.min(left, v)); }} onPlus={() => setTotal(Math.min(120, total + 1))} />{kind === 'kredi' ? <Stepper label="Ödeme günü" value={day} onMinus={() => setDay(day <= 1 ? 28 : day - 1)} onPlus={() => setDay(day >= 28 ? 1 : day + 1)} /> : <View style={{ flex: 1 }} />}</Row>
          </>
        )}
        {principal && kind !== 'kmh' ? (
          <View style={{ padding: 14, borderRadius: 20, backgroundColor: t.card2, gap: 6 }}>
            <Row style={{ justifyContent: 'space-between' }}><T size={13} color={t.sub}>Kalan anapara (Risk raporu)</T><T w="s" size={13} num>{fmt0(principal)}</T></Row>
            {auto ? (
              <>
                <Row style={{ justifyContent: 'space-between' }}><T size={13} color={t.sub}>Gerçek aylık faiz</T><T w="s" size={15} num color={implied != null && implied > 0.045 ? t.neg : t.text}>{p > 0 && implied != null ? '%' + pct(implied) : '—'}</T></Row>
                <T size={11} color={t.muted}>Taksitten ve kalan anaparadan hesaplanır; sözleşmedeki oranı bilmen gerekmez.</T>
                <Btn title="Oranı kendim gireceğim" kind="ghost" h={32} size={12} onPress={() => setAuto(false)} />
              </>
            ) : <Row gap={10}><Field label="Aylık faiz" value={rate} onChange={(v) => setRate(typeRate(v))} suffix="%" keyboard="decimal-pad" /><Btn title="Hesapla" kind="soft" h={44} size={12} onPress={() => setAuto(true)} /></Row>}
          </View>
        ) : <Row gap={10}><Field label="Aylık faiz" value={rate} onChange={(v) => setRate(typeRate(v))} suffix="%" keyboard="decimal-pad" /><View style={{ flex: 1 }} /></Row>}
        {prev.length > 0 && (
          <View style={{ paddingHorizontal: 16, paddingVertical: 4, borderRadius: 20, backgroundColor: t.card2 }}>
            {prev.map(([l, v]) => <Row key={l} style={{ justifyContent: 'space-between', paddingVertical: 10 }}><T size={13} color={t.sub}>{l}</T><T w="s" size={13} num>{v}</T></Row>)}
          </View>
        )}
      </View>
      <Btn title={editing ? 'Kaydet' : 'Ekle'} onPress={save} style={{ marginTop: 16 }} />
      {editing && <Btn title={arm ? 'Silinsin mi? Tekrar dokun' : 'Bu borcu sil'} kind="ghost" h={48} onPress={() => { if (!arm) { setArm(true); return; } delDebt((loan || kmh)!.id); flash('🗑️ Borç silindi'); onClose(); }} />}
    </Sheet>
  );
}
