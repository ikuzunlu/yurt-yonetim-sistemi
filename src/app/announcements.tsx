import { router } from 'expo-router';
import { useCallback } from 'react';

import { AppText, Badge, Button, Card, EmptyState, Meta, Row, Screen } from '@/components/ui';
import { formatDateTime } from '@/core/dates';
import { ACCENTS, tint, useColors } from '@/core/theme';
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
    <Screen title="Duyurular" subtitle="Yurttan son haberler" accent="announcements" onRefresh={reload}>
      {isStaff && <Button title="Yeni duyuru" icon="add-circle-outline" onPress={() => router.push('/staff/announce')} />}
      {data?.length === 0 && <EmptyState icon="megaphone-outline" text="Henüz duyuru yok." />}
      {data?.map((a) => (
        <Card
          key={a.id}
          stripe={a.urgent ? c.danger : ACCENTS.announcements.color}
          style={a.urgent ? { backgroundColor: tint(c.danger, 0.07) } : undefined}>
          <Row style={{ flexWrap: 'wrap' }}>
            {a.urgent && <Badge label="ACİL" tone="danger" icon="warning" />}
            <Badge
              label={a.floor === null ? 'Tüm yurt' : `${a.floor}. kat`}
              icon={a.floor === null ? 'business' : 'layers'}
            />
          </Row>
          <AppText variant="subtitle" style={{ marginTop: 4 }}>
            {a.title}
          </AppText>
          <AppText>{a.body}</AppText>
          <Meta icon="time-outline">{formatDateTime(a.createdAt)}</Meta>
        </Card>
      ))}
    </Screen>
  );
}
