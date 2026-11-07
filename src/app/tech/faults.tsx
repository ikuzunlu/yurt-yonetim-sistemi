import { useCallback, useState } from 'react';

import { AppText, Choice, EmptyState, ErrorText, Card, Row, Screen } from '@/components/ui';
import { AppError } from '@/core/collection';
import { formatDateTime } from '@/core/dates';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import {
  FAULT_CATEGORY_LABELS,
  FAULT_STATUS_LABELS,
  listAssignedFaults,
  updateFaultStatus,
  type FaultStatus,
} from '@/modules/faults/faultRepository';
import { FaultStatusBadge } from '@/modules/faults/FaultStatusBadge';

const STATUS_OPTIONS = (Object.keys(FAULT_STATUS_LABELS) as FaultStatus[]).map((value) => ({
  value,
  label: FAULT_STATUS_LABELS[value],
}));

/** FR-18 / FR-19: teknik personel kendine atanan arızaları görür ve durumunu günceller. */
export default function TechFaultsScreen() {
  return <RoleGate roles={['teknik']}>{(user) => <TechFaults user={user} />}</RoleGate>;
}

function TechFaults({ user }: { user: PublicUser }) {
  const load = useCallback(() => listAssignedFaults(user.id), [user.id]);
  const { data, reload } = useFocusData(load);
  const [error, setError] = useState<string | null>(null);

  async function setStatus(id: string, status: FaultStatus) {
    setError(null);
    try {
      await updateFaultStatus(id, user.id, status);
      await reload();
    } catch (e) {
      setError(e instanceof AppError ? e.message : 'Durum güncellenemedi.');
    }
  }

  const open = data?.filter((f) => f.status !== 'cozuldu').length ?? 0;

  return (
    <Screen title="Arıza Talepleri" onRefresh={reload}>
      {data && <AppText muted>{open} açık talep</AppText>}
      <ErrorText>{error}</ErrorText>
      {data?.length === 0 && <EmptyState text="Sana atanmış arıza talebi yok." />}
      {data?.map((f) => (
        <Card key={f.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <AppText variant="subtitle">{FAULT_CATEGORY_LABELS[f.category]}</AppText>
            <FaultStatusBadge status={f.status} />
          </Row>
          <AppText>{f.description}</AppText>
          <AppText muted variant="caption">
            {f.studentName}
            {f.roomNumber ? ` · Oda ${f.roomNumber}` : ''} · {formatDateTime(f.createdAt)}
          </AppText>
          <Choice options={STATUS_OPTIONS} value={f.status} onChange={(s) => setStatus(f.id, s)} />
        </Card>
      ))}
    </Screen>
  );
}
