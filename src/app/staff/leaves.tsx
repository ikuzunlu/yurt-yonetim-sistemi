import { useCallback, useState } from 'react';
import { View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  EmptyState,
  ErrorText,
  Meta,
  Row,
  Screen,
  SectionTitle,
  TextField,
  useToneColor,
} from '@/components/ui';
import { AppError } from '@/core/collection';
import { formatDateTime, formatDay } from '@/core/dates';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import {
  approveLeave,
  listDecidedLeaves,
  listPendingLeaves,
  rejectLeave,
  type LeaveWithStudent,
} from '@/modules/leave/leaveRepository';
import { LEAVE_TONES, LeaveStatusBadge } from '@/modules/leave/LeaveStatusBadge';

/** FR-12 / US-03: bekleyen izinler (en eski üstte); onay veya gerekçeli ret. */
export default function LeaveApprovalsScreen() {
  return <RoleGate roles={['gorevli']}>{(user) => <LeaveApprovals user={user} />}</RoleGate>;
}

function LeaveApprovals({ user }: { user: PublicUser }) {
  const load = useCallback(
    async () => ({ pending: await listPendingLeaves(), decided: (await listDecidedLeaves()).slice(0, 10) }),
    [],
  );
  const { data, reload } = useFocusData(load);

  return (
    <Screen title="İzin Onayları" subtitle="En eski talep en üstte" accent="leave" onRefresh={reload}>
      <SectionTitle>Bekleyen ({data?.pending.length ?? 0})</SectionTitle>
      {data?.pending.length === 0 && <EmptyState icon="checkmark-done-outline" text="Bekleyen izin talebi yok." />}
      {data?.pending.map((l) => (
        <PendingLeave key={l.id} leave={l} staffId={user.id} onDone={reload} />
      ))}

      {!!data?.decided.length && <SectionTitle>Son sonuçlananlar</SectionTitle>}
      {data?.decided.map((l) => <DecidedLeave key={l.id} leave={l} />)}
    </Screen>
  );
}

function DecidedLeave({ leave: l }: { leave: LeaveWithStudent }) {
  const stripe = useToneColor(LEAVE_TONES[l.status]);
  return (
    <Card stripe={stripe}>
      <Row style={{ justifyContent: 'space-between' }}>
        <AppText variant="subtitle">{l.studentName}</AppText>
        <LeaveStatusBadge status={l.status} />
      </Row>
      <Meta icon="calendar-outline">
        {formatDay(l.startDate)} → {formatDay(l.endDate)}
      </Meta>
      {l.rejectReason ? <Meta icon="chatbox-ellipses-outline">Gerekçe: {l.rejectReason}</Meta> : null}
    </Card>
  );
}

function PendingLeave({ leave, staffId, onDone }: { leave: LeaveWithStudent; staffId: string; onDone: () => void }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>) {
    setError(null);
    setBusy(true);
    try {
      await action();
      onDone();
    } catch (e) {
      setError(e instanceof AppError ? e.message : 'İşlem yapılamadı.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card stripe={useToneColor('warning')}>
      <Row style={{ justifyContent: 'space-between' }}>
        <AppText variant="subtitle">{leave.studentName}</AppText>
        <LeaveStatusBadge status={leave.status} />
      </Row>
      <Meta icon="calendar-outline">
        {formatDay(leave.startDate)} → {formatDay(leave.endDate)}
      </Meta>
      <Meta icon="location-outline">{leave.address}</Meta>
      <Meta icon="time-outline">Gönderildi: {formatDateTime(leave.createdAt)}</Meta>

      {rejecting ? (
        <View style={{ gap: 8, marginTop: 8 }}>
          <TextField label="Ret gerekçesi" icon="chatbox-ellipses-outline" value={reason} onChangeText={setReason} multiline />
          <ErrorText>{error}</ErrorText>
          <Row>
            <Button
              small
              variant="danger"
              icon="close"
              title="Reddet"
              loading={busy}
              onPress={() => run(() => rejectLeave(leave.id, staffId, reason))}
            />
            <Button small variant="outline" title="Vazgeç" onPress={() => setRejecting(false)} />
          </Row>
        </View>
      ) : (
        <>
          <ErrorText>{error}</ErrorText>
          <Row style={{ marginTop: 8 }}>
            <Button
              small
              variant="success"
              icon="checkmark"
              title="Onayla"
              loading={busy}
              onPress={() => run(() => approveLeave(leave.id, staffId))}
            />
            <Button small variant="outline" icon="close" title="Reddet…" onPress={() => setRejecting(true)} />
          </Row>
        </>
      )}
    </Card>
  );
}
