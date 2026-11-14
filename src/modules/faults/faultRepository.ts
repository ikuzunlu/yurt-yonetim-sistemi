import { AppError } from '@/core/collection';
import { dbError, supabase, unwrap } from '@/core/supabase';
import { userMap } from '@/modules/auth/authRepository';
import { getMyRoom } from '@/modules/rooms/roomRepository';

export type FaultCategory = 'elektrik' | 'su' | 'isitma' | 'mobilya' | 'internet' | 'diger';
export type FaultStatus = 'beklemede' | 'islemde' | 'cozuldu';

export const FAULT_CATEGORY_LABELS: Record<FaultCategory, string> = {
  elektrik: 'Elektrik',
  su: 'Su / Tesisat',
  isitma: 'Isıtma',
  mobilya: 'Mobilya',
  internet: 'İnternet',
  diger: 'Diğer',
};

/** FR-19'daki üç durum. */
export const FAULT_STATUS_LABELS: Record<FaultStatus, string> = {
  beklemede: 'Beklemede',
  islemde: 'İşlemde',
  cozuldu: 'Çözüldü',
};

export interface Fault {
  id: string;
  studentId: string;
  /** Bildirim anındaki oda numarası (öğrenci sonra taşınsa da kayıtta kalır). */
  roomNumber: string | null;
  category: FaultCategory;
  description: string;
  status: FaultStatus;
  /** Talebin düştüğü teknik personel (FR-18) */
  assigneeId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FaultWithNames extends Fault {
  studentName: string;
  assigneeName: string | null;
}

interface FaultRow {
  id: string;
  student_id: string;
  room_number: string | null;
  category: FaultCategory;
  description: string;
  status: FaultStatus;
  assignee_id: string | null;
  created_at: string;
  updated_at: string;
}

const COLUMNS = 'id, student_id, room_number, category, description, status, assignee_id, created_at, updated_at';

function fromRow(r: FaultRow): Fault {
  return {
    id: r.id,
    studentId: r.student_id,
    roomNumber: r.room_number,
    category: r.category,
    description: r.description,
    status: r.status,
    assigneeId: r.assignee_id,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/**
 * FR-16: öğrenci kategori seçip açıklama yazarak arıza bildirir. Oda bilgisi ve teknik
 * personel ataması (en az açık işi olana) veritabanındaki tetikleyicide yapılır.
 */
export async function createFault(
  studentId: string,
  input: { category: FaultCategory | null; description: string },
): Promise<Fault> {
  if (!input.category) throw new AppError('Bir kategori seçin.');
  const description = input.description.trim();
  if (description.length < 10) throw new AppError('Arızayı en az 10 karakterle açıklayın.');
  const row = unwrap(
    await supabase
      .from('faults')
      .insert({ student_id: studentId, category: input.category, description })
      .select(COLUMNS)
      .single<FaultRow>(),
    'Bildirim gönderilemedi.',
  );
  return fromRow(row);
}

async function withNames(list: Fault[]): Promise<FaultWithNames[]> {
  const users = await userMap();
  return list.map((f) => ({
    ...f,
    studentName: users.get(f.studentId)?.fullName ?? 'Bilinmeyen öğrenci',
    assigneeName: f.assigneeId ? (users.get(f.assigneeId)?.fullName ?? null) : null,
  }));
}

/** Bildirilme zamanına göre: en eski üstte, yeni bildirimler alta eklenir. */
async function query(filter?: (q: ReturnType<typeof base>) => ReturnType<typeof base>): Promise<Fault[]> {
  const q = filter ? filter(base()) : base();
  return unwrap(await q.order('created_at', { ascending: true }).returns<FaultRow[]>()).map(fromRow);
}

function base() {
  return supabase.from('faults').select(COLUMNS);
}

/**
 * Öğrencinin gördüğü arızalar: kendi bildirdikleri + şu an kaldığı odaya bildirilenler
 * (oda arkadaşı bildirmiş olsa da). Böylece aynı arıza tekrar tekrar bildirilmez. En eski üstte.
 * Veritabanındaki güvenlik kuralı da öğrenciye yalnızca bunları gösterir.
 */
export async function listMyFaults(studentId: string): Promise<FaultWithNames[]> {
  const room = (await getMyRoom(studentId))?.number ?? null;
  const all = await query();
  return withNames(all.filter((f) => f.studentId === studentId || (room !== null && f.roomNumber === room)));
}

/** Öğrencinin odasında henüz çözülmemiş arızalar (yeni bildirim formunda uyarı için). */
export async function listOpenRoomFaults(studentId: string): Promise<FaultWithNames[]> {
  const room = (await getMyRoom(studentId))?.number ?? null;
  if (room === null) return [];
  return withNames(await query((q) => q.eq('room_number', room).neq('status', 'cozuldu')));
}

/** FR-18 / US-05: yalnızca bu teknik personele atanan talepler, en eski üstte. */
export async function listAssignedFaults(techId: string): Promise<FaultWithNames[]> {
  return withNames(await query((q) => q.eq('assignee_id', techId)));
}

/** FR-19: teknik personel kendine atanan talebin durumunu günceller. */
export async function updateFaultStatus(faultId: string, techId: string, status: FaultStatus): Promise<void> {
  const { data, error } = await supabase
    .from('faults')
    .update({ status })
    .eq('id', faultId)
    .eq('assignee_id', techId)
    .select('id');
  if (error) throw dbError(error, 'Durum güncellenemedi.');
  if (!data?.length) throw new AppError('Bu talep size atanmamış.');
}
