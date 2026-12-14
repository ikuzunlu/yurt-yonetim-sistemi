import { router } from 'expo-router';
import { useCallback } from 'react';
import { Text, View } from 'react-native';

import { AppText, Badge, Button, Card, EmptyState, Row, Screen } from '@/components/ui';
import { font, spacing, useColors } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import { getMyRoom } from '@/modules/rooms/roomRepository';
import { listStudyRooms, type StudyRoom } from '@/modules/study/studyRepository';

/** FR-34 / FR-35: her kattaki etüt salonunun doluluğu ve QR ile giriş-çıkış. */
export default function StudyScreen() {
  return <RoleGate roles={['ogrenci']}>{(user) => <Study user={user} />}</RoleGate>;
}

function Study({ user }: { user: PublicUser }) {
  const load = useCallback(async () => {
    const [rooms, myRoom] = await Promise.all([listStudyRooms(), getMyRoom(user.id)]);
    return { rooms, myFloor: myRoom?.floor ?? null };
  }, [user.id]);
  const { data, reload } = useFocusData(load, 'student/study');

  const inside = data?.rooms.find((r) => r.meInside);
  // Öğrencinin kendi katındaki salon en üstte gösterilir.
  const rooms = [...(data?.rooms ?? [])].sort(
    (a, b) => Number(b.floor === data?.myFloor) - Number(a.floor === data?.myFloor) || a.floor - b.floor,
  );

  return (
    <Screen title="Etüt salonları" subtitle="Her katta bir salon. Girişte ve çıkışta QR okut." onRefresh={reload}>
      {inside ? (
        <Card variant="brand" style={{ gap: spacing.sm }}>
          <AppText variant="label">Şu an buradasın</AppText>
          <AppText variant="title" style={{ fontSize: 24 }}>
            {inside.name}
          </AppText>
          <AppText variant="caption">Çıkarken kapıdaki QR kodu tekrar okutmayı unutma.</AppText>
          <Button small variant="outline" icon="qr-code-outline" title="Çıkışta QR okut" onPress={() => router.push('/scan')} style={{ alignSelf: 'flex-start', marginTop: 4 }} />
        </Card>
      ) : (
        <Card style={{ gap: spacing.sm }}>
          <AppText muted>Salonda değilsin. Bir salona girerken kapısındaki QR kodu okut.</AppText>
          <Button small icon="qr-code-outline" title="QR ile giriş yap" onPress={() => router.push('/scan')} style={{ alignSelf: 'flex-start' }} />
        </Card>
      )}

      {data && rooms.length === 0 && <EmptyState text="Etüt salonu bulunamadı." />}
      {rooms.map((r) => (
        <RoomCard key={r.id} room={r} mine={r.floor === data?.myFloor} />
      ))}
    </Screen>
  );
}

function RoomCard({ room: r, mine }: { room: StudyRoom; mine: boolean }) {
  const c = useColors();
  const pct = r.capacity ? Math.round((r.inside / r.capacity) * 100) : 0;
  const full = pct >= 90;
  const busy = pct >= 60;
  const barColor = full ? c.danger : busy ? c.warning : c.primary;
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <AppText variant="subtitle">{r.name}</AppText>
        <Text style={[font('regular'), { color: c.textMuted, fontSize: 15 }]}>
          <Text style={[font('semibold'), { color: c.text }]}>{r.inside}</Text> / {r.capacity} kişi
        </Text>
      </Row>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: c.surfaceAlt, overflow: 'hidden', marginTop: 6 }}>
        <View style={{ width: `${Math.min(pct, 100)}%`, height: '100%', backgroundColor: barColor, borderRadius: 4 }} />
      </View>
      {(mine || r.meInside || busy) && (
        <Row style={{ flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
          {mine && <Badge label="Senin katın" tone="primary" />}
          {r.meInside && <Badge label="Buradasın" tone="primary" />}
          {full ? <Badge label="Neredeyse dolu" tone="danger" /> : busy ? <Badge label="Kalabalık" tone="warning" /> : null}
        </Row>
      )}
    </Card>
  );
}
