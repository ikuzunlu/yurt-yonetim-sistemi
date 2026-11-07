import { router } from 'expo-router';
import { useCallback } from 'react';

import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { AppText, Badge, Card, Row, Screen, SectionTitle } from '@/components/ui';
import { ACCENTS, radius, tint } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import { listRooms } from '@/modules/rooms/roomRepository';
import type { RoomView } from '@/modules/rooms/types';

/** FR-09: odaların doluluk listesi; odaya dokununca atama ekranı açılır. */
export default function RoomsScreen() {
  return <RoleGate roles={['gorevli']}>{() => <Rooms />}</RoleGate>;
}

function Rooms() {
  const load = useCallback(() => listRooms(), []);
  const { data, reload } = useFocusData(load);

  const floors = [...new Set(data?.map((r) => r.floor))];
  const total = data?.reduce((n, r) => n + r.capacity, 0) ?? 0;
  const occupied = data?.reduce((n, r) => n + r.occupied, 0) ?? 0;

  return (
    <Screen title="Oda Yönetimi" subtitle="Odaya dokunarak yatak ata" accent="room" onRefresh={reload}>
      {data && <OccupancySummary occupied={occupied} total={total} />}
      {floors.map((floor) => (
        <FloorSection key={floor} floor={floor} rooms={data!.filter((r) => r.floor === floor)} />
      ))}
    </Screen>
  );
}

function OccupancySummary({ occupied, total }: { occupied: number; total: number }) {
  const pct = total ? Math.round((occupied / total) * 100) : 0;
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <AppText variant="subtitle">Genel doluluk</AppText>
        <AppText variant="subtitle" style={{ color: ACCENTS.room.color }}>
          %{pct}
        </AppText>
      </Row>
      <OccupancyBar value={pct} />
      <AppText muted variant="caption">
        {occupied} dolu · {total - occupied} boş yatak · toplam {total}
      </AppText>
    </Card>
  );
}

function OccupancyBar({ value, color = ACCENTS.room.color }: { value: number; color?: string }) {
  return (
    <View style={{ height: 8, borderRadius: radius.pill, backgroundColor: tint(color, 0.18), overflow: 'hidden' }}>
      <View style={{ width: `${value}%`, height: '100%', borderRadius: radius.pill, backgroundColor: color }} />
    </View>
  );
}

function FloorSection({ floor, rooms }: { floor: number; rooms: RoomView[] }) {
  return (
    <>
      <SectionTitle>{floor}. kat</SectionTitle>
      {rooms.map((r) => {
        const full = r.occupied === r.capacity;
        return (
          <Card key={r.id} onPress={() => router.push({ pathname: '/staff/rooms/[id]', params: { id: r.id } })}>
            <Row style={{ justifyContent: 'space-between' }}>
              <AppText variant="subtitle">Oda {r.number}</AppText>
              <Badge
                label={full ? 'Dolu' : `${r.capacity - r.occupied} boş yatak`}
                tone={full ? 'neutral' : 'success'}
                icon={full ? 'lock-closed' : 'bed'}
              />
            </Row>
            <Row style={{ gap: 6, marginTop: 4 }}>
              {r.beds.map((b) => (
                <Ionicons
                  key={b.bed}
                  name={b.student ? 'person' : 'person-outline'}
                  size={18}
                  color={b.student ? ACCENTS.room.color : '#9CA3AF'}
                />
              ))}
              <AppText muted variant="caption" style={{ marginLeft: 4 }}>
                {r.occupied}/{r.capacity}
              </AppText>
            </Row>
            {r.occupied > 0 && (
              <AppText muted variant="caption">
                {r.beds
                  .filter((b) => b.student)
                  .map((b) => b.student!.fullName)
                  .join(' · ')}
              </AppText>
            )}
          </Card>
        );
      })}
    </>
  );
}
