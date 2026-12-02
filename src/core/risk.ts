import type { BankId, Card, Data, Kmh, Loan } from './types';
import { BANKS } from './banks';
import { pvLoan, uid } from './engine';

/** Minimal shape of a parsed report (mirrors lib/pdf/risk.ts without importing UI-side code). */
export interface RiskItemIn { bank: BankId; bankLabel: string; type: 'kart' | 'kredi' | 'kmh' | 'diger'; opened: string | null; amount: number | null; limit: number | null; debt: number; late: number; instRemaining: number | null }
export interface RiskIn { date: string | null; asOf: string | null; items: RiskItemIn[]; apps: { date: string; bank: string; type: string; amount: number | null }[] }

export const DEFAULT_LOAN_RATE = 0.035;
export const DEFAULT_CARD_RATE = 0.0425;

const monthsBetween = (a: string, b: string) => { const [y1, m1, d1] = a.split('-').map(Number); const [y2, m2, d2] = b.split('-').map(Number); return Math.max(0, (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0)); };

/** Annuity payment for principal P, monthly rate r, n months. */
export const annuity = (P: number, r: number, n: number) => (r > 0 ? (P * r) / (1 - Math.pow(1 + r, -n)) : P / n);

/** Monthly rate implied by remaining principal, installment and installments left (bisection). */
export function impliedRate(principal: number, pay: number, left: number): number | null {
  if (!(principal > 0 && pay > 0 && left > 0)) return null;
  if (pay * left <= principal * 1.0005) return 0; // interest-free (campaign) or data mismatch
  let lo = 1e-6, hi = 0.25;
  for (let k = 0; k < 80; k++) { const mid = (lo + hi) / 2; if (pvLoan({ pay, rate: mid, left }) > principal) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/** Remaining installments given principal, payment and rate. */
export function leftFor(principal: number, pay: number, r: number): number {
  if (r <= 0) return Math.max(1, Math.ceil(principal / pay - 1e-6));
  const q = 1 - (principal * r) / pay;
  return q > 0 ? Math.max(1, Math.ceil(-Math.log(q) / Math.log(1 + r) - 1e-6)) : 120;
}

/**
 * Best-effort loan estimate from report facts (drawn amount, opening date, remaining principal).
 * Assumes a typical rate and finds the term that reproduces the remaining principal. Marked as estimate (src 'risk').
 */
export function estimateLoan(amount: number | null, opened: string | null, principal: number, asOf: string) {
  const r = DEFAULT_LOAN_RATE;
  const k = opened ? monthsBetween(opened, asOf) : 0;
  if (!amount || amount <= principal + 1 || k === 0) {
    const n = 24; return { pay: annuity(principal, r, n), left: n, total: n + k, rate: r };
  }
  let best = { n: 24, err: Infinity };
  for (let n = k + 1; n <= 120; n++) {
    const pay = annuity(amount, r, n);
    const bal = amount * Math.pow(1 + r, k) - (pay * (Math.pow(1 + r, k) - 1)) / r;
    const err = Math.abs(bal - principal);
    if (err < best.err) best = { n, err };
  }
  const left = Math.max(1, best.n - k);
  return { pay: annuity(principal, r, left), left, total: best.n, rate: r };
}

const nearest = <T,>(list: T[], val: (x: T) => number, target: number | null) =>
  target == null ? list[0] : list.slice().sort((a, b) => Math.abs(val(a) - target) - Math.abs(val(b) - target))[0];

export interface MergeSummary { cards: number; loans: number; kmh: number; added: number; updated: number; late: string[] }

/** Merge a parsed report into user data. Balances come from the report; user-confirmed details (dates, installments) are kept. */
export function mergeRisk(d: Data, rep: RiskIn): { data: Data; summary: MergeSummary } {
  const asOf = rep.asOf || rep.date || new Date().toISOString().slice(0, 10);
  const cards = d.cards.map((c) => ({ ...c })); const loans = d.loans.map((l) => ({ ...l })); const kmh = d.kmh.map((k) => ({ ...k }));
  const used = new Set<string>(); let added = 0, updated = 0; const late: string[] = [];
  const name = (it: RiskItemIn) => (it.bank === 'diger' ? it.bankLabel : BANKS[it.bank].short);

  rep.items.forEach((it) => {
    if (it.late > 0.5) late.push(name(it) + ' · ' + (it.type === 'kart' ? 'kart' : it.type === 'kmh' ? 'ek hesap' : 'kredi') + ' gecikmede');
    if (it.type === 'kart') {
      const cand = cards.filter((c) => c.bank === it.bank && !used.has(c.id));
      const exact = cand.find((c) => it.limit != null && Math.abs(c.limit - it.limit) < 1);
      const m = exact || (cand.length === 1 ? cand[0] : it.limit != null && cand.length ? nearest(cand, (c) => c.limit, it.limit) : undefined);
      if (m) {
        used.add(m.id); updated++;
        m.limit = it.limit ?? m.limit; m.used = it.debt; m.late = it.late;
        if (m.src === 'risk') m.stmt = Math.min(m.stmt || it.debt, it.debt);
        if (it.late > 0.5) m.revolve = true;
      } else {
        const c: Card = { id: uid('c'), bank: it.bank, name: name(it) + ' kart', limit: it.limit ?? Math.max(it.debt, 1000), cut: 15, due: 25, rate: DEFAULT_CARD_RATE, revolve: it.late > 0.5, stmt: it.debt, used: it.debt, inst: [0, 0, 0, 0, 0, 0], src: 'risk', late: it.late };
        cards.push(c); used.add(c.id); added++;
      }
    } else if (it.type === 'kredi') {
      if (it.debt <= 0.5) return; // closed loan
      const cand = loans.filter((l) => l.type === 'kredi' && l.bank === it.bank && !used.has(l.id));
      const m = cand.find((l) => (it.amount != null && l.amount != null && Math.abs(l.amount - it.amount) < 1) || (it.opened && l.opened === it.opened)) || (cand.length === 1 ? cand[0] : undefined);
      if (m) {
        used.add(m.id); updated++;
        m.principal = it.debt; m.amount = it.amount ?? m.amount; m.opened = it.opened ?? m.opened;
        if (m.src === 'risk') { const e = estimateLoan(it.amount, it.opened, it.debt, asOf); Object.assign(m, { pay: e.pay, left: e.left, total: e.total, rate: e.rate }); }
        else m.left = Math.min(m.total, leftFor(it.debt, m.pay, m.rate));
      } else {
        const e = estimateLoan(it.amount, it.opened, it.debt, asOf);
        const day = it.opened ? Math.min(28, Number(it.opened.slice(8, 10))) : 15;
        const l: Loan = { id: uid('l'), type: 'kredi', bank: it.bank, name: name(it) + ' ihtiyaç kredisi', pay: e.pay, left: e.left, total: e.total, rate: e.rate, day, src: 'risk', principal: it.debt, amount: it.amount ?? undefined, opened: it.opened ?? undefined };
        loans.push(l); used.add(l.id); added++;
      }
    } else if (it.type === 'kmh') {
      const cand = kmh.filter((k) => k.bank === it.bank && !used.has(k.id));
      const m = cand.find((k) => it.limit != null && Math.abs(k.limit - it.limit) < 1) || (cand.length === 1 ? cand[0] : undefined);
      if (m) { used.add(m.id); updated++; m.limit = it.limit ?? m.limit; m.bal = it.debt; }
      else { const k: Kmh = { id: uid('k'), bank: it.bank, name: name(it) + ' Ek Hesap', limit: it.limit ?? 0, bal: it.debt, rate: DEFAULT_CARD_RATE, src: 'risk' }; kmh.push(k); used.add(k.id); added++; }
    }
  });
  const count = (t: RiskItemIn['type']) => rep.items.filter((i) => i.type === t && (t !== 'kredi' || i.debt > 0.5)).length;
  return {
    data: { ...d, cards, loans, kmh, risk: { date: rep.date || asOf, asOf, apps: rep.apps }, imported: { ...d.imported, risk: true } },
    summary: { cards: count('kart'), loans: count('kredi'), kmh: count('kmh'), added, updated, late },
  };
}

/** Credit applications within `days` before the report date. */
export function recentApps(d: Data, days = 30) {
  if (!d.risk) return [];
  const ref = new Date(d.risk.date + 'T12:00:00').getTime();
  return d.risk.apps.filter((a) => { const t = new Date(a.date + 'T12:00:00').getTime(); return ref - t >= 0 && ref - t <= days * 86400000; });
}
