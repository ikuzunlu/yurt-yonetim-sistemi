import { router } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppText, Avatar, Button, Card, EmptyState, SectionTitle, Screen } from '@/components/ui';
import { font, spacing, useColors } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import { getMyRoom } from '@/modules/rooms/roomRepository';

/** FR-08: öğrenci odasını ve oda arkadaşlarını görür. */
export default function MyRoomScreen() {
  return <RoleGate roles={['ogrenci']}>{(user) => <MyRoom user={user} />}</RoleGate>;
}

function MyRoom({ user }: { user: PublicUser }) {
  const c = useColors();
  const load = useCallback(() => getMyRoom(user.id), [user.id]);
  const { data: room, loaded, reload } = useFocusData(load, 'student/room');

  return (
    <Screen title="Odam" subtitle={room ? `${room.floor}. kat` : undefined} onRefresh={reload}>
      {!loaded ? null : !room ? (
        <EmptyState icon="bed-outline" text="Henüz bir odaya atanmadın. Yurt görevlisiyle görüş." />
      ) : (
        <>
          <Card variant="ink" style={styles.roomCard}>
            <View>
              <AppText variant="label" style={{ color: c.inkAccent }}>
                Oda
              </AppText>
              <Text style={[styles.number, { color: c.onInk }]}>{room.number}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <AppText variant="caption" muted>
                Yatağın
              </AppText>
              <Text style={[font('semibold'), { color: c.onInk, fontSize: 28 }]}>{room.bed}</Text>
            </View>
          </Card>

          <SectionTitle>Oda arkadaşların</SectionTitle>
          {room.roommates.length === 0 ? (
            <EmptyState icon="people-outline" text="Odada şu an başka kimse yok." />
          ) : (
            <Card style={{ padding: 0, gap: 0 }}>
              {room.roommates.map((name, i) => (
                <View
                  key={name}
                  style={[styles.mate, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }]}>
                  <Avatar name={name} />
                  <AppText style={font('medium')}>{name}</AppText>
                </View>
              ))}
            </Card>
          )}
          <Button
            title="Odamla ilgili arıza bildir"
            icon="construct-outline"
            variant="outline"
            onPress={() => router.push('/student/faults/new')}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  roomCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', minHeight: 130 },
  number: { fontSize: 64, lineHeight: 68, letterSpacing: -2, ...font('semibold') },
  mate: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
