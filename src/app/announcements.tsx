import { router } from 'expo-router';
import { useCallback } from 'react';

import { AppText, Badge, Button, Card, EmptyState, Row, Screen } from '@/components/ui';
import { formatDateTime } from '@/core/dates';
import { useColors } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { listAll, listForStudent } from '@/modules/announcements/announcementRepository';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';

/** FR-24: duyurular, yeniden eskiye. Öğrenci yalnızca kendine hedeflenenleri görür. */
export default function AnnouncementsScreen() {
  return <RoleGate roles={['ogrenci', 'gorevli']}>{(user) => <Announcements user={user} />}</RoleGate>;
}

function Announcements({ user }: { user: PublicUser }) {
  const c = useColors();
  const isStaff = user.role === 'gorevli';
  const load = useCallback(() => (isStaff ? listAll() : listForStudent(user.id)), [isStaff, user.id]);
  const { data, reload } = useFocusData(load);

  return (
    <Screen title="Duyurular" onRefresh={reload}>
      {isStaff && <Button title="+ Yeni duyuru" onPress={() => router.push('/staff/announce')} />}
      {data?.length === 0 && <EmptyState text="Henüz duyuru yok." />}
      {data?.map((a) => (
        <Card key={a.id} style={a.urgent ? { borderColor: c.danger, borderWidth: 2 } : undefined}>
          <Row style={{ flexWrap: 'wrap' }}>
            {a.urgent && <Badge label="ACİL" tone="danger" />}
            <Badge label={a.floor === null ? 'Tüm yurt' : `${a.floor}. kat`} />
          </Row>
          <AppText variant="subtitle">{a.title}</AppText>
          <AppText>{a.body}</AppText>
          <AppText muted variant="caption">
            {formatDateTime(a.createdAt)}
          </AppText>
        </Card>
      ))}
    </Screen>
  );
}
