import { Stack } from 'expo-router';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { radius, spacing, useColors } from '@/core/theme';

export function AppText({
  children,
  variant = 'body',
  muted,
  style,
}: {
  children: ReactNode;
  variant?: 'title' | 'subtitle' | 'body' | 'caption';
  muted?: boolean;
  style?: TextStyle;
}) {
  const c = useColors();
  return (
    <Text style={[styles[variant], { color: muted ? c.textMuted : c.text }, style]}>{children}</Text>
  );
}

/**
 * Alt sayfalar için ortak iskelet: başlık çubuğu + kaydırılabilir içerik.
 * `onRefresh` verilirse aşağı çekerek yenileme açılır.
 */
export function Screen({
  title,
  children,
  onRefresh,
}: {
  title: string;
  children: ReactNode;
  onRefresh?: () => void;
}) {
  const c = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Stack.Screen
        options={{
          headerShown: true,
          title,
          headerBackTitle: 'Geri',
          headerStyle: { backgroundColor: c.surface },
          headerTintColor: c.text,
        }}
      />
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl }}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={false} onRefresh={onRefresh} /> : undefined}>
        {children}
      </ScrollView>
    </View>
  );
}

export function Button({
  title,
  onPress,
  loading,
  disabled,
  variant = 'primary',
  small,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'outline' | 'danger' | 'success';
  small?: boolean;
}) {
  const c = useColors();
  const filled = variant !== 'outline';
  const bg = { primary: c.primary, danger: c.danger, success: c.success, outline: c.surface }[variant];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: bg },
        !filled && { borderWidth: 1, borderColor: c.border },
        { opacity: off ? 0.6 : pressed ? 0.85 : 1 },
      ]}>
      {loading ? (
        <ActivityIndicator color={filled ? c.primaryText : c.primary} />
      ) : (
        <Text style={[styles.buttonText, small && { fontSize: 14 }, { color: filled ? c.primaryText : c.text }]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export function TextField({ label, error, ...props }: TextInputProps & { label: string; error?: string | null }) {
  const c = useColors();
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="caption" muted>
        {label}
      </AppText>
      <TextInput
        placeholderTextColor={c.textMuted}
        {...props}
        style={[
          styles.input,
          props.multiline && { minHeight: 96, paddingTop: spacing.md, textAlignVertical: 'top' },
          { color: c.text, backgroundColor: c.surface, borderColor: error ? c.danger : c.border },
          props.style,
        ]}
      />
      {error ? (
        <AppText variant="caption" style={{ color: c.danger }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

export function Card({
  children,
  style,
  onPress,
}: {
  children: ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
}) {
  const c = useColors();
  const base = [styles.card, { backgroundColor: c.surface, borderColor: c.border }, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [...base, { opacity: pressed ? 0.8 : 1 }]}>
      {children}
    </Pressable>
  );
}

export type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const c = useColors();
  const color = { neutral: c.textMuted, primary: c.primary, success: c.success, warning: c.warning, danger: c.danger }[
    tone
  ];
  return (
    <View style={[styles.badge, { backgroundColor: color + '22' }]}>
      <Text style={{ color, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

/** Birden çok seçenekten birini seçtiren düğme grubu (kategori, hedef kat vb.). */
export function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label?: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  const c = useColors();
  return (
    <View style={{ gap: spacing.xs }}>
      {label ? (
        <AppText variant="caption" muted>
          {label}
        </AppText>
      ) : null}
      <View style={styles.choiceRow}>
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={String(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(o.value)}
              style={[
                styles.chip,
                {
                  borderColor: selected ? c.primary : c.border,
                  backgroundColor: selected ? c.primary + '22' : c.surface,
                },
              ]}>
              <Text style={{ color: selected ? c.primary : c.text, fontWeight: selected ? '600' : '400' }}>
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <View style={{ paddingVertical: spacing.xxl, alignItems: 'center' }}>
      <AppText muted>{text}</AppText>
    </View>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <AppText variant="subtitle" style={{ marginTop: spacing.sm }}>
      {children}
    </AppText>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  const c = useColors();
  if (!children) return null;
  return (
    <AppText variant="caption" style={{ color: c.danger }}>
      {children}
    </AppText>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '700' },
  subtitle: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 15 },
  caption: { fontSize: 13 },
  button: {
    minHeight: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  buttonSmall: { minHeight: 38, paddingHorizontal: spacing.md },
  buttonText: { fontSize: 16, fontWeight: '600' },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 16,
  },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.xs },
  badge: { alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.sm },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
});
