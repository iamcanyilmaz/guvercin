/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRisk, isRiskReport } from '../src/lib/pdf/risk';
import { mergeRisk, recentApps, impliedRate, leftFor, estimateLoan } from '../src/core/risk';
import { emptyData } from '../src/core/demo';
import { pvLoan } from '../src/core/engine';

// Synthetic report in the layout pdf.js produces (no real person's data).
const FOOT = ['Bu rapor "E-imza" ile imzalanmıştır.', 'Türkiye Bankalar Birliği Risk Merkezi nezdinde yer alan güncel kayıtlara göre düzenlenmiştir.'];
const pages = [[
  'TÜRKİYE BANKALAR BİRLİĞİ', 'RİSK MERKEZİ RAPORU',
  'Adı Soyadı:   ÖRNEK KİŞİ   Rapor Tarihi:   10/01/2027', 'Müşteri TCKN:   00000000000   Başvuru Numarası:   X1',
  'KREDİLERİM ÖZET', 'KREDİ TÜRÜ   KREDİ ADEDİ   KREDİ LİMİTİ (TL)   BORÇ TOPLAMI (TL)', 'Kredi Kartı   2   70.000,00   12.000,00',
  '* Bireysel kredilere ait bilgiler, 08/01/2027 tarihindeki durumunuzu göstermektedir.',
  'KREDİLERİM DETAY',
  'TÜRKİYE İŞ BANKASI A.Ş.',
  'Son Güncelleme Tarihi   :   05/01/2027   Kullandırım Tutarı   :   40.000,00 TL',
  'Kredi Türü   :   İhtiyaç Kredisi   Gecikmeli Borç   :   0,00 TL',
  'Açılış Tarihi   :   15/07/2026   Toplam Borç   :   31.250,50 TL',
  'Son Güncelleme Tarihi   :   07/01/2027   Limit   :   50.000,00 TL',
  'Kredi Türü   :   Kredi Kartı   Kalan Toplam Taksit Tutarı   :   4.500,00 TL',
  'Gecikmeli Borç   :   1.200,00 TL',
  'Toplam Borç   :   12.000,00 TL',
  ...FOOT,
], [
  'Son Güncelleme Tarihi   :   07/01/2027   Limit   :   20.000,00 TL',
  'Kredi Türü   :   Kredili Mevduat Hesabı   Gecikmeli Borç   :   0,00 TL',
  'Açılış Tarihi   :   01/02/2024   Toplam Borç   :   3.400,00 TL',
  'KUVEYT TÜRK KATILIM BANKASI A.Ş.',
  'Son Güncelleme Tarihi   :   07/01/2027   Limit   :   20.000,00 TL',
  'Kredi Türü   :   Kredi Kartı   Kalan Toplam Taksit Tutarı   :   0,00 TL',
  'Gecikmeli Borç   :   0,00 TL',
  'Toplam Borç   :   0,00 TL',
  'BİREYSEL KREDİ BAŞVURU BİLGİLERİ',
  'BAŞVURU TARİHİ   ÜYE ADI   BAŞVURU KANALI   KREDİ TÜRÜ   KREDİ TUTARI',
  '02/01/2027   QNB BANK A.Ş.   Bilinmiyor   İhtiyaç Kredisi   -',
  '20/12/2026   ENPARA BANK A.Ş.   İnternet   İhtiyaç Kredisi   80.000,00 TL',
  '01/10/2026   DENİZBANK A Ş   Şube   Kredi Kartı   -',
  ...FOOT,
  'TELEFON VE İNTERNET GECİKMELİ FATURA BİLGİLERİ',
]];

test('detects and parses a risk report', () => {
  assert.equal(isRiskReport(pages[0]), true);
  const r = parseRisk(pages);
  assert.equal(r.date, '2027-01-10'); assert.equal(r.asOf, '2027-01-08');
  assert.equal(r.items.length, 4);
  const [loan, card, kmh, kt] = r.items;
  assert.deepEqual([loan.bank, loan.type, loan.amount, loan.debt, loan.opened], ['is', 'kredi', 40000, 31250.5, '2026-07-15']);
  assert.deepEqual([card.bank, card.type, card.limit, card.debt, card.late, card.instRemaining], ['is', 'kart', 50000, 12000, 1200, 4500]);
  assert.deepEqual([kmh.bank, kmh.type, kmh.limit, kmh.debt], ['is', 'kmh', 20000, 3400]); // record continues on page 2 under the same bank
  assert.deepEqual([kt.bank, kt.bankLabel, kt.type], ['diger', 'Kuveyt Türk Katılım Bankası', 'kart']);
  assert.equal(r.apps.length, 3);
  assert.deepEqual(r.apps[1], { date: '2026-12-20', bank: 'Enpara Bank', type: 'İhtiyaç Kredisi', amount: 80000 });
  // never extracts personal identifiers
  assert.ok(!JSON.stringify(r).includes('ÖRNEK KİŞİ') && !JSON.stringify(r).includes('00000000000'));
});

test('merges into data, idempotent, keeps confirmed details', () => {
  const r = parseRisk(pages);
  const a = mergeRisk(emptyData(new Date(2027, 0, 10)), r);
  assert.equal(a.data.cards.length, 2); assert.equal(a.data.loans.length, 1); assert.equal(a.data.kmh.length, 1);
  assert.deepEqual(a.summary.late, ['İş Bankası · kart gecikmede']);
  assert.equal(a.data.cards[0].revolve, true); // overdue → interest running
  assert.equal(recentApps(a.data).length, 2);
  // user confirms the loan: 2.300/ay, 14 left → rate implied from principal, then a new report only updates principal
  const l = a.data.loans[0]; const rate = impliedRate(31250.5, 2300, 14)!;
  assert.ok(Math.abs(pvLoan({ pay: 2300, rate, left: 14 }) - 31250.5) < 1);
  const confirmed = { ...a.data, loans: [{ ...l, pay: 2300, left: 14, total: 18, rate, src: 'manual' as const }] };
  const b = mergeRisk(confirmed, { ...r, items: r.items.map((i) => (i.type === 'kredi' ? { ...i, debt: 29500 } : i)) });
  assert.equal(b.summary.added, 0); assert.equal(b.data.loans[0].pay, 2300);
  assert.equal(b.data.loans[0].left, leftFor(29500, 2300, rate));
});

test('loan estimate and rate helpers', () => {
  const e = estimateLoan(40000, '2026-07-15', 31250.5, '2027-01-08');
  assert.ok(e.left >= 1 && e.total > e.left && e.pay > 0);
  assert.equal(impliedRate(10000, 1000, 10), 0); // interest-free
  assert.equal(impliedRate(0, 100, 3), null);
});
