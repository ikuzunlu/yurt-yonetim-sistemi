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
      {/* Sekmeler her zaman görünür; hiç arıza yokken de sayılar 0 olarak çıkar. */}
      <FaultStatusTabs faults={data ?? []} value={tab} onChange={setTab} />
      {data && visible.length === 0 && (
        <EmptyState
          icon={data.length === 0 ? 'construct-outline' : 'file-tray-outline'}
          text={
            data.length === 0
              ? 'Odan için henüz arıza bildirimi yok.'
              : `"${FAULT_STATUS_LABELS[tab]}" durumunda arıza yok.`
          }
        />
      )}
      {visible.map((f) => (
        <StudentFaultCard key={f.id} fault={f} mine={f.studentId === user.id} />
      ))}
    </Screen>
  );
}
