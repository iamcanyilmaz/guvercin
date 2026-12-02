import type { BankId } from '@/core/types';

/** Lower-case + strip Turkish diacritics so keyword matching is robust to PDF text quirks. */
export function fold(s: string): string {
  return s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase()
    .replace(/[çÇ]/g, 'c').replace(/[ğĞ]/g, 'g').replace(/[ıİ]/g, 'i').replace(/[öÖ]/g, 'o').replace(/[şŞ]/g, 's').replace(/[üÜ]/g, 'u').replace(/[âÂ]/g, 'a').replace(/[îÎ]/g, 'i').replace(/[ûÛ]/g, 'u')
    .replace(/\s+/g, ' ');
}

const AMT = /(-?\d{1,3}(?:\.\d{3})*,\d{2}|-?\d+,\d{2})/;
const DATE = /(\d{1,2})[./](\d{1,2})[./](\d{2,4})/;
export const parseAmount = (s: string) => { const m = s.match(AMT); return m ? parseFloat(m[1].replace(/\./g, '').replace(',', '.')) : null; };
export const parseDate = (s: string) => { const m = s.match(DATE); if (!m) return null; const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return { d: +m[1], m: +m[2], y }; };

const BANK_KEYS: [BankId, string[]][] = [
  ['garanti', ['garanti bbva', 'garanti bankasi', 'bonus card', 'bonus kredi', 'garantibbva']],
  ['akbank', ['akbank', 'axess', 'wings card']],
  ['yk', ['yapi kredi', 'yapi ve kredi', 'yapikredi', 'worldcard', 'world card']],
  ['is', ['is bankasi', 'isbank', 'maximum kart', 'maximum card', 'turkiye is bankasi']],
  ['ziraat', ['ziraat', 'bankkart']],
  ['vakif', ['vakifbank', 'vakiflar bankasi', 'vakif katilim']],
  ['halk', ['halkbank', 'halk bankasi', 'paraf']],
  ['qnb', ['qnb', 'finansbank', 'cardfinans']],
  ['deniz', ['denizbank']],
  ['teb', ['turk ekonomi bankasi', 'teb ']],
  ['ing', ['ing bank', 'ing turkiye']],
  ['enpara', ['enpara']],
  ['hadi', ['hadi kart', 'hadi.com', 'hadi ']],
  ['odea', ['odeabank', 'odea bank']],
];
const CARD_NAMES: [string, string][] = [['bonus', 'Bonus'], ['axess', 'Axess'], ['wings', 'Wings'], ['worldcard', 'World'], ['world', 'World'], ['maximum', 'Maximum'], ['bankkart', 'Bankkart'], ['paraf', 'Paraf'], ['cardfinans', 'CardFinans'], ['hadi', 'Hadi Kart'], ['enpara', 'Enpara Kart']];

export function detectBank(text: string): BankId | null {
  const f = fold(text);
  let best: BankId | null = null; let pos = Infinity;
  BANK_KEYS.forEach(([id, keys]) => keys.forEach((k) => { const i = f.indexOf(k); if (i >= 0 && i < pos) { pos = i; best = id; } }));
  return best;
}

export type DocKind = 'risk' | 'ekstre' | 'unknown';
export function detectKind(text: string): DocKind {
  const f = fold(text);
  if (f.includes('risk merkezi') && (f.includes('rapor') || f.includes('kredi'))) return 'risk';
  const hits = ['hesap kesim', 'son odeme', 'asgari odeme', 'donem borcu', 'hesap ozeti', 'ekstre'].filter((k) => f.includes(k)).length;
  return hits >= 2 ? 'ekstre' : 'unknown';
}

export interface StatementResult {
  bank: BankId | null; cardName: string | null; last4: string | null;
  cut: { d: number; m: number; y: number } | null; due: { d: number; m: number; y: number } | null;
  stmt: number | null; min: number | null; limit: number | null; avail: number | null; rate: number | null;
  missing: string[];
}

/** Find a value for any of the labels: same line after the label, else the next line. */
function find<T>(lines: string[], folded: string[], labels: string[], read: (s: string) => T | null, exclude: string[] = []): T | null {
  for (let i = 0; i < folded.length; i++) {
    const f = folded[i];
    const lab = labels.find((l) => f.includes(l));
    if (!lab || exclude.some((x) => f.includes(x))) continue;
    const after = lines[i].slice(Math.max(0, f.indexOf(lab) + lab.length - 2));
    const v = read(after.slice(Math.min(after.length, lab.length > 2 ? 2 : 0))) ?? read(after);
    if (v != null) return v;
    if (i + 1 < lines.length) { const v2 = read(lines[i + 1]); if (v2 != null) return v2; }
  }
  return null;
}

export function parseStatement(pages: string[][]): StatementResult {
  const lines = pages.flat();
  const folded = lines.map(fold);
  const all = lines.join('\n');
  const bank = detectBank(all);
  const fAll = fold(all);
  const cn = CARD_NAMES.find(([k]) => fAll.includes(k));
  const l4 = all.match(/(?:\*{2,}|X{2,}|x{2,}|•{2,})[\s*Xx•]*(\d{4})\b/);
  const r: StatementResult = {
    bank, cardName: cn ? cn[1] : null, last4: l4 ? l4[1] : null,
    cut: find(lines, folded, ['hesap kesim tarihi', 'kesim tarihi', 'ekstre kesim tarihi', 'hesap ozeti tarihi', 'ekstre tarihi'], parseDate),
    due: find(lines, folded, ['son odeme tarihi', 'son odeme gunu'], parseDate),
    stmt: find(lines, folded, ['donem borcu', 'hesap ozeti borcu', 'ekstre borcu', 'guncel donem borcu', 'odenmesi gereken tutar', 'toplam borc', 'odenecek toplam tutar'], parseAmount, ['onceki donem', 'gecmis donem']),
    min: find(lines, folded, ['asgari odeme tutari', 'asgari odeme'], parseAmount),
    limit: find(lines, folded, ['kart limiti', 'toplam kart limiti', 'kredi karti limiti', 'toplam limit', 'hesap limiti'], parseAmount, ['kullanilabilir', 'nakit']),
    avail: find(lines, folded, ['kullanilabilir limit', 'kalan limit'], parseAmount),
    rate: find(lines, folded, ['akdi faiz orani', 'alisveris faiz orani', 'akdi faiz'], (s) => { const m = s.match(/%\s*(\d+[.,]\d+)|(\d+[.,]\d+)\s*%/); return m ? parseFloat((m[1] || m[2]).replace(',', '.')) / 100 : null; }),
    missing: [],
  };
  ([['cut', 'kesim tarihi'], ['due', 'son ödeme tarihi'], ['stmt', 'dönem borcu'], ['limit', 'kart limiti']] as const).forEach(([k, l]) => { if (r[k] == null) r.missing.push(l); });
  return r;
}

/** Length-preserving fold (index positions map back to the original text). */
export function foldKeep(s: string): string {
  return s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase()
    .replace(/[çÇ]/g, 'c').replace(/[ğĞ]/g, 'g').replace(/[ıİ]/g, 'i').replace(/[öÖ]/g, 'o').replace(/[şŞ]/g, 's').replace(/[üÜ]/g, 'u').replace(/[âÂ]/g, 'a').replace(/[îÎ]/g, 'i').replace(/[ûÛ]/g, 'u');
}

/**
 * Statement facts from a bank SMS / notification text the user pasted
 * (e.g. "Hesap özetiniz kesildi. Dönem borcu 14.320,40 TL, asgari 2.864,08 TL, son ödeme 09.12.2026").
 */
export function parseSms(text: string): { stmt: number | null; min: number | null; due: { d: number; m: number; y: number } | null } {
  const f = foldKeep(text);
  const after = (keys: string[], re: RegExp) => {
    for (const k of keys) { const i = f.indexOf(k); if (i >= 0) { const m = text.slice(i + k.length, i + k.length + 60).match(re); if (m) return m[0]; } }
    return null;
  };
  const AMT_G = /-?\d{1,3}(?:\.\d{3})*,\d{2}|-?\d+,\d{2}/;
  const DATE_G = /\d{1,2}[./]\d{1,2}[./]\d{2,4}/;
  const stmtS = after(['donem borcu', 'ekstre borcu', 'hesap ozeti borcu', 'hesap ozeti tutari', 'ekstre tutari', 'toplam borc', 'guncel borc', 'borcunuz', 'odenecek tutar'], AMT_G);
  const minS = after(['asgari odeme tutari', 'asgari odeme', 'asgari tutar', 'asgari'], AMT_G);
  const dueS = after(['son odeme tarihi', 'son odeme', 'son odeme gunu'], DATE_G);
  let stmt = stmtS ? parseAmount(stmtS) : null;
  if (stmt == null) { const all = (text.match(new RegExp(AMT_G.source, 'g')) || []).map((x) => parseAmount(x) || 0); if (all.length) stmt = Math.max(...all); }
  return { stmt, min: minS ? parseAmount(minS) : null, due: parseDate(dueS || (text.match(DATE_G) || [''])[0]) };
}
