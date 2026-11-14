import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, tint, useColors, type IconName } from '@/core/theme';
import { useThemeMode, type ThemeMode } from '@/core/themeMode';

const OPTIONS: { value: ThemeMode; label: string; hint: string; icon: IconName }[] = [
  { value: 'light', label: 'Açık', hint: 'Her zaman açık tema', icon: 'sunny' },
  { value: 'dark', label: 'Koyu', hint: 'Her zaman koyu tema', icon: 'moon' },
  { value: 'system', label: 'Sistem', hint: 'Telefonun ayarına uy', icon: 'phone-portrait' },
];

/**
 * Tema seçme düğmesi (NFR-09). Degrade başlıkların üzerinde durduğu için beyaz,
 * yarı saydam bir kutu olarak çizilir; dokununca alttan Açık / Koyu / Sistem seçenekleri açılır.
 */
export function ThemeToggle() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { mode, setMode, scheme } = useThemeMode();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tema seç"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.button, { opacity: pressed ? 0.7 : 1 }]}>
        <Ionicons name={scheme === 'dark' ? 'moon' : 'sunny'} size={21} color="#FFFFFF" />
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Kapat" />
        <View style={[styles.sheet, { backgroundColor: c.surface, paddingBottom: insets.bottom + spacing.xl }]}>
          <View style={[styles.handle, { backgroundColor: c.border }]} />
          <Text style={[styles.title, { color: c.text }]}>Görünüm</Text>
          {OPTIONS.map((o) => {
            const selected = o.value === mode;
            return (
              <Pressable
                key={o.value}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => {
                  setMode(o.value);
                  setOpen(false);
                }}
                style={[
                  styles.option,
                  { borderColor: selected ? c.primary : c.border, backgroundColor: selected ? tint(c.primary, 0.1) : c.surface },
                ]}>
                <View style={[styles.icon, { backgroundColor: tint(c.primary, 0.14) }]}>
                  <Ionicons name={o.icon} size={20} color={c.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>{o.label}</Text>
                  <Text style={{ color: c.textMuted, fontSize: 13 }}>{o.hint}</Text>
                </View>
                <Ionicons
                  name={selected ? 'radio-button-on' : 'radio-button-off'}
                  size={22}
                  color={selected ? c.primary : c.textMuted}
                />
              </Pressable>
            );
          })}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: spacing.sm },
  title: { fontSize: 20, fontWeight: '800', marginBottom: spacing.xs },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
  },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
