import { ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/store/theme';
import { Press, Row, T } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { LEGAL, LEGAL_UPDATED, type LegalKey } from '@/core/legal';

export default function LegalDoc() {
  const t = useTheme(); const router = useRouter();
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const L = LEGAL[(doc as LegalKey) in LEGAL ? (doc as LegalKey) : 'terms'];
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 22, paddingBottom: 48 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Press label="Kapat" onPress={() => router.back()} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" color={t.text} size={18} /></Press>
        <View style={{ height: 28, paddingHorizontal: 11, borderRadius: 14, backgroundColor: t.pRed, justifyContent: 'center' }}><T w="s" size={11} color={t.pRedFg}>Taslak · hukukçu kontrolü bekliyor</T></View>
      </Row>
      <T w="s" size={30} style={{ marginTop: 20 }}>{L.title}</T>
      <T size={12} color={t.muted} style={{ marginTop: 6 }}>Son güncelleme: {LEGAL_UPDATED}</T>
      {L.secs.map(([h, p]) => (
        <View key={h} style={{ marginTop: 20 }}>
          <T w="s" size={16}>{h}</T>
          <T size={14} color={t.sub} style={{ marginTop: 6, lineHeight: 21 }}>{p}</T>
        </View>
      ))}
    </ScrollView>
  );
}
