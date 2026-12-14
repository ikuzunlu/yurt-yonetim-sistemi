import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { font, radius, spacing, useColors, type IconName } from '@/core/theme';
import { useThemeMode, type ThemeMode } from '@/core/themeMode';

const OPTIONS: { value: ThemeMode; label: string; hint: string; icon: IconName }[] = [
  { value: 'light', label: 'Açık', hint: 'Her zaman açık tema', icon: 'sunny-outline' },
  { value: 'dark', label: 'Koyu', hint: 'Her zaman koyu tema', icon: 'moon-outline' },
  { value: 'system', label: 'Sistem', hint: 'Telefonun ayarına uy', icon: 'phone-portrait-outline' },
];

/** Açık / Koyu / Sistem seçenekleri (NFR-09); Profil sayfasında ve tema penceresinde kullanılır. */
export function ThemeOptions({ onPicked }: { onPicked?: () => void }) {
  const c = useColors();
  const { mode, setMode } = useThemeMode();
  return (
    <View style={[styles.group, { backgroundColor: c.surface }]}>
      {OPTIONS.map((o, i) => {
        const selected = o.value === mode;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => {
              setMode(o.value);
              onPicked?.();
            }}
            style={[styles.option, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }]}>
            <Ionicons name={o.icon} size={22} color={c.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[font('medium'), { color: c.text, fontSize: 16 }]}>{o.label}</Text>
              <Text style={[font('regular'), { color: c.textMuted, fontSize: 13 }]}>{o.hint}</Text>
            </View>
            <Ionicons name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={selected ? c.primary : c.textMuted} />
          </Pressable>
        );
      })}
    </View>
  );
}

/** Giriş ekranındaki tema düğmesi: dokununca alttan seçenekler açılır. */
export function ThemeToggle() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { scheme } = useThemeMode();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tema seç"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.button, { backgroundColor: c.surface, opacity: pressed ? 0.7 : 1 }]}>
        <Ionicons name={scheme === 'dark' ? 'moon-outline' : 'sunny-outline'} size={20} color={c.text} />
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Kapat" />
        <View style={[styles.sheet, { backgroundColor: c.background, paddingBottom: insets.bottom + spacing.xl }]}>
          <View style={[styles.handle, { backgroundColor: c.border }]} />
          <Text style={[styles.title, { color: c.text }]}>Görünüm</Text>
          <ThemeOptions onPicked={() => setOpen(false)} />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  handle: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3 },
  title: { fontSize: 20, ...font('semibold') },
  group: { borderRadius: radius.xl, overflow: 'hidden' },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, minHeight: 64 },
});
