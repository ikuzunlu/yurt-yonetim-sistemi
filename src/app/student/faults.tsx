import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, EmptyState, IconBubble, Meta, Row, Screen, useToneColor } from '@/components/ui';
import { formatDateTime } from '@/core/dates';
import { ACCENTS } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import {
  FAULT_CATEGORY_LABELS,
  FAULT_STATUS_LABELS,
  listMyFaults,
  type FaultStatus,
  type FaultWithNames,
} from '@/modules/faults/faultRepository';
import { FAULT_CATEGORY_ICONS, FAULT_TONES, FaultStatusBadge, FaultStatusTabs } from '@/modules/faults/FaultStatusBadge';

/** Öğrencinin arıza bildirimleri ve güncel durumları. */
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
    <Screen title="Arıza Bildirimleri" subtitle="Bildirdiğin sorunların durumu" accent="faults" onRefresh={reload}>
      <Button title="Yeni arıza bildir" icon="add-circle-outline" onPress={() => router.push('/student/faults/new')} />
      {data?.length === 0 ? (
        <EmptyState icon="construct-outline" text="Henüz arıza bildirimin yok." />
      ) : (
        <>
          <FaultStatusTabs faults={data ?? []} value={tab} onChange={setTab} />
          {data && visible.length === 0 && (
            <EmptyState icon="file-tray-outline" text={`"${FAULT_STATUS_LABELS[tab]}" durumunda bildirimin yok.`} />
          )}
          {visible.map((f) => (
            <FaultCard key={f.id} fault={f} />
          ))}
        </>
      )}
    </Screen>
  );
}

function FaultCard({ fault: f }: { fault: FaultWithNames }) {
  const stripe = useToneColor(FAULT_TONES[f.status]);
  return (
    <Card stripe={stripe}>
      <Row style={{ gap: 12 }}>
        <IconBubble icon={FAULT_CATEGORY_ICONS[f.category]} color={ACCENTS.faults.color} size={40} />
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="subtitle">{FAULT_CATEGORY_LABELS[f.category]}</AppText>
          <FaultStatusBadge status={f.status} />
        </View>
      </Row>
      <AppText style={{ marginTop: 6 }}>{f.description}</AppText>
      <Row style={{ flexWrap: 'wrap', columnGap: 14, rowGap: 4 }}>
        {f.roomNumber ? <Meta icon="bed-outline">Oda {f.roomNumber}</Meta> : null}
        <Meta icon="time-outline">{formatDateTime(f.createdAt)}</Meta>
        {f.assigneeName ? <Meta icon="person-outline">{f.assigneeName}</Meta> : null}
      </Row>
    </Card>
  );
}
