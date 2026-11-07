import { router } from 'expo-router';
import { useCallback } from 'react';

import { AppText, Button, Card, EmptyState, Meta, Row, Screen, useToneColor } from '@/components/ui';
import { formatDateTime, formatDay } from '@/core/dates';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import { listMyLeaves, type LeaveRequest } from '@/modules/leave/leaveRepository';
import { LEAVE_TONES, LeaveStatusBadge } from '@/modules/leave/LeaveStatusBadge';

/** FR-14: öğrencinin geçmiş izin talepleri ve durumları. */
export default function MyLeavesScreen() {
  return <RoleGate roles={['ogrenci']}>{(user) => <MyLeaves user={user} />}</RoleGate>;
}

function MyLeaves({ user }: { user: PublicUser }) {
  const load = useCallback(() => listMyLeaves(user.id), [user.id]);
  const { data, reload } = useFocusData(load);

  return (
    <Screen title="İzinlerim" subtitle="Taleplerin ve durumları" accent="leave" onRefresh={reload}>
      <Button title="Yeni izin talebi" icon="add-circle-outline" onPress={() => router.push('/student/leaves/new')} />
      {data?.length === 0 && <EmptyState icon="airplane-outline" text="Henüz izin talebin yok. Yukarıdan ilkini oluşturabilirsin." />}
      {data?.map((l) => <LeaveCard key={l.id} leave={l} />)}
    </Screen>
  );
}

function LeaveCard({ leave: l }: { leave: LeaveRequest }) {
  const stripe = useToneColor(LEAVE_TONES[l.status]);
  return (
    <Card stripe={stripe}>
      <Row style={{ justifyContent: 'space-between' }}>
        <AppText variant="subtitle">
          {formatDay(l.startDate)} → {formatDay(l.endDate)}
        </AppText>
        <LeaveStatusBadge status={l.status} />
      </Row>
      <Meta icon="location-outline">{l.address}</Meta>
      {l.rejectReason ? <Meta icon="chatbox-ellipses-outline">Gerekçe: {l.rejectReason}</Meta> : null}
      <Meta icon="time-outline">Gönderildi: {formatDateTime(l.createdAt)}</Meta>
    </Card>
  );
}
