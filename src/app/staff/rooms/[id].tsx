import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Choice, EmptyState, ErrorText, Row, Screen } from '@/components/ui';
import { AppError } from '@/core/collection';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import { assignStudent, getRoom, listUnassignedStudents, unassignStudent } from '@/modules/rooms/roomRepository';

/** FR-06 / FR-07: bir odanın yatakları; boş yatağa öğrenci atanır, dolu yatak boşaltılır. */
export default function RoomDetailScreen() {
  return <RoleGate roles={['gorevli']}>{() => <RoomDetail />}</RoleGate>;
}

function RoomDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(
    async () => ({ room: await getRoom(id), unassigned: await listUnassignedStudents() }),
    [id],
  );
  const { data, reload } = useFocusData(load);
  const [selectedBed, setSelectedBed] = useState<number | null>(null);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const room = data?.room;

  async function assign() {
    setError(null);
    if (!room || selectedBed === null) return;
    if (!studentId) return setError('Atanacak öğrenciyi seçin.');
    try {
      await assignStudent(studentId, room.id, selectedBed);
      setSelectedBed(null);
      setStudentId(null);
      await reload();
    } catch (e) {
      setError(e instanceof AppError ? e.message : 'Atama yapılamadı.');
    }
  }

  async function unassign(sid: string) {
    setError(null);
    await unassignStudent(sid);
    await reload();
  }

  if (!data) return <Screen title="Oda">{null}</Screen>;
  if (!room) return <Screen title="Oda"><EmptyState text="Oda bulunamadı." /></Screen>;

  return (
    <Screen title={`Oda ${room.number}`} onRefresh={reload}>
      <AppText muted>
        {room.floor}. kat · {room.occupied}/{room.capacity} dolu
      </AppText>
      <ErrorText>{error}</ErrorText>
      {room.beds.map((b) => (
        <Card key={b.bed}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View>
              <AppText muted variant="caption">
                Yatak {b.bed}
              </AppText>
              <AppText variant="subtitle">{b.student?.fullName ?? 'Boş'}</AppText>
            </View>
            {b.student ? (
              <Button small variant="outline" title="Boşalt" onPress={() => unassign(b.student!.id)} />
            ) : selectedBed !== b.bed ? (
              <Button
                small
                title="Öğrenci ata"
                onPress={() => {
                  setSelectedBed(b.bed);
                  setStudentId(null);
                  setError(null);
                }}
              />
            ) : null}
          </Row>

          {selectedBed === b.bed && !b.student && (
            <View style={{ gap: 12, marginTop: 8 }}>
              {data.unassigned.length === 0 ? (
                <AppText muted>Odası olmayan aktif öğrenci yok.</AppText>
              ) : (
                <Choice
                  label="Odası olmayan öğrenciler"
                  options={data.unassigned.map((s) => ({ value: s.id, label: s.fullName }))}
                  value={studentId}
                  onChange={setStudentId}
                />
              )}
              <Row>
                <Button small title="Ata" onPress={assign} disabled={!studentId} />
                <Button small variant="outline" title="Vazgeç" onPress={() => setSelectedBed(null)} />
              </Row>
            </View>
          )}
        </Card>
      ))}
    </Screen>
  );
}
