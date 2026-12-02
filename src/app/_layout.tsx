import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold } from '@expo-google-fonts/geist';
import { useStore } from '@/store/store';
import { useTheme } from '@/store/theme';
import { Toast } from '@/components/Toast';
import { LockGate } from '@/components/LockGate';
import { useNotificationSync } from '@/lib/notifications';

SplashScreen.preventAutoHideAsync().catch(() => {});

function useHydrated() {
  const [h, setH] = useState(useStore.persist.hasHydrated());
  useEffect(() => { const u = useStore.persist.onFinishHydration(() => setH(true)); setH(useStore.persist.hasHydrated()); return u; }, []);
  return h;
}

export default function RootLayout() {
  const [fontsOk, fontErr] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold });
  const hydrated = useHydrated();
  const t = useTheme();
  const ready = (fontsOk || !!fontErr) && hydrated;
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  useNotificationSync(ready);
  if (!ready) return <View style={{ flex: 1, backgroundColor: '#F2F2F0' }} />;
  return (
    <SafeAreaProvider>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <LockGate>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg }, animation: 'slide_from_right' }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
          <Stack.Screen name="main" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="import" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="paywall" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', contentStyle: { backgroundColor: '#0B0B0C' } }} />
          <Stack.Screen name="profile" options={{ presentation: 'modal' }} />
          <Stack.Screen name="legal/[doc]" options={{ presentation: 'modal' }} />
        </Stack>
      </LockGate>
      <Toast />
    </SafeAreaProvider>
  );
}
