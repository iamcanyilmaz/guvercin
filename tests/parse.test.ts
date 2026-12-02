/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectBank, detectKind, parseStatement, fold, parseAmount } from '../src/lib/pdf/parse';

const garanti = [['GARANTİ BBVA Bonus Kredi Kartı Hesap Özeti', 'Kart Numarası   5400 **** **** 2871', 'Hesap Kesim Tarihi   01.12.2026', 'Son Ödeme Tarihi   09.12.2026', 'Dönem Borcu   14.320,40 TL', 'Asgari Ödeme Tutarı   2.864,08 TL', 'Kart Limiti   60.000,00 TL', 'Kullanılabilir Limit   38.550,00 TL', 'Akdi Faiz Oranı   %4,25']];

test('fold', () => { assert.equal(fold('DÖNEM BORCU İşlem'), 'donem borcu islem'); });
test('amount', () => { assert.equal(parseAmount('Toplam: 1.234.567,89 TL'), 1234567.89); assert.equal(parseAmount('yok'), null); });
test('garanti sample', () => {
  const r = parseStatement(garanti);
  assert.equal(r.bank, 'garanti'); assert.equal(r.cardName, 'Bonus'); assert.equal(r.last4, '2871');
  assert.deepEqual(r.cut, { d: 1, m: 12, y: 2026 }); assert.deepEqual(r.due, { d: 9, m: 12, y: 2026 });
  assert.equal(r.stmt, 14320.4); assert.equal(r.min, 2864.08); assert.equal(r.limit, 60000); assert.equal(r.avail, 38550); assert.equal(r.rate, 0.0425);
  assert.deepEqual(r.missing, []);
});
test('value on next line', () => {
  const r = parseStatement([['Akbank Axess', 'Son Ödeme Tarihi', '04/01/2027', 'Hesap Özeti Borcu', '9.785,15']]);
  assert.equal(r.bank, 'akbank'); assert.deepEqual(r.due, { d: 4, m: 1, y: 2027 }); assert.equal(r.stmt, 9785.15);
});
test('kinds', () => {
  assert.equal(detectKind(garanti[0].join('\n')), 'ekstre');
  assert.equal(detectKind('Türkiye Bankalar Birliği Risk Merkezi Kişi Risk Raporu kredi'), 'risk');
  assert.equal(detectKind('ENERJİSA Fatura tutarı'), 'unknown');
  assert.equal(detectBank('YAPI KREDİ BANKASI WorldCard'), 'yk');
});

import { parseSms } from '../src/lib/pdf/parse';
test('sms paste', () => {
  const a = parseSms('Bonus kartinizin hesap ozeti kesildi. Donem borcu: 14.320,40 TL, asgari odeme: 2.864,08 TL. Son odeme tarihi 09.12.2026');
  assert.equal(a.stmt, 14320.4); assert.equal(a.min, 2864.08); assert.deepEqual(a.due, { d: 9, m: 12, y: 2026 });
  const b = parseSms('Axess ekstreniz 9.785,15 TL. Son ödeme 04/01/2027. Asgari 1.957,03 TL');
  assert.equal(b.stmt, 9785.15); assert.equal(b.min, 1957.03); assert.deepEqual(b.due, { d: 4, m: 1, y: 2027 });
  assert.equal(parseSms('merhaba').stmt, null);
});
