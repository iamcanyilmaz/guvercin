import { useStore } from '@/store/store';

/**
 * Subscription layer. TEST MODE until RevenueCat is connected:
 * no real payment is taken; "purchase" only unlocks Pro on this device so the flows can be tested.
 * Replace the bodies with react-native-purchases calls (Purchases.purchasePackage / restorePurchases)
 * once App Store Connect / Play Console products and RevenueCat keys exist.
 */
export const BILLING_TEST_MODE = true;

export const PLANS = {
  year: { id: 'year' as const, name: 'Yıllık Pro', price: '299,99 ₺', per: '/ yıl', old: '449,99 ₺', note: 'Ayda 25 ₺ · aylığa göre %64 ucuz', badge: '🕊️ Kurucu üye fiyatı', trialDays: 7 },
  month: { id: 'month' as const, name: 'Aylık Pro', price: '69,99 ₺', per: '/ ay', old: '', note: 'Deneme yok · esnek', badge: '', trialDays: 0 },
};
export type PlanId = keyof typeof PLANS;

export async function purchase(plan: PlanId): Promise<{ ok: boolean; message: string }> {
  if (BILLING_TEST_MODE) {
    useStore.getState().set({ pro: true, proPlan: plan });
    return { ok: true, message: 'Test modu: Pro açıldı (ödeme alınmadı)' };
  }
  return { ok: false, message: 'Mağaza bağlantısı yok' };
}

export async function restore(): Promise<{ ok: boolean; message: string }> {
  if (useStore.getState().settings.pro) return { ok: true, message: 'Pro zaten aktif' };
  return { ok: false, message: 'Bu hesapta geri yüklenecek satın alım yok' };
}

export function manageUrl(os: string) {
  return os === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions';
}
