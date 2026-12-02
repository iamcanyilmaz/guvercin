import React, { useEffect, useRef } from 'react';
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { BANKS, EMO, TINT } from '@/core/banks';
import type { BankId } from '@/core/types';
import { F, LIME, useTheme } from '@/store/theme';

// ---------- text ----------
type W = 'r' | 'm' | 's' | 'b';
export function T({ w = 'r', size = 15, color, num, style, ...p }: TextProps & { w?: W; size?: number; color?: string; num?: boolean; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Text {...p} style={[{ fontFamily: F[w], fontSize: size, color: color || t.text, letterSpacing: size >= 24 ? -size * 0.035 : size >= 17 ? -0.3 : 0 }, num && { fontVariant: ['tabular-nums'] }, style]} />;
}

/** Big title + faint second line (prototype h1/h2 pattern) */
export function Heading({ a, b, size = 32 }: { a: string; b?: string; size?: number }) {
  const t = useTheme();
  return (
    <View>
      <T w="s" size={size} style={{ lineHeight: size * 1.12 }}>{a}</T>
      {!!b && <T w="m" size={size} color={t.faint} num style={{ lineHeight: size * 1.15 }}>{b}</T>}
    </View>
  );
}

export function Money({ n, size = 23, color, sign }: { n: number; size?: number; color?: string; sign?: boolean }) {
  const t = useTheme();
  const s = Math.abs(n).toFixed(2).split('.');
  const i = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (
    <Text style={{ fontVariant: ['tabular-nums'] }}>
      <T w="s" size={size} color={color} num>{(n < 0 ? '−' : sign ? '+' : '') + i}</T>
      <T w="m" size={Math.round(size * 0.6)} color={t.faint} num>{',' + s[1] + ' ₺'}</T>
    </Text>
  );
}

// ---------- badges ----------
export function EmoBadge({ k, size = 40, radius, emoji }: { k: string; size?: number; radius?: number; emoji?: string }) {
  const e = EMO[k] || EMO.diger; const tn = TINT[e[1]] || TINT.grey;
  return (
    <View style={{ width: size, height: size, borderRadius: radius ?? size * 0.32, shadowColor: tn[2], shadowOpacity: 1, shadowRadius: 7, shadowOffset: { width: 0, height: 5 }, elevation: 3 }}>
      <LinearGradient colors={[tn[0], tn[1]]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ flex: 1, borderRadius: radius ?? size * 0.32, alignItems: 'center', justifyContent: 'center', borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.85)' }}>
        <Text style={{ fontSize: size * 0.48, textShadowColor: 'rgba(0,0,0,0.2)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 }}>{emoji || e[0]}</Text>
      </LinearGradient>
    </View>
  );
}

export function BankBadge({ bank, size = 36, radius }: { bank: BankId | string; size?: number; radius?: number }) {
  const b = BANKS[bank as BankId] || BANKS.diger;
  return (
    <View style={{ width: size, height: size, borderRadius: radius ?? size * 0.32, shadowColor: b.c, shadowOpacity: 0.6, shadowRadius: 6, shadowOffset: { width: 0, height: 4 }, elevation: 3 }}>
      <LinearGradient colors={[b.c2, b.c]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: radius ?? size * 0.32, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: F.b, color: '#fff', fontSize: b.mono.length > 1 ? size * 0.34 : size * 0.44 }}>{b.mono}</Text>
      </LinearGradient>
    </View>
  );
}

// ---------- containers ----------
export function Card({ children, style, pad = 16, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; pad?: number; onPress?: () => void }) {
  const t = useTheme();
  const st: StyleProp<ViewStyle> = [{ backgroundColor: t.card, borderRadius: 26, padding: pad }, !t.dark && sh.card, t.dark && { borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' }, style];
  if (onPress) return <Press onPress={onPress} style={st}>{children}</Press>;
  return <View style={st}>{children}</View>;
}

export function Press({ onPress, style, children, haptic, disabled, label }: { onPress?: () => void; style?: StyleProp<ViewStyle>; children: React.ReactNode; haptic?: boolean; disabled?: boolean; label?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={() => { if (haptic && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); onPress?.(); }}
      style={({ pressed }) => [style as ViewStyle, pressed && { transform: [{ scale: 0.97 }], opacity: 0.92 }, disabled && { opacity: 0.5 }]}>
      {children}
    </Pressable>
  );
}

type BtnKind = 'lime' | 'ink' | 'outline' | 'ghost' | 'danger' | 'soft';
export function Btn({ title, onPress, kind = 'lime', h = 56, style, size, disabled, icon }: { title: string; onPress?: () => void; kind?: BtnKind; h?: number; style?: StyleProp<ViewStyle>; size?: number; disabled?: boolean; icon?: React.ReactNode }) {
  const t = useTheme();
  const bg = kind === 'lime' ? LIME : kind === 'ink' ? t.ink : kind === 'soft' ? t.card2 : 'transparent';
  const fg = kind === 'lime' ? '#0B0B0C' : kind === 'ink' ? t.inkFg : kind === 'danger' ? t.neg : kind === 'ghost' ? t.sub : t.text;
  return (
    <Press haptic onPress={onPress} disabled={disabled} style={[{ height: h, borderRadius: h / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 16 }, kind === 'outline' && { borderWidth: 1, borderColor: t.line2 }, kind === 'danger' && { borderWidth: 1, borderColor: t.negLine }, style]}>
      {icon}
      <T w="s" size={size || (h >= 52 ? 16 : 13)} color={fg}>{title}</T>
    </Press>
  );
}

export function Chip({ label, bg, fg, h = 24 }: { label: string; bg: string; fg: string; h?: number }) {
  return <View style={{ height: h, paddingHorizontal: 9, borderRadius: h / 2, backgroundColor: bg, justifyContent: 'center', alignSelf: 'flex-start' }}><T w="s" size={11} color={fg}>{label}</T></View>;
}

export function Bar({ w, color, h = 6, track }: { w: number; color?: string; h?: number; track?: string }) {
  const t = useTheme();
  return <View style={{ height: h, borderRadius: h / 2, backgroundColor: track || t.track, overflow: 'hidden' }}><View style={{ width: `${Math.max(0, Math.min(100, w))}%`, height: '100%', borderRadius: h / 2, backgroundColor: color || t.text }} /></View>;
}

export function Seg<K extends string | number>({ opts, value, onChange, h = 44, size = 13 }: { opts: [K, string][]; value: K; onChange: (k: K) => void; h?: number; size?: number }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', padding: 4, gap: 4, borderRadius: h / 2 + 4, backgroundColor: t.seg }}>
      {opts.map(([k, label]) => {
        const on = k === value;
        return (
          <Press key={String(k)} haptic onPress={() => onChange(k)} style={[{ flex: 1, height: h, borderRadius: h / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.segOn : 'transparent' }, on && sh.seg]}>
            <T w="s" size={size} color={on ? t.text : t.sub} numberOfLines={1}>{label}</T>
          </Press>
        );
      })}
    </View>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  const t = useTheme();
  const x = useRef(new Animated.Value(on ? 20 : 0)).current;
  useEffect(() => { Animated.spring(x, { toValue: on ? 20 : 0, useNativeDriver: true, speed: 20, bounciness: 4 }).start(); }, [on, x]);
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={onChange} style={{ width: 52, height: 44, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ width: 50, height: 30, borderRadius: 15, backgroundColor: on ? '#22A55A' : t.track, padding: 2 }}>
        <Animated.View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', transform: [{ translateX: x }], ...sh.knob }} />
      </View>
    </Pressable>
  );
}

export function Stepper({ label, value, onMinus, onPlus }: { label: string; value: number | string; onMinus: () => void; onPlus: () => void }) {
  const t = useTheme();
  const b = { width: 36, height: 36, borderRadius: 18, backgroundColor: t.card, alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <View style={{ flex: 1, height: 68, borderRadius: 20, backgroundColor: t.card2, paddingLeft: 14, paddingRight: 6, justifyContent: 'center', gap: 2 }}>
      <T size={12} color={t.sub}>{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Press haptic label={label + ' azalt'} onPress={onMinus} style={[b, !t.dark && sh.card]}><T w="s" size={18}>−</T></Press>
        <T w="s" size={20} num>{value}</T>
        <Press haptic label={label + ' artır'} onPress={onPlus} style={[b, !t.dark && sh.card]}><T w="s" size={18}>+</T></Press>
      </View>
    </View>
  );
}

export function Field({ label, value, onChange, placeholder, suffix, keyboard = 'number-pad', secure, style }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; suffix?: string; keyboard?: 'number-pad' | 'decimal-pad' | 'default' | 'email-address'; secure?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[{ flex: 1, minHeight: 68, borderRadius: 20, backgroundColor: t.card2, paddingHorizontal: 14, justifyContent: 'center', gap: 2 }, style]}>
      <T size={12} color={t.sub}>{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={t.faint} keyboardType={keyboard} secureTextEntry={secure} accessibilityLabel={label}
          style={{ flex: 1, fontFamily: F.s, fontSize: 20, color: t.text, paddingVertical: 2, fontVariant: ['tabular-nums'] }} />
        {!!suffix && <T size={14} color={t.sub}>{suffix}</T>}
      </View>
    </View>
  );
}

export function Row({ children, gap = 12, style }: { children: React.ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}
export const Sep = () => { const t = useTheme(); return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.line }} />; };
export function SectionTitle({ children, right }: { children: string; right?: React.ReactNode }) {
  return <Row style={{ justifyContent: 'space-between', paddingTop: 6, paddingHorizontal: 2 }}><T w="s" size={18}>{children}</T>{right}</Row>;
}
export function Check({ on, size = 26 }: { on: boolean; size?: number }) {
  const t = useTheme();
  return <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? LIME : 'transparent', borderWidth: on ? 0 : 1.5, borderColor: t.line2 }}>{on && <T w="b" size={size * 0.5} color="#0B0B0C">✓</T>}</View>;
}

// ---------- bottom sheet ----------
export function Sheet({ visible, onClose, title, children, bg }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode; bg?: string }) {
  const t = useTheme(); const ins = useSafeAreaInsets();
  const y = useRef(new Animated.Value(800)).current;
  useEffect(() => { if (visible) { y.setValue(800); Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 220 }).start(); } }, [visible, y]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Kapat" style={StyleSheet.absoluteFill} onPress={onClose}><View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} /></Pressable>
        <Animated.View style={{ transform: [{ translateY: y }], maxHeight: '92%', backgroundColor: bg || t.sheet, borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingTop: 8 }}>
          <View style={{ width: 36, height: 5, borderRadius: 3, backgroundColor: t.track, alignSelf: 'center', marginBottom: 10 }} />
          <Row style={{ justifyContent: 'space-between', paddingHorizontal: 20 }}>
            <Press label="Kapat" onPress={onClose} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}><T w="s" size={18}>✕</T></Press>
            <T w="s" size={18}>{title}</T>
            <View style={{ width: 44 }} />
          </Row>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: Math.max(ins.bottom, 16) + 16 }} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export const sh = StyleSheet.create({
  card: { shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  seg: { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
  knob: { shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  nav: { shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 12 },
});
