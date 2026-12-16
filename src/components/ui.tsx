import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRef, type ComponentProps, type ReactNode } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { haptic } from '../lib/haptics';
import { colors, radius, shadow, space } from '../theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
const NATIVE_DRIVER = Platform.OS !== 'web';

/** Pressable yang sedikit mengecil saat ditekan — umpan balik sentuh yang terasa "hidup". */
export function PressableScale({
  children,
  style,
  scaleTo = 0.97,
  onPressIn,
  onPressOut,
  ...props
}: Omit<PressableProps, 'style' | 'children'> & { children: ReactNode; style?: StyleProp<ViewStyle>; scaleTo?: number }) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.spring(scale, { toValue: v, useNativeDriver: NATIVE_DRIVER, speed: 40, bounciness: 6 }).start();
  return (
    <Pressable
      {...props}
      onPressIn={(e) => {
        to(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        to(1);
        onPressOut?.(e);
      }}
    >
      {({ pressed }) => <Animated.View style={[style, { transform: [{ scale }], opacity: pressed ? 0.92 : 1 }]}>{children}</Animated.View>}
    </Pressable>
  );
}

export function Screen({ children, padded = true }: { children: ReactNode; padded?: boolean }) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: padded ? space.lg : 0, paddingBottom: 48, gap: space.md }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, style, onPress, accessibilityLabel }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string }) {
  if (onPress) {
    return (
      <PressableScale accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={[styles.card, style]} scaleTo={0.985}>
        {children}
      </PressableScale>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Kartu bergradasi untuk sorotan (header Beranda, latihan hari ini). */
export function GradientCard({ children, colors: c, style }: { children: ReactNode; colors: readonly [string, string, ...string[]]; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient colors={c} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.gradientCard, style]}>
      {children}
    </LinearGradient>
  );
}

export function H1({ children }: { children: ReactNode }) {
  return <Text style={styles.h1}>{children}</Text>;
}
export function H2({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={styles.rowBetween}>
      <Text accessibilityRole="header" style={[styles.h2, { flex: 1 }]}>
        {children}
      </Text>
      {right}
    </View>
  );
}
/** Judul bagian di luar kartu, dengan tautan aksi opsional di kanan. */
export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={[styles.rowBetween, { marginTop: space.sm, paddingHorizontal: 2 }]}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </Text>
      {action && onAction && (
        <Pressable onPress={onAction} hitSlop={10} accessibilityRole="link">
          <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>{action} ›</Text>
        </Pressable>
      )}
    </View>
  );
}
export function Muted({ children, style }: { children: ReactNode; style?: object }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

type BtnVariant = 'primary' | 'outline' | 'ghost' | 'danger' | 'soft';
export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  style,
  icon,
  size = 'md',
}: {
  title: string;
  onPress: () => void;
  variant?: BtnVariant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  icon?: IconName;
  size?: 'md' | 'sm';
}) {
  const bg = { primary: colors.primary, danger: colors.red, soft: colors.primarySoft, outline: 'transparent', ghost: 'transparent' }[variant];
  const fg = variant === 'primary' || variant === 'danger' ? '#fff' : variant === 'soft' ? colors.primaryDark : colors.primary;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      disabled={disabled}
      style={[
        styles.btn,
        size === 'sm' && styles.btnSm,
        { backgroundColor: bg, borderColor: variant === 'outline' ? colors.primary : 'transparent', opacity: disabled ? 0.5 : 1 },
        variant === 'primary' && !disabled && shadow.raised,
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={size === 'sm' ? 16 : 18} color={fg} />}
      <Text style={[styles.btnText, size === 'sm' && { fontSize: 13 }, { color: fg }]}>{title}</Text>
    </PressableScale>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={
        onPress &&
        (() => {
          haptic.select();
          onPress();
        })
      }
      hitSlop={4}
      style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && { opacity: 0.8 }]}
    >
      <Text style={[styles.chipText, active && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingVertical: 2, paddingRight: space.lg }}>
      {children}
    </ScrollView>
  );
}

export function Badge({ label, color = colors.primary, bg = colors.primarySoft }: { label: string; color?: string; bg?: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

/** Lingkaran ikon berwarna lembut — untuk baris daftar & aksi cepat. */
export function IconCircle({ emoji, icon, color = colors.primary, bg = colors.primarySoft, size = 44 }: { emoji?: string; icon?: IconName; color?: string; bg?: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      {icon ? <Ionicons name={icon} size={size * 0.5} color={color} /> : <Text style={{ fontSize: size * 0.5 }}>{emoji}</Text>}
    </View>
  );
}

export function ProgressBar({ value, max, color = colors.primary, height = 8, track = colors.border }: { value: number; max: number; color?: string; height?: number; track?: string }) {
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: Math.round(max), now: Math.round(value) }}
      style={{ height, backgroundColor: track, borderRadius: radius.pill, overflow: 'hidden' }}
    >
      <View style={{ width: `${pct * 100}%`, height, backgroundColor: value > max ? colors.red : color, borderRadius: radius.pill }} />
    </View>
  );
}

export function Ring({
  value,
  max,
  size = 140,
  stroke = 12,
  color = colors.primary,
  track = colors.border,
  children,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={value > max ? colors.red : color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - pct)}
          strokeLinecap="round"
        />
      </Svg>
      {children}
    </View>
  );
}

export function Stat({ label, value, unit, color = colors.text }: { label: string; value: string; unit?: string; color?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ fontSize: 18, fontWeight: '700', color }}>
        {value}
        {unit ? <Text style={{ fontSize: 12, fontWeight: '500', color: colors.muted }}> {unit}</Text> : null}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.muted} accessibilityLabel={label} style={styles.input} {...props} />
    </View>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map((o) => (
        <Pressable
          key={o.value}
          accessibilityRole="tab"
          accessibilityState={{ selected: value === o.value }}
          onPress={() => {
            haptic.select();
            onChange(o.value);
          }}
          style={[styles.segment, value === o.value && styles.segmentActive]}
        >
          <Text style={[styles.segmentText, value === o.value && { color: colors.primaryDark }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Bullet({ children, n }: { children: ReactNode; n?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {n !== undefined ? (
        <View style={styles.stepNum}>
          <Text style={{ color: colors.primaryDark, fontWeight: '800', fontSize: 12 }}>{n}</Text>
        </View>
      ) : (
        <Text style={{ color: colors.primary, fontWeight: '700', minWidth: 14 }}>•</Text>
      )}
      <Text style={{ flex: 1, color: colors.text, lineHeight: 21 }}>{children}</Text>
    </View>
  );
}

export function Empty({ emoji, text, action, onAction }: { emoji: string; text: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ alignItems: 'center', padding: space.xl, gap: 10 }}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 34 }}>{emoji}</Text>
      </View>
      <Muted style={{ textAlign: 'center', maxWidth: 280 }}>{text}</Muted>
      {action && onAction && <Button title={action} variant="soft" size="sm" onPress={onAction} />}
    </View>
  );
}

export const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.sm,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    ...shadow.card,
  },
  gradientCard: { borderRadius: radius.xl, padding: space.lg, gap: space.sm, overflow: 'hidden' },
  h1: { fontSize: 24, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  h2: { fontSize: 17, fontWeight: '700', color: colors.text },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: colors.text, letterSpacing: -0.2 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  btn: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    borderWidth: 1.5,
  },
  btnSm: { minHeight: 38, paddingVertical: 8, paddingHorizontal: 14, borderRadius: radius.md - 2 },
  btnText: { fontWeight: '700', fontSize: 15 },
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '700' },
  statLabel: { fontSize: 11, color: colors.muted, marginTop: 2 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    backgroundColor: '#fff',
    color: colors.text,
    minHeight: 48,
  },
  segmented: { flexDirection: 'row', backgroundColor: '#E8EBE5', borderRadius: radius.md, padding: 4 },
  segment: { flex: 1, minHeight: 38, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md - 4 },
  segmentActive: { backgroundColor: '#fff', ...shadow.card },
  segmentText: { fontWeight: '700', color: colors.muted, fontSize: 13 },
  stepNum: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginTop: 0 },
});
