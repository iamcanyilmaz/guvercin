import type { BankId, RiskApp } from '@/core/types';
import { detectBank, foldKeep, parseAmount } from './parse';

/**
 * TBB Risk Merkezi report parser (e-Devlet "Risk Merkezi Raporu").
 * Reads only credit facts — never the holder's name, TCKN or application number.
 */
export type RiskType = 'kart' | 'kredi' | 'kmh' | 'diger';
export interface RiskItem {
  bank: BankId; bankLabel: string; type: RiskType; typeLabel: string;
  updated: string | null; opened: string | null; amount: number | null; limit: number | null;
  debt: number; late: number; instRemaining: number | null;
}
export interface RiskReport { date: string | null; asOf: string | null; items: RiskItem[]; apps: RiskApp[] }

const KEYS: [string, string][] = [
  ['son guncelleme tarihi', 'updated'], ['kredi turu', 'type'], ['acilis tarihi', 'opened'], ['kullandirim tutari', 'amount'],
  ['gecikmeli borc', 'late'], ['kalan toplam taksit tutari', 'inst'], ['toplam borc', 'debt'], ['limit', 'limit'],
];
const DATE_RE = /(\d{1,2})[./](\d{1,2})[./](\d{4})/;
const iso = (s: string | undefined | null) => { const m = s ? s.match(DATE_RE) : null; return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : null; };

/** Split a line into {field: value} using known "Key : Value" labels anywhere in the line. */
function pairs(line: string): Record<string, string> {
  const f = foldKeep(line);
  const hits: { i: number; key: string; len: number }[] = [];
  KEYS.forEach(([k, name]) => {
    let from = 0;
    while (true) {
      const i = f.indexOf(k, from); if (i < 0) break;
      // 'limit' must be its own label (not part of "kredi limiti" headers) and followed by ':'
      const rest = f.slice(i + k.length);
      if (/^\s*:/.test(rest) && !hits.some((h) => i >= h.i && i < h.i + h.len)) hits.push({ i, key: name, len: k.length });
      from = i + k.length;
    }
  });
  hits.sort((a, b) => a.i - b.i);
  const out: Record<string, string> = {};
  hits.forEach((h, n) => {
    const start = line.indexOf(':', h.i + h.len) + 1;
    const end = n + 1 < hits.length ? hits[n + 1].i : line.length;
    out[h.key] = line.slice(start, end).trim();
  });
  return out;
}

const isBankHeader = (line: string) => {
  const f = foldKeep(line).trim();
  if (!line.trim() || line.includes(':')) return false;
  const letters = line.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, '');
  const upper = letters.length > 3 && letters === letters.toLocaleUpperCase('tr-TR');
  return upper && /(a\.?\s?s\.?$|bank|bankasi|katilim|finansman|leasing|faktoring)/.test(f) && !/(risk merkezi|toplam|bilgileri|bankalar birligi|kredilerim)/.test(f);
};
const typeOf = (label: string): RiskType => {
  const f = foldKeep(label);
  if (f.includes('kredi karti')) return 'kart';
  if (f.includes('kredili mevduat')) return 'kmh';
  if (f.includes('kredi')) return 'kredi';
  return 'diger';
};
const prettyBank = (legal: string) => legal.replace(/\s*(T\.?\s?)?A\.?\s?Ş\.?\s*$/i, '').replace(/^T\./, '').trim().toLocaleLowerCase('tr-TR').replace(/(^|\s)\S/g, (c) => c.toLocaleUpperCase('tr-TR'));

export function isRiskReport(lines: string[]): boolean {
  const f = foldKeep(lines.slice(0, 12).join(' '));
  return f.includes('risk merkezi') && f.includes('rapor');
}

export function parseRisk(pages: string[][]): RiskReport {
  const lines = pages.flat();
  const all = lines.join('\n');
  const dm = all.match(/Rapor Tarihi\s*:?\s*(\d{1,2}[./]\d{1,2}[./]\d{4})/i);
  const am = foldKeep(all).match(/bilgiler,?\s*(\d{1,2}[./]\d{1,2}[./]\d{4})\s*tarihindeki/);
  const items: RiskItem[] = [];
  let bankLabel = ''; let bank: BankId = 'diger'; let cur: Record<string, string> | null = null; let inDetail = false; let inApps = false;
  const apps: RiskApp[] = [];
  const flush = () => {
    if (!cur || !cur.type) { cur = null; return; }
    items.push({
      bank, bankLabel, type: typeOf(cur.type), typeLabel: cur.type.trim(), updated: iso(cur.updated), opened: iso(cur.opened),
      amount: cur.amount ? parseAmount(cur.amount) : null, limit: cur.limit ? parseAmount(cur.limit) : null,
      debt: cur.debt ? parseAmount(cur.debt) ?? 0 : 0, late: cur.late ? parseAmount(cur.late) ?? 0 : 0, instRemaining: cur.inst ? parseAmount(cur.inst) : null,
    });
    cur = null;
  };
  for (const line of lines) {
    const f = foldKeep(line);
    if (f.includes('kredilerim detay')) { inDetail = true; continue; }
    if (f.includes('bireysel kredi basvuru bilgileri')) { flush(); inDetail = false; inApps = true; continue; }
    if (inApps) {
      const m = line.match(/^\s*(\d{1,2}[./]\d{1,2}[./]\d{4})\s+(.+)$/);
      if (m) {
        const cols = m[2].split(/\s{2,}/).map((x) => x.trim()).filter(Boolean);
        const typeLabel = cols.find((c) => /kredi|mevduat/i.test(foldKeep(c))) || '';
        apps.push({ date: iso(m[1])!, bank: prettyBank(cols[0] || ''), type: typeLabel, amount: parseAmount(cols[cols.length - 1] || '') });
      } else if (/^(telefon|ihale|senet|cek|kurul|risk merkezi raporu basvuru)/.test(f.trim())) inApps = false;
      continue;
    }
    if (!inDetail) continue;
    if (isBankHeader(line)) { flush(); bankLabel = prettyBank(line.trim()); bank = (detectBank(line) || 'diger') as BankId; continue; }
    const p = pairs(line);
    if (!Object.keys(p).length) continue;
    if (p.updated) { flush(); cur = {}; }
    if (!cur) cur = {};
    Object.assign(cur, p);
  }
  flush();
  return { date: iso(dm?.[1]), asOf: iso(am?.[1]) || iso(dm?.[1]), items, apps };
}
