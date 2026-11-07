import { goBackOr } from '@/core/navigation';
import { useState } from 'react';

import { Button, Choice, ErrorText, Screen, TextField } from '@/components/ui';
import { AppError } from '@/core/collection';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import { createFault, FAULT_CATEGORY_LABELS, type FaultCategory } from '@/modules/faults/faultRepository';
import { FAULT_CATEGORY_ICONS } from '@/modules/faults/FaultStatusBadge';

const CATEGORY_OPTIONS = (Object.keys(FAULT_CATEGORY_LABELS) as FaultCategory[]).map((value) => ({
  value,
  label: FAULT_CATEGORY_LABELS[value],
  icon: FAULT_CATEGORY_ICONS[value],
}));

/** FR-16: kategori + açıklama ile arıza bildirimi. */
export default function NewFaultScreen() {
  return <RoleGate roles={['ogrenci']}>{(user) => <NewFault user={user} />}</RoleGate>;
}

function NewFault({ user }: { user: PublicUser }) {
  const [category, setCategory] = useState<FaultCategory | null>(null);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    setError(null);
    setSaving(true);
    try {
      await createFault(user.id, { category, description });
      goBackOr('/student/faults');
    } catch (e) {
      setError(e instanceof AppError ? e.message : 'Bildirim gönderilemedi.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen title="Arıza Bildir" subtitle="Sorunu seç, kısaca anlat" accent="faults">
      <Choice label="Kategori" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />
      <TextField
        label="Açıklama"
        placeholder="Örn. Banyodaki musluk sürekli damlatıyor."
        value={description}
        onChangeText={setDescription}
        multiline
      />
      <ErrorText>{error}</ErrorText>
      <Button title="Bildirimi gönder" icon="paper-plane-outline" onPress={submit} loading={saving} />
    </Screen>
  );
}
