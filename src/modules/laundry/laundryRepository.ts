import { AppError } from '@/core/collection';
import { dbError, supabase, unwrap } from '@/core/supabase';

/** FR-28: makinenin şu anki durumu */
export type MachineState = 'bos' | 'rezerve' | 'kullanimda';

export interface Machine {
  id: string;
  name: string;
  code: string;
  state: MachineState;
  /** Kullanımdaysa ne zaman boşalacağı (tahmini), rezerveyse rezervasyon saati */
  until: string | null;
}

export type ReservationStatus = 'rezerve' | 'kullanimda' | 'bitti' | 'iptal';

export interface Reservation {
  id: string;
  machineId: string;
  machineName: string;
  studentId: string;
  slotStart: string;
  slotEnd: string;
  status: ReservationStatus;
  startedAt: string | null;
}

interface ReservationRow {
  id: string;
  machine_id: string;
  student_id: string;
  slot_start: string;
  slot_end: string;
  status: ReservationStatus;
  started_at: string | null;
}

const RES_COLUMNS = 'id, machine_id, student_id, slot_start, slot_end, status, started_at';

async function machinesRaw() {
  return unwrap(
    await supabase
      .from('laundry_machines')
      .select('id, name, code, sort')
      .eq('active', true)
      .order('sort')
      .returns<{ id: string; name: string; code: string; sort: number }[]>(),
  );
}

/** Şu an ve sonrasındaki aktif (rezerve / kullanımda) rezervasyonlar. */
async function activeReservations(): Promise<ReservationRow[]> {
  return unwrap(
    await supabase
      .from('laundry_reservations')
      .select(RES_COLUMNS)
      .in('status', ['rezerve', 'kullanimda'])
      .order('slot_start')
      .returns<ReservationRow[]>(),
  );
}

/** FR-28: makineler ve dolu/boş durumları. */
export async function listMachines(): Promise<Machine[]> {
  const [machines, active] = await Promise.all([machinesRaw(), activeReservations()]);
  const now = Date.now();
  return machines.map((m) => {
    const mine = active.filter((r) => r.machine_id === m.id);
    const using = mine.find((r) => r.status === 'kullanimda');
    if (using) return { id: m.id, name: m.name, code: m.code, state: 'kullanimda', until: using.slot_end };
    // Şu an başlamış ya da 10 dk içinde başlayacak rezervasyon varsa makine "rezerve" sayılır.
    const soon = mine.find(
      (r) => r.status === 'rezerve' && new Date(r.slot_start).getTime() <= now + 10 * 60_000,
    );
    if (soon) return { id: m.id, name: m.name, code: m.code, state: 'rezerve', until: soon.slot_start };
    return { id: m.id, name: m.name, code: m.code, state: 'bos', until: null };
  });
}

export interface Slot {
  start: string; // ISO
  taken: boolean;
  mine: boolean;
}

function hourStart(d: Date): Date {
  const x = new Date(d);
  x.setMinutes(0, 0, 0);
  return x;
}

/**
 * FR-29: bir makinenin bugün ve yarınki 1 saatlik dilimleri (07:00–23:00).
 * Geçmiş dilimler listelenmez; dolu dilimler işaretlenir.
 */
export async function listSlots(machineId: string, studentId: string): Promise<{ day: string; slots: Slot[] }[]> {
  const active = (await activeReservations()).filter((r) => r.machine_id === machineId);
  const now = new Date();
  const current = hourStart(now).getTime();
  const days: { day: string; slots: Slot[] }[] = [];
  for (let offset = 0; offset < 2; offset++) {
    const base = new Date(now);
    base.setDate(base.getDate() + offset);
    const slots: Slot[] = [];
    for (let h = 7; h < 23; h++) {
      const s = new Date(base);
      s.setHours(h, 0, 0, 0);
      // Geçmiş saatler ve başlayalı 10 dakikadan fazla olan mevcut saat listelenmez.
      if (s.getTime() < current || now.getTime() > s.getTime() + 10 * 60_000) continue;
      const hit = active.find((r) => new Date(r.slot_start).getTime() === s.getTime());
      // Kapıdan doğrudan başlatılan (saat başı olmayan) kullanım da o dilimi doldurur.
      const overlapping = active.find(
        (r) =>
          r.status === 'kullanimda' &&
          new Date(r.slot_start).getTime() < s.getTime() + 3_600_000 &&
          new Date(r.slot_end).getTime() > s.getTime(),
      );
      const taken = hit ?? overlapping;
      slots.push({ start: s.toISOString(), taken: !!taken, mine: taken?.student_id === studentId });
    }
    days.push({ day: base.toISOString(), slots });
  }
  return days;
}

/** Öğrencinin aktif rezervasyonu ya da devam eden kullanımı (yoksa null). */
export async function getMyActive(studentId: string): Promise<Reservation | null> {
  const [rows, machines] = await Promise.all([activeReservations(), machinesRaw()]);
  const r = rows.find((x) => x.student_id === studentId);
  if (!r) return null;
  return {
    id: r.id,
    machineId: r.machine_id,
    machineName: machines.find((m) => m.id === r.machine_id)?.name ?? 'Makine',
    studentId: r.student_id,
    slotStart: r.slot_start,
    slotEnd: r.slot_end,
    status: r.status,
    startedAt: r.started_at,
  };
}

/** FR-29 */
export async function reserve(machineId: string, slotStart: string): Promise<void> {
  const { error } = await supabase.rpc('laundry_reserve', { p_machine: machineId, p_slot_start: slotStart });
  if (error) throw dbError(error, 'Rezervasyon yapılamadı.');
}

export async function cancelReservation(id: string): Promise<void> {
  const { error } = await supabase.rpc('laundry_cancel', { p_reservation: id });
  if (error) throw dbError(error, 'İptal edilemedi.');
}

/** FR-31 */
export async function finishUsage(id: string): Promise<void> {
  const { error } = await supabase.rpc('laundry_finish', { p_reservation: id });
  if (error) throw dbError(error, 'Kullanım bitirilemedi.');
}

/** Rezervasyon saatinden 10 dk'dan daha erken okutuldu; istenirse yine de başlatılabilir. */
export class EarlyStartError extends AppError {}

/**
 * FR-30: makinedeki QR okutuldu. Dönüş: 'basladi' | 'bitti'.
 * force: deneme/sunum için erken başlatma kuralını atlar ("Yine de devam et").
 */
export async function scanMachine(code: string, force = false): Promise<'basladi' | 'bitti'> {
  const { data, error } = await supabase.rpc('laundry_scan', { p_code: code, p_force: force });
  if (error) {
    if (error.code === 'P0010') throw new EarlyStartError(error.message);
    throw dbError(error, 'QR kod işlenemedi.');
  }
  return data as 'basladi' | 'bitti';
}

/** Görevlinin QR kodları ekranı için tüm makineler. */
export async function listMachineCodes() {
  return machinesRaw();
}
