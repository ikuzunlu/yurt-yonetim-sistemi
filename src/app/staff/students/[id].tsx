import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import {
  AppText,
  Avatar,
  Badge,
  Button,
  Card,
  Choice,
  EmptyState,
  ErrorText,
  Meta,
  Row,
  Screen,
  SearchBar,
  SectionTitle,
  SuccessText,
} from '@/components/ui';
import { AppError } from '@/core/collection';
import { ACCENTS } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { setActive } from '@/modules/auth/authRepository';
import { RoleGate } from '@/modules/auth/RoleGate';
import {
  assignStudent,
  firstEmptyBed,
  listBedOptions,
  listStudentsWithRooms,
  unassignStudent,
} from '@/modules/rooms/roomRepository';

/** Görevli için öğrenci detayı: iletişim, oda ve hesap durumu. */
export default function StudentDetailScreen() {
  return <RoleGate roles={['gorevli']}>{() => <StudentDetail />}</RoleGate>;
}

/** Odaya yerleştirme listesinde en fazla bu kadar boş yatak gösterilir; gerisi aramayla bulunur. */
const MAX_BEDS = 24;

function StudentDetail() {
  const { id, created } = useLocalSearchParams<{ id: string; created?: string }>();
  const load = useCallback(async () => {
    const student = (await listStudentsWithRooms()).find((s) => s.id === id) ?? null;
    const emptyBeds = (await listBedOptions()).filter((b) => !b.occupantId);
    return { student, emptyBeds };
  }, [id]);
  const { data, reload } = useFocusData(load);
  const [message, setMessage] = useState<string | null>(created ? 'Hesap oluşturuldu. Şimdi odaya yerleştirebilirsin.' : null);
  const [error, setError] = useState<string | null>(null);
  const [roomQuery, setRoomQuery] = useState('');
  const [bedKey, setBedKey] = useState<string | null>(null);

  async function run(action: () => Promise<string>) {
    setError(null);
    setMessage(null);
    try {
      setMessage(await action());
      setBedKey(null);
      await reload();
    } catch (e) {
      setError(e instanceof AppError ? e.message : 'İşlem yapılamadı.');
    }
  }

  if (!data) return <Screen title="Öğrenci">{null}</Screen>;
  const s = data.student;
  if (!s)
    return (
      <Screen title="Öğrenci">
        <EmptyState text="Öğrenci bulunamadı." />
      </Screen>
    );

  const beds = data.emptyBeds.filter((b) => !roomQuery || b.roomNumber.startsWith(roomQuery.trim()));
  const color = s.active ? ACCENTS.students.color : '#9CA3AF';

  return (
    <Screen title={s.fullName}>
      <SuccessText>{message}</SuccessText>
      <ErrorText>{error}</ErrorText>

      <Card>
        <Row style={{ gap: 14 }}>
          <Avatar name={s.fullName} color={color} size={56} />
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="subtitle" style={{ fontSize: 20 }}>
              {s.fullName}
            </AppText>
            <Badge label={s.active ? 'Aktif' : 'Pasif'} tone={s.active ? 'success' : 'neutral'} />
          </View>
        </Row>
        <View style={{ gap: 6, marginTop: 8 }}>
          <Meta icon="mail-outline">{s.email}</Meta>
          {s.phone ? <Meta icon="call-outline">{s.phone}</Meta> : null}
        </View>
      </Card>

      <SectionTitle>Oda</SectionTitle>
      {s.roomId ? (
        <Card stripe={ACCENTS.room.color}>
          <Row style={{ justifyContent: 'space-between' }}>
            <AppText variant="subtitle">
              Oda {s.roomNumber} · Yatak {s.bed}
            </AppText>
          </Row>
          <Row style={{ marginTop: 8, flexWrap: 'wrap' }}>
            <Button
              small
              variant="soft"
              icon="swap-horizontal"
              title="Odaya git / yatak değiştir"
              onPress={() => router.push({ pathname: '/staff/rooms/[id]', params: { id: s.roomId! } })}
            />
            <Button
              small
              variant="outline"
              icon="exit-outline"
              title="Odadan çıkar"
              onPress={() =>
                run(async () => {
                  await unassignStudent(s.id);
                  return `${s.fullName} odadan çıkarıldı.`;
                })
              }
            />
          </Row>
        </Card>
      ) : !s.active ? (
        <AppText muted>Pasif öğrenci odaya yerleştirilemez.</AppText>
      ) : data.emptyBeds.length === 0 ? (
        <AppText muted>Yurtta boş yatak yok.</AppText>
      ) : (
        <Card style={{ gap: 12 }}>
          <AppText muted>Henüz bir odası yok.</AppText>
          <Button
            icon="flash-outline"
            title="İlk boş yatağa yerleştir"
            onPress={() =>
              run(async () => {
                const bed = await firstEmptyBed();
                if (!bed) throw new AppError('Boş yatak kalmadı.');
                await assignStudent(s.id, bed.roomId, bed.bed);
                return `${s.fullName} yerleştirildi.`;
              })
            }
          />
          <AppText variant="caption" muted style={{ textAlign: 'center' }}>
            ya da yatağı kendin seç
          </AppText>
          <SearchBar value={roomQuery} onChange={setRoomQuery} placeholder="Oda no ile süz (ör. 2 ya da 204)" />
          {beds.length === 0 ? (
            <AppText muted>Bu odada boş yatak yok.</AppText>
          ) : (
            <Choice
              options={beds.slice(0, MAX_BEDS).map((b) => ({
                value: `${b.roomId}:${b.bed}`,
                label: `Oda ${b.roomNumber} · Yatak ${b.bed}`,
              }))}
              value={bedKey}
              onChange={setBedKey}
            />
          )}
          {beds.length > MAX_BEDS && (
            <AppText variant="caption" muted>
              {beds.length - MAX_BEDS} boş yatak daha var; oda no yazarak süz.
            </AppText>
          )}
          <Button
            small
            icon="checkmark"
            title="Seçili yatağa yerleştir"
            disabled={!bedKey}
            onPress={() =>
              run(async () => {
                const target = data.emptyBeds.find((b) => `${b.roomId}:${b.bed}` === bedKey);
                if (!target) throw new AppError('Yatak seçin.');
                await assignStudent(s.id, target.roomId, target.bed);
                return `${s.fullName}, Oda ${target.roomNumber} · Yatak ${target.bed}'e yerleştirildi.`;
              })
            }
          />
        </Card>
      )}

      <SectionTitle>Hesap</SectionTitle>
      <Button
        variant={s.active ? 'outline' : 'success'}
        icon={s.active ? 'pause-circle-outline' : 'play-circle-outline'}
        title={s.active ? 'Hesabı pasif yap' : 'Hesabı aktif yap'}
        onPress={() =>
          run(async () => {
            await setActive(s.id, !s.active);
            if (s.active) await unassignStudent(s.id); // pasif öğrenci yatak tutmasın
            return s.active ? 'Hesap pasif yapıldı; öğrenci artık giriş yapamaz ve yatağı boşaltıldı.' : 'Hesap aktif yapıldı.';
          })
        }
      />
    </Screen>
  );
}
