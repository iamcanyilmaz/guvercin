import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore, flash } from '@/store/store';
import type { CardX } from '@/store/derived';
import { useTheme } from '@/store/theme';
import { Btn, EmoBadge, Press, Row, Seg, Sheet, T } from '../ui';
import { Icon } from '../Icon';
import { CATS, EXP_CATS, INC_CATS, BANKS } from '@/core/banks';
import { fmt, signed } from '@/core/format';
import type { Tx } from '@/core/types';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'del'];

export function TxSheet({ visible, onClose, edit, cards }: { visible: boolean; onClose: () => void; edit?: Tx; cards: CardX[] }) {
  const t = useTheme();
  const addTx = useStore((s) => s.addTx); const editTx = useStore((s) => s.editTx); const delTx = useStore((s) => s.delTx);
  const [type, setType] = useState<'exp' | 'inc'>('exp');
  const [amt, setAmt] = useState('');
  const [cat, setCat] = useState('market');
  const [src, setSrc] = useState('cash');
  const [n, setN] = useState(1);

  useEffect(() => {
    if (!visible) return;
    if (edit) {
      const inc = edit.amt > 0;
      setType(inc ? 'inc' : 'exp'); setCat(edit.cat); setSrc(inc ? 'cash' : edit.src); setN(edit.n || 1);
      setAmt((Math.round(Math.abs(edit.amt) * 100) / 100).toString().replace('.', ','));
    } else { setType('exp'); setAmt(''); setCat('market'); setSrc(cards[0]?.id || 'cash'); setN(1); }
  }, [visible, edit]); // eslint-disable-line react-hooks/exhaustive-deps

  const key = (k: string) => {
    let a = amt;
    if (k === 'del') a = a.slice(0, -1);
    else if (k === ',') { if (a.indexOf(',') < 0) a = (a || '0') + ','; }
    else {
      if (a.indexOf(',') >= 0 && a.split(',')[1].length >= 2) return;
      if (a.replace(',', '').length >= 8) return;
      if (a === '0') a = '';
      a += k;
    }
    setAmt(a);
  };
  const parts = amt.split(',');
  const intPart = (parts[0] || '0').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const num = parseFloat((amt || '0').replace(',', '.')) || 0;
  const inc = type === 'inc';
  const showInst = !inc && src !== 'cash';

  const save = () => {
    if (!num) { flash('Önce bir tutar gir'); return; }
    const s = inc ? 'cash' : src;
    const body = { name: edit && edit.cat === cat ? edit.name : CATS[cat], cat, src: s, amt: inc ? num : -num, n: !inc && s !== 'cash' ? n : 1 };
    if (edit) { editTx(edit.id, body); flash('✓ İşlem güncellendi · ' + signed(body.amt)); }
    else { addTx({ ...body, date: new Date().toISOString() }); flash((inc ? 'Gelir' : 'Gider') + ' eklendi · ' + signed(body.amt)); }
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={edit ? 'İşlemi Düzenle' : 'Yeni İşlem'}>
      <Seg opts={[['exp', 'Gider'], ['inc', 'Gelir']]} value={type} onChange={(v) => { setType(v); setCat(v === 'inc' ? 'maas' : 'market'); }} h={40} size={14} />
      <T style={{ textAlign: 'center', marginTop: 14 }} num accessibilityLiveRegion="polite">
        <T w="s" size={54} color={inc && amt ? t.pos : t.text} num>{amt ? intPart : '0'}</T>
        <T w="m" size={30} color={t.faint} num>{(amt.indexOf(',') >= 0 ? ',' + parts[1] : '') + ' ₺'}</T>
      </T>
      <T size={13} color={t.muted} num style={{ textAlign: 'center', height: 18 }}>{showInst && n > 1 && num > 0 ? n + ' × ' + fmt(num / n) : ''}</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginTop: 12 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        {[50, 100, 250, 500, 1000].map((v) => <Press key={v} onPress={() => setAmt(String(v))} style={{ height: 36, paddingHorizontal: 16, borderRadius: 18, borderWidth: 1, borderColor: t.line2, justifyContent: 'center' }}><T w="m" size={14} num>{v.toLocaleString('tr-TR')} ₺</T></Press>)}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginTop: 12 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        {(inc ? INC_CATS : EXP_CATS).map((k) => {
          const on = cat === k;
          return <Press key={k} haptic onPress={() => setCat(k)} style={{ height: 46, paddingLeft: 5, paddingRight: 16, borderRadius: 23, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: on ? t.ink : 'transparent', borderWidth: 1, borderColor: on ? t.ink : t.line2 }}><EmoBadge k={k} size={36} radius={18} /><T w="s" size={14} color={on ? t.inkFg : t.text}>{CATS[k]}</T></Press>;
        })}
      </ScrollView>
      {!inc && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginTop: 8 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
          {cards.map((c) => ({ id: c.id, label: c.name, colors: [BANKS[c.bank].c2, BANKS[c.bank].c] as [string, string] })).concat([{ id: 'cash', label: '💵 Nakit', colors: ['transparent', 'transparent'] }]).map((s) => {
            const on = src === s.id;
            return (
              <Press key={s.id} onPress={() => { setSrc(s.id); if (s.id === 'cash') setN(1); }} style={{ height: 40, paddingLeft: 9, paddingRight: 14, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: on ? t.ink : 'transparent', borderWidth: 1, borderColor: on ? t.ink : t.line2 }}>
                {s.id !== 'cash' && <LinearGradient colors={s.colors} style={{ width: 24, height: 16, borderRadius: 4 }} />}
                <T w="s" size={13} color={on ? t.inkFg : t.text}>{s.label}</T>
              </Press>
            );
          })}
        </ScrollView>
      )}
      {showInst && <View style={{ marginTop: 10 }}><Seg opts={[[1, 'Peşin'], [3, '3 taksit'], [6, '6 taksit'], [9, '9 taksit']]} value={n} onChange={setN} h={36} /></View>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
        {KEYS.map((k) => (
          <Press key={k} label={k === 'del' ? 'Sil' : k === ',' ? 'Virgül' : k} onPress={() => key(k)} style={{ width: '31.6%', height: 48, borderRadius: 24, backgroundColor: t.key, alignItems: 'center', justifyContent: 'center' }}>
            {k === 'del' ? <Icon name="del" size={22} color={t.text} stroke={1.7} /> : <T w="m" size={22} num>{k}</T>}
          </Press>
        ))}
      </View>
      <Btn title={edit ? 'Değişikliği kaydet' : inc ? 'Geliri ekle' : 'Gideri ekle'} onPress={save} style={{ marginTop: 14 }} />
      {edit && <Btn title="🗑️ İşlemi sil" kind="ghost" h={48} style={{ marginTop: 6 }} onPress={() => { delTx(edit.id); flash('🗑️ İşlem silindi · bakiye düzeltildi'); onClose(); }} />}
      <Row style={{ height: 1 }}>{null}</Row>
    </Sheet>
  );
}
