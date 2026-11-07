import { useCallback } from 'react';

import { AppText, Card, Screen } from '@/components/ui';
import { formatDayLong, todayIso } from '@/core/dates';
import { useColors } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import { getWeek } from '@/modules/menu/menuRepository';

/** FR-27: haftanın menüsü; bugün vurgulu. */
export default function MenuScreen() {
  return <RoleGate roles={['ogrenci', 'gorevli']}>{() => <WeekMenu />}</RoleGate>;
}

function WeekMenu() {
  const c = useColors();
  const today = todayIso();
  const load = useCallback(() => getWeek(today), [today]);
  const { data, reload } = useFocusData(load);

  return (
    <Screen title="Yemek Menüsü" onRefresh={reload}>
      {data?.map((day) => {
        const isToday = day.id === today;
        return (
          <Card key={day.id} style={isToday ? { borderColor: c.primary, borderWidth: 2 } : undefined}>
            <AppText variant="subtitle" style={isToday ? { color: c.primary } : undefined}>
              {formatDayLong(day.id)}
              {isToday ? ' · Bugün' : ''}
            </AppText>
            {day.breakfast || day.dinner ? (
              <>
                <AppText muted variant="caption">
                  Kahvaltı
                </AppText>
                <AppText>{day.breakfast || '—'}</AppText>
                <AppText muted variant="caption">
                  Akşam yemeği
                </AppText>
                <AppText>{day.dinner || '—'}</AppText>
              </>
            ) : (
              <AppText muted>Menü girilmedi.</AppText>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}
