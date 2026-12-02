import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { useStore } from '@/store/store';
import { useTheme } from '@/store/theme';
import { Btn, EmoBadge, T } from './ui';

/** Optional app lock (FaceID / fingerprint / device passcode). */
export function LockGate({ children }: { children: React.ReactNode }) {
  const on = useStore((s) => s.settings.appLock);
  const t = useTheme();
  const [locked, setLocked] = useState(on);
  const bg = useRef(Date.now());
  const unlock = useCallback(async () => {
    try {
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Güvercin’i aç', cancelLabel: 'Vazgeç' });
      if (r.success) setLocked(false);
    } catch { setLocked(false); }
  }, []);
  useEffect(() => { if (on && locked) unlock(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') bg.current = Date.now();
      if (s === 'active' && on && Date.now() - bg.current > 60000) { setLocked(true); unlock(); }
    });
    return () => sub.remove();
  }, [on, unlock]);
  if (!on || !locked) return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 32 }}>
      <EmoBadge k="kilit" size={76} />
      <T w="s" size={24}>Güvercin kilitli</T>
      <Btn title="Kilidi aç" onPress={unlock} style={{ alignSelf: 'stretch' }} />
    </View>
  );
}
