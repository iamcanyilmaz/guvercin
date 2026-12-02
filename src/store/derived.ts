import { useMemo } from 'react';
import { useStore } from './store';
import { cardInfo, collectDebts, dayKey, monthAt, nameAbs, periodOf, planNote, planState, pvLoan, todos, type CardInfo } from '@/core/engine';
import type { Card, Data } from '@/core/types';

export type CardX = Card & CardInfo;
export const FREE_CARDS = 2;

export function derive(d: Data, pro: boolean, today = new Date()) {
  const cards: CardX[] = d.cards.map((c) => ({ ...c, ...cardInfo(c, today) }));
  const byVade = cards.slice().sort((a, b) => b.vade - a.vade);
  const best = byVade[0] || null;
  const nearest = cards.slice().sort((a, b) => a.dueIn - b.dueIn)[0] || null;
  const nearRev = cards.filter((c) => c.revolve).sort((a, b) => a.dueIn - b.dueIn)[0] || null;
  const ps = planState(d);
  const dRes = ps.dpr || ps.SC.aval;
  const kmhTot = d.kmh.reduce((s, k) => s + k.bal, 0);
  const cardDebt = d.cards.reduce((s, c) => s + c.used, 0);
  const loanRemain = d.loans.reduce((s, l) => s + l.pay * l.left, 0);
  const loanPrincipal = d.loans.reduce((s, l) => s + pvLoan(l), 0);
  const assets = d.cash + d.savings;
  const debtAll = cardDebt + loanRemain + kmhTot;
  const stmtTot = d.cards.reduce((s, c) => s + c.stmt, 0);
  const stmtPaid = d.cards.reduce((s, c) => s + Math.min(c.stmt, d.mPaid[c.id] || 0), 0);
  const revolveTotal = d.cards.filter((c) => c.revolve).reduce((s, c) => s + c.stmt, 0);
  const TD = todos(d, ps, best, best ? best.vade : 0);
  const note = planNote(d, ps);
  const estCards = cards.filter((c) => c.src === 'risk');
  const lockedIds = pro ? [] : cards.slice(FREE_CARDS).map((c) => c.id);
  const isPastPeriod = periodOf(today) > d.period; // an earlier month is still open → close it
  const todo = d.todoDay === dayKey(today) ? d.todo : {};
  const end = (short = false) => (ps.has ? monthAt(ps.curAbs, dRes.months, short) : '');
  return { cards, byVade, best, nearest, nearRev, ps, dRes, kmhTot, cardDebt, loanRemain, loanPrincipal, assets, debtAll, stmtTot, stmtPaid, revolveTotal, TD, note, estCards, lockedIds, isPastPeriod, end, todo, nameAbs, debts: collectDebts(d) };
}
export type Derived = ReturnType<typeof derive>;

export function useDerived(): Derived {
  const d = useStore((s) => s.data);
  const pro = useStore((s) => s.settings.pro);
  const day = new Date().toDateString();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => derive(d, pro), [d, pro, day]);
}
