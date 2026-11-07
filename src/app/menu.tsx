import { Ionicons } from '@expo/vector-icons';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Badge, Card, Row, Screen } from '@/components/ui';
import { formatDayLong, todayIso } from '@/core/dates';
import { ACCENTS, radius, spacing, useColors } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import { getWeek } from '@/modules/menu/menuRepository';

/** FR-27: haftanın menüsü; bugün vurgulu. */
export default function MenuScreen() {
  return <RoleGate roles={['ogrenci', 'gorevli']}>{() => <WeekMenu />}</RoleGate>;
}

function WeekMenu() {
  const today = todayIso();
  const load = useCallback(() => getWeek(today), [today]);
  const { data, reload } = useFocusData(load);

  return (
    <Screen title="Yemek Menüsü" subtitle="Bu haftanın kahvaltı ve akşam yemekleri" accent="menu" onRefresh={reload}>
      {data?.map((day) => {
        const isToday = day.id === today;
        const past = day.id < today;
        return (
          <Card
            key={day.id}
            stripe={isToday ? ACCENTS.menu.color : undefined}
            style={past ? { opacity: 0.55 } : undefined}>
            <Row style={{ justifyContent: 'space-between' }}>
              <AppText variant="subtitle" style={{ textTransform: 'capitalize' }}>
                {formatDayLong(day.id)}
              </AppText>
              {isToday && <Badge label="Bugün" tone="success" icon="today" />}
            </Row>
            {day.breakfast || day.dinner ? (
              <View style={{ gap: spacing.sm, marginTop: 4 }}>
                <Meal icon="sunny" color="#F59E0B" label="Kahvaltı" text={day.breakfast} />
                <Meal icon="moon" color="#6366F1" label="Akşam yemeği" text={day.dinner} />
              </View>
            ) : (
              <AppText muted>Menü girilmedi.</AppText>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}

function Meal({ icon, color, label, text }: { icon: 'sunny' | 'moon'; color: string; label: string; text: string }) {
  const c = useColors();
  return (
    <View style={[styles.meal, { backgroundColor: c.surfaceAlt }]}>
      <Ionicons name={icon} size={18} color={color} />
      <View style={{ flex: 1 }}>
        <AppText variant="caption" muted style={{ fontWeight: '700' }}>
          {label}
        </AppText>
        <AppText>{text || '—'}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  meal: { flexDirection: 'row', gap: spacing.md, padding: spacing.md, borderRadius: radius.md },
});
