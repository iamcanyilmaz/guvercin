import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUi } from '@/store/store';
import { LIME, useTheme } from '@/store/theme';
import { T } from './ui';

export function Toast() {
  const toast = useUi((s) => s.toast); const t = useTheme(); const ins = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', top: ins.top + 8, left: 0, right: 0, alignItems: 'center', zIndex: 100 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, paddingLeft: 8, paddingRight: 18, borderRadius: 22, backgroundColor: t.ink, maxWidth: '92%', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 8 }}>
        <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: LIME, alignItems: 'center', justifyContent: 'center' }}><T w="b" size={13} color="#0B0B0C">✓</T></View>
        <T w="m" size={13} color={t.inkFg} num numberOfLines={1} style={{ flexShrink: 1 }}>{toast}</T>
      </View>
    </View>
  );
}
