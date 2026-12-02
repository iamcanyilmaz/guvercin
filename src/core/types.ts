export type BankId = 'garanti' | 'akbank' | 'yk' | 'odea' | 'hadi' | 'enpara' | 'qnb' | 'is' | 'ziraat' | 'vakif' | 'halk' | 'deniz' | 'teb' | 'ing' | 'diger';

/** Where a piece of data came from. 'risk' = only the Risk Merkezi report (dates are estimates). */
export type Source = 'ekstre' | 'risk' | 'manual';

export interface Card {
  id: string;
  bank: BankId;
  name: string;
  limit: number;
  cut: number; // statement (kesim) day 1-28
  due: number; // last payment day 1-28
  last4?: string;
  rate: number; // monthly contractual interest, e.g. 0.0425
  revolve: boolean; // carrying a balance (interest running)
  stmt: number; // current statement amount
  used: number; // used limit
  inst: number[]; // installments falling into next 6 statements, index 0 = current
  src: Source;
  stmtPeriod?: string; // 'YYYY-MM' the statement amount was last entered for
  late?: number; // overdue amount reported by Risk Merkezi
}

export interface Loan {
  id: string;
  type: 'kredi' | 'avans';
  bank: BankId;
  card?: string; // for cash advance: the card it is billed on
  name: string;
  pay: number; // monthly installment
  left: number; // remaining installments
  total: number;
  rate: number; // monthly
  day: number; // payment day
  src: Source;
  principal?: number; // remaining principal reported by Risk Merkezi
  amount?: number; // amount originally drawn (kullandırım)
  opened?: string; // ISO date
}

export interface Kmh {
  id: string;
  bank: BankId;
  name: string;
  limit: number;
  bal: number;
  rate: number; // monthly
  src: Source;
}

export interface BudgetItem {
  id: string;
  kind: 'inc' | 'exp';
  name: string;
  emo: string;
  amt: number; // monthly amount, or average for variable income
  variable?: boolean;
  actual?: number | null; // what actually came this period (variable income)
  day?: number;
}

export interface Tx {
  id: string;
  name: string;
  cat: string;
  src: string; // 'cash' or card id
  date: string; // ISO
  amt: number; // signed: income +, expense −
  n: number; // installments
}

export type Strategy = 'aval' | 'snow' | 'cons';

export interface CloseReport {
  month: string;
  next: string;
  planned: number;
  paid: number;
  oldEnd: number | null; // absolute month index (see engine.monthIndex)
  closed: string[];
  late: string[];
}

export interface RiskApp { date: string; bank: string; type: string; amount: number | null }
export interface RiskInfo { date: string; asOf: string; apps: RiskApp[]; seen?: boolean }

export interface Data {
  cards: Card[];
  loans: Loan[];
  kmh: Kmh[];
  budget: BudgetItem[];
  tx: Tx[];
  cash: number;
  savings: number;
  period: string; // 'YYYY-MM' of the open month
  mPaid: Record<string, number>; // amounts paid this period, keyed by card / loan / kmh id
  paidFlags: Record<string, boolean>; // calendar ticks, keyed 'YYYY-MM:eventId'
  plan: Strategy | null;
  todo: Record<string, boolean>;
  todoDay: string; // 'YYYY-MM-DD' the todo ticks belong to
  lastClose: CloseReport | null;
  imported: Record<string, boolean>;
  risk?: RiskInfo | null;
}

export interface Settings {
  onboarded: boolean;
  theme: 'light' | 'dark';
  pro: boolean;
  proPlan: 'year' | 'month' | null;
  notif: boolean;
  notifLead: 0 | 1 | 3;
  notifTime: string; // 'HH:MM'
  appLock: boolean;
  scoreTip: boolean;
  name: string;
}
