import { useCallback, useState } from 'react';
import { View } from 'react-native';

import {
  AppText,
  Card,
  Choice,
  EmptyState,
  ErrorText,
  IconBubble,
  Meta,
  Row,
  Screen,
  SuccessText,
  useToneColor,
} from '@/components/ui';
import { AppError } from '@/core/collection';
import { formatDateTime } from '@/core/dates';
import { ACCENTS } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import {
  FAULT_CATEGORY_LABELS,
  FAULT_STATUS_LABELS,
  listAssignedFaults,
  updateFaultStatus,
  type FaultStatus,
  type FaultWithNames,
} from '@/modules/faults/faultRepository';
import {
  FAULT_CATEGORY_ICONS,
  FAULT_STATUS_ICONS,
  FAULT_TONES,
  FaultStatusBadge,
  FaultStatusTabs,
} from '@/modules/faults/FaultStatusBadge';

const STATUS_OPTIONS = (Object.keys(FAULT_STATUS_LABELS) as FaultStatus[]).map((value) => ({
  value,
  label: FAULT_STATUS_LABELS[value],
  icon: FAULT_STATUS_ICONS[value],
}));

/** FR-18 / FR-19: teknik personel kendine atanan arızaları görür ve durumunu günceller. */
export default function TechFaultsScreen() {
  return <RoleGate roles={['teknik']}>{(user) => <TechFaults user={user} />}</RoleGate>;
}

function TechFaults({ user }: { user: PublicUser }) {
  const load = useCallback(() => listAssignedFaults(user.id), [user.id]);
  const { data, reload } = useFocusData(load);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [tab, setTab] = useState<FaultStatus>('beklemede');

  async function setStatus(id: string, status: FaultStatus) {
    setError(null);
    setMessage(null);
    try {
      await updateFaultStatus(id, user.id, status);
      await reload();
      if (status !== tab) setMessage(`Talep "${FAULT_STATUS_LABELS[status]}" sekmesine taşındı.`);
    } catch (e) {
      setError(e instanceof AppError ? e.message : 'Durum güncellenemedi.');
    }
  }

  const open = data?.filter((f) => f.status !== 'cozuldu').length ?? 0;
  // Liste zaten en eski üstte sıralı geliyor; burada yalnızca seçili duruma göre süzülür.
  const visible = data?.filter((f) => f.status === tab) ?? [];

  return (
    <Screen
      title="Arıza Talepleri"
      subtitle={data ? `${open} açık talep seni bekliyor` : undefined}
      accent="faults"
      onRefresh={reload}>
      <FaultStatusTabs
        faults={data ?? []}
        value={tab}
        onChange={(t) => {
          setTab(t);
          setMessage(null);
        }}
      />
      <ErrorText>{error}</ErrorText>
      <SuccessText>{message}</SuccessText>
      {data && visible.length === 0 && (
        <EmptyState icon="checkmark-done-outline" text={`"${FAULT_STATUS_LABELS[tab]}" durumunda talep yok.`} />
      )}
      {visible.map((f) => (
        <TechFaultCard key={f.id} fault={f} onStatus={(s) => setStatus(f.id, s)} />
      ))}
    </Screen>
  );
}

function TechFaultCard({ fault: f, onStatus }: { fault: FaultWithNames; onStatus: (s: FaultStatus) => void }) {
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
        <Meta icon="person-outline">{f.studentName}</Meta>
        {f.roomNumber ? <Meta icon="bed-outline">Oda {f.roomNumber}</Meta> : null}
        <Meta icon="time-outline">{formatDateTime(f.createdAt)}</Meta>
      </Row>
      <View style={{ marginTop: 8 }}>
        <Choice label="Durumu güncelle" options={STATUS_OPTIONS} value={f.status} onChange={onStatus} />
      </View>
    </Card>
  );
}
