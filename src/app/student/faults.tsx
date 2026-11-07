import { router } from 'expo-router';
import { useCallback } from 'react';

import { AppText, Button, Card, EmptyState, Row, Screen } from '@/components/ui';
import { formatDateTime } from '@/core/dates';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import { FAULT_CATEGORY_LABELS, listMyFaults } from '@/modules/faults/faultRepository';
import { FaultStatusBadge } from '@/modules/faults/FaultStatusBadge';

/** Öğrencinin arıza bildirimleri ve güncel durumları. */
export default function MyFaultsScreen() {
  return <RoleGate roles={['ogrenci']}>{(user) => <MyFaults user={user} />}</RoleGate>;
}

function MyFaults({ user }: { user: PublicUser }) {
  const load = useCallback(() => listMyFaults(user.id), [user.id]);
  const { data, reload } = useFocusData(load);

  return (
    <Screen title="Arıza Bildirimlerim" onRefresh={reload}>
      <Button title="+ Yeni arıza bildir" onPress={() => router.push('/student/faults/new')} />
      {data?.length === 0 && <EmptyState text="Henüz arıza bildirimin yok." />}
      {data?.map((f) => (
        <Card key={f.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <AppText variant="subtitle">{FAULT_CATEGORY_LABELS[f.category]}</AppText>
            <FaultStatusBadge status={f.status} />
          </Row>
          <AppText>{f.description}</AppText>
          <AppText muted variant="caption">
            {f.roomNumber ? `Oda ${f.roomNumber} · ` : ''}
            {formatDateTime(f.createdAt)}
            {f.assigneeName ? ` · Sorumlu: ${f.assigneeName}` : ''}
          </AppText>
        </Card>
      ))}
    </Screen>
  );
}
