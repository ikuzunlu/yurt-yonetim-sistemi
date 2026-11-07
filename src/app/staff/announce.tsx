import { goBackOr } from '@/core/navigation';
import { useCallback, useState } from 'react';

import { Button, Choice, ErrorText, Screen, TextField } from '@/components/ui';
import { AppError } from '@/core/collection';
import { useFocusData } from '@/core/useFocusData';
import { publishAnnouncement } from '@/modules/announcements/announcementRepository';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import { listFloors } from '@/modules/rooms/roomRepository';

/** FR-22 / FR-25: tüm yurda veya bir kata duyuru; isteğe bağlı "acil". */
export default function AnnounceScreen() {
  return <RoleGate roles={['gorevli']}>{(user) => <Announce user={user} />}</RoleGate>;
}

function Announce({ user }: { user: PublicUser }) {
  const load = useCallback(() => listFloors(), []);
  const { data: floors } = useFocusData(load);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  // Choice bileşeni null değeri seçenek olarak tutamadığı için "tümü" = 0 kullanılıyor.
  const [target, setTarget] = useState<number>(0);
  const [urgent, setUrgent] = useState<'hayir' | 'evet'>('hayir');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    setError(null);
    setSaving(true);
    try {
      await publishAnnouncement(user.id, { title, body, floor: target === 0 ? null : target, urgent: urgent === 'evet' });
      goBackOr('/announcements');
    } catch (e) {
      setError(e instanceof AppError ? e.message : 'Duyuru yayınlanamadı.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen title="Yeni Duyuru" subtitle="Tüm yurda ya da bir kata" accent="announcements">
      <TextField label="Başlık" icon="text-outline" value={title} onChangeText={setTitle} />
      <TextField label="Duyuru metni" value={body} onChangeText={setBody} multiline />
      <Choice
        label="Kime"
        options={[{ value: 0, label: 'Tüm yurt', icon: 'business-outline' as const }, ...(floors ?? []).map((f) => ({ value: f, label: `${f}. kat`, icon: 'layers-outline' as const }))]}
        value={target}
        onChange={setTarget}
      />
      <Choice
        label="Acil mi?"
        options={[
          { value: 'hayir', label: 'Normal', icon: 'notifications-outline' },
          { value: 'evet', label: 'Acil', icon: 'warning-outline' },
        ]}
        value={urgent}
        onChange={setUrgent}
      />
      <ErrorText>{error}</ErrorText>
      <Button title="Yayınla" icon="megaphone-outline" onPress={submit} loading={saving} />
    </Screen>
  );
}
