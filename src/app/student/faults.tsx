import { router } from 'expo-router';
import { useCallback, useState } from 'react';

import { Button, EmptyState, Screen } from '@/components/ui';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import { FAULT_STATUS_LABELS, listMyFaults, type FaultStatus } from '@/modules/faults/faultRepository';
import { FaultStatusTabs } from '@/modules/faults/FaultStatusBadge';
import { StudentFaultCard } from '@/modules/faults/StudentFaultCard';

/** Öğrencinin ve oda arkadaşlarının odaya bildirdiği arızalar ve güncel durumları. */
export default function MyFaultsScreen() {
  return <RoleGate roles={['ogrenci']}>{(user) => <MyFaults user={user} />}</RoleGate>;
}

function MyFaults({ user }: { user: PublicUser }) {
  const load = useCallback(() => listMyFaults(user.id), [user.id]);
  const { data, reload } = useFocusData(load);
  const [tab, setTab] = useState<FaultStatus>('beklemede');
  // Liste en eski üstte sıralı gelir; seçili duruma göre süzülür.
  const visible = data?.filter((f) => f.status === tab) ?? [];

  return (
    <Screen
      title="Arıza Bildirimleri"
      subtitle="Odanın ve senin bildirimlerinin durumu"
      accent="faults"
      onRefresh={reload}>
      <Button title="Yeni arıza bildir" icon="add-circle-outline" onPress={() => router.push('/student/faults/new')} />
      {data?.length === 0 ? (
        <EmptyState icon="construct-outline" text="Odan için henüz arıza bildirimi yok." />
      ) : (
        <>
          <FaultStatusTabs faults={data ?? []} value={tab} onChange={setTab} />
          {data && visible.length === 0 && (
            <EmptyState icon="file-tray-outline" text={`"${FAULT_STATUS_LABELS[tab]}" durumunda arıza yok.`} />
          )}
          {visible.map((f) => (
            <StudentFaultCard key={f.id} fault={f} mine={f.studentId === user.id} />
          ))}
        </>
      )}
    </Screen>
  );
}
