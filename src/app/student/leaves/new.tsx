import { useState } from 'react';

import { DateRangeField } from '@/components/DateRangeField';
import { AppText, Button, ErrorText, Screen, TextField } from '@/components/ui';
import { AppError } from '@/core/collection';
import { goBackOr } from '@/core/navigation';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import { createLeave } from '@/modules/leave/leaveRepository';

/** FR-11 / US-01: izin talebi formu; tarihler takvimden seçilir. */
export default function NewLeaveScreen() {
  return <RoleGate roles={['ogrenci']}>{(user) => <NewLeave user={user} />}</RoleGate>;
}

function NewLeave({ user }: { user: PublicUser }) {
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    setError(null);
    setSaving(true);
    try {
      await createLeave(user.id, { start, end, address });
      goBackOr('/student/leaves');
    } catch (e) {
      setError(e instanceof AppError ? e.message : 'Talep gönderilemedi.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen title="Yeni İzin" subtitle="Nereye, ne zaman gidiyorsun?" accent="leave">
      <DateRangeField
        start={start}
        end={end}
        onChange={(s, e) => {
          setStart(s);
          setEnd(e);
        }}
      />
      <TextField
        label="Gidilecek adres"
        icon="location-outline"
        placeholder="İl, ilçe, açık adres"
        value={address}
        onChangeText={setAddress}
        multiline
      />
      <AppText muted variant="caption">
        Talebin yurt görevlisine iletilir; sonuçlandığında listende görürsün.
      </AppText>
      <ErrorText>{error}</ErrorText>
      <Button title="Talebi gönder" icon="paper-plane-outline" onPress={submit} loading={saving} />
    </Screen>
  );
}
