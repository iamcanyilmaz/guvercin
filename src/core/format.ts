// Turkish number formatting without relying on Intl locale data (Hermes builds may lack it).
const group = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export function nf(n: number): string {
  const a = Math.abs(n);
  const fixed = (Math.round(a * 100) / 100).toFixed(2);
  const [i, d] = fixed.split('.');
  return group(i) + ',' + d;
}
export const fmt = (n: number) => nf(n) + ' ₺';
export const fmt0 = (n: number) => group(String(Math.round(Math.abs(n)))) + ' ₺';
export const signed = (n: number) => (n < 0 ? '−' : '+') + fmt(n);
export const int = (n: number) => group(String(Math.round(Math.abs(n))));

/** Split for big amount display: integer part / decimal part with currency */
export function money(n: number): { i: string; d: string } {
  const s = nf(n);
  const k = s.lastIndexOf(',');
  return { i: (n < 0 ? '−' : '') + s.slice(0, k), d: s.slice(k) + ' ₺' };
}
export function short(n: number): string {
  if (n <= 0) return '0';
  const v = Math.round(n / 100) / 10;
  return String(v).replace('.', ',') + 'B';
}
/** Parse user-typed Turkish number: "12.500,75" → 12500.75 */
export function parseNum(v: string | number): number {
  if (typeof v === 'number') return v;
  const s = String(v).replace(/\s|₺/g, '').replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s);
  return isFinite(n) ? n : 0;
}
/** Live formatting for numeric inputs (integer amounts) */
export function typeAmount(v: string, maxDigits = 8): string {
  const d = v.replace(/\D/g, '').slice(0, maxDigits);
  return d ? group(String(Number(d))) : '';
}
export function typeRate(v: string): string {
  return v.replace(/[^0-9,]/g, '').replace(/,(?=.*,)/g, '').slice(0, 5);
}
export const pct = (r: number) => String(Math.round(r * 10000) / 100).replace('.', ',');

export const MF = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const MS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
export const WD = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

/** Turkish dative-ish suffix for "ayın N'i" */
export function daySuffix(n: number): string {
  if (n % 10 === 0) return n === 20 || n === 50 ? '’si' : n === 30 || n === 10 ? '’u' : '’ı';
  return ['', '’i', '’si', '’ü', '’ü', '’i', '’sı', '’si', '’i', '’u'][n % 10];
}
