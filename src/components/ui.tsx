import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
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
  style?: object;
}) {
  const c = useColors();
  return (
    <Text style={[styles[variant], { color: muted ? c.textMuted : c.text }, style]}>{children}</Text>
  );
}

export function Button({
  title,
  onPress,
  loading,
  disabled,
  variant = 'primary',
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'outline';
}) {
  const c = useColors();
  const isPrimary = variant === 'primary';
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [
        styles.button,
        isPrimary
          ? { backgroundColor: c.primary }
          : { borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
        { opacity: off ? 0.6 : pressed ? 0.85 : 1 },
      ]}>
      {loading ? (
        <ActivityIndicator color={isPrimary ? c.primaryText : c.primary} />
      ) : (
        <Text style={[styles.buttonText, { color: isPrimary ? c.primaryText : c.text }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function TextField({ label, ...props }: TextInputProps & { label: string }) {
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
          { color: c.text, backgroundColor: c.surface, borderColor: c.border },
          props.style,
        ]}
      />
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const c = useColors();
  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }, style]}>
      {children}
    </View>
  );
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
  buttonText: { fontSize: 16, fontWeight: '600' },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 16,
  },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg },
});
