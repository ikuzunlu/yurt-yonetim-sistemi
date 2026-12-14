import { Ionicons } from '@expo/vector-icons';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Choice, ErrorText, Row, Screen, TextField } from '@/components/ui';
import { AppError } from '@/core/collection';
import { goBackOr } from '@/core/navigation';
import { tint, useColors, fonts } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import {
  createFault,
  FAULT_CATEGORY_LABELS,
  FAULT_STATUS_LABELS,
  listOpenRoomFaults,
  type FaultCategory,
} from '@/modules/faults/faultRepository';
import { FAULT_CATEGORY_ICONS } from '@/modules/faults/FaultStatusBadge';

const CATEGORY_OPTIONS = (Object.keys(FAULT_CATEGORY_LABELS) as FaultCategory[]).map((value) => ({
  value,
  label: FAULT_CATEGORY_LABELS[value],
  icon: FAULT_CATEGORY_ICONS[value],
}));

/** FR-16: kategori + açıklama ile arıza bildirimi. Odada açık arıza varsa önce onları gösterir. */
export default function NewFaultScreen() {
  return <RoleGate roles={['ogrenci']}>{(user) => <NewFault user={user} />}</RoleGate>;
}

function NewFault({ user }: { user: PublicUser }) {
  const c = useColors();
  const load = useCallback(() => listOpenRoomFaults(user.id), [user.id]);
  const { data: open } = useFocusData(load);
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

  const sameCategory = category ? (open ?? []).filter((f) => f.category === category) : [];

  return (
    <Screen title="Arıza Bildir" subtitle="Sorunu seç, kısaca anlat">
      {!!open?.length && (
        <Card style={{ backgroundColor: tint(c.warning, 0.1), borderColor: tint(c.warning, 0.4) }}>
          <Row>
            <Ionicons name="information-circle" size={20} color={c.warning} />
            <AppText style={{ fontFamily: fonts.semibold, flex: 1 }}>Odanda zaten {open.length} açık arıza var</AppText>
          </Row>
          <AppText muted variant="caption">
            Aynı sorunsa tekrar bildirmene gerek yok; durumunu Arıza Bildirimleri ekranından takip edebilirsin.
          </AppText>
          <View style={{ gap: 4, marginTop: 4 }}>
            {open.map((f) => (
              <AppText key={f.id} variant="caption">
                • {FAULT_CATEGORY_LABELS[f.category]} – {f.description.slice(0, 50)}
                {f.description.length > 50 ? '…' : ''} ({FAULT_STATUS_LABELS[f.status]},{' '}
                {f.studentId === user.id ? 'sen' : f.studentName})
              </AppText>
            ))}
          </View>
        </Card>
      )}
      <Choice label="Kategori" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />
      {sameCategory.length > 0 && (
        <AppText variant="caption" style={{ color: c.warning, fontFamily: fonts.semibold }}>
          Bu kategoride odanda zaten açık bir arıza var. Farklı bir sorunsa bildirmeye devam edebilirsin.
        </AppText>
      )}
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
