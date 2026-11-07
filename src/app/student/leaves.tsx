import { router } from 'expo-router';
import { useCallback } from 'react';

import { AppText, Button, Card, EmptyState, Row, Screen } from '@/components/ui';
import { formatDateTime, formatDay } from '@/core/dates';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import { listMyLeaves } from '@/modules/leave/leaveRepository';
import { LeaveStatusBadge } from '@/modules/leave/LeaveStatusBadge';

/** FR-14: öğrencinin geçmiş izin talepleri ve durumları. */
export default function MyLeavesScreen() {
  return <RoleGate roles={['ogrenci']}>{(user) => <MyLeaves user={user} />}</RoleGate>;
}

function MyLeaves({ user }: { user: PublicUser }) {
  const load = useCallback(() => listMyLeaves(user.id), [user.id]);
  const { data, reload } = useFocusData(load);

  return (
    <Screen title="İzin Taleplerim" onRefresh={reload}>
      <Button title="+ Yeni izin talebi" onPress={() => router.push('/student/leaves/new')} />
      {data?.length === 0 && <EmptyState text="Henüz izin talebin yok." />}
      {data?.map((l) => (
        <Card key={l.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <AppText variant="subtitle">
              {formatDay(l.startDate)} – {formatDay(l.endDate)}
            </AppText>
            <LeaveStatusBadge status={l.status} />
          </Row>
          <AppText muted>{l.address}</AppText>
          {l.rejectReason ? <AppText>Gerekçe: {l.rejectReason}</AppText> : null}
          <AppText muted variant="caption">
            Gönderildi: {formatDateTime(l.createdAt)}
          </AppText>
        </Card>
      ))}
    </Screen>
  );
}
