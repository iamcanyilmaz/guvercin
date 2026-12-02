import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore, flash } from '@/store/store';
import type { Derived } from '@/store/derived';
import { LIME, useTheme } from '@/store/theme';
import { BankBadge, Bar, Btn, Card, Check, EmoBadge, Money, Press, Row, T } from '../ui';
import { Icon } from '../Icon';
import { fmt0, signed, MF } from '@/core/format';
import { BANKS, cardTitle } from '@/core/banks';
import { parsePeriod } from '@/core/engine';
import type { Tx } from '@/core/types';
import type { TabId } from '@/app/main';
import { StatementPrompt } from '../StatementPrompt';
import { recentApps } from '@/core/risk';

const QUICK: [string, string, string, number][] = [['ulasim', 'Otobüs', 'Otobüs', -25], ['kafe', 'Kahve', 'Kahve', -110], ['yemek', 'Yemek', 'Yemek', -250], ['harclik', 'Harçlık', 'Harçlık', 500]];

export function HomeTab({ X, go, onEditTx }: { X: Derived; go: (t: TabId) => void; onEditTx: (x: Tx) => void }) {
  const t = useTheme(); const router = useRouter();
  const d = useStore((s) => s.data); const pro = useStore((s) => s.settings.pro);
  const addTx = useStore((s) => s.addTx); const delTx = useStore((s) => s.delTx); const toggleTodo = useStore((s) => s.toggleTodo);
  const [open, setOpen] = useState<string | null>(null);
  const best = X.best;
  const todos = X.TD.day; const todo = X.todo;

  if (!d.cards.length && !d.loans.length && !d.kmh.length) {
    return (
      <View style={{ gap: 12 }}>
        <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 28 }}>
          <EmoBadge k="kart" size={72} />
          <T w="s" size={22} style={{ textAlign: 'center' }}>İlk kartını ekleyelim</T>
          <T size={14} color={t.sub} style={{ textAlign: 'center', lineHeight: 20 }}>e-Devlet risk raporuyla tüm kartların ve kredilerin tek seferde gelir. Ya da birkaç bilgiyle elle ekle.</T>
          <Btn title="📄 PDF ile otomatik kur" onPress={() => router.push('/import')} style={{ alignSelf: 'stretch' }} />
          <Btn title="Elle ekle" kind="ghost" h={44} onPress={() => go('cards')} />
        </Card>
        <Card onPress={() => { useStore.getState().loadDemo(); flash('Örnek veriler yüklendi · Profil’den silebilirsin'); }}>
          <Row><EmoBadge k="parti" size={40} /><View style={{ flex: 1 }}><T w="s">Önce örnek verilerle gez</T><T size={12} color={t.muted}>4 kart, 3 kredi ve hazır bir bütçeyle dene</T></View><Icon name="next" color={t.muted} size={18} /></Row>
        </Card>
      </View>
    );
  }

  const pp = parsePeriod(d.period);
  const apps = recentApps(d);
  const estN = d.cards.filter((c) => c.src === 'risk').length + d.loans.filter((l) => l.src === 'risk').length;
  return (
    <View style={{ gap: 12 }}>
      {estN > 0 && (
        <Card onPress={() => router.push('/import')} style={{ backgroundColor: t.pRed }}>
          <Row><EmoBadge k="harita" size={40} /><View style={{ flex: 1 }}><T w="s" color={t.pRedInk}>Tek seferlik {estN} soru kaldı</T><T size={12} color={t.pRedInk} style={{ opacity: 0.75 }}>Kartların kesim günü ve kredilerin taksiti raporda yok · 1 dakika sürer</T></View><Icon name="next" color={t.pRedInk} size={18} /></Row>
        </Card>
      )}
      {d.risk && !d.risk.seen && apps.length >= 2 && (
        <Card>
          <Row><EmoBadge k="kalkan" size={40} /><View style={{ flex: 1 }}><T w="s" size={14}>Son 30 günde {apps.length} kredi başvurusu</T><T size={12} color={t.sub}>Kısa sürede çok başvuru kredi notunu olumsuz etkileyebilir; yenisini bir süre beklet.</T></View>
            <Press label="Uyarıyı kapat" onPress={() => useStore.getState().patch({ risk: { ...d.risk!, seen: true } })} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" color={t.muted} size={16} /></Press></Row>
        </Card>
      )}
      {X.isPastPeriod && (
        <Card onPress={() => go('plan')} style={{ backgroundColor: t.pRed }}>
          <Row><EmoBadge k="kapanis" size={40} /><View style={{ flex: 1 }}><T w="s" color={t.pRedInk}>{MF[pp.m]} kapanışı bekliyor</T><T size={12} color={t.pRedInk} style={{ opacity: 0.75 }}>Ödediklerini gir, plan yeni aya göre kurulsun</T></View><Icon name="next" color={t.pRedInk} size={18} /></Row>
        </Card>
      )}

      {best && (
        <View style={{ borderRadius: 30, padding: 20, backgroundColor: t.hero, borderWidth: 1, borderColor: t.heroLine }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: LIME }}><T size={14}>🏆</T><T w="s" size={12} color="#0B0B0C">Bugün en avantajlı</T></View>
            {!!best.last4 && <T size={13} color="rgba(255,255,255,0.55)" num>•••• {best.last4}</T>}
          </Row>
          <Row gap={10} style={{ marginTop: 18 }}><BankBadge bank={best.bank} size={34} /><T w="m" size={16} color="rgba(255,255,255,0.8)">{cardTitle(best)}</T></Row>
          <Row gap={8} style={{ alignItems: 'baseline', marginTop: 4 }}><T w="s" size={76} color="#fff" num style={{ lineHeight: 84 }}>{best.vade}</T><T w="m" size={26} color="rgba(255,255,255,0.5)">gün vade</T></Row>
          <Row gap={8} style={{ marginTop: 10, flexWrap: 'wrap' }}>
            {[['✂️ Kesim: ' + best.lastCut + (best.src === 'risk' ? ' (tahmini)' : '')], ['📅 ' + best.vadeDate]].map(([s]) => <View key={s} style={{ height: 32, paddingHorizontal: 13, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', justifyContent: 'center' }}><T size={13} color="rgba(255,255,255,0.85)" num>{s}</T></View>)}
          </Row>
          {X.byVade.length > 1 && (
            <View style={{ gap: 10, marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}>
              {X.byVade.slice(1, 5).map((c) => (
                <Row key={c.id} gap={10}>
                  <BankBadge bank={c.bank} size={24} radius={8} />
                  <T size={12} color="rgba(255,255,255,0.7)" style={{ width: 64 }} numberOfLines={1}>{c.name}</T>
                  <View style={{ flex: 1 }}><Bar w={(c.vade / Math.max(1, best.vade)) * 100} h={6} color="rgba(255,255,255,0.55)" track="rgba(255,255,255,0.12)" /></View>
                  <T size={12} color="rgba(255,255,255,0.7)" num style={{ width: 34, textAlign: 'right' }}>{c.vade} g</T>
                </Row>
              ))}
            </View>
          )}
        </View>
      )}

      <StatementPrompt cards={X.cards} />

      <DebtStrip X={X} go={go} />

      {X.ps.dpr && todos.length > 0 && (
        <Card style={{ paddingBottom: 6 }}>
          <Row style={{ justifyContent: 'space-between' }}><T w="s" size={16}>✅ Bugünün görevleri</T><T w="s" size={12} color={t.sub} num>{todos.filter((x) => todo[x[0]]).length}/{todos.length}</T></Row>
          {todos.slice(0, 3).map((x, i) => (
            <Press key={x[0]} onPress={() => toggleTodo(x[0])} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderColor: t.line }}>
              <Check on={!!todo[x[0]]} /><T size={17}>{x[1]}</T>
              <T w="m" size={14} color={todo[x[0]] ? t.muted : t.text} style={{ flex: 1, textDecorationLine: todo[x[0]] ? 'line-through' : 'none' }}>{x[2]}</T>
            </Press>
          ))}
        </Card>
      )}

      <Row gap={12} style={{ alignItems: 'stretch' }}>
        <Card style={{ flex: 1, padding: 14 }} onPress={() => go('cards')}>
          <EmoBadge k="nakit" size={38} radius={12} />
          <T size={12} color={t.sub} style={{ marginTop: 12 }}>Kullanılabilir Nakit</T>
          <View style={{ marginTop: 3 }}><Money n={d.cash} size={23} /></View>
          <T size={11} color={t.muted} style={{ marginTop: 8 }}>Kartlar’dan güncelle</T>
        </Card>
        <Card style={{ flex: 1, padding: 14 }}>
          <EmoBadge k="ekstre" size={38} radius={12} />
          <T size={12} color={t.sub} style={{ marginTop: 12 }}>Bu Ayki Toplam Ekstre</T>
          <View style={{ marginTop: 3 }}><Money n={X.stmtTot} size={23} /></View>
          <View style={{ marginTop: 12 }}><Bar w={X.stmtTot ? (X.stmtPaid / X.stmtTot) * 100 : 0} /></View>
          <T size={11} color={t.muted} num style={{ marginTop: 6 }}>%{Math.round(X.stmtTot ? (X.stmtPaid / X.stmtTot) * 100 : 0)} ödendi · faizli {fmt0(X.revolveTotal)}</T>
        </Card>
      </Row>

      {!pro && (
        <Press haptic onPress={() => router.push('/paywall')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingRight: 14, borderRadius: 24, backgroundColor: LIME }}>
          <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><T size={19}>👑</T></View>
          <View style={{ flex: 1 }}><T w="s" color="#0B0B0C">Güvercin Pro</T><T size={12} color="rgba(11,11,12,0.65)">Borç planı · 7 gün ücretsiz dene</T></View>
          <Icon name="arrow" color="#0B0B0C" size={18} />
        </Press>
      )}

      <Row gap={8}>
        {QUICK.map(([k, label, name, amt]) => (
          <Card key={k} pad={0} style={{ flex: 1, height: 108, alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 22 }} onPress={() => { addTx({ name, cat: k, src: 'cash', date: new Date().toISOString(), amt, n: 1 }); flash(name + ' · ' + signed(amt)); }}>
            <EmoBadge k={k} size={46} radius={15} />
            <T w="s" size={12}>{label}</T>
            <T w="m" size={12} color={amt > 0 ? t.pos : t.sub} num style={{ marginTop: -4 }}>{(amt > 0 ? '+' : '−') + Math.abs(amt) + ' ₺'}</T>
          </Card>
        ))}
      </Row>

      <Card style={{ borderRadius: 28, paddingBottom: 8 }}>
        <Row style={{ justifyContent: 'space-between' }}><T w="s" size={18}>Son İşlemler</T><T size={13} color={t.sub} num>{d.tx.length} işlem</T></Row>
        {d.tx.length === 0 && <T size={14} color={t.sub} style={{ textAlign: 'center', paddingVertical: 22 }}>🌱 Henüz işlem yok · + ile ekle</T>}
        {groupTx(d.tx.slice(0, 8)).map((g) => (
          <View key={g.day}>
            <Row gap={10} style={{ marginTop: 14, marginBottom: 2 }}><T w="m" size={12} color={t.muted}>{g.day}</T><View style={{ flex: 1, height: 1, backgroundColor: t.line }} /></Row>
            {g.items.map((x) => {
              const card = X.cards.find((c) => c.id === x.src);
              return (
                <View key={x.id}>
                  <Press label={x.name + ' işlemi, düzenle veya sil'} onPress={() => setOpen(open === x.id ? null : x.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 }}>
                    <EmoBadge k={x.cat} size={44} radius={14} />
                    <View style={{ flex: 1 }}><T w="s" numberOfLines={1}>{x.name}</T><T size={12} color={t.muted} num>{hm(x.date)} · {card ? card.name : 'Nakit'}{x.n > 1 ? ' · ' + x.n + ' taksit' : ''}</T></View>
                    <T w="s" num color={x.amt > 0 ? t.pos : t.text}>{signed(x.amt)}</T>
                  </Press>
                  {open === x.id && (
                    <Row gap={8} style={{ paddingLeft: 56, paddingBottom: 10 }}>
                      <Btn title="✏️ Düzenle" kind="soft" h={40} style={{ flex: 1 }} onPress={() => { setOpen(null); onEditTx(x); }} />
                      <Btn title="🗑️ Sil" kind="danger" h={40} style={{ flex: 1 }} onPress={() => { delTx(x.id); setOpen(null); flash('🗑️ İşlem silindi · bakiye düzeltildi'); }} />
                    </Row>
                  )}
                </View>
              );
            })}
          </View>
        ))}
      </Card>
    </View>
  );
}

export function DebtStrip({ X, go }: { X: Derived; go: (t: TabId) => void }) {
  const t = useTheme(); const pro = useStore((s) => s.settings.pro);
  const has = X.ps.has; const dpr = X.ps.dpr; const r = X.dRes;
  return (
    <Card onPress={() => go('plan')} style={{ gap: 12 }}>
      <Row>
        <EmoBadge k="dusus" size={44} radius={14} />
        <View style={{ flex: 1 }}>
          <T size={12} color={t.sub}>{has ? (dpr ? 'Borçsuz güne · plan aktif' : 'Borçsuz güne (tahmini)') : 'Faizli borcun yok'}</T>
          <T num><T w="s" size={26}>{has ? String(r.months) : '🎉'}</T><T w="m" size={15} color={t.faint}>{has ? ' ay · ' + X.end(true) : ' kartları tam ödüyorsun'}</T></T>
        </View>
        <View style={{ height: 32, paddingHorizontal: 12, borderRadius: 16, justifyContent: 'center', backgroundColor: dpr || !has ? t.card2 : LIME }}>
          <T w="s" size={12} color={dpr || !has ? t.text : '#0B0B0C'}>{!has ? 'Bütçe →' : dpr ? 'Planım →' : (pro ? '' : '👑 ') + 'Planı başlat'}</T>
        </View>
      </Row>
      <Bar w={!has ? 100 : dpr ? Math.max(4, 100 / Math.max(1, r.months)) : 3} />
      <Row style={{ justifyContent: 'space-between' }}>
        <T size={12} color={t.muted} num>{has ? '🔥 Faizli borç ' + fmt0(X.ps.total) : '✅ Faiz ödemiyorsun'}</T>
        <T size={12} color={t.muted}>{has && r.target0 ? '🎯 Önce ' + r.target0.name : ''}</T>
      </Row>
    </Card>
  );
}

const hm = (iso: string) => { const d = new Date(iso); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
function groupTx(list: Tx[]) {
  const out: { day: string; items: Tx[] }[] = [];
  const today = new Date(); const yest = new Date(); yest.setDate(today.getDate() - 1);
  list.forEach((x) => {
    const d = new Date(x.date);
    const label = d.toDateString() === today.toDateString() ? 'Bugün' : d.toDateString() === yest.toDateString() ? 'Dün' : d.getDate() + ' ' + MF[d.getMonth()];
    const g = out[out.length - 1];
    if (g && g.day === label) g.items.push(x); else out.push({ day: label, items: [x] });
  });
  return out;
}
