import type { BudgetItem, Data } from './types';
import { periodOf } from './engine';

export const TEMPLATE_BUDGET: BudgetItem[] = [
  { id: 'maas', kind: 'inc', name: 'Maaş', emo: 'maas', amt: 0, variable: false, actual: null, day: 1 },
  { id: 'prim', kind: 'inc', name: 'Prim / ek gelir', emo: 'harclik', amt: 0, variable: true, actual: null },
  { id: 'kira', kind: 'exp', name: 'Kira / aidat', emo: 'fatura', amt: 0 },
  { id: 'market', kind: 'exp', name: 'Market', emo: 'market', amt: 0 },
  { id: 'fatura', kind: 'exp', name: 'Faturalar', emo: 'fatura', amt: 0 },
  { id: 'ulasim', kind: 'exp', name: 'Ulaşım', emo: 'ulasim', amt: 0 },
];

export function emptyData(today = new Date()): Data {
  return {
    cards: [], loans: [], kmh: [], budget: TEMPLATE_BUDGET.map((b) => ({ ...b })), tx: [], cash: 0, savings: 0,
    period: periodOf(today), mPaid: {}, paidFlags: {}, plan: null, todo: {}, todoDay: '', lastClose: null, imported: {},
  };
}

/** Sample profile used by "Örnek verilerle gez" — clearly a demo, never mixed with real data. */
export function demoData(today = new Date()): Data {
  const iso = (dOff: number, h: number, m: number) => { const d = new Date(today); d.setDate(d.getDate() + dOff); d.setHours(h, m, 0, 0); return d.toISOString(); };
  return {
    cards: [
      { id: 'bonus', bank: 'garanti', name: 'Bonus', limit: 60000, cut: 1, due: 9, last4: '2871', rate: 0.0423, revolve: false, stmt: 14320.4, used: 21450, inst: [4200, 3850, 3850, 2100, 1400, 900], src: 'ekstre' },
      { id: 'world', bank: 'yk', name: 'World', limit: 45000, cut: 15, due: 25, last4: '6604', rate: 0.041, revolve: true, stmt: 11420, used: 31200, inst: [3100, 3100, 2650, 2650, 1200, 0], src: 'ekstre' },
      { id: 'axess', bank: 'akbank', name: 'Axess', limit: 30000, cut: 24, due: 4, last4: '3159', rate: 0.0423, revolve: true, stmt: 9785.15, used: 26850, inst: [2850, 2850, 2850, 2400, 2400, 1150], src: 'risk' },
      { id: 'hadi', bank: 'hadi', name: 'Hadi Kart', limit: 35000, cut: 6, due: 16, last4: '7720', rate: 0.0442, revolve: true, stmt: 26272, used: 28900, inst: [2400, 2400, 1800, 1800, 0, 0], src: 'risk' },
    ],
    loans: [
      { id: 'tna', type: 'kredi', bank: 'garanti', name: 'Garanti ihtiyaç kredisi', pay: 8775, left: 6, total: 12, rate: 0.036, day: 26, src: 'manual' },
      { id: 'odea', type: 'kredi', bank: 'odea', name: 'Odea ihtiyaç kredisi', pay: 4180, left: 14, total: 24, rate: 0.029, day: 10, src: 'risk' },
      { id: 'avans', type: 'avans', bank: 'yk', card: 'world', name: 'World nakit avans', pay: 1985, left: 6, total: 9, rate: 0.0425, day: 25, src: 'ekstre' },
    ],
    kmh: [{ id: 'kmh', bank: 'akbank', name: 'Akbank Ek Hesap', limit: 10000, bal: 6400, rate: 0.0425, src: 'risk' }],
    budget: [
      { id: 'maas', kind: 'inc', name: 'Maaş', emo: 'maas', amt: 38500, variable: false, actual: null, day: 1 },
      { id: 'prim', kind: 'inc', name: 'Prim', emo: 'harclik', amt: 6000, variable: true, actual: null, day: 20 },
      { id: 'free', kind: 'inc', name: 'Freelance', emo: 'freelance', amt: 4500, variable: true, actual: null, day: 12 },
      { id: 'arac', kind: 'exp', name: 'Araç taksiti', emo: 'arac', amt: 6850, day: 18 },
      { id: 'market', kind: 'exp', name: 'Market', emo: 'market', amt: 7500 },
      { id: 'fatura', kind: 'exp', name: 'Fatura & internet', emo: 'fatura', amt: 1650, day: 22 },
      { id: 'yemek', kind: 'exp', name: 'Yemek siparişi', emo: 'yemek', amt: 2500 },
      { id: 'sigara', kind: 'exp', name: 'Sigara', emo: 'sigara', amt: 3000 },
      { id: 'ulasim', kind: 'exp', name: 'Ulaşım', emo: 'ulasim', amt: 1200 },
      { id: 'abonelik', kind: 'exp', name: 'Abonelikler', emo: 'abonelik', amt: 640 },
    ],
    tx: [
      { id: 't1', name: 'Migros', cat: 'market', src: 'bonus', date: iso(0, 9, 12), amt: -1284.6, n: 1 },
      { id: 't2', name: 'Otobüs', cat: 'ulasim', src: 'cash', date: iso(0, 8, 5), amt: -25, n: 1 },
      { id: 't3', name: 'Getir', cat: 'yemek', src: 'hadi', date: iso(-1, 21, 40), amt: -342.5, n: 1 },
      { id: 't4', name: 'Spotify', cat: 'abonelik', src: 'world', date: iso(-1, 0, 1), amt: -115, n: 1 },
    ],
    cash: 42850, savings: 56087,
    period: periodOf(today), mPaid: {}, paidFlags: {}, plan: null, todo: {}, todoDay: '', lastClose: null, imported: { demo: true },
  };
}
