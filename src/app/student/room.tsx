import { useCallback } from 'react';

import { AppText, Card, EmptyState, Screen, SectionTitle } from '@/components/ui';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import { getMyRoom } from '@/modules/rooms/roomRepository';

/** FR-08: öğrenci odasını ve oda arkadaşlarını görür. */
export default function MyRoomScreen() {
  return <RoleGate roles={['ogrenci']}>{(user) => <MyRoom user={user} />}</RoleGate>;
}

function MyRoom({ user }: { user: PublicUser }) {
  const load = useCallback(() => getMyRoom(user.id), [user.id]);
  const { data: room, loaded, reload } = useFocusData(load);

  return (
    <Screen title="Odam" onRefresh={reload}>
      {!loaded ? null : !room ? (
        <EmptyState text="Henüz bir odaya atanmadın. Yurt görevlisiyle görüş." />
      ) : (
        <>
          <Card>
            <AppText muted variant="caption">
              Oda
            </AppText>
            <AppText variant="title">{room.number}</AppText>
            <AppText muted>
              {room.floor}. kat · Yatak {room.bed}
            </AppText>
          </Card>
          <SectionTitle>Oda arkadaşların</SectionTitle>
          {room.roommates.length === 0 ? (
            <EmptyState text="Odada şu an başka kimse yok." />
          ) : (
            room.roommates.map((name) => (
              <Card key={name}>
                <AppText>{name}</AppText>
              </Card>
            ))
          )}
        </>
      )}
    </Screen>
  );
}
