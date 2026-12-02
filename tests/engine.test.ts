/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoData, emptyData } from '../src/core/demo';
import type { Data } from '../src/core/types';
import { cardInfo, closeMonth, planState, applyTx, eventsFor, pvLoan, absOfPeriod, nameAbs } from '../src/core/engine';
import { fmt0, money, nf, parseNum, typeAmount, daySuffix } from '../src/core/format';

const T = new Date(2026, 11, 2);

test('format', () => {
  assert.equal(nf(42850), '42.850,00');
  assert.equal(fmt0(-1284.6), '1.285 ₺');
  assert.deepEqual(money(-1234.5), { i: '−1.234', d: ',50 ₺' });
  assert.equal(parseNum('12.500,75'), 12500.75);
  assert.equal(typeAmount('12a500'), '12.500');
  assert.equal(daySuffix(15), '’i'); assert.equal(daySuffix(20), '’si'); assert.equal(daySuffix(3), '’ü');
});

test('card dates match prototype', () => {
  const d = demoData(T);
  const bonus = cardInfo(d.cards[0], T);
  assert.equal(bonus.vade, 38); assert.equal(bonus.lastCut, 'Dün');
  const axess = cardInfo(d.cards[2], T);
  assert.equal(axess.dueIn, 2);
});

test('plan numbers match prototype v1.1', () => {
  const d = demoData(T);
  const ps = planState(d);
  assert.equal(Math.round(ps.bt.free0), 25660);
  assert.equal(ps.SC.aval.months, 8);
  assert.equal(Math.round(ps.SC.aval.interest), 23602);
  assert.equal(ps.SC.aval.target0?.name, 'Hadi Kart');
  assert.equal(Math.round(ps.total), 158345);
});

test('month close: paying per plan keeps end date', () => {
  let d = { ...demoData(T), plan: 'aval' as const };
  const ps = planState(d);
  d = { ...d, mPaid: { ...ps.alloc, bonus: d.cards[0].stmt } };
  const { data, report } = closeMonth(d);
  assert.equal(data.period, '2027-01');
  assert.equal(Math.round(report.paid), Math.round(report.planned));
  const ps2 = planState(data);
  assert.equal(ps2.endAbs, report.oldEnd);
  assert.deepEqual(report.late, []);
});

test('month close: no payment pushes end and lists late items', () => {
  const d = { ...demoData(T), plan: 'aval' as const };
  const { data, report } = closeMonth(d);
  const ps2 = planState(data);
  assert.ok((ps2.endAbs as number) > (report.oldEnd as number));
  assert.ok(report.late.length >= 5);
  assert.equal(data.cards.find((c) => c.id === 'bonus')!.revolve, true);
});

test('following the plan reaches debt free', () => {
  let d: Data = { ...demoData(T), plan: 'aval' };
  for (let k = 0; k < 20; k++) {
    const ps = planState(d); if (!ps.has) break;
    const mp: Record<string, number> = { ...ps.alloc };
    d.cards.forEach((c) => { if (!c.revolve) mp[c.id] = c.stmt; });
    d = closeMonth({ ...d, mPaid: mp }).data;
  }
  assert.equal(planState(d).has, false);
  assert.equal(nameAbs(absOfPeriod(d.period) - 1), 'Temmuz 2027');
});

test('tx apply/revert is symmetric', () => {
  const d = demoData(T);
  const x = { id: 'a', name: 'x', cat: 'market', src: 'world', date: T.toISOString(), amt: -900, n: 3 };
  const a = applyTx(d, x, 1); const b = applyTx(a, x, -1);
  assert.deepEqual(b.cards.find((c) => c.id === 'world'), d.cards.find((c) => c.id === 'world'));
  const c = applyTx(d, { ...x, src: 'cash', amt: 500 }, 1);
  assert.equal(c.cash, d.cash + 500);
});

test('calendar events', () => {
  const d = { ...demoData(T), plan: 'aval' as const };
  const ps = planState(d);
  const ev = eventsFor(d, 2026, 11, ps.alloc, true);
  const hadi = ev.find((e) => e.id === 'due-hadi')!;
  assert.equal(hadi.d, 16); assert.equal(Math.round(hadi.planAmt!), 6031);
  assert.ok(ev.find((e) => e.id === 'kmh-kmh')!.d === 31);
  const feb = eventsFor(d, 2027, 1, ps.alloc, true);
  assert.ok(feb.find((e) => e.id === 'kmh-kmh')!.d === 28);
});

test('empty data is safe', () => {
  const d = emptyData(T); const ps = planState(d);
  assert.equal(ps.has, false); assert.equal(ps.SC.aval.months, 0);
  assert.equal(eventsFor(d, 2026, 11, {}, false).filter((e) => e.type === 'pay').length, 0);
  assert.equal(Math.round(pvLoan({ pay: 100, rate: 0, left: 3 })), 300);
});
