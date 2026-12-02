import { useState } from 'react';
import { Linking, Platform, ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useStore, flash } from '@/store/store';
import { LIME, useTheme, F } from '@/store/theme';
import { BankBadge, Btn, Card, Check, EmoBadge, Heading, Press, Row, Stepper, T } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { CardSheet } from '@/components/sheets/CardSheet';
import { DebtSheet } from '@/components/sheets/DebtSheet';
import { PdfEngine, extractPdf } from '@/lib/pdf/PdfEngine';
import { detectKind, parseStatement, type StatementResult } from '@/lib/pdf/parse';
import { isRiskReport, parseRisk, type RiskReport } from '@/lib/pdf/risk';
import { mergeRisk } from '@/core/risk';
import { BANKS, cardTitle } from '@/core/banks';
import { fmt0 } from '@/core/format';
import { uid } from '@/core/engine';
import type { Card as CardT } from '@/core/types';

type Src = 'risk' | 'ekstre';
type FStatus = 'reading' | 'ok' | 'needPassword' | 'wrongPassword' | 'notStatement' | 'risk' | 'error';
interface PFile { key: string; name: string; uri: string; b64?: string; status: FStatus; pw: string; res?: StatementResult; risk?: RiskReport; msg?: string }

const riskLine = (r: RiskReport) => {
  const c = r.items.filter((i) => i.type === 'kart').length, l = r.items.filter((i) => i.type === 'kredi' && i.debt > 0.5).length, k = r.items.filter((i) => i.type === 'kmh').length;
  return c + ' kart · ' + l + ' kredi · ' + k + ' ek hesap' + (r.asOf ? ' · ' + r.asOf.split('-').reverse().join('.') + ' itibarıyla' : '');
};

const GUIDE: Record<Src, { emo: string; title: string; sub: string; steps: [string, string][]; url: string; btn: string }> = {
  risk: { emo: 'edevlet', title: 'e-Devlet Risk Raporu', sub: 'Tüm bankalardaki kart, kredi ve ek hesabını tek PDF’te bulur. Ayda 1 kez ücretsiz.', steps: [['🔎', 'e-Devlet’te “Risk Merkezi Raporu” ara'], ['📩', 'Başvur · SMS ile gelen rapor şifresini gir'], ['⬇️', 'PDF’i indir ya da Paylaş → Güvercin']], url: 'https://www.turkiye.gov.tr/', btn: 'e-Devlet’i aç' },
  ekstre: { emo: 'pdf', title: 'Kart ekstreleri', sub: 'Kesim, son ödeme, dönem borcu ve limit. Her bankadan son ekstreyi al; hepsini birlikte seçebilirsin.', steps: [['💳', 'Banka uygulaması › Kartlarım › Ekstreler'], ['📄', 'Son ekstreyi PDF olarak indir · her banka için'], ['⬇️', 'Hepsini birlikte seç ya da Paylaş → Güvercin']], url: '', btn: '' },
};

export default function ImportScreen() {
  const t = useTheme(); const ins = useSafeAreaInsets(); const router = useRouter();
  const d = useStore((s) => s.data); const upsertCard = useStore((s) => s.upsertCard); const patch = useStore((s) => s.patch);
  const [view, setView] = useState<'hub' | 'guide' | 'files'>('hub');
  const [src, setSrc] = useState<Src>('ekstre');
  const [files, setFiles] = useState<PFile[]>([]);
  const [consent, setConsent] = useState(false);
  const [fix, setFix] = useState<{ id: string; cut: number; due: number } | null>(null);
  const [cardOpen, setCardOpen] = useState(false); const [debtOpen, setDebtOpen] = useState(false);
  const [debtEdit, setDebtEdit] = useState<{ loan?: typeof d.loans[number]; kmh?: typeof d.kmh[number] }>({});

  const items = [
    ...d.cards.map((c) => ({ id: c.id, bank: c.bank, name: cardTitle(c), sub: c.src === 'risk' ? 'Kesim ve son ödeme günü tahmini' : 'Kesim ' + c.cut + ' · son ödeme ' + c.due, k: c.src, card: c })),
    ...d.loans.map((l) => ({ id: l.id, bank: l.bank, name: l.name, sub: l.src === 'risk' ? 'Taksit planı tahmini · onayla' : l.left + ' taksit kaldı · ' + fmt0(l.pay) + '/ay', k: l.src, loan: l })),
    ...d.kmh.map((k) => ({ id: k.id, bank: k.bank, name: k.name, sub: k.bal > 0.5 ? (k.src === 'risk' ? 'Bakiye ' + fmt0(k.bal) + ' · faiz oranı tahmini' : 'Bakiye ' + fmt0(k.bal)) : 'Limit ' + fmt0(k.limit) + ' · kullanılmıyor', k: k.src === 'risk' && k.bal <= 0.5 ? 'manual' : k.src, kmh: k })),
  ];
  const full = items.filter((x) => x.k !== 'risk').length;

  const setF = (key: string, p: Partial<PFile>) => setFiles((fs) => fs.map((f) => (f.key === key ? { ...f, ...p } : f)));
  const read = async (f: PFile, pw?: string) => {
    setF(f.key, { status: 'reading' });
    try {
      const b64 = f.b64 ?? (await new File(f.uri).base64());
      const r = await extractPdf(b64, pw);
      if (!r.ok) { setF(f.key, { status: r.error === 'needPassword' ? 'needPassword' : r.error === 'wrongPassword' ? 'wrongPassword' : 'error', msg: r.message }); return; }
      const text = r.pages.flat().join('\n');
      const kind = detectKind(text);
      if (Platform.OS !== 'web') { try { new File(f.uri).delete(); } catch { /* cache copy already gone */ } }
      if (kind === 'risk' || isRiskReport(r.pages[0] || [])) {
        const rr = parseRisk(r.pages);
        setF(f.key, rr.items.length ? { status: 'risk', risk: rr } : { status: 'error', msg: 'Raporda kredi bilgisi bulunamadı' }); return;
      }
      if (kind !== 'ekstre') { setF(f.key, { status: 'notStatement' }); return; }
      setF(f.key, { status: 'ok', res: parseStatement(r.pages) });
    } catch (e) { setF(f.key, { status: 'error', msg: String(e) }); }
  };
  const pick = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', multiple: true, copyToCacheDirectory: true, base64: Platform.OS === 'web' });
    if (r.canceled) return;
    const add: PFile[] = r.assets.map((a) => {
      const web = (a as { base64?: string }).base64;
      return { key: uid('f'), name: a.name, uri: a.uri, b64: web ? web.slice(web.indexOf(',') + 1) : undefined, status: 'reading' as FStatus, pw: '' };
    });
    setFiles((fs) => [...fs, ...add]); setView('files');
    for (const f of add) await read(f);
  };

  const importAll = () => {
    const ok = files.filter((f) => f.status === 'ok' && f.res && f.res.bank);
    const risks = files.filter((f) => f.status === 'risk' && f.risk);
    if (!ok.length && !risks.length) { flash('İçe aktarılacak dosya yok'); return; }
    if (!consent) { flash('Aydınlatma onayını işaretle'); return; }
    let riskMsg = '';
    risks.forEach((f) => {
      const { data, summary } = mergeRisk(useStore.getState().data, f.risk!);
      patch(data);
      riskMsg = summary.cards + ' kart · ' + summary.loans + ' kredi · ' + summary.kmh + ' ek hesap' + (summary.late.length ? ' · ⚠️ ' + summary.late.length + ' gecikme' : '');
    });
    let n = 0;
    const d = useStore.getState().data;
    ok.forEach((f) => {
      const r = f.res!;
      const same = d.cards.filter((c) => c.bank === r.bank);
      const match = same.find((c) => r.last4 && c.last4 === r.last4) || (same.length === 1 ? same[0] : undefined);
      const lim = r.limit ?? match?.limit ?? 0;
      const card: CardT = {
        id: match?.id || uid('c'), bank: r.bank!, name: r.cardName || match?.name || BANKS[r.bank!].short + ' kart', limit: lim || Math.max(r.stmt || 0, 1000),
        cut: r.cut ? Math.min(28, r.cut.d) : match?.cut || 15, due: r.due ? Math.min(28, r.due.d) : match?.due || 25, last4: r.last4 || match?.last4,
        rate: r.rate || match?.rate || 0.0425, revolve: match?.revolve || false, stmt: r.stmt ?? match?.stmt ?? 0, stmtPeriod: d.period,
        used: r.avail != null && lim ? Math.max(0, lim - r.avail) : match?.used ?? r.stmt ?? 0, inst: match?.inst || [0, 0, 0, 0, 0, 0], src: 'ekstre',
      };
      upsertCard(card); n++;
    });
    if (n) patch({ imported: { ...useStore.getState().data.imported, ekstre: true } });
    flash(riskMsg ? '✓ Rapor eklendi · ' + riskMsg : '✓ ' + n + ' kart güncellendi · takvim kesinleşti');
    setFiles([]); setConsent(false); setView('hub');
  };

  const stMeta = (f: PFile): [string, string, string] => {
    switch (f.status) {
      case 'reading': return ['Okunuyor…', t.card2, t.sub];
      case 'ok': return ['✓ Tanındı', t.pGreen, t.pGreenFg];
      case 'needPassword': return ['🔐 Şifreli', t.pRed, t.pRedFg];
      case 'wrongPassword': return ['✕ Şifre hatalı', t.pRed, t.pRedFg];
      case 'notStatement': return ['✕ Ekstre değil', t.pRed, t.pRedFg];
      case 'risk': return ['✓ Risk raporu', t.pGreen, t.pGreenFg];
      default: return ['✕ Okunamadı', t.pRed, t.pRedFg];
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <PdfEngine />
      <ScrollView contentContainerStyle={{ paddingTop: ins.top + 8, paddingBottom: ins.bottom + 30, paddingHorizontal: 20, gap: 10 }} keyboardShouldPersistTaps="handled">
        <Row style={{ justifyContent: 'space-between' }}>
          <Press label="Geri" onPress={() => (view === 'hub' ? router.back() : setView(view === 'files' ? 'hub' : 'hub'))} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center' }}><Icon name={view === 'hub' ? 'close' : 'back'} color={t.text} size={18} /></Press>
          <T w="s" size={15}>{view === 'hub' ? 'Kurulum Merkezi' : GUIDE[src].title}</T>
          <View style={{ width: 44 }} />
        </Row>

        {view === 'hub' && (
          <>
            <View style={{ marginTop: 12 }}><Heading a="Otomatik kuralım" b="İki adımda tam tablo." /></View>
            <Card style={{ paddingVertical: 4 }}>
              <Row style={{ paddingVertical: 12, alignItems: 'flex-start' }}><T size={18}>🏛️</T><T size={13} style={{ flex: 1, lineHeight: 18 }}><T w="s" size={13}>Risk raporu</T> tüm bankalardaki kart, kredi ve ek hesabını tek PDF’te bulur. Kesim ve son ödeme günü yazmaz.</T></Row>
              <Row style={{ paddingVertical: 12, alignItems: 'flex-start', borderTopWidth: 1, borderColor: t.line }}><T size={18}>📄</T><T size={13} style={{ flex: 1, lineHeight: 18 }}><T w="s" size={13}>Ekstreler</T> bu boşluğu doldurur. Her banka kendi PDF’ini verir; hepsini tek seferde seçebilirsin.</T></Row>
            </Card>
            {(['risk', 'ekstre'] as Src[]).map((s, i) => (
              <Card key={s} onPress={() => { setSrc(s); setView('guide'); }}>
                <Row gap={14}><EmoBadge k={GUIDE[s].emo} size={52} radius={17} /><View style={{ flex: 1 }}><T w="s" size={16}>{GUIDE[s].title}</T><T size={12} color={t.muted}>{i + 1} · {s === 'risk' ? 'Tüm bankaları bulur' : 'Kesim, son ödeme, borç · çoklu PDF'}</T></View>
                  {d.imported[s] ? <View style={{ height: 26, paddingHorizontal: 10, borderRadius: 13, backgroundColor: t.pGreen, justifyContent: 'center' }}><T w="s" size={11} color={t.pGreenFg}>✓ Eklendi</T></View> : <Icon name="next" color={t.muted} size={18} />}
                </Row>
              </Card>
            ))}
            <View style={{ alignSelf: 'center', paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16, backgroundColor: t.pGreen }}><T w="s" size={12} color={t.pGreenFg}>🔐 Banka ve e-Devlet şifren hiçbir zaman istenmez</T></View>
            {items.length > 0 && (
              <Card style={{ paddingBottom: 6 }}>
                <T w="s" size={16}>📋 Kapsam · {full}/{items.length} tam</T>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: t.track, marginTop: 10, overflow: 'hidden' }}><View style={{ width: `${(full / items.length) * 100}%`, height: '100%', backgroundColor: '#22A55A' }} /></View>
                {items.map((x, i) => (
                  <View key={x.id} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderColor: t.line, marginTop: i ? 0 : 8 }}>
                    <Row><BankBadge bank={x.bank} size={34} radius={11} /><View style={{ flex: 1 }}><T w="s" size={14} numberOfLines={1}>{x.name}</T><T size={11} color={t.muted} num>{x.sub}</T></View>
                      <View style={{ height: 24, paddingHorizontal: 9, borderRadius: 12, justifyContent: 'center', backgroundColor: x.k === 'risk' ? t.pRed : t.pGreen }}><T w="s" size={11} color={x.k === 'risk' ? t.pRedFg : t.pGreenFg}>{x.k === 'ekstre' ? '✓ Ekstre' : x.k === 'manual' ? '✓ Tamam' : '~ Tahmini'}</T></View></Row>
                    {x.k === 'risk' && 'card' in x && x.card && fix?.id !== x.id && (
                      <Row gap={8} style={{ marginTop: 8, marginLeft: 46 }}>
                        <Btn title="📄 Ekstresini ekle" kind="ink" h={34} size={12} onPress={() => { setSrc('ekstre'); pick(); }} />
                        <Btn title="✍️ 2 soruyla" kind="soft" h={34} size={12} onPress={() => setFix({ id: x.id, cut: x.card!.cut, due: x.card!.due })} />
                      </Row>
                    )}
                    {x.k === 'risk' && !('card' in x && x.card) && <Btn title={'kmh' in x && x.kmh ? 'Faiz oranını gir →' : 'Taksit planını onayla →'} kind="soft" h={34} size={12} style={{ alignSelf: 'flex-start', marginTop: 8, marginLeft: 46 }} onPress={() => { setDebtEdit({ loan: 'loan' in x ? x.loan : undefined, kmh: 'kmh' in x ? x.kmh : undefined }); setDebtOpen(true); }} />}
                    {fix?.id === x.id && 'card' in x && x.card && (
                      <View style={{ marginTop: 10, padding: 12, borderRadius: 20, backgroundColor: t.bg, gap: 10 }}>
                        <T size={12} color={t.muted}>Banka uygulamasında kartın detayında yazar.</T>
                        <Row gap={8}><Stepper label="Kesim günü" value={fix.cut} onMinus={() => setFix({ ...fix, cut: fix.cut <= 1 ? 28 : fix.cut - 1 })} onPlus={() => setFix({ ...fix, cut: fix.cut >= 28 ? 1 : fix.cut + 1 })} /><Stepper label="Son ödeme" value={fix.due} onMinus={() => setFix({ ...fix, due: fix.due <= 1 ? 28 : fix.due - 1 })} onPlus={() => setFix({ ...fix, due: fix.due >= 28 ? 1 : fix.due + 1 })} /></Row>
                        <Row gap={8}><Btn title="Vazgeç" kind="outline" h={44} size={13} style={{ flex: 1 }} onPress={() => setFix(null)} /><Btn title="Kaydet" h={44} size={14} style={{ flex: 2 }} onPress={() => { if (fix.cut === fix.due) { flash('Kesim ve son ödeme aynı gün olamaz'); return; } upsertCard({ ...x.card!, cut: fix.cut, due: fix.due, src: 'manual' }); setFix(null); flash('✓ ' + x.card!.name + ' tamamlandı'); }} /></Row>
                      </View>
                    )}
                  </View>
                ))}
              </Card>
            )}
            <Row gap={8}>
              <Btn title="💳 Kartı elle ekle" kind="outline" h={48} size={13} style={{ flex: 1 }} onPress={() => setCardOpen(true)} />
              <Btn title="🧾 Kredi / avans / KMH" kind="outline" h={48} size={13} style={{ flex: 1 }} onPress={() => { setDebtEdit({}); setDebtOpen(true); }} />
            </Row>
            <T size={11} color={t.muted} style={{ textAlign: 'center' }}>Risk raporu ayda 1 kez ücretsiz · her ay yenile, tablo güncel kalsın</T>
          </>
        )}

        {view === 'guide' && (
          <>
            <View style={{ marginTop: 20 }}><EmoBadge k={GUIDE[src].emo} size={76} radius={24} /></View>
            <T w="s" size={28} style={{ marginTop: 14 }}>{GUIDE[src].title}</T>
            <T size={15} color={t.sub} style={{ lineHeight: 21 }}>{GUIDE[src].sub}</T>
            <View style={{ gap: 10, marginTop: 10 }}>
              {GUIDE[src].steps.map(([e, s], i) => <Card key={s} pad={14} style={{ borderRadius: 22 }}><Row gap={14}><View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: t.ink, alignItems: 'center', justifyContent: 'center' }}><T w="b" size={13} color={t.inkFg}>{i + 1}</T></View><T size={20}>{e}</T><T w="m" style={{ flex: 1 }}>{s}</T></Row></Card>)}
            </View>
            <View style={{ height: 14 }} />
            {!!GUIDE[src].url && <Btn title={GUIDE[src].btn + ' ↗'} onPress={() => Linking.openURL(GUIDE[src].url).catch(() => {})} />}
            <Btn title={src === 'ekstre' ? '📎 PDF’leri seç' : '📎 Raporu seç'} kind={GUIDE[src].url ? 'outline' : 'lime'} onPress={pick} />
          </>
        )}

        {view === 'files' && (
          <>
            <View style={{ marginTop: 12 }}><Heading a="Dosyaların" b="Cihazında okunuyor." size={30} /></View>
            <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
              {files.map((f, i) => {
                const [lab, bg, fg] = stMeta(f); const r = f.res;
                return (
                  <View key={f.key} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderColor: t.line }}>
                    <Row>
                      {r?.bank ? <BankBadge bank={r.bank} size={36} radius={12} /> : <EmoBadge k="pdf" size={36} radius={12} />}
                      <View style={{ flex: 1 }}>
                        <T w="s" size={13} numberOfLines={1}>{f.name}</T>
                        <T size={11} color={t.muted} num>{f.status === 'ok' && r ? (r.bank ? BANKS[r.bank].short + ' ' + (r.cardName || 'kart') : 'Banka tanınmadı') + (r.stmt != null ? ' · borç ' + fmt0(r.stmt) : '') + (r.due ? ' · son ödeme ' + r.due.d : '') : f.status === 'notStatement' ? 'Kart ekstresi gibi görünmüyor' : f.status === 'risk' && f.risk ? riskLine(f.risk) : f.status === 'needPassword' || f.status === 'wrongPassword' ? 'Bankanın SMS/e-postasındaki PDF şifresi' : f.status === 'error' ? 'Dosya açılamadı' : ''}</T>
                      </View>
                      <View style={{ height: 24, paddingHorizontal: 9, borderRadius: 12, justifyContent: 'center', backgroundColor: bg }}><T w="s" size={11} color={fg}>{lab}</T></View>
                    </Row>
                    {f.status === 'ok' && r && r.missing.length > 0 && <T size={11} color={t.neg} style={{ marginTop: 6, marginLeft: 48 }}>Bulunamadı: {r.missing.join(', ')} · içe aktardıktan sonra kartı düzenle</T>}
                    {f.status === 'ok' && r && !r.bank && <T size={11} color={t.neg} style={{ marginTop: 6, marginLeft: 48 }}>Banka tanınmadı; bu dosya atlanacak. Örneği bize iletirsen ekleriz.</T>}
                    {(f.status === 'needPassword' || f.status === 'wrongPassword') && (
                      <Row gap={8} style={{ marginTop: 8, marginLeft: 48 }}>
                        <View style={{ flex: 1, height: 44, paddingHorizontal: 12, borderRadius: 14, backgroundColor: t.card2, flexDirection: 'row', alignItems: 'center', gap: 8 }}><T>🔑</T><TextInput value={f.pw} onChangeText={(v) => setF(f.key, { pw: v })} secureTextEntry placeholder="PDF şifresi" placeholderTextColor={t.faint} accessibilityLabel="PDF şifresi" style={{ flex: 1, fontFamily: F.m, fontSize: 14, color: t.text }} /></View>
                        <Btn title="Aç" kind="ink" h={44} size={14} onPress={() => read(f, f.pw)} />
                      </Row>
                    )}
                    {f.status === 'risk' && f.risk && (
                      <View style={{ marginTop: 8, marginLeft: 48, gap: 6 }}>
                        {f.risk.items.filter((i) => i.type !== 'kredi' || i.debt > 0.5).map((i, k) => (
                          <Row key={k} gap={8}><BankBadge bank={i.bank} size={22} radius={7} /><T size={12} style={{ flex: 1 }} numberOfLines={1}>{i.bankLabel} · {i.type === 'kart' ? 'Kart' : i.type === 'kmh' ? 'Ek hesap' : 'Kredi'}{i.limit ? ' · limit ' + fmt0(i.limit) : ''}</T><T w="s" size={12} num color={i.debt > 0.5 ? t.neg : t.muted}>{i.debt > 0.5 ? '−' + fmt0(i.debt) : '0 ₺'}</T></Row>
                        ))}
                        <T size={11} color={t.muted}>Kesim/son ödeme günleri ve kredi taksitleri raporda yok; içe aktardıktan sonra tek seferlik tamamlarsın.</T>
                      </View>
                    )}
                    {['notStatement', 'error'].includes(f.status) && <Btn title="Kaldır" kind="danger" h={32} size={12} style={{ alignSelf: 'flex-start', marginTop: 8, marginLeft: 48 }} onPress={() => setFiles((fs) => fs.filter((x) => x.key !== f.key))} />}
                  </View>
                );
              })}
            </Card>
            <Btn title="+ Başka PDF ekle" kind="ghost" h={44} size={13} onPress={pick} />
            <Press onPress={() => setConsent(!consent)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 }}>
              <Check on={consent} /><T size={13} color={t.sub} style={{ flex: 1, lineHeight: 18 }}>Aydınlatma metnini okudum; dosyalarımın cihazımda işlenmesini onaylıyorum.</T>
            </Press>
            <View style={{ alignSelf: 'center', paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16, backgroundColor: t.pGreen }}><T w="s" size={12} color={t.pGreenFg}>🔒 Dosya cihazında işlenir, kopyası silinir</T></View>
            <Btn title={'İçe aktar (' + files.filter((f) => (f.status === 'ok' && f.res?.bank) || f.status === 'risk').length + ')'} onPress={importAll} disabled={files.some((f) => f.status === 'reading')} style={{ marginTop: 6 }} />
          </>
        )}
      </ScrollView>
      <CardSheet visible={cardOpen} onClose={() => setCardOpen(false)} />
      <DebtSheet visible={debtOpen} loan={debtEdit.loan} kmh={debtEdit.kmh} onClose={() => setDebtOpen(false)} />
    </View>
  );
}
