import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { AppText, Badge, Button, Card, EmptyState, FilterChips, Row, Screen } from '@/components/ui';
import { formatDateTime } from '@/core/dates';
import { spacing, useColors } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { listAll, listForStudent } from '@/modules/announcements/announcementRepository';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import { getMyRoom } from '@/modules/rooms/roomRepository';

type Filter = 'tumu' | 'acil' | 'katim';

/** FR-24: duyurular, yeniden eskiye. Öğrenci yalnızca kendine hedeflenenleri görür. */
export default function AnnouncementsScreen() {
  return <RoleGate roles={['ogrenci', 'gorevli']}>{(user) => <Announcements user={user} />}</RoleGate>;
}

function Announcements({ user }: { user: PublicUser }) {
  const c = useColors();
  const isStaff = user.role === 'gorevli';
  const load = useCallback(async () => {
    if (isStaff) return { list: await listAll(), myFloor: null };
    const [list, room] = await Promise.all([listForStudent(), getMyRoom(user.id)]);
    return { list, myFloor: room?.floor ?? null };
  }, [isStaff, user.id]);
  const { data, reload } = useFocusData(load, 'announcements');
  const [filter, setFilter] = useState<Filter>('tumu');

  const all = data?.list ?? [];
  const myFloor = data?.myFloor ?? null;
  const visible = all.filter((a) =>
    filter === 'acil' ? a.urgent : filter === 'katim' ? myFloor !== null && a.floor === myFloor : true,
  );
  const options: { value: Filter; label: string }[] = [
    { value: 'tumu', label: 'Tümü' },
    { value: 'acil', label: 'Acil' },
    ...(myFloor !== null ? [{ value: 'katim' as const, label: 'Benim katım' }] : []),
  ];

  return (
    <Screen title="Duyurular" tab onRefresh={reload}>
      {isStaff && <Button title="Yeni duyuru" icon="add" onPress={() => router.push('/staff/announce')} />}
      <FilterChips value={filter} onChange={setFilter} options={options} />
      {data && visible.length === 0 && <EmptyState icon="megaphone-outline" text="Bu filtrede duyuru yok." />}
      {visible.map((a) => (
        <Card key={a.id} style={a.urgent ? { borderWidth: 2, borderColor: c.danger } : undefined}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Row style={{ flexWrap: 'wrap', flex: 1, gap: 6 }}>
              {a.urgent && <Badge label="Acil" tone="danger" />}
              <Badge label={a.floor === null ? 'Tüm yurt' : `Sadece ${a.floor}. kat`} tone={a.floor === null ? 'neutral' : 'primary'} />
            </Row>
            <AppText variant="caption" muted>
              {formatDateTime(a.createdAt)}
            </AppText>
          </Row>
          <View style={{ gap: 4, marginTop: spacing.sm }}>
            <AppText variant="subtitle">{a.title}</AppText>
            <AppText>{a.body}</AppText>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
