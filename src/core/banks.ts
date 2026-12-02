import type { BankId } from './types';

export interface Bank { name: string; short: string; mono: string; c: string; c2: string }

/** Brand colours only; no logos are bundled (monogram badges). */
export const BANKS: Record<BankId, Bank> = {
  garanti: { name: 'Garanti BBVA', short: 'Garanti', mono: 'G', c: '#008542', c2: '#13A85A' },
  akbank: { name: 'Akbank', short: 'Akbank', mono: 'A', c: '#E20613', c2: '#FF3D3D' },
  yk: { name: 'Yapı Kredi', short: 'Yapı Kredi', mono: 'YK', c: '#004990', c2: '#5B3FA8' },
  is: { name: 'İş Bankası', short: 'İş Bankası', mono: 'İş', c: '#003399', c2: '#2F62D0' },
  ziraat: { name: 'Ziraat Bankası', short: 'Ziraat', mono: 'Z', c: '#C8102E', c2: '#E8424F' },
  vakif: { name: 'VakıfBank', short: 'VakıfBank', mono: 'V', c: '#A57C00', c2: '#D9A621' },
  halk: { name: 'Halkbank', short: 'Halkbank', mono: 'H', c: '#0066B3', c2: '#3A8FD6' },
  qnb: { name: 'QNB', short: 'QNB', mono: 'Q', c: '#1D2951', c2: '#3A4B85' },
  deniz: { name: 'DenizBank', short: 'DenizBank', mono: 'D', c: '#00477F', c2: '#2C6FA8' },
  teb: { name: 'TEB', short: 'TEB', mono: 'T', c: '#00875A', c2: '#2FB07F' },
  ing: { name: 'ING', short: 'ING', mono: 'I', c: '#FF6200', c2: '#FF8A3D' },
  enpara: { name: 'Enpara', short: 'Enpara', mono: 'E', c: '#7B2CBF', c2: '#A35BE0' },
  odea: { name: 'Odea', short: 'Odea', mono: 'O', c: '#0A1F44', c2: '#2A4C85' },
  hadi: { name: 'Hadi', short: 'Hadi', mono: 'h', c: '#6C2BD9', c2: '#9B6BF2' },
  diger: { name: 'Diğer banka', short: 'Diğer', mono: '•', c: '#3A3A3F', c2: '#6E6E74' },
};

export const BANK_IDS = Object.keys(BANKS) as BankId[];

/** 3D emoji badge: [emoji, tint] */
export const EMO: Record<string, [string, string]> = {
  market: ['🛒', 'green'], ulasim: ['🚌', 'yellow'], kafe: ['☕', 'brown'], yemek: ['🍔', 'orange'], abonelik: ['📺', 'purple'],
  fatura: ['🏠', 'blue'], giyim: ['👕', 'pink'], diger: ['✨', 'grey'], maas: ['💰', 'green'], harclik: ['🎁', 'pink'],
  freelance: ['💼', 'blue'], arac: ['🚗', 'red'], kart: ['💳', 'blue'], birikim: ['📈', 'green'], uyari: ['🚨', 'red'],
  pdf: ['📄', 'blue'], vadesiz: ['🏦', 'grey'], kredi: ['🧾', 'orange'], kalkan: ['🛡️', 'blue'], nakit: ['💵', 'green'],
  ekstre: ['🧾', 'red'], odeme: ['💸', 'red'], gelir: ['💰', 'green'], edevlet: ['🏛️', 'blue'], banka: ['🏦', 'green'],
  ates: ['🔥', 'orange'], dusus: ['📉', 'red'], duvar: ['🧱', 'orange'], parti: ['🎉', 'lime'], zil: ['🔔', 'yellow'],
  kilit: ['🔐', 'grey'], ay: ['🌙', 'purple'], cop: ['🗑️', 'red'], gizlilik: ['🔏', 'green'], hedef: ['🎯', 'red'],
  sigara: ['🚬', 'grey'], kardan: ['⛄', 'blue'], yapboz: ['🧩', 'purple'], yukle: ['📤', 'green'], widget: ['📱', 'grey'],
  atm: ['🏧', 'orange'], arti: ['➕', 'purple'], kapanis: ['📅', 'blue'], kupa: ['🏆', 'lime'], harita: ['🗺️', 'green'],
};

export const TINT: Record<string, [string, string, string]> = {
  yellow: ['#FFF6D6', '#FFDF7E', 'rgba(234,179,8,0.55)'], orange: ['#FFEBDB', '#FFBE8C', 'rgba(249,115,22,0.5)'],
  brown: ['#F6ECE1', '#E2C6A8', 'rgba(146,94,48,0.45)'], green: ['#E9F9E2', '#B6E8A1', 'rgba(34,197,94,0.45)'],
  purple: ['#F1E9FF', '#CDB8FF', 'rgba(124,58,237,0.45)'], blue: ['#E5F0FF', '#B2D0FF', 'rgba(59,130,246,0.45)'],
  pink: ['#FFE8F0', '#FFB6CF', 'rgba(236,72,153,0.45)'], red: ['#FFE7E7', '#FFB0B0', 'rgba(239,68,68,0.5)'],
  grey: ['#F6F6F4', '#D9D9D4', 'rgba(0,0,0,0.25)'], lime: ['#F4FCD6', '#D4F36B', 'rgba(132,170,20,0.5)'],
};

export const CATS: Record<string, string> = {
  market: 'Market', ulasim: 'Ulaşım', kafe: 'Kahve', yemek: 'Yemek', abonelik: 'Abonelik', fatura: 'Fatura', giyim: 'Giyim',
  diger: 'Diğer', maas: 'Maaş', harclik: 'Harçlık', freelance: 'Freelance',
};
export const EXP_CATS = ['market', 'ulasim', 'kafe', 'yemek', 'abonelik', 'fatura', 'giyim', 'diger'];
export const INC_CATS = ['maas', 'harclik', 'freelance', 'diger'];

/** "Garanti Bonus", but never "Akbank Akbank kart". */
export function cardTitle(c: { bank: string; name: string }): string {
  const b = BANKS[c.bank as BankId] || BANKS.diger;
  return c.name.toLocaleLowerCase('tr-TR').startsWith(b.short.toLocaleLowerCase('tr-TR')) ? c.name : b.short + ' ' + c.name;
}
