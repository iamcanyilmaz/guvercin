import { useState } from 'react';
import { TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useStore, flash } from '@/store/store';
import type { CardX } from '@/store/derived';
import { F, useTheme } from '@/store/theme';
import { BankBadge, Btn, Card, Press, Row, T, Toggle } from './ui';
import { BANKS, cardTitle } from '@/core/banks';
import { MF, fmt0, parseNum, typeAmount } from '@/core/format';
import { parsePeriod } from '@/core/engine';
import { parseSms } from '@/lib/pdf/parse';

/** Cards whose statement for the open period should have been cut, but no amount was entered yet. */
export function cardsAwaitingStatement(cards: CardX[], period: string, today = new Date()): CardX[] {
  const { y, m } = parsePeriod(period);
  const periodPast = today.getFullYear() * 12 + today.getMonth() > y * 12 + m;
  return cards.filter((c) => c.src !== 'risk' && c.stmtPeriod !== period && (periodPast || today.getDate() >= c.cut));
}

/**
 * Monthly statement entry without PDFs: one number per card, or paste the bank's SMS.
 */
export function StatementPrompt({ cards }: { cards: CardX[] }) {
  const t = useTheme();
  const d = useStore((s) => s.data); const upsertCard = useStore((s) => s.upsertCard);
  const [open, setOpen] = useState<string | null>(null);
  const [val, setVal] = useState(''); const [rev, setRev] = useState(false); const [due, setDue] = useState<number | null>(null);
  const list = cardsAwaitingStatement(cards, d.period);
  if (!list.length) return null;
  const { m } = parsePeriod(d.period);
  const start = (c: CardX) => { setOpen(c.id); setVal(''); setRev(c.revolve); setDue(null); };
  const paste = async () => {
    try {
      const txt = await Clipboard.getStringAsync();
      const r = parseSms(txt || '');
      if (r.stmt == null) { flash('Panoda tutar bulunamadı · SMS’i kopyalayıp tekrar dene'); return; }
      setVal(typeAmount(String(Math.round(r.stmt))));
      if (r.due) setDue(r.due.d);
      flash('📋 ' + fmt0(r.stmt) + (r.due ? ' · son ödeme ' + r.due.d + ' ' + MF[r.due.m - 1] : '') + ' bulundu');
    } catch { flash('Panoya erişilemedi'); }
  };
  const save = (c: CardX) => {
    const v = parseNum(val);
    upsertCard({ ...c, stmt: v, used: Math.max(c.used, v), stmtPeriod: d.period, revolve: v > 0 && rev, due: due && due !== c.cut ? Math.min(28, due) : c.due });
    setOpen(null); flash('✓ ' + c.name + ' ekstresi kaydedildi' + (v > 0 && rev ? ' · plana eklendi' : ''));
  };
  return (
    <Card style={{ paddingBottom: 6 }}>
      <Row style={{ justifyContent: 'space-between' }}><T w="s" size={16}>🧾 Ekstreler kesildi</T><T w="s" size={12} color={t.sub}>{MF[m]}</T></Row>
      <T size={12} color={t.muted} style={{ marginTop: 2 }}>Tutarı yaz ya da bankanın SMS’ini kopyalayıp yapıştır.</T>
      {list.map((c, i) => (
        <View key={c.id} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderColor: t.line, marginTop: i ? 0 : 8 }}>
          <Press onPress={() => (open === c.id ? setOpen(null) : start(c))} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <BankBadge bank={c.bank} size={36} radius={12} />
            <View style={{ flex: 1 }}><T w="s" size={14}>{cardTitle(c)}</T><T size={11} color={t.muted}>Kesim {c.cut} {MF[m]} · son ödeme {c.dueDate}</T></View>
            <View style={{ height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: open === c.id ? t.card2 : t.ink, justifyContent: 'center' }}><T w="s" size={12} color={open === c.id ? t.text : t.inkFg}>{open === c.id ? 'Kapat' : 'Gir'}</T></View>
          </Press>
          {open === c.id && (
            <View style={{ gap: 8, marginTop: 10, marginLeft: 48 }}>
              <Row gap={8}>
                <View style={{ flex: 1, height: 44, paddingHorizontal: 12, borderRadius: 14, backgroundColor: t.card2, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <T size={11} color={t.sub}>Dönem borcu</T>
                  <TextInput value={val} onChangeText={(v) => setVal(typeAmount(v, 8))} keyboardType="number-pad" autoFocus accessibilityLabel="Dönem borcu" style={{ flex: 1, textAlign: 'right', fontFamily: F.s, fontSize: 15, color: t.text }} />
                  <T size={13} color={t.sub}>₺</T>
                </View>
                <Btn title="📋 SMS" kind="soft" h={44} size={13} onPress={paste} />
              </Row>
              {due != null && due !== c.due && <T size={11} color={t.muted}>SMS’teki son ödeme günü ({due}) kaydedilecek.</T>}
              <Row style={{ paddingHorizontal: 12, paddingVertical: 4, borderRadius: 14, backgroundColor: t.card2 }}>
                <T size={13} style={{ flex: 1 }}>Bu ay tamamını ödeyemeyeceğim</T>
                <Toggle on={rev} onChange={() => setRev(!rev)} label="Tamamını ödeyemeyeceğim" />
              </Row>
              <Btn title="Kaydet" kind="ink" h={44} size={14} onPress={() => save(c)} />
            </View>
          )}
        </View>
      ))}
    </Card>
  );
}
