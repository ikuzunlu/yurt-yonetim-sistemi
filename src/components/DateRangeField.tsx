import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { addDays, formatDay, fromIsoDay, todayIso, toIsoDay, weekStart } from '@/core/dates';
import { radius, spacing, tint, useColors, fonts } from '@/core/theme';

import { AppText, Button } from './ui';

const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

function monthTitle(year: number, month: number): string {
  return new Date(year, month, 1).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
}

function shortDay(iso: string): string {
  return fromIsoDay(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', weekday: 'short' });
}

function dayCount(start: string, end: string): number {
  return Math.round((fromIsoDay(end).getTime() - fromIsoDay(start).getTime()) / 86_400_000) + 1;
}

/**
 * Başlangıç ve bitiş tarihini takvimden seçtiren alan. İki kutudan birine dokununca
 * alttan bir takvim açılır: ilk dokunuş başlangıcı, ikinci dokunuş bitişi seçer.
 * Tarihler ISO gün ("YYYY-AA-GG") olarak döner.
 */
export function DateRangeField({
  start,
  end,
  onChange,
  minDate = todayIso(),
  labels = ['Başlangıç', 'Bitiş'],
}: {
  start: string | null;
  end: string | null;
  onChange: (start: string | null, end: string | null) => void;
  minDate?: string;
  labels?: [string, string];
}) {
  const c = useColors();
  const [open, setOpen] = useState(false);

  return (
    <>
      <View style={styles.fieldRow}>
        {[start, end].map((value, i) => (
          <Pressable
            key={labels[i]}
            accessibilityRole="button"
            accessibilityLabel={`${labels[i]} tarihi seç`}
            onPress={() => setOpen(true)}
            style={({ pressed }) => [
              styles.field,
              { backgroundColor: c.surface, borderColor: value ? c.primary : c.border, opacity: pressed ? 0.8 : 1 },
            ]}>
            <AppText variant="caption" muted style={{ fontFamily: fonts.semibold }}>
              {labels[i]}
            </AppText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="calendar" size={16} color={value ? c.primary : c.textMuted} />
              <Text style={{ color: value ? c.text : c.textMuted, fontSize: 15, fontFamily: value ? fonts.semibold : fonts.regular }}>
                {value ? shortDay(value) : 'Tarih seç'}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>

      <CalendarSheet
        visible={open}
        initialStart={start}
        initialEnd={end}
        minDate={minDate}
        onClose={() => setOpen(false)}
        onDone={(s, e) => {
          onChange(s, e);
          setOpen(false);
        }}
      />
    </>
  );
}

function CalendarSheet({
  visible,
  initialStart,
  initialEnd,
  minDate,
  onClose,
  onDone,
}: {
  visible: boolean;
  initialStart: string | null;
  initialEnd: string | null;
  minDate: string;
  onClose: () => void;
  onDone: (start: string, end: string) => void;
}) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [start, setStart] = useState(initialStart);
  const [end, setEnd] = useState(initialEnd);
  const base = fromIsoDay(initialStart ?? minDate);
  const [view, setView] = useState({ year: base.getFullYear(), month: base.getMonth() });

  // Takvim her açılışta alandaki güncel değerlerle başlasın.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setStart(initialStart);
      setEnd(initialEnd);
      const b = fromIsoDay(initialStart ?? minDate);
      setView({ year: b.getFullYear(), month: b.getMonth() });
    }
  }

  function pick(day: string) {
    if (!start || end) {
      setStart(day);
      setEnd(null);
    } else if (day < start) {
      setStart(day);
    } else {
      setEnd(day);
    }
  }

  function shiftMonth(delta: number) {
    const d = new Date(view.year, view.month + delta, 1);
    setView({ year: d.getFullYear(), month: d.getMonth() });
  }

  const first = toIsoDay(new Date(view.year, view.month, 1));
  const gridStart = weekStart(first);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const minMonth = fromIsoDay(minDate);
  const canGoBack = view.year > minMonth.getFullYear() || (view.year === minMonth.getFullYear() && view.month > minMonth.getMonth());
  const today = todayIso();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Kapat" />
      <View style={[styles.sheet, { backgroundColor: c.surface, paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={[styles.handle, { backgroundColor: c.border }]} />

        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Önceki ay"
            disabled={!canGoBack}
            onPress={() => shiftMonth(-1)}
            style={[styles.navBtn, { backgroundColor: c.surfaceAlt, opacity: canGoBack ? 1 : 0.35 }]}>
            <Ionicons name="chevron-back" size={20} color={c.text} />
          </Pressable>
          <AppText variant="subtitle" style={{ textTransform: 'capitalize' }}>
            {monthTitle(view.year, view.month)}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sonraki ay"
            onPress={() => shiftMonth(1)}
            style={[styles.navBtn, { backgroundColor: c.surfaceAlt }]}>
            <Ionicons name="chevron-forward" size={20} color={c.text} />
          </Pressable>
        </View>

        <View style={styles.week}>
          {WEEKDAYS.map((w) => (
            <Text key={w} style={[styles.weekday, { color: c.textMuted }]}>
              {w}
            </Text>
          ))}
        </View>

        <View style={styles.grid}>
          {cells.map((day) => {
            const d = fromIsoDay(day);
            const inMonth = d.getMonth() === view.month;
            const disabled = day < minDate;
            const isStart = day === start;
            const isEnd = day === end;
            const inRange = !!start && !!end && day > start && day < end;
            const edge = isStart || isEnd;
            return (
              <View key={day} style={styles.cellWrap}>
                {/* Aralık şeridi: başlangıç ile bitiş arasını boyar */}
                {start && end && start !== end && (inRange || edge) && (
                  <View
                    style={[
                      styles.rangeBand,
                      { backgroundColor: tint(c.primary, 0.16) },
                      isStart && { left: '50%' },
                      isEnd && { right: '50%' },
                    ]}
                  />
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={formatDay(day)}
                  accessibilityState={{ disabled, selected: edge }}
                  disabled={disabled}
                  onPress={() => pick(day)}
                  style={[
                    styles.cell,
                    edge && { backgroundColor: c.primary },
                    !edge && day === today && { borderWidth: 1.5, borderColor: c.primary },
                  ]}>
                  <Text
                    style={{
                      fontSize: 15,
                      fontFamily: edge ? fonts.semibold : fonts.medium,
                      color: edge ? c.primaryText : disabled ? tint(c.textMuted, 0.4) : inMonth ? c.text : c.textMuted,
                      opacity: inMonth ? 1 : 0.45,
                    }}>
                    {d.getDate()}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>

        <View style={[styles.summary, { backgroundColor: c.surfaceAlt }]}>
          <Ionicons name="airplane" size={18} color={c.primary} />
          <AppText style={{ flex: 1, fontFamily: fonts.semibold }}>
            {!start
              ? 'Başlangıç gününe dokun'
              : !end
                ? `${shortDay(start)} → bitiş gününe dokun`
                : `${shortDay(start)} → ${shortDay(end)} · ${dayCount(start, end)} gün`}
          </AppText>
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Button
              variant="outline"
              title="Temizle"
              onPress={() => {
                setStart(null);
                setEnd(null);
              }}
            />
          </View>
          <View style={{ flex: 2 }}>
            <Button
              title="Tamam"
              icon="checkmark"
              disabled={!start}
              // Bitiş seçilmediyse tek günlük izin kabul edilir.
              onPress={() => start && onDone(start, end ?? start)}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fieldRow: { flexDirection: 'row', gap: spacing.sm },
  field: { flex: 1, borderWidth: 1.5, borderRadius: radius.md + 2, padding: spacing.md, gap: 6 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: spacing.xs },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 12, fontFamily: fonts.semibold },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cellWrap: { width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center' },
  rangeBand: { position: 'absolute', left: 0, right: 0, top: 4, bottom: 4 },
  cell: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md },
});
