import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useStore } from '@/store/store';
import { planState } from '@/core/engine';
import { fmt0 } from '@/core/format';

/** Local reminders only — nothing is sent through a server. */
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

export async function askPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    const r = await Notifications.requestPermissionsAsync();
    return r.granted;
  } catch { return false; }
}

interface Item { date: Date; title: string; body: string }

export function buildReminders(today = new Date()): Item[] {
  const { data: d, settings: s } = useStore.getState();
  const ps = planState(d);
  const [hh, mm] = s.notifTime.split(':').map(Number);
  const out: Item[] = [];
  const at = (y: number, m: number, day: number) => {
    const dim = new Date(y, m + 1, 0).getDate();
    const dt = new Date(y, m, Math.min(day, dim) - s.notifLead, hh, mm, 0, 0);
    return dt;
  };
  for (let k = 0; k < 2; k++) {
    const y = today.getFullYear(), m = today.getMonth() + k;
    d.cards.forEach((c) => {
      if (k === 0 && c.stmt < 0.5) return;
      const plan = k === 0 && ps.alloc[c.id] != null ? ps.alloc[c.id] : null;
      const when = s.notifLead === 0 ? 'bugün' : s.notifLead + ' gün sonra';
      out.push({ date: at(y, m, c.due), title: c.name + ' · son ödeme ' + when, body: plan != null ? 'Plana göre ' + fmt0(plan) + ' öde.' : c.revolve ? 'Asgariyle kalırsan faiz işler.' : 'Tamamını öde, faizsiz kal.' });
    });
    d.cards.forEach((c) => {
      if (c.src === 'risk') return;
      const dt = new Date(y, m, Math.min(c.cut + 1, new Date(y, m + 1, 0).getDate()), hh, mm, 0, 0);
      out.push({ date: dt, title: c.name + ' ekstren kesildi', body: 'Dönem borcunu gir ya da bankanın SMS’ini kopyalayıp Güvercin’e yapıştır.' });
    });
    d.loans.forEach((l) => { if (k < l.left) out.push({ date: at(y, m, l.day), title: l.name + ' taksiti', body: fmt0(l.pay) + ' · ' + (s.notifLead === 0 ? 'bugün' : s.notifLead + ' gün sonra') }); });
  }
  return out.filter((x) => x.date.getTime() > today.getTime() + 60000).sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 40);
}

export async function syncReminders() {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!useStore.getState().settings.notif) return;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;
    for (const r of buildReminders()) {
      await Notifications.scheduleNotificationAsync({ content: { title: r.title, body: r.body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.date } });
    }
  } catch { /* scheduling is best effort */ }
}

export async function testNotification(title: string, body: string) {
  if (Platform.OS === 'web') return false;
  try {
    await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2 } });
    return true;
  } catch { return false; }
}

/** Re-schedule whenever relevant data or settings change (debounced). */
export function useNotificationSync(ready: boolean) {
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cards = useStore((s) => s.data.cards);
  const loans = useStore((s) => s.data.loans);
  const plan = useStore((s) => s.data.plan);
  const notif = useStore((s) => s.settings.notif);
  const lead = useStore((s) => s.settings.notifLead);
  const time = useStore((s) => s.settings.notifTime);
  useEffect(() => {
    if (!ready) return;
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => { syncReminders(); }, 1500);
    return () => { if (t.current) clearTimeout(t.current); };
  }, [ready, cards, loans, plan, notif, lead, time]);
}
