import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore, flash } from '@/store/store';
import { useTheme } from '@/store/theme';
import { BankBadge, Btn, Field, Press, Row, Stepper, T, Toggle } from '../ui';
import { BANKS, BANK_IDS } from '@/core/banks';
import { fmt0, parseNum, pct, typeAmount, typeRate, daySuffix } from '@/core/format';
import { uid } from '@/core/engine';
import type { BankId, Card } from '@/core/types';
import { Sheet } from '../ui';

const MAIN_BANKS: BankId[] = ['garanti', 'akbank', 'yk', 'is', 'ziraat', 'vakif', 'halk', 'qnb', 'deniz', 'teb', 'enpara', 'hadi'];

export function CardSheet({ visible, onClose, edit }: { visible: boolean; onClose: () => void; edit?: Card }) {
  const t = useTheme();
  const upsertCard = useStore((s) => s.upsertCard); const delCard = useStore((s) => s.delCard);
  const [bank, setBank] = useState<BankId>('garanti');
  const [name, setName] = useState('');
  const [limit, setLimit] = useState('');
  const [stmt, setStmt] = useState('');
  const [used, setUsed] = useState('');
  const [cut, setCut] = useState(15);
  const [due, setDue] = useState(25);
  const [rate, setRate] = useState('4,25');
  const [revolve, setRevolve] = useState(false);
  const [arm, setArm] = useState(false);
  const [more, setMore] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setArm(false); setMore(false);
    if (edit) { setBank(edit.bank); setName(edit.name); setLimit(typeAmount(String(Math.round(edit.limit)))); setStmt(typeAmount(String(Math.round(edit.stmt)))); setUsed(typeAmount(String(Math.round(edit.used)))); setCut(edit.cut); setDue(edit.due); setRate(pct(edit.rate)); setRevolve(edit.revolve); }
    else { setBank('garanti'); setName(''); setLimit(''); setStmt(''); setUsed(''); setCut(15); setDue(25); setRate('4,25'); setRevolve(false); }
  }, [visible, edit]);

  const b = BANKS[bank];
  const save = () => {
    const lim = parseNum(limit);
    if (lim < 1000) { flash('Limiti gir (en az 1.000 ₺)'); return; }
    if (cut === due) { flash('Kesim ve son ödeme aynı gün olamaz'); return; }
    const r = parseNum(rate) / 100;
    if (r <= 0 || r > 0.1) { flash('Aylık faiz oranını gir (örn. 4,25)'); return; }
    const st = parseNum(stmt); const u = Math.max(parseNum(used), st);
    if (u > lim * 1.1) { flash('Kullanılan, limitten büyük görünüyor'); return; }
    const c: Card = { id: edit?.id || uid('c'), bank, name: name.trim() || b.short + ' kart', limit: lim, cut, due, last4: edit?.last4, rate: r, revolve: st > 0 && revolve, stmt: st, used: u, inst: edit?.inst || [0, 0, 0, 0, 0, 0], src: 'manual', stmtPeriod: useStore.getState().data.period };
    upsertCard(c); flash(edit ? '✓ Kart güncellendi' : '💳 ' + c.name + ' eklendi'); onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={edit ? '✏️ Kartı düzenle' : '⚡ Kart ekle'}>
      <LinearGradient colors={[b.c2, b.c, b.c]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 160, borderRadius: 24, padding: 18, justifyContent: 'space-between' }}>
        <Row gap={10}><View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}><T w="b" size={13} color="#fff">{b.mono}</T></View><T w="s" size={16} color="#fff">{name || b.name}</T></Row>
        <View>
          <T size={11} color="rgba(255,255,255,0.7)">Limit</T>
          <T w="s" size={30} color="#fff" num>{limit ? limit + ' ₺' : '— ₺'}</T>
          <T size={12} color="rgba(255,255,255,0.75)" num>✂️ Kesim: ayın {cut}{daySuffix(cut)} · 📅 son ödeme {due}{daySuffix(due)}</T>
        </View>
      </LinearGradient>
      <T w="s" size={13} color={t.sub} style={{ marginTop: 16, marginBottom: 8, marginLeft: 4 }}>Banka</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {(more ? BANK_IDS : MAIN_BANKS).map((id) => (
          <Press key={id} onPress={() => setBank(id)} style={{ width: '23%', height: 68, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: t.card2, borderWidth: 2, borderColor: bank === id ? t.text : 'transparent' }}>
            <BankBadge bank={id} size={30} radius={10} /><T w="s" size={10} numberOfLines={1}>{BANKS[id].short}</T>
          </Press>
        ))}
      </View>
      {!more && <Btn title="Diğer bankalar" kind="ghost" h={40} size={13} onPress={() => setMore(true)} />}
      <View style={{ gap: 10, marginTop: 10 }}>
        <Field label="Kart adı (isteğe bağlı)" value={name} onChange={setName} placeholder={b.short + ' kart'} keyboard="default" />
        <Row gap={10}><Field label="Limit (₺)" value={limit} onChange={(v) => setLimit(typeAmount(v))} placeholder="40.000" /><Field label="Son ekstre (₺)" value={stmt} onChange={(v) => setStmt(typeAmount(v))} placeholder="0" /></Row>
        <Row gap={10}><Stepper label="Kesim günü" value={cut} onMinus={() => setCut(cut <= 1 ? 28 : cut - 1)} onPlus={() => setCut(cut >= 28 ? 1 : cut + 1)} /><Stepper label="Son ödeme günü" value={due} onMinus={() => setDue(due <= 1 ? 28 : due - 1)} onPlus={() => setDue(due >= 28 ? 1 : due + 1)} /></Row>
        <Row gap={10}><Field label="Kullanılan limit (₺)" value={used} onChange={(v) => setUsed(typeAmount(v))} placeholder="0" /><Field label="Aylık akdi faiz" value={rate} onChange={(v) => setRate(typeRate(v))} suffix="%" keyboard="decimal-pad" /></Row>
        <Row style={{ padding: 14, borderRadius: 20, backgroundColor: t.card2 }}>
          <View style={{ flex: 1 }}><T w="s" size={14}>Ekstreyi tam ödeyemiyorum</T><T size={12} color={t.muted}>Borç devrediyorsa aç; faiz hesaplanır, plana girer.</T></View>
          <Toggle on={revolve} onChange={() => setRevolve(!revolve)} label="Borç devrediyor" />
        </Row>
        {parseNum(stmt) > 0 && revolve && <T size={12} color={t.neg} num style={{ marginLeft: 4 }}>Asgariyle kalırsan bu ay ≈ {fmt0(parseNum(stmt) * 0.8 * (parseNum(rate) / 100) * 1.3)} faiz + vergi işler.</T>}
      </View>
      <Btn title={edit ? 'Kaydet' : 'Kartı ekle'} onPress={save} style={{ marginTop: 16 }} />
      {edit && <Btn title={arm ? 'Silinsin mi? Tekrar dokun' : 'Bu kartı sil'} kind="ghost" h={48} onPress={() => { if (!arm) { setArm(true); return; } delCard(edit.id); flash('🗑️ Kart silindi'); onClose(); }} />}
    </Sheet>
  );
}
