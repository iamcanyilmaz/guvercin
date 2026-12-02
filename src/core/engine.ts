import type { BudgetItem, Card, CloseReport, Data, Kmh, Loan, Strategy, Tx } from './types';
import { MF, MS, fmt0 } from './format';

// ---------- dates ----------
export const pad = (n: number) => String(n).padStart(2, '0');
export const periodOf = (d: Date) => d.getFullYear() + '-' + pad(d.getMonth() + 1);
export const parsePeriod = (p: string) => { const [y, m] = p.split('-').map(Number); return { y, m: m - 1 }; };
/** absolute month number: year*12 + month(0-11) */
export const absOf = (y: number, m: number) => y * 12 + m;
export const absOfPeriod = (p: string) => { const { y, m } = parsePeriod(p); return absOf(y, m); };
export const periodOfAbs = (a: number) => Math.floor(a / 12) + '-' + pad((a % 12) + 1);
export const nameAbs = (a: number, short = false) => (short ? MS : MF)[a % 12] + ' ' + Math.floor(a / 12);
export const dayKey = (d: Date) => periodOf(d) + '-' + pad(d.getDate());
const mk = (y: number, m: number, d: number) => new Date(y, m, d);
const dstr = (d: Date) => d.getDate() + ' ' + MF[d.getMonth()];
const daysBetween = (a: Date, b: Date) => Math.round((mk(b.getFullYear(), b.getMonth(), b.getDate()).getTime() - mk(a.getFullYear(), a.getMonth(), a.getDate()).getTime()) / 86400000);

// ---------- cards ----------
export interface CardInfo { vade: number; vadeDate: string; dueIn: number; dueDate: string; lastCut: string }
/** vade = days of interest-free float for a purchase made today; dueIn = days until the next payment due date */
export function cardInfo(c: Pick<Card, 'cut' | 'due'>, today: Date): CardInfo {
  const T = mk(today.getFullYear(), today.getMonth(), today.getDate());
  const dueAfter = (cut: Date, dd: number) => (dd > cut.getDate() ? mk(cut.getFullYear(), cut.getMonth(), dd) : mk(cut.getFullYear(), cut.getMonth() + 1, dd));
  const nextCut = T.getDate() < c.cut ? mk(T.getFullYear(), T.getMonth(), c.cut) : mk(T.getFullYear(), T.getMonth() + 1, c.cut);
  const lastCut = T.getDate() >= c.cut ? mk(T.getFullYear(), T.getMonth(), c.cut) : mk(T.getFullYear(), T.getMonth() - 1, c.cut);
  const vd = dueAfter(nextCut, c.due);
  let ud = dueAfter(lastCut, c.due);
  if (daysBetween(T, ud) < 0) ud = dueAfter(nextCut, c.due);
  const ago = daysBetween(lastCut, T);
  return { vade: daysBetween(T, vd), vadeDate: dstr(vd), dueIn: daysBetween(T, ud), dueDate: dstr(ud), lastCut: ago === 0 ? 'Bugün' : ago === 1 ? 'Dün' : ago + ' gün önce' };
}

// ---------- debts ----------
export const pvLoan = (l: Pick<Loan, 'pay' | 'rate' | 'left'>) => (l.left <= 0 ? 0 : l.rate > 0 ? (l.pay * (1 - Math.pow(1 + l.rate, -l.left))) / l.rate : l.pay * l.left);

export type DebtKind = 'card' | 'kredi' | 'avans' | 'kmh';
export interface Debt { id: string; kind: DebtKind; name: string; bank: string; bal: number; r: number; pay?: number; kmh?: boolean; int?: number }

export function collectDebts(d: Pick<Data, 'cards' | 'loans' | 'kmh'>): Debt[] {
  return d.cards.filter((c) => c.revolve && c.stmt > 0.5).map((c): Debt => ({ id: c.id, kind: 'card', name: c.name, bank: c.bank, bal: c.stmt, r: c.rate }))
    .concat(d.loans.filter((l) => l.left > 0).map((l): Debt => ({ id: l.id, kind: l.type, name: l.name, bank: l.bank, bal: pvLoan(l), r: l.rate, pay: l.pay })))
    .concat(d.kmh.filter((k) => k.bal > 0.5).map((k): Debt => ({ id: k.id, kind: 'kmh', kmh: true, name: k.name, bank: k.bank, bal: k.bal, r: k.rate })));
}

export const minCardPay = (bal: number) => Math.min(bal, Math.max(bal * 0.2, 500));
export const CONS_RATE = 0.0324;

export interface Alloc { id: string; kind: DebtKind; name: string; bank: string; amt: number; pay: boolean }
export interface SimResult { months: number; interest: number; alloc0: Alloc[]; target0: Debt | null; mins0: number; first: { name: string; m: number } | null; feasible: boolean }

/** Month-by-month payoff simulation. b0 = budget available this month, b = later months. */
export function simulate(debts: Debt[], strat: Strategy, b0: number, b: number): SimResult {
  let ds = debts.map((x) => ({ ...x }));
  if (strat === 'cons') {
    const P = ds.filter((x) => !x.pay).reduce((s, x) => s + x.bal, 0);
    if (P > 0) ds = ds.filter((x) => x.pay).concat([{ id: 'cons', kind: 'kredi', name: 'Birleştirme kredisi', bank: 'diger', bal: P, r: CONS_RATE, pay: (P * CONS_RATE) / (1 - Math.pow(1 + CONS_RATE, -24)) }]);
  }
  let interest = 0, m = 0, mins0 = 0;
  let alloc0: Alloc[] = [], target0: Debt | null = null, first: SimResult['first'] = null;
  for (m = 0; m < 240; m++) {
    const active = ds.filter((x) => x.bal > 0.5);
    if (!active.length) break;
    active.forEach((x) => { const i = x.bal * x.r; x.int = i; x.bal += i; interest += i; });
    let B = m === 0 ? b0 : b;
    const pays: Record<string, number> = {};
    active.forEach((x) => {
      const mn = x.pay ? Math.min(x.bal, x.pay) : x.kmh ? Math.min(x.bal, x.int || 0) : minCardPay(x.bal);
      pays[x.id] = mn; x.bal -= mn; B -= mn; if (m === 0) mins0 += mn;
    });
    const order = active.filter((x) => x.bal > 0.5).sort(strat === 'snow' ? (a, c) => a.bal - c.bal : (a, c) => c.r - a.r || a.bal - c.bal);
    if (m === 0) target0 = order[0] || null;
    for (let k = 0; k < order.length && B > 0; k++) { const x = order[k]; const amt = Math.min(B, x.bal); x.bal -= amt; B -= amt; pays[x.id] += amt; }
    if (!first) { const done = active.find((x) => x.bal <= 0.5); if (done) first = { name: done.name, m: m + 1 }; }
    if (m === 0) alloc0 = active.map((x) => ({ id: x.id, kind: x.kind, name: x.name, bank: x.bank, amt: pays[x.id], pay: !!x.pay }));
  }
  return { months: m, interest, alloc0, target0, mins0, first, feasible: m < 240 };
}

// ---------- budget ----------
export function budgetTotals(budget: BudgetItem[]) {
  const inc = budget.filter((x) => x.kind === 'inc');
  const exp = budget.filter((x) => x.kind === 'exp');
  const incAvg = inc.reduce((s, x) => s + x.amt, 0);
  const inc0 = inc.reduce((s, x) => s + (x.variable && x.actual != null ? x.actual : x.amt), 0);
  const expTot = exp.reduce((s, x) => s + x.amt, 0);
  return { inc, exp, incAvg, inc0, expTot, freeAvg: incAvg - expTot, free0: inc0 - expTot };
}

export const STRATS: { id: Strategy; emo: string; name: string; desc: string; short: string }[] = [
  { id: 'aval', emo: 'ates', name: 'Çığ yöntemi', desc: 'Önce en yüksek faizli borç', short: 'Çığ planı' },
  { id: 'snow', emo: 'kardan', name: 'Kartopu yöntemi', desc: 'Önce en küçük borç · hızlı zafer', short: 'Kartopu planı' },
  { id: 'cons', emo: 'yapboz', name: 'Birleştir', desc: 'Kartları tek krediye topla · banka onayı gerekir', short: 'Birleştirme planı' },
];

export function planState(d: Data) {
  const debts = collectDebts(d);
  const bt = budgetTotals(d.budget);
  const SC = { aval: simulate(debts, 'aval', bt.free0, bt.freeAvg), snow: simulate(debts, 'snow', bt.free0, bt.freeAvg), cons: simulate(debts, 'cons', bt.free0, bt.freeAvg) };
  const has = debts.length > 0;
  const dpr = d.plan && has ? SC[d.plan] : null;
  const alloc: Record<string, number> = {};
  if (dpr) dpr.alloc0.forEach((a) => { alloc[a.id] = a.amt; });
  const curAbs = absOfPeriod(d.period);
  const endAbs = dpr ? curAbs + Math.max(1, dpr.months) - 1 : null;
  const dpAvg = dpr && d.plan ? simulate(debts, d.plan, bt.freeAvg, bt.freeAvg) : null;
  return { debts, has, bt, SC, dpr, alloc, curAbs, endAbs, dpAvg, total: debts.reduce((s, x) => s + x.bal, 0) };
}

/** Months until debt free counted from the open period, as display string */
export const monthAt = (curAbs: number, n: number, short = false) => nameAbs(curAbs + Math.max(1, n) - 1, short);

// ---------- calendar ----------
export interface Ev { id: string; did?: string; d: number; type: 'cut' | 'pay' | 'inc'; title: string; bank?: string; emo?: string; amt: number; planAmt: number | null; kind?: 'card' | 'loan' | 'avans' | 'kmh' | 'bill'; card?: Card; future?: boolean; est?: boolean; variable?: boolean }

export function eventsFor(d: Data, y: number, m: number, alloc: Record<string, number>, planOn: boolean): Ev[] {
  const off = absOf(y, m) - absOfPeriod(d.period);
  const dim = new Date(y, m + 1, 0).getDate();
  const clamp = (x: number) => Math.min(x, dim);
  const ev: Ev[] = [];
  d.cards.forEach((c) => {
    ev.push({ id: 'cut-' + c.id, d: clamp(c.cut), type: 'cut', title: c.name + ' kesim' + (c.src === 'risk' ? ' (tahmini)' : ''), bank: c.bank, amt: 0, planAmt: null, est: c.src === 'risk' });
    const amt = off <= 0 ? c.stmt : c.inst[Math.min(5, off)] || 0;
    if (amt > 0.5) ev.push({ id: 'due-' + c.id, did: c.id, d: clamp(c.due), type: 'pay', title: c.name + ' son ödeme', bank: c.bank, amt, card: c, kind: 'card', future: off > 0, planAmt: off === 0 && planOn && c.revolve && alloc[c.id] != null ? alloc[c.id] : null });
  });
  d.loans.forEach((l) => {
    if (off < 0 || off >= l.left) return;
    const pa = off === 0 && planOn && alloc[l.id] != null && alloc[l.id] > l.pay + 1 ? alloc[l.id] : null;
    ev.push({ id: 'loan-' + l.id, did: l.id, d: clamp(l.day), type: 'pay', title: l.name + ' ' + (l.total - l.left + 1 + off) + '/' + l.total, bank: l.bank, amt: l.pay, kind: l.type === 'avans' ? 'avans' : 'loan', planAmt: pa });
  });
  d.kmh.forEach((k) => {
    if (k.bal <= 0.5 || off < 0) return;
    ev.push({ id: 'kmh-' + k.id, did: k.id, d: dim, type: 'pay', title: k.name + ' faizi', bank: k.bank, amt: k.bal * k.rate, kind: 'kmh', planAmt: off === 0 && planOn && alloc[k.id] != null ? alloc[k.id] : null });
  });
  d.budget.forEach((b) => {
    if (!b.day) return;
    const amt = off === 0 && b.actual != null ? b.actual : b.amt;
    if (b.kind === 'inc') ev.push({ id: 'inc-' + b.id, d: clamp(b.day), type: 'inc', title: b.name + (b.variable && !(off === 0 && b.actual != null) ? ' (tahmini)' : ''), emo: b.emo, amt, planAmt: null, variable: b.variable });
    else ev.push({ id: 'exp-' + b.id, d: clamp(b.day), type: 'pay', title: b.name, emo: b.emo, amt: b.amt, kind: 'bill', planAmt: null });
  });
  return ev;
}

// ---------- month close ----------
export function closeMonth(d: Data): { data: Data; report: CloseReport } {
  const ps = planState(d);
  const P = d.mPaid;
  let planned = 0, paid = 0;
  Object.keys(ps.alloc).forEach((id) => { planned += ps.alloc[id]; paid += P[id] || 0; });
  const closed: string[] = [], late: string[] = [];
  const cards: Card[] = d.cards.map((c) => {
    const p = P[c.id] || 0;
    const inst = c.inst.slice(1).concat([0]);
    let stmt: number, revolve = c.revolve;
    if (c.revolve) {
      const nb = c.stmt * (1 + c.rate) - p;
      if (p < minCardPay(c.stmt) - 0.5) late.push(c.name + ' asgari ödemesi yapılmadı → gecikme faizi riski');
      if (nb <= 0.5) { stmt = inst[0]; revolve = false; closed.push(c.name); } else stmt = nb;
    } else {
      if (p >= c.stmt - 0.5) stmt = inst[0] + Math.max(0, c.stmt - c.inst[0]);
      else { stmt = (c.stmt - p) * (1 + c.rate); revolve = true; late.push(c.name + ' ekstresi tam ödenmedi → faiz başladı, plana eklendi'); }
    }
    return { ...c, inst, stmt, revolve, used: Math.max(0, c.used - p) };
  });
  const loans: Loan[] = [];
  d.loans.forEach((l) => {
    const p = P[l.id] || 0;
    const nv = pvLoan(l) * (1 + l.rate) - p;
    if (nv <= 0.5) { closed.push(l.name); return; }
    if (p < l.pay - 0.5) late.push(l.name + ' taksiti eksik ödendi');
    const q = 1 - (nv * l.rate) / l.pay;
    let left = l.rate > 0 ? (q > 0 ? Math.ceil(-Math.log(q) / Math.log(1 + l.rate) - 1e-6) : l.left + 1) : Math.ceil(nv / l.pay - 1e-6);
    if (!isFinite(left) || left < 1) left = 1;
    loans.push({ ...l, left: Math.min(left, l.left + 6) });
  });
  const kmh: Kmh[] = d.kmh.map((k) => {
    const p = P[k.id] || 0;
    const nb = Math.max(0, k.bal * (1 + k.rate) - p);
    if (k.bal > 0.5 && nb <= 0.5) closed.push(k.name);
    if (k.bal > 0.5 && p < k.bal * k.rate - 0.5) late.push(k.name + ' faizi ödenmedi');
    return { ...k, bal: nb };
  });
  const { y, m } = parsePeriod(d.period);
  const report: CloseReport = { month: MF[m], next: MF[(m + 1) % 12], planned, paid, oldEnd: ps.endAbs, closed, late };
  const data: Data = {
    ...d, cards, loans, kmh, period: periodOfAbs(absOf(y, m) + 1), mPaid: {}, todo: {},
    budget: d.budget.map((b) => ({ ...b, actual: null })), lastClose: report,
  };
  return { data, report };
}

// ---------- transactions ----------
export function applyTx(d: Pick<Data, 'cards' | 'cash'>, x: Tx, sign: 1 | -1): Pick<Data, 'cards' | 'cash'> {
  if (x.src === 'cash') return { cards: d.cards, cash: d.cash + sign * x.amt };
  const a = -x.amt; const n = Math.max(1, x.n || 1);
  return {
    cash: d.cash,
    cards: d.cards.map((c) => c.id !== x.src ? c : {
      ...c,
      used: Math.max(0, c.used + sign * a),
      stmt: Math.max(0, c.stmt + (sign * a) / n),
      inst: n > 1 ? c.inst.map((v, i) => (i > 0 && i < n ? Math.max(0, v + (sign * a) / n) : v)) : c.inst,
    }),
  };
}

// ---------- plan note & todos ----------
export function planNote(d: Data, ps: ReturnType<typeof planState>): string {
  if (!ps.dpr || !ps.dpAvg) return '';
  const vars = ps.bt.inc.filter((b) => b.variable && b.actual != null && b.actual !== b.amt);
  if (!vars.length) return '';
  const delta = ps.bt.inc0 - ps.bt.incAvg;
  const dm = ps.dpr.months - ps.dpAvg.months;
  return vars.map((b) => b.name).join(', ') + ' bu ay ' + fmt0(delta) + (delta < 0 ? ' az' : ' fazla') + ' geldi → bu ayki ekstra ödeme ' + (delta < 0 ? 'azaltıldı' : 'artırıldı') + '; bitiş ' + (dm === 0 ? 'değişmedi.' : dm > 0 ? dm + ' ay ileri kaydı.' : -dm + ' ay öne çekildi.');
}

export type Todo = [string, string, string];
export function todos(d: Data, ps: ReturnType<typeof planState>, bestCard: Card | null, bestVade: number): Record<'day' | 'week' | 'month', Todo[]> {
  const TD: Record<'day' | 'week' | 'month', Todo[]> = { day: [], week: [], month: [] };
  if (!ps.dpr) return TD;
  const bud = (id: string) => d.budget.find((b) => b.id === id)?.amt || 0;
  const tn = ps.dpr.target0 ? ps.dpr.target0.name : 'en pahalı borç';
  const extra = Math.max(0, ps.bt.free0 - ps.dpr.mins0);
  if (bestCard) TD.day.push(['dd1', '💳', 'Harcamayı ' + bestCard.name + ' ile yap · ' + bestVade + ' gün vade']);
  if (bud('sigara')) TD.day.push(['dd2', '🚬', 'Sigara: bugün en fazla ' + fmt0(bud('sigara') / 30)]);
  if (bud('yemek')) TD.day.push(['dd3', '🍔', 'Bugün sipariş yok · evde ye']);
  if (!TD.day.length) TD.day.push(['dd4', '📝', 'Bugünkü harcamalarını gir']);
  TD.week.push(['dw1', '💸', tn + ' için ekstra ' + fmt0(extra / 4.3)]);
  if (bud('market')) TD.week.push(['dw2', '🛒', 'Market ' + fmt0(bud('market') / 4.3) + ' altında kalsın']);
  TD.week.push(['dw3', '📊', 'Haftalık özetini kontrol et']);
  TD.month.push(['dm1', '✅', 'Asgari ve taksitler: ' + fmt0(ps.dpr.mins0)]);
  if (d.budget.some((b) => b.variable)) TD.month.push(['dm2', '🎁', 'Değişken gelir gelince tutarı güncelle']);
  TD.month.push(['dm3', '📄', 'Yeni ekstreleri Güvercin’e yükle']);
  return TD;
}

// ---------- ids ----------
export const uid = (p = 'x') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
