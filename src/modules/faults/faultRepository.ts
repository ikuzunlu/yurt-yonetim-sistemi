import { AppError, collection } from '@/core/collection';
import { newId } from '@/core/crypto';
import { nowIso } from '@/core/dates';
import { listUsers, userMap } from '@/modules/auth/authRepository';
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

const faults = collection<Fault>('faults');

/**
 * Yeni talebi, üzerinde en az açık iş olan aktif teknik personele atar.
 * Teknik personel yoksa atanmamış kalır.
 */
async function pickAssignee(): Promise<string | null> {
  const techs = (await listUsers('teknik')).filter((u) => u.active);
  if (techs.length === 0) return null;
  const open = (await faults.all()).filter((f) => f.status !== 'cozuldu');
  const load = (id: string) => open.filter((f) => f.assigneeId === id).length;
  return techs.reduce((best, t) => (load(t.id) < load(best.id) ? t : best)).id;
}

/** FR-16: öğrenci kategori seçip açıklama yazarak arıza bildirir. */
export async function createFault(
  studentId: string,
  input: { category: FaultCategory | null; description: string },
): Promise<Fault> {
  if (!input.category) throw new AppError('Bir kategori seçin.');
  const description = input.description.trim();
  if (description.length < 10) throw new AppError('Arızayı en az 10 karakterle açıklayın.');
  const now = nowIso();
  return faults.insert({
    id: newId(),
    studentId,
    roomNumber: (await getMyRoom(studentId))?.number ?? null,
    category: input.category,
    description,
    status: 'beklemede',
    assigneeId: await pickAssignee(),
    createdAt: now,
    updatedAt: now,
  });
}

async function withNames(list: Fault[]): Promise<FaultWithNames[]> {
  const users = await userMap();
  return list.map((f) => ({
    ...f,
    studentName: users.get(f.studentId)?.fullName ?? 'Bilinmeyen öğrenci',
    assigneeName: f.assigneeId ? (users.get(f.assigneeId)?.fullName ?? null) : null,
  }));
}

/**
 * Öğrenci odaya yerleştirilmeden önce bildirdiği arızalarda oda bilgisi boş kalır; bu yüzden
 * oda arkadaşları onları göremez. Öğrenci sonradan bir odaya yerleşince bu arızalar o odaya bağlanır.
 */
async function backfillRoomNumbers(): Promise<void> {
  const missing = (await faults.all()).filter((f) => f.roomNumber === null);
  for (const f of missing) {
    const room = await getMyRoom(f.studentId);
    if (room) await faults.update(f.id, { roomNumber: room.number });
  }
}

/** Bildirilme zamanına göre: en eski üstte, yeni bildirimler alta eklenir. */
function oldestFirst(a: Fault, b: Fault) {
  return a.createdAt.localeCompare(b.createdAt);
}

/**
 * Öğrencinin gördüğü arızalar: kendi bildirdikleri + şu an kaldığı odaya bildirilenler
 * (oda arkadaşı bildirmiş olsa da). Böylece aynı arıza tekrar tekrar bildirilmez. En eski üstte.
 */
export async function listMyFaults(studentId: string): Promise<FaultWithNames[]> {
  await backfillRoomNumbers();
  const room = (await getMyRoom(studentId))?.number ?? null;
  const visible = (await faults.all())
    .filter((f) => f.studentId === studentId || (room !== null && f.roomNumber === room))
    .sort(oldestFirst);
  return withNames(visible);
}

/** Öğrencinin odasında henüz çözülmemiş arızalar (yeni bildirim formunda uyarı için). */
export async function listOpenRoomFaults(studentId: string): Promise<FaultWithNames[]> {
  const room = (await getMyRoom(studentId))?.number ?? null;
  if (room === null) return [];
  return (await listMyFaults(studentId)).filter((f) => f.status !== 'cozuldu' && f.roomNumber === room);
}

/** FR-18 / US-05: yalnızca bu teknik personele atanan talepler, en eski üstte. */
export async function listAssignedFaults(techId: string): Promise<FaultWithNames[]> {
  await backfillRoomNumbers();
  const mine = (await faults.all()).filter((f) => f.assigneeId === techId).sort(oldestFirst);
  return withNames(mine);
}

/** FR-19: teknik personel kendine atanan talebin durumunu günceller. */
export async function updateFaultStatus(faultId: string, techId: string, status: FaultStatus): Promise<Fault> {
  const fault = await faults.get(faultId);
  if (!fault) throw new AppError('Talep bulunamadı.');
  if (fault.assigneeId !== techId) throw new AppError('Bu talep size atanmamış.');
  return faults.update(faultId, { status, updatedAt: nowIso() });
}
