import { router } from 'expo-router';
import { useCallback } from 'react';
import { Text, View } from 'react-native';

import { AppText, Badge, Button, Card, EmptyState, IconBubble, Row, Screen } from '@/components/ui';
import { ACCENTS, radius, spacing, tint, useColors } from '@/core/theme';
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
  const { data, reload } = useFocusData(load);

  const inside = data?.rooms.find((r) => r.meInside);
  // Öğrencinin kendi katındaki salon en üstte gösterilir.
  const rooms = [...(data?.rooms ?? [])].sort(
    (a, b) => Number(b.floor === data?.myFloor) - Number(a.floor === data?.myFloor) || a.floor - b.floor,
  );

  return (
    <Screen title="Etüt Salonları" subtitle="Her katta bir salon · anlık doluluk" accent="study" onRefresh={reload}>
      <Card stripe={inside ? ACCENTS.study.color : undefined}>
        <Row style={{ justifyContent: 'space-between' }}>
          <AppText variant="subtitle">Durumun</AppText>
          <Badge
            label={inside ? `${inside.name}` : 'Salonda değilsin'}
            tone={inside ? 'primary' : 'neutral'}
            icon={inside ? 'enter' : 'exit'}
          />
        </Row>
        <AppText muted>
          {inside
            ? 'Çıkarken kapıdaki QR kodu tekrar okutmayı unutma.'
            : 'Bir salona girerken kapısındaki QR kodu okut.'}
        </AppText>
      </Card>

      <Button
        icon="qr-code-outline"
        title={inside ? 'QR ile çıkış yap' : 'QR ile giriş yap'}
        onPress={() => router.push('/scan')}
      />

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
  const color = pct >= 90 ? c.danger : pct >= 60 ? c.warning : c.success;
  const label = pct >= 90 ? 'Neredeyse dolu' : pct >= 60 ? 'Kalabalık' : 'Rahat';
  return (
    <Card stripe={r.meInside ? ACCENTS.study.color : undefined}>
      <Row style={{ gap: 12 }}>
        <IconBubble icon="library" color={ACCENTS.study.color} size={44} />
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="subtitle">{r.name}</AppText>
          <Row style={{ flexWrap: 'wrap', gap: 6 }}>
            {mine && <Badge label="Senin katın" tone="primary" icon="home" />}
            {r.meInside && <Badge label="Buradasın" tone="primary" icon="enter" />}
            <Badge label={label} tone={pct >= 90 ? 'danger' : pct >= 60 ? 'warning' : 'success'} />
          </Row>
        </View>
        <Text style={{ fontSize: 26, fontWeight: '800', color }}>%{pct}</Text>
      </Row>
      <View
        style={{ height: 10, borderRadius: radius.pill, backgroundColor: tint(color, 0.18), overflow: 'hidden', marginTop: spacing.sm }}>
        <View style={{ width: `${Math.min(pct, 100)}%`, height: '100%', backgroundColor: color, borderRadius: radius.pill }} />
      </View>
      <AppText muted variant="caption">
        {r.inside} / {r.capacity} kişi içeride
      </AppText>
    </Card>
  );
}
