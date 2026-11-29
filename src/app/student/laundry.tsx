import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import {
  AppText,
  Badge,
  Button,
  Card,
  Choice,
  ErrorText,
  IconBubble,
  Meta,
  Row,
  Screen,
  SectionTitle,
  SuccessText,
  type Tone,
} from '@/components/ui';
import { AppError } from '@/core/collection';
import { ACCENTS, useColors } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import type { PublicUser } from '@/modules/auth/types';
import {
  cancelReservation,
  finishUsage,
  getMyActive,
  listMachines,
  listSlots,
  reserve,
  type Machine,
  type MachineState,
  type Reservation,
} from '@/modules/laundry/laundryRepository';

const STATE: Record<MachineState, { label: string; tone: Tone; icon: 'checkmark-circle' | 'time' | 'sync' }> = {
  bos: { label: 'Boş', tone: 'success', icon: 'checkmark-circle' },
  rezerve: { label: 'Rezerve', tone: 'warning', icon: 'time' },
  kullanimda: { label: 'Kullanımda', tone: 'danger', icon: 'sync' },
};

function hhmm(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return 'Bugün';
  return d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** FR-28..FR-31: makinelerin durumu, rezervasyon, QR ile başlatma ve bitirme. */
export default function LaundryScreen() {
  return <RoleGate roles={['ogrenci']}>{(user) => <Laundry user={user} />}</RoleGate>;
}

function Laundry({ user }: { user: PublicUser }) {
  const load = useCallback(async () => {
    const [machines, mine] = await Promise.all([listMachines(), getMyActive(user.id)]);
    return { machines, mine };
  }, [user.id]);
  const { data, reload } = useFocusData(load);
  const [openMachine, setOpenMachine] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>, ok: string) {
    setError(null);
    setMessage(null);
    try {
      await action();
      setMessage(ok);
      setOpenMachine(null);
      await reload();
    } catch (e) {
      setError(e instanceof AppError ? e.message : 'İşlem yapılamadı.');
    }
  }

  const free = data?.machines.filter((m) => m.state === 'bos').length ?? 0;

  return (
    <Screen
      title="Çamaşırhane"
      subtitle={data ? `${free}/${data.machines.length} makine şu an boş` : undefined}
      accent="laundry"
      onRefresh={reload}>
      <Button title="Makinedeki QR'ı okut" icon="qr-code-outline" onPress={() => router.push('/scan')} />
      <SuccessText>{message}</SuccessText>
      <ErrorText>{error}</ErrorText>

      {data?.mine && (
        <MyReservation
          r={data.mine}
          onFinish={() => run(() => finishUsage(data.mine!.id), 'Kullanım bitti, makine boşa çıkarıldı.')}
          onCancel={() => run(() => cancelReservation(data.mine!.id), 'Rezervasyon iptal edildi.')}
        />
      )}

      <SectionTitle>Makineler</SectionTitle>
      {data?.machines.map((m) => (
        <MachineCard
          key={m.id}
          m={m}
          open={openMachine === m.id}
          canReserve={!data.mine}
          onToggle={() => setOpenMachine(openMachine === m.id ? null : m.id)}
          onReserve={(slot) =>
            run(() => reserve(m.id, slot), `${m.name} için ${hhmm(slot)} rezervasyonu yapıldı.`)
          }
          studentId={user.id}
        />
      ))}
    </Screen>
  );
}

function MyReservation({ r, onFinish, onCancel }: { r: Reservation; onFinish: () => void; onCancel: () => void }) {
  const c = useColors();
  const using = r.status === 'kullanimda';
  return (
    <Card stripe={using ? c.danger : c.warning}>
      <Row style={{ justifyContent: 'space-between' }}>
        <AppText variant="subtitle">{using ? 'Makine kullanımda' : 'Rezervasyonun'}</AppText>
        <Badge label={using ? 'Kullanımda' : 'Rezerve'} tone={using ? 'danger' : 'warning'} />
      </Row>
      <Meta icon="shirt-outline">{r.machineName}</Meta>
      <Meta icon="time-outline">
        {using
          ? `Başlangıç ${hhmm(r.startedAt ?? r.slotStart)} · bitiş en geç ${hhmm(r.slotEnd)}`
          : `${dayLabel(r.slotStart)} ${hhmm(r.slotStart)}–${hhmm(r.slotEnd)}`}
      </Meta>
      {!using && (
        <AppText variant="caption" muted>
          Saatinde makinenin QR kodunu okut. 15 dk içinde başlatmazsan rezervasyon iptal olur.
        </AppText>
      )}
      <Row style={{ marginTop: 8, flexWrap: 'wrap' }}>
        {using ? (
          <Button small variant="success" icon="checkmark-done" title="Kullanımı bitir" onPress={onFinish} />
        ) : (
          <>
            <Button small icon="qr-code-outline" title="QR ile başlat" onPress={() => router.push('/scan')} />
            <Button small variant="outline" icon="close" title="İptal et" onPress={onCancel} />
          </>
        )}
      </Row>
    </Card>
  );
}

function MachineCard({
  m,
  open,
  canReserve,
  onToggle,
  onReserve,
  studentId,
}: {
  m: Machine;
  open: boolean;
  canReserve: boolean;
  onToggle: () => void;
  onReserve: (slot: string) => void;
  studentId: string;
}) {
  const s = STATE[m.state];
  return (
    <Card>
      <Row style={{ gap: 12 }}>
        <IconBubble icon="shirt" color={ACCENTS.laundry.color} size={44} />
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="subtitle">{m.name}</AppText>
          <Badge label={s.label} tone={s.tone} icon={s.icon} />
        </View>
        {canReserve && (
          <Button small variant={open ? 'outline' : 'soft'} icon="calendar-outline" title={open ? 'Kapat' : 'Rezerve et'} onPress={onToggle} />
        )}
      </Row>
      {m.until && (
        <Meta icon="time-outline">
          {m.state === 'kullanimda' ? `En geç ${hhmm(m.until)} boşalır` : `${hhmm(m.until)} için rezerve`}
        </Meta>
      )}
      {open && <SlotPicker machineId={m.id} studentId={studentId} onReserve={onReserve} />}
    </Card>
  );
}

/** FR-29: dolu saatler seçilemez. */
function SlotPicker({
  machineId,
  studentId,
  onReserve,
}: {
  machineId: string;
  studentId: string;
  onReserve: (slot: string) => void;
}) {
  const load = useCallback(() => listSlots(machineId, studentId), [machineId, studentId]);
  const { data } = useFocusData(load);
  const [picked, setPicked] = useState<string | null>(null);

  if (!data) return <AppText muted>Saatler yükleniyor…</AppText>;
  return (
    <View style={{ gap: 12, marginTop: 8 }}>
      {data.map((d) => {
        const free = d.slots.filter((x) => !x.taken);
        const taken = d.slots.filter((x) => x.taken);
        return (
          <View key={d.day} style={{ gap: 6 }}>
            {free.length > 0 ? (
              <Choice
                label={`${dayLabel(d.day)} · boş saatler`}
                options={free.map((x) => ({ value: x.start, label: hhmm(x.start) }))}
                value={picked}
                onChange={setPicked}
              />
            ) : (
              <AppText muted variant="caption">
                {dayLabel(d.day)}: boş saat yok
              </AppText>
            )}
            {taken.length > 0 && (
              <AppText muted variant="caption">
                Dolu: {taken.map((x) => hhmm(x.start)).join(', ')}
              </AppText>
            )}
          </View>
        );
      })}
      <Button small icon="checkmark" title="Seçili saati rezerve et" disabled={!picked} onPress={() => picked && onReserve(picked)} />
    </View>
  );
}
