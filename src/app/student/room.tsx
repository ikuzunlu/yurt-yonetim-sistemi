import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppText, Card, EmptyState, Row, Screen, SectionTitle } from '@/components/ui';
import { ACCENTS, radius, spacing, tint } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import { getMyRoom } from '@/modules/rooms/roomRepository';

/** FR-08: öğrenci odasını ve oda arkadaşlarını görür. */
export default function MyRoomScreen() {
  return <RoleGate roles={['ogrenci']}>{(user) => <MyRoom user={user} />}</RoleGate>;
}

const BLUE = ACCENTS.room.color;

function MyRoom({ user }: { user: PublicUser }) {
  const load = useCallback(() => getMyRoom(user.id), [user.id]);
  const { data: room, loaded, reload } = useFocusData(load);

  return (
    <Screen title="Odam" subtitle="Odan ve oda arkadaşların" accent="room" onRefresh={reload}>
      {!loaded ? null : !room ? (
        <EmptyState icon="bed-outline" text="Henüz bir odaya atanmadın. Yurt görevlisiyle görüş." />
      ) : (
        <>
          <LinearGradient colors={['#0EA5E9', '#2563EB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.roomCard}>
            <View style={styles.blob} />
            <Text style={styles.label}>ODA NUMARAN</Text>
            <Text style={styles.number}>{room.number}</Text>
            <View style={styles.pills}>
              <View style={styles.pill}>
                <Ionicons name="layers" size={14} color="#FFFFFF" />
                <Text style={styles.pillText}>{room.floor}. kat</Text>
              </View>
              <View style={styles.pill}>
                <Ionicons name="bed" size={14} color="#FFFFFF" />
                <Text style={styles.pillText}>Yatak {room.bed}</Text>
              </View>
            </View>
          </LinearGradient>

          <SectionTitle>Oda arkadaşların</SectionTitle>
          {room.roommates.length === 0 ? (
            <EmptyState icon="people-outline" text="Odada şu an başka kimse yok." />
          ) : (
            room.roommates.map((name) => (
              <Card key={name}>
                <Row style={{ gap: spacing.md }}>
                  <View style={[styles.avatar, { backgroundColor: tint(BLUE, 0.16) }]}>
                    <Text style={{ color: BLUE, fontWeight: '800' }}>
                      {name
                        .split(' ')
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join('')}
                    </Text>
                  </View>
                  <AppText variant="subtitle">{name}</AppText>
                </Row>
              </Card>
            ))
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  roomCard: { borderRadius: radius.xl, padding: spacing.xl, overflow: 'hidden', gap: 4 },
  blob: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  label: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  number: { color: '#FFFFFF', fontSize: 56, fontWeight: '800', letterSpacing: -1 },
  pills: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  pillText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  avatar: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
