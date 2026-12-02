import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useStore, flash } from '@/store/store';
import { FREE_CARDS, type Derived } from '@/store/derived';
import { LIME, useTheme, F } from '@/store/theme';
import { BankBadge, Bar, Btn, Card, EmoBadge, Money, Press, Row, SectionTitle, T } from '../ui';
import { Icon } from '../Icon';
import { BANKS } from '@/core/banks';
import { fmt0, MF, MS, short, typeAmount, parseNum } from '@/core/format';
import { pvLoan } from '@/core/engine';
import type { BankId, Card as CardT, Kmh, Loan } from '@/core/types';
import { CardSheet } from '../sheets/CardSheet';
import { DebtSheet, type DebtKind } from '../sheets/DebtSheet';

const THRESHOLD = 24000;

export function CardsTab({ X }: { X: Derived }) {
  const t = useTheme(); const router = useRouter();
  const d = useStore((s) => s.data); const pro = useStore((s) => s.settings.pro); const patch = useStore((s) => s.patch);
  const [cardSheet, setCardSheet] = useState<{ open: boolean; edit?: CardT }>({ open: false });
  const [debtSheet, setDebtSheet] = useState<{ open: boolean; kind?: DebtKind; loan?: Loan; kmh?: Kmh }>({ open: false });
  const [bankOpen, setBankOpen] = useState<string | null>(null);
  const [cashEdit, setCashEdit] = useState<{ k: 'cash' | 'savings'; v: string } | null>(null);
  const [month, setMonth] = useState(0);
  const net = X.assets - X.debtAll;

  const addCard = () => { if (!pro && d.cards.length >= FREE_CARDS) { router.push('/paywall'); flash('Ücretsiz planda ' + FREE_CARDS + ' kart · fazlası Pro'); return; } setCardSheet({ open: true }); };

  // banks
  const bankIds: BankId[] = [];
  [...d.cards, ...d.loans, ...d.kmh].forEach((x) => { if (!bankIds.includes(x.bank)) bankIds.push(x.bank); });

  // installment wall: cards' installments + loans
  const WALL = d.cards.map((c) => ({ name: c.name, bank: c.bank, v: (i: number) => c.inst[i] || 0 })).concat(d.loans.map((l) => ({ name: l.name, bank: l.bank, v: (i: number) => (i < l.left ? l.pay : 0) })));
  const totals = [0, 1, 2, 3, 4, 5].map((i) => WALL.reduce((s, w) => s + w.v(i), 0));
  const scale = Math.max(...totals, THRESHOLD) * 1.1;
  const base = new Date(); const selV = totals[month];

  return (
    <View style={{ gap: 12 }}>
      <Card style={{ borderRadius: 30, padding: 20 }}>
        <T size={13} color={t.sub}>Net Durum</T>
        <Money n={net} size={40} color={net < 0 ? t.neg : t.pos} />
        <View style={{ flexDirection: 'row', gap: 3, height: 10, marginTop: 14 }}>
          <View style={{ flex: Math.max(0.02, X.assets), borderRadius: 5, backgroundColor: '#22A55A' }} />
          <View style={{ flex: Math.max(0.02, X.debtAll), borderRadius: 5, backgroundColor: '#E5484D' }} />
        </View>
        <Row gap={10} style={{ marginTop: 14 }}>
          {([['cash', 'Nakit', d.cash, 'nakit'], ['savings', 'Birikim', d.savings, 'birikim']] as const).map(([k, l, v, e]) => (
            <Press key={k} onPress={() => setCashEdit({ k, v: typeAmount(String(Math.round(v))) })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 18, backgroundColor: t.card2 }}>
              <EmoBadge k={e} size={36} radius={12} />
              <View style={{ flex: 1 }}><T size={11} color={t.sub}>{l} · düzenle</T><T w="s" size={14} num color={t.pos}>+{fmt0(v)}</T></View>
            </Press>
          ))}
        </Row>
        {cashEdit && (
          <Row gap={8} style={{ marginTop: 10 }}>
            <View style={{ flex: 1, height: 44, paddingHorizontal: 12, borderRadius: 14, backgroundColor: t.card2, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <T size={11} color={t.sub}>{cashEdit.k === 'cash' ? 'Kullanılabilir nakit' : 'Birikim'}</T>
              <TextInput autoFocus value={cashEdit.v} onChangeText={(v) => setCashEdit({ ...cashEdit, v: typeAmount(v, 9) })} keyboardType="number-pad" accessibilityLabel="Tutar" style={{ flex: 1, textAlign: 'right', fontFamily: F.s, fontSize: 15, color: t.text }} />
              <T size={13} color={t.sub}>₺</T>
            </View>
            <Btn title="Kaydet" kind="ink" h={44} size={14} onPress={() => { patch({ [cashEdit.k]: parseNum(cashEdit.v) }); setCashEdit(null); flash('✓ Kaydedildi'); }} />
          </Row>
        )}
        <Row style={{ justifyContent: 'space-between', marginTop: 12 }}><T size={12} color={t.muted} num>Varlık +{fmt0(X.assets)}</T><T size={12} color={t.muted} num>Borç −{fmt0(X.debtAll)}</T></Row>
      </Card>

      {X.estCards.length > 0 && (
        <Press onPress={() => router.push('/import')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingRight: 14, borderRadius: 24, backgroundColor: t.pRed }}>
          <EmoBadge k="harita" size={40} />
          <View style={{ flex: 1 }}><T w="s" size={14} color={t.pRedInk}>{X.estCards.length} kartın kesim günü tahmini</T><T size={12} color={t.pRedInk} style={{ opacity: 0.75 }}>{X.estCards.map((c) => c.name).join(', ')} · ekstre ekle ya da 2 soruyu yanıtla</T></View>
          <View style={{ height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: '#fff', justifyContent: 'center' }}><T w="s" size={12} color="#0B0B0C">Tamamla</T></View>
        </Press>
      )}

      <SectionTitle right={<Press haptic onPress={addCard} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: t.ink, flexDirection: 'row', alignItems: 'center', gap: 6 }}><T w="s" size={13} color={t.inkFg}>+ Kart ekle</T>{!pro && d.cards.length >= FREE_CARDS && <View style={{ height: 16, paddingHorizontal: 5, borderRadius: 8, backgroundColor: LIME, justifyContent: 'center' }}><T w="b" size={9} color="#0B0B0C">PRO</T></View>}</Press>}>💳 Kartlarım</SectionTitle>
      {d.cards.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 10 }}><T size={14} color={t.sub}>Henüz kart yok</T><Btn title="📄 PDF ile otomatik kur" kind="ink" h={44} size={14} onPress={() => router.push('/import')} /></Card>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }} snapToInterval={302} decelerationRate="fast">
          {X.cards.map((c) => {
            const b = BANKS[c.bank]; const avail = c.limit - c.used; const ratio = Math.max(0, avail / c.limit); const urgent = c.dueIn <= 3; const locked = X.lockedIds.includes(c.id);
            return (
              <Press key={c.id} onPress={() => (locked ? router.push('/paywall') : setCardSheet({ open: true, edit: c }))} style={{ width: 290, height: 180, borderRadius: 24, overflow: 'hidden' }}>
                <LinearGradient colors={[b.c2, b.c, b.c]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, padding: 16, paddingHorizontal: 18, justifyContent: 'space-between' }}>
                  <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Row gap={9}><View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}><T w="b" size={12} color="#fff">{b.mono}</T></View><View><T size={11} color="rgba(255,255,255,0.7)">{b.name}</T><T w="s" size={18} color="#fff">{c.name}</T></View></Row>
                    <View style={{ height: 26, paddingHorizontal: 10, borderRadius: 13, justifyContent: 'center', backgroundColor: urgent ? '#fff' : 'rgba(255,255,255,0.18)' }}><T w="s" size={11} color={urgent ? b.c : '#fff'} num>{(urgent ? '⏳ ' : '') + c.dueIn + ' gün'}</T></View>
                  </Row>
                  <View>
                    <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}><T size={12} color="rgba(255,255,255,0.7)" num>{c.last4 ? '•••• ' + c.last4 : c.revolve ? '🔥 Faiz işliyor' : 'Kullanılabilir'}</T><T w="s" size={16} color="#fff" num>{fmt0(avail)}</T></Row>
                    <View style={{ marginTop: 8 }}><Bar w={Math.max(2, ratio * 100)} color={ratio < 0.2 ? '#FFD34D' : '#fff'} track="rgba(255,255,255,0.2)" h={5} /></View>
                    <Row style={{ justifyContent: 'space-between', marginTop: 7 }}><T size={11} color="rgba(255,255,255,0.72)" num>✂️ {c.src === 'risk' ? 'Kesim ~' + c.cut + ' · tahmini' : 'Kesim ' + c.cut}</T><T size={11} color="rgba(255,255,255,0.72)" num>📅 {c.dueDate}</T></Row>
                  </View>
                </LinearGradient>
                {locked && (
                  <BlurView intensity={30} tint="dark" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: 'rgba(11,11,12,0.45)' }}>
                    <T size={26}>🔒</T>
                    <View style={{ height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: LIME, justifyContent: 'center' }}><T w="s" size={13} color="#0B0B0C">👑 Pro ile takip et</T></View>
                  </BlurView>
                )}
              </Press>
            );
          })}
        </ScrollView>
      )}
      {X.lockedIds.length > 0 && <T size={12} color={t.muted} style={{ paddingHorizontal: 4 }}>Ücretsiz planda {FREE_CARDS} kart takip edilir · {X.lockedIds.length} kart kilitli</T>}

      <SectionTitle right={<Btn title="+ Borç ekle" kind="ink" h={36} size={13} onPress={() => setDebtSheet({ open: true, kind: 'kredi' })} />}>🧾 Krediler &amp; borçlar</SectionTitle>
      <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
        {!d.loans.length && !d.kmh.length && <T size={14} color={t.sub} style={{ textAlign: 'center', paddingVertical: 18 }}>🌱 Kredi, nakit avans veya ek hesap borcun yok</T>}
        {d.loans.map((l, i) => (
          <DebtRow key={l.id} first={i === 0} bank={l.bank} name={l.name} est={l.src === 'risk'} estTxt="~ Onayla"
            sub={(l.type === 'avans' ? '🏧 Nakit avans · ' : '🧾 ') + (l.total - l.left) + '/' + l.total + ' ödendi · ' + fmt0(l.pay) + '/ay'} amt={'−' + fmt0(l.pay * l.left)}
            onPress={() => setDebtSheet({ open: true, loan: l })} />
        ))}
        {d.kmh.map((k, i) => (
          <DebtRow key={k.id} first={!d.loans.length && i === 0} bank={k.bank} name={k.name} est={k.src === 'risk'} estTxt="~ Faiz oranı"
            sub={'➕ Artı hesap · ' + (k.bal > 0.5 ? 'günde ≈ ' + fmt0((k.bal * k.rate) / 30) + ' faiz' : 'kullanılmıyor') + ' · limit ' + short(k.limit)} amt={k.bal > 0.5 ? '−' + fmt0(k.bal) : '0 ₺'}
            onPress={() => setDebtSheet({ open: true, kmh: k })} />
        ))}
      </Card>
      {d.loans.length > 0 && (
        <View style={{ padding: 16, borderRadius: 24, backgroundColor: t.pRed }}>
          <T w="s" size={15} color={t.pRedInk}>⚠️ Gizli faiz</T>
          <Row style={{ justifyContent: 'space-between', marginTop: 10 }}><T size={13} color={t.pRedInk}>Kalan anapara (e-Devlet’te görünen)</T><T w="s" size={13} num color={t.pRedInk}>{fmt0(X.loanPrincipal)}</T></Row>
          <Row style={{ justifyContent: 'space-between', marginTop: 6 }}><T size={13} color={t.pRedInk}>Taksit × kalan vade</T><T w="s" size={13} num color={t.pRedInk}>{fmt0(X.loanRemain)}</T></Row>
          <View style={{ marginTop: 12, height: 40, borderRadius: 20, backgroundColor: '#E5484D', alignItems: 'center', justifyContent: 'center' }}><T w="s" size={15} color="#fff" num>+{fmt0(X.loanRemain - X.loanPrincipal)} faiz daha ödeyeceksin</T></View>
        </View>
      )}

      {bankIds.length > 0 && <SectionTitle>🏦 Bankalarım</SectionTitle>}
      {bankIds.map((id) => {
        const rows: { e: string; l: string; v: string; neg: boolean; sub: string; w?: number }[] = [];
        let nv = 0;
        d.cards.filter((c) => c.bank === id).forEach((c) => { const r = c.used / c.limit; rows.push({ e: 'kart', l: c.name + ' kart', v: '−' + fmt0(c.used), neg: true, w: r * 100, sub: 'Limit ' + fmt0(c.limit) + ' · %' + Math.round(r * 100) + ' dolu' + (c.revolve ? ' · faiz işliyor' : '') }); nv -= c.used; });
        d.loans.filter((l) => l.bank === id).forEach((l) => { rows.push({ e: l.type === 'avans' ? 'atm' : 'kredi', l: l.name, v: '−' + fmt0(l.pay * l.left), neg: true, w: ((l.total - l.left) / l.total) * 100, sub: (l.total - l.left) + '/' + l.total + ' taksit · ' + fmt0(l.pay) + '/ay' }); nv -= l.pay * l.left; });
        d.kmh.filter((k) => k.bank === id).forEach((k) => { rows.push({ e: 'arti', l: 'Ek hesap (KMH)', v: k.bal > 0.5 ? '−' + fmt0(k.bal) : '0 ₺', neg: k.bal > 0.5, w: k.limit ? (k.bal / k.limit) * 100 : 0, sub: 'Limit ' + fmt0(k.limit) }); nv -= k.bal; });
        const open = bankOpen === id;
        return (
          <Card key={id} pad={0} style={{ overflow: 'hidden' }}>
            <Press onPress={() => setBankOpen(open ? null : id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
              <BankBadge bank={id} size={44} radius={14} />
              <View style={{ flex: 1 }}><T w="s">{BANKS[id].name}</T><T size={12} color={t.muted}>{rows.length} ürün</T></View>
              <T w="s" num color={nv < 0 ? t.neg : t.pos}>{(nv < 0 ? '−' : '+') + fmt0(nv)}</T>
              <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><Icon name="down" color={t.muted} size={18} /></View>
            </Press>
            {open && (
              <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
                {rows.map((r) => (
                  <Row key={r.l} style={{ paddingVertical: 11, borderTopWidth: 1, borderColor: t.line, alignItems: 'flex-start' }}>
                    <EmoBadge k={r.e} size={36} radius={12} />
                    <View style={{ flex: 1, gap: 5 }}>
                      <Row style={{ justifyContent: 'space-between' }}><T w="m" size={14}>{r.l}</T><T w="s" size={14} num color={r.neg ? t.neg : t.text}>{r.v}</T></Row>
                      {r.w != null && <Bar w={r.w} h={5} color={r.w > 80 ? '#E5484D' : t.text} />}
                      <T size={11} color={t.muted} num>{r.sub}</T>
                    </View>
                  </Row>
                ))}
              </View>
            )}
          </Card>
        );
      })}

      {WALL.length > 0 && (
        <Card style={{ borderRadius: 28, padding: 20, overflow: 'hidden' }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View><T w="s" size={18}>🧱 Taksit Duvarı</T><T size={13} color={t.sub}>6 ay · eşik {fmt0(THRESHOLD)}</T></View>
            <Money n={totals.reduce((a, b) => a + b, 0)} size={20} />
          </Row>
          <View style={{ height: 178, marginTop: 18, flexDirection: 'row', gap: 10 }}>
            <View pointerEvents="none" style={{ position: 'absolute', left: -4, right: -4, bottom: 24 + Math.round((THRESHOLD / scale) * 122), borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: t.negLine, zIndex: 1 }} />
            {totals.map((v, i) => {
              const mi = (base.getMonth() + i) % 12; const over = v > THRESHOLD; const sel = i === month;
              return (
                <Press key={i} label={MF[mi] + ' taksit yükü ' + fmt0(v)} onPress={() => setMonth(i)} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
                  <T w={sel ? 's' : 'm'} size={11} num color={sel ? (over ? t.neg : t.text) : t.muted}>{short(v)}</T>
                  <View style={{ width: '100%', height: 122, borderRadius: 14, backgroundColor: t.track, overflow: 'hidden', justifyContent: 'flex-end' }}>
                    <View style={{ height: Math.max(6, Math.round((v / scale) * 122)), borderRadius: 14, backgroundColor: sel ? (over ? t.barOnOver : t.barOn) : over ? t.barOver : t.barIdle }} />
                  </View>
                  <T w={sel ? 's' : 'm'} size={12} color={sel ? t.text : t.muted}>{MS[mi]}</T>
                </Press>
              );
            })}
          </View>
          <View style={{ marginTop: 16, padding: 16, borderRadius: 20, backgroundColor: t.card2 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <View><T size={13} color={t.sub}>{MF[(base.getMonth() + month) % 12]} {base.getFullYear() + Math.floor((base.getMonth() + month) / 12)}</T><Money n={selV} size={22} /></View>
              <View style={{ height: 28, paddingHorizontal: 11, borderRadius: 14, justifyContent: 'center', backgroundColor: selV > THRESHOLD ? t.pRed : t.pGreen }}><T w="s" size={12} color={selV > THRESHOLD ? t.pRedFg : t.pGreenFg}>{selV > THRESHOLD ? '🚨 Eşik aşıldı' : '✅ Rahat'}</T></View>
            </Row>
            {WALL.map((w) => ({ w, v: w.v(month) })).filter((x) => x.v > 0).map(({ w, v }) => (
              <Row key={w.name} gap={10} style={{ marginTop: 12 }}>
                <BankBadge bank={w.bank} size={28} radius={9} />
                <View style={{ flex: 1, gap: 6 }}><Row style={{ justifyContent: 'space-between' }}><T w="m" size={13}>{w.name}</T><T w="s" size={13} num>{fmt0(v)}</T></Row><Bar h={4} w={selV ? (v / selV) * 100 : 0} color={BANKS[w.bank].c} /></View>
              </Row>
            ))}
          </View>
          {!pro && (
            <BlurView intensity={40} tint={t.dark ? 'dark' : 'light'} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
              <EmoBadge k="duvar" size={64} radius={20} />
              <T w="s" size={18}>6 Aylık Taksit Duvarı</T>
              <Btn title="👑 Pro ile aç" kind="ink" h={48} size={15} onPress={() => router.push('/paywall')} />
            </BlurView>
          )}
        </Card>
      )}

      <CardSheet visible={cardSheet.open} edit={cardSheet.edit} onClose={() => setCardSheet({ open: false })} />
      <DebtSheet visible={debtSheet.open} kind={debtSheet.kind} loan={debtSheet.loan} kmh={debtSheet.kmh} onClose={() => setDebtSheet({ open: false })} />
    </View>
  );
}

function DebtRow({ first, bank, name, sub, amt, est, estTxt, onPress }: { first: boolean; bank: string; name: string; sub: string; amt: string; est: boolean; estTxt: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Press onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: first ? 0 : 1, borderColor: t.line }}>
      <BankBadge bank={bank} size={40} radius={13} />
      <View style={{ flex: 1 }}><T w="s" size={14} numberOfLines={1}>{name}</T><T size={11} color={t.muted} num>{sub}</T></View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}><T w="s" size={14} num color={t.neg}>{amt}</T>{est && <View style={{ height: 20, paddingHorizontal: 7, borderRadius: 10, backgroundColor: t.pRed, justifyContent: 'center' }}><T w="s" size={10} color={t.pRedFg}>{estTxt}</T></View>}</View>
      <Icon name="next" color={t.muted} size={18} />
    </Press>
  );
}
