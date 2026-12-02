import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { BudgetItem, Card, Data, Kmh, Loan, Settings, Strategy, Tx } from '@/core/types';
import { applyTx, closeMonth as engineClose, dayKey, uid } from '@/core/engine';
import { demoData, emptyData } from '@/core/demo';

const defaultSettings: Settings = { onboarded: false, theme: 'light', pro: false, proPlan: null, notif: false, notifLead: 1, notifTime: '09:00', appLock: false, scoreTip: true, name: '' };

export interface Store {
  data: Data;
  settings: Settings;
  // settings
  set: (p: Partial<Settings>) => void;
  // data
  patch: (p: Partial<Data>) => void;
  loadDemo: () => void;
  resetAll: () => void;
  // transactions
  addTx: (t: Omit<Tx, 'id'>) => void;
  editTx: (id: string, t: Omit<Tx, 'id' | 'date'>) => void;
  delTx: (id: string) => void;
  // accounts & debts
  upsertCard: (c: Card) => void;
  delCard: (id: string) => void;
  upsertLoan: (l: Loan) => void;
  upsertKmh: (k: Kmh) => void;
  delDebt: (id: string) => void;
  // budget
  setBudget: (id: string, p: Partial<BudgetItem>) => void;
  addBudget: (kind: 'inc' | 'exp') => string;
  delBudget: (id: string) => void;
  // plan & month
  startPlan: (s: Strategy) => void;
  stopPlan: () => void;
  setPaid: (id: string, amt: number | null, evKey?: string | null) => void;
  toggleEvent: (evKey: string, did: string | undefined, amt: number, isOpenPeriod: boolean) => void;
  closeMonth: () => void;
  toggleTodo: (id: string) => void;
}

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      data: emptyData(),
      settings: defaultSettings,
      set: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
      patch: (p) => set((s) => ({ data: { ...s.data, ...p } })),
      loadDemo: () => set({ data: demoData() }),
      resetAll: () => set({ data: emptyData(), settings: { ...defaultSettings } }),

      addTx: (t) => set((s) => {
        const x: Tx = { ...t, id: uid('t') };
        const a = applyTx(s.data, x, 1);
        return { data: { ...s.data, ...a, tx: [x, ...s.data.tx] } };
      }),
      editTx: (id, t) => set((s) => {
        const old = s.data.tx.find((x) => x.id === id); if (!old) return s;
        const nx: Tx = { ...t, id, date: old.date };
        const a = applyTx(applyTx(s.data, old, -1), nx, 1);
        return { data: { ...s.data, ...a, tx: s.data.tx.map((x) => (x.id === id ? nx : x)) } };
      }),
      delTx: (id) => set((s) => {
        const old = s.data.tx.find((x) => x.id === id); if (!old) return s;
        return { data: { ...s.data, ...applyTx(s.data, old, -1), tx: s.data.tx.filter((x) => x.id !== id) } };
      }),

      upsertCard: (c) => set((s) => ({ data: { ...s.data, cards: s.data.cards.some((x) => x.id === c.id) ? s.data.cards.map((x) => (x.id === c.id ? c : x)) : [...s.data.cards, c] } })),
      delCard: (id) => set((s) => ({ data: { ...s.data, cards: s.data.cards.filter((x) => x.id !== id), loans: s.data.loans.filter((l) => l.card !== id), tx: s.data.tx.map((t) => (t.src === id ? { ...t, src: 'cash' } : t)) } })),
      upsertLoan: (l) => set((s) => ({ data: { ...s.data, loans: s.data.loans.some((x) => x.id === l.id) ? s.data.loans.map((x) => (x.id === l.id ? l : x)) : [...s.data.loans, l] } })),
      upsertKmh: (k) => set((s) => ({ data: { ...s.data, kmh: s.data.kmh.some((x) => x.id === k.id) ? s.data.kmh.map((x) => (x.id === k.id ? k : x)) : [...s.data.kmh, k] } })),
      delDebt: (id) => set((s) => ({ data: { ...s.data, loans: s.data.loans.filter((x) => x.id !== id), kmh: s.data.kmh.filter((x) => x.id !== id) } })),

      setBudget: (id, p) => set((s) => ({ data: { ...s.data, budget: s.data.budget.map((b) => (b.id === id ? { ...b, ...p } : b)) } })),
      addBudget: (kind) => {
        const id = uid('b');
        set((s) => ({ data: { ...s.data, budget: [...s.data.budget, { id, kind, name: kind === 'inc' ? 'Ek gelir' : 'Yeni gider', emo: kind === 'inc' ? 'harclik' : 'diger', amt: 0, variable: kind === 'inc', actual: null }] } }));
        return id;
      },
      delBudget: (id) => set((s) => ({ data: { ...s.data, budget: s.data.budget.filter((b) => b.id !== id) } })),

      startPlan: (p) => set((s) => ({ data: { ...s.data, plan: p, todo: {}, todoDay: dayKey(new Date()) } })),
      stopPlan: () => set((s) => ({ data: { ...s.data, plan: null, lastClose: null } })),
      setPaid: (id, amt, evKey) => set((s) => {
        const mPaid = { ...s.data.mPaid }; const paidFlags = { ...s.data.paidFlags };
        if (amt == null) { delete mPaid[id]; if (evKey) delete paidFlags[evKey]; } else { mPaid[id] = amt; if (evKey) paidFlags[evKey] = amt > 0; }
        return { data: { ...s.data, mPaid, paidFlags } };
      }),
      toggleEvent: (evKey, did, amt, isOpen) => set((s) => {
        const paidFlags = { ...s.data.paidFlags }; const mPaid = { ...s.data.mPaid };
        const on = !paidFlags[evKey];
        if (on) paidFlags[evKey] = true; else delete paidFlags[evKey];
        if (isOpen && did) { if (on) mPaid[did] = amt; else delete mPaid[did]; }
        return { data: { ...s.data, paidFlags, mPaid } };
      }),
      closeMonth: () => set((s) => ({ data: engineClose(s.data).data })),
      toggleTodo: (id) => set((s) => {
        const today = dayKey(new Date());
        const base = s.data.todoDay === today ? s.data.todo : {};
        return { data: { ...s.data, todo: { ...base, [id]: !base[id] }, todoDay: today } };
      }),
    }),
    {
      name: 'guvercin.v1',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ data: s.data, settings: s.settings }),
      merge: (persisted, current) => {
        const p = (persisted || {}) as Partial<Store>;
        return { ...current, data: { ...current.data, ...(p.data || {}) }, settings: { ...current.settings, ...(p.settings || {}) } };
      },
    },
  ),
);

export const getStore = () => useStore.getState();

// ---------- transient UI (toast) ----------
interface Ui { toast: string | null; flash: (m: string) => void }
let tt: ReturnType<typeof setTimeout> | undefined;
export const useUi = create<Ui>((set) => ({
  toast: null,
  flash: (m) => { if (tt) clearTimeout(tt); set({ toast: m }); tt = setTimeout(() => set({ toast: null }), 2300); },
}));
export const flash = (m: string) => useUi.getState().flash(m);
