import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, EmptyState, ErrorText, IconBubble, Meta, Row, Screen } from '@/components/ui';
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
  type FaultWithNames,
} from '@/modules/faults/faultRepository';
import { FAULT_CATEGORY_ICONS, FaultStatusBadge, FaultStatusTabs } from '@/modules/faults/FaultStatusBadge';

/** FR-18 / FR-19: teknik personel kendine atanan arızaları görür ve durumunu günceller. */
export default function TechFaultsScreen() {
  return <RoleGate roles={['teknik']}>{(user) => <TechFaults user={user} />}</RoleGate>;
}

function TechFaults({ user }: { user: PublicUser }) {
  const load = useCallback(() => listAssignedFaults(user.id), [user.id]);
  const { data, reload } = useFocusData(load, 'tech/faults');
  const [error, setError] = useState<string | null>(null);
  // Ana ekrandaki sayı kutusundan gelindiyse o durumun sekmesi açılır.
  const { durum } = useLocalSearchParams<{ durum?: string }>();
  const [tab, setTab] = useState<FaultStatus>(
    durum && durum in FAULT_STATUS_LABELS ? (durum as FaultStatus) : 'beklemede',
  );

  async function setStatus(id: string, status: FaultStatus) {
    setError(null);
    try {
      await updateFaultStatus(id, user.id, status);
      await reload();
      // Talep yeni durumunun sekmesinde görünmeye devam eder; sonraki adım hemen oradan yapılır.
      setTab(status);
    } catch (e) {
      setError(e instanceof AppError ? e.message : 'Durum güncellenemedi.');
    }
  }

  const open = data?.filter((f) => f.status !== 'cozuldu').length ?? 0;
  // Liste zaten en eski üstte sıralı geliyor; burada yalnızca seçili duruma göre süzülür.
  const visible = data?.filter((f) => f.status === tab) ?? [];

  return (
    <Screen
      title="Arıza talepleri"
      tab
      subtitle={data ? `${open} açık talep seni bekliyor` : undefined}
      onRefresh={reload}>
      <FaultStatusTabs
        faults={data ?? []}
        value={tab}
        onChange={setTab}
      />
      <ErrorText>{error}</ErrorText>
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
  return (
    <Card>
      <Row style={{ gap: 12 }}>
        <IconBubble icon={FAULT_CATEGORY_ICONS[f.category]} size={32} />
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
      <View style={{ marginTop: 8, gap: 8 }}>
        {f.status === 'beklemede' && <Button title="İşe başla" icon="play" onPress={() => onStatus('islemde')} />}
        {f.status === 'islemde' && (
          <>
            <Button title="Çözüldü olarak işaretle" icon="checkmark-done" onPress={() => onStatus('cozuldu')} />
            <Button small variant="outline" title="Beklemeye geri al" onPress={() => onStatus('beklemede')} />
          </>
        )}
        {f.status === 'cozuldu' && (
          <Button small variant="outline" icon="refresh" title="Yeniden işleme al" onPress={() => onStatus('islemde')} />
        )}
      </View>
    </Card>
  );
}
