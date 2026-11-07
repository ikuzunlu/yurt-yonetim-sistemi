import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  Choice,
  EmptyState,
  ErrorText,
  IconBubble,
  Row,
  Screen,
  SuccessText,
} from '@/components/ui';
import { AppError } from '@/core/collection';
import { ACCENTS } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import {
  assignStudent,
  getRoom,
  listBedOptions,
  listUnassignedStudents,
  moveStudent,
  unassignStudent,
  type BedOption,
} from '@/modules/rooms/roomRepository';
import type { RoomView } from '@/modules/rooms/types';

/**
 * FR-06 / FR-07: bir odanın yatakları. Boş yatağa öğrenci atanır; dolu yataktaki
 * öğrencinin yatağı değiştirilir (aynı odada yer değiştirme ya da başka odaya taşıma)
 * veya yatak boşaltılır.
 */
export default function RoomDetailScreen() {
  return <RoleGate roles={['gorevli']}>{() => <RoomDetail />}</RoleGate>;
}

/** Açık olan işlem paneli: boş yatağa atama ya da dolu yataktaki öğrenciyi taşıma. */
type Panel = { kind: 'assign'; bed: number } | { kind: 'move'; bed: number; student: PublicUser } | null;

const key = (roomId: string, bed: number) => `${roomId}:${bed}`;

function RoomDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(
    async () => ({
      room: await getRoom(id),
      unassigned: await listUnassignedStudents(),
      beds: await listBedOptions(),
    }),
    [id],
  );
  const { data, reload } = useFocusData(load);
  const [panel, setPanel] = useState<Panel>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const room = data?.room;

  function open(p: Panel) {
    setPanel(p);
    setChoice(null);
    setError(null);
    setMessage(null);
  }

  async function run(action: () => Promise<string>) {
    setError(null);
    try {
      const msg = await action();
      setPanel(null);
      setChoice(null);
      setMessage(msg);
      await reload();
    } catch (e) {
      setError(e instanceof AppError ? e.message : 'İşlem yapılamadı.');
    }
  }

  function assign(bed: number) {
    if (!room || !choice) return setError('Atanacak öğrenciyi seçin.');
    return run(async () => {
      await assignStudent(choice, room.id, bed);
      return `Öğrenci yatak ${bed}'e atandı.`;
    });
  }

  function move(student: PublicUser) {
    if (!choice || !data) return setError('Yeni yatağı seçin.');
    const target = data.beds.find((b) => key(b.roomId, b.bed) === choice);
    if (!target) return;
    return run(async () => {
      const result = await moveStudent(student.id, target.roomId, target.bed);
      return result === 'swapped'
        ? `${student.fullName} ile ${target.occupantName} yer değiştirdi.`
        : `${student.fullName}, Oda ${target.roomNumber} · Yatak ${target.bed}'e taşındı.`;
    });
  }

  function unassign(student: PublicUser) {
    return run(async () => {
      await unassignStudent(student.id);
      return `${student.fullName} odadan çıkarıldı.`;
    });
  }

  if (!data) return <Screen title="Oda">{null}</Screen>;
  if (!room)
    return (
      <Screen title="Oda">
        <EmptyState text="Oda bulunamadı." />
      </Screen>
    );

  return (
    <Screen
      title={`Oda ${room.number}`}
      subtitle={`${room.floor}. kat · ${room.occupied}/${room.capacity} yatak dolu`}
      accent="room"
      onRefresh={reload}>
      <SuccessText>{message}</SuccessText>
      {room.beds.map((b) => {
        const isOpen = panel?.bed === b.bed;
        return (
          <Card key={b.bed} stripe={b.student ? ACCENTS.room.color : undefined}>
            <Row style={{ gap: 12 }}>
              <IconBubble
                icon={b.student ? 'person' : 'bed-outline'}
                color={b.student ? ACCENTS.room.color : '#9CA3AF'}
                size={40}
              />
              <View style={{ flex: 1 }}>
                <AppText muted variant="caption">
                  Yatak {b.bed}
                </AppText>
                <AppText variant="subtitle">{b.student?.fullName ?? 'Boş'}</AppText>
              </View>
              {!isOpen && !b.student && (
                <Button small icon="person-add-outline" title="Ata" onPress={() => open({ kind: 'assign', bed: b.bed })} />
              )}
            </Row>

            {!isOpen && b.student && (
              <Row style={{ marginTop: 8 }}>
                <Button
                  small
                  variant="soft"
                  icon="swap-horizontal"
                  title="Yatak değiştir"
                  onPress={() => open({ kind: 'move', bed: b.bed, student: b.student! })}
                />
                <Button small variant="outline" icon="exit-outline" title="Boşalt" onPress={() => unassign(b.student!)} />
              </Row>
            )}

            {isOpen && panel?.kind === 'assign' && (
              <View style={{ gap: 12, marginTop: 8 }}>
                {data.unassigned.length === 0 ? (
                  <AppText muted>Odası olmayan aktif öğrenci yok.</AppText>
                ) : (
                  <Choice
                    label="Odası olmayan öğrenciler"
                    options={data.unassigned.map((s) => ({ value: s.id, label: s.fullName, icon: 'person-outline' as const }))}
                    value={choice}
                    onChange={setChoice}
                  />
                )}
                <ErrorText>{error}</ErrorText>
                <Row>
                  <Button small icon="checkmark" title="Ata" onPress={() => assign(b.bed)} disabled={!choice} />
                  <Button small variant="outline" title="Vazgeç" onPress={() => setPanel(null)} />
                </Row>
              </View>
            )}

            {isOpen && panel?.kind === 'move' && (
              <MovePanel
                room={room}
                bed={b.bed}
                beds={data.beds}
                choice={choice}
                onChoice={setChoice}
                error={error}
                onConfirm={() => move(panel.student)}
                onCancel={() => setPanel(null)}
              />
            )}
          </Card>
        );
      })}
    </Screen>
  );
}

function MovePanel({
  room,
  bed,
  beds,
  choice,
  onChoice,
  error,
  onConfirm,
  onCancel,
}: {
  room: RoomView;
  bed: number;
  beds: BedOption[];
  choice: string | null;
  onChoice: (v: string) => void;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  // Aynı odadaki diğer yataklar: boşsa taşınır, doluysa yer değiştirilir.
  const sameRoom = beds
    .filter((o) => o.roomId === room.id && o.bed !== bed)
    .map((o) => ({
      value: key(o.roomId, o.bed),
      label: o.occupantName ? `Yatak ${o.bed} · ${o.occupantName} ile yer değiştir` : `Yatak ${o.bed} (boş)`,
      icon: o.occupantName ? ('swap-horizontal' as const) : ('bed-outline' as const),
    }));
  // Başka odalardaki boş yataklar.
  const otherRooms = beds
    .filter((o) => o.roomId !== room.id && !o.occupantId)
    .map((o) => ({ value: key(o.roomId, o.bed), label: `Oda ${o.roomNumber} · Yatak ${o.bed}` }));

  return (
    <View style={{ gap: 12, marginTop: 8 }}>
      {sameRoom.length > 0 && <Choice label="Bu odada" options={sameRoom} value={choice} onChange={onChoice} />}
      {otherRooms.length > 0 ? (
        <Choice label="Başka odadaki boş yataklar" options={otherRooms} value={choice} onChange={onChoice} />
      ) : (
        <AppText muted variant="caption">
          Başka odada boş yatak yok.
        </AppText>
      )}
      <ErrorText>{error}</ErrorText>
      <Row>
        <Button small icon="checkmark" title="Taşı" onPress={onConfirm} disabled={!choice} />
        <Button small variant="outline" title="Vazgeç" onPress={onCancel} />
      </Row>
    </View>
  );
}
