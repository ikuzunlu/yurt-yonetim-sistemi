import { router } from 'expo-router';
import { useCallback } from 'react';

import { AppText, Badge, Card, Row, Screen, SectionTitle } from '@/components/ui';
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
    <Screen title="Oda Yönetimi" onRefresh={reload}>
      {data && (
        <AppText muted>
          Toplam doluluk: {occupied} / {total} yatak
        </AppText>
      )}
      {floors.map((floor) => (
        <FloorSection key={floor} floor={floor} rooms={data!.filter((r) => r.floor === floor)} />
      ))}
    </Screen>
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
                label={`${r.occupied}/${r.capacity} ${full ? 'Dolu' : 'Boş yer var'}`}
                tone={full ? 'neutral' : 'success'}
              />
            </Row>
            <AppText muted variant="caption">
              {r.beds.map((b) => b.student?.fullName ?? `Yatak ${b.bed}: boş`).join(' · ')}
            </AppText>
          </Card>
        );
      })}
    </>
  );
}
