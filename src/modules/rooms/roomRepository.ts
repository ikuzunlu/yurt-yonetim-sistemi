import { AppError } from '@/core/collection';
import { dbError, supabase, unwrap } from '@/core/supabase';
import { listUsers, userMap } from '@/modules/auth/authRepository';
import type { PublicUser } from '@/modules/auth/types';

import type { Assignment, Room, RoomView } from './types';

/** rooms tablosu: oda numarası, kat, yatak sayısı */
async function allRooms(): Promise<Room[]> {
  return unwrap(await supabase.from('rooms').select('id, number, floor, capacity').returns<Room[]>());
}

/** room_assignments tablosu: hangi öğrenci hangi odanın hangi yatağında */
async function allAssignments(): Promise<Assignment[]> {
  const rows = unwrap(
    await supabase
      .from('room_assignments')
      .select('id, student_id, room_id, bed')
      .returns<{ id: string; student_id: string; room_id: string; bed: number }[]>(),
  );
  return rows.map((r) => ({ id: r.id, studentId: r.student_id, roomId: r.room_id, bed: r.bed }));
}

function sortRooms(a: Room, b: Room) {
  return a.floor - b.floor || a.number.localeCompare(b.number, 'tr', { numeric: true });
}

/** Oda sırasıyla ilk boş yatak; boş yatak yoksa null. */
export async function firstEmptyBed(): Promise<{ roomId: string; bed: number } | null> {
  for (const r of await listRooms()) {
    const empty = r.beds.find((b) => !b.student);
    if (empty) return { roomId: r.id, bed: empty.bed };
  }
  return null;
}

/** FR-09: tüm odalar, yatak yatak doluluk bilgisiyle. */
export async function listRooms(): Promise<RoomView[]> {
  const [all, assigned, users] = await Promise.all([allRooms(), allAssignments(), userMap()]);
  return all.sort(sortRooms).map((room) => {
    const beds = Array.from({ length: room.capacity }, (_, i) => {
      const a = assigned.find((x) => x.roomId === room.id && x.bed === i + 1);
      return { bed: i + 1, student: a ? (users.get(a.studentId) ?? null) : null };
    });
    return { ...room, beds, occupied: beds.filter((b) => b.student).length };
  });
}

export async function getRoom(roomId: string): Promise<RoomView | undefined> {
  return (await listRooms()).find((r) => r.id === roomId);
}

/**
 * FR-06 / FR-07: odası olmayan öğrenciyi boş bir yatağa atar. Yatak doluysa veritabanındaki
 * unique(room_id, bed) kısıtı ikinci atamayı reddeder.
 */
export async function assignStudent(studentId: string, roomId: string, bed: number): Promise<void> {
  const { error } = await supabase.from('room_assignments').insert({ student_id: studentId, room_id: roomId, bed });
  if (error) {
    if (/student_id/.test(error.message)) throw new AppError('Öğrencinin zaten bir yatağı var; yatak değiştir seçeneğini kullan.');
    if (/duplicate|unique/i.test(error.message)) throw new AppError('Bu yatak zaten dolu.');
    throw dbError(error, 'Atama yapılamadı.');
  }
}

/**
 * Yerleşik bir öğrencinin yatağını değiştirir (aynı odada ya da başka odaya).
 * Hedef yatak boşsa taşınır; doluysa iki öğrenci yer değiştirir. İşlem veritabanında tek
 * seferde (move_student fonksiyonu) yapılır, böylece yarıda kalıp çift atama oluşmaz.
 */
export async function moveStudent(studentId: string, roomId: string, bed: number): Promise<'moved' | 'swapped'> {
  const { data, error } = await supabase.rpc('move_student', { p_student: studentId, p_room: roomId, p_bed: bed });
  if (error) throw dbError(error, 'Taşıma yapılamadı.');
  return data as 'moved' | 'swapped';
}

export interface BedOption {
  roomId: string;
  roomNumber: string;
  floor: number;
  bed: number;
  occupantId: string | null;
  occupantName: string | null;
}

/** Taşıma ekranı için tüm yataklar (boş ve dolu), oda sırasıyla. */
export async function listBedOptions(): Promise<BedOption[]> {
  return (await listRooms()).flatMap((r) =>
    r.beds.map((b) => ({
      roomId: r.id,
      roomNumber: r.number,
      floor: r.floor,
      bed: b.bed,
      occupantId: b.student?.id ?? null,
      occupantName: b.student?.fullName ?? null,
    })),
  );
}

export async function unassignStudent(studentId: string): Promise<void> {
  const { error } = await supabase.from('room_assignments').delete().eq('student_id', studentId);
  if (error) throw dbError(error);
}

/** Henüz odası olmayan aktif öğrenciler (atama ekranında seçilebilecekler). */
export async function listUnassignedStudents() {
  const assigned = new Set((await allAssignments()).map((a) => a.studentId));
  return (await listUsers('ogrenci')).filter((s) => s.active && !assigned.has(s.id));
}

export interface MyRoom {
  number: string;
  floor: number;
  bed: number;
  /** FR-08 / NFR-07: oda arkadaşlarının yalnızca adı gösterilir. */
  roommates: string[];
}

/** FR-08: öğrencinin kendi odası ve oda arkadaşlarının adları. */
export async function getMyRoom(studentId: string): Promise<MyRoom | null> {
  const all = await allAssignments();
  const mine = all.find((a) => a.studentId === studentId);
  if (!mine) return null;
  const room = (await allRooms()).find((r) => r.id === mine.roomId);
  if (!room) return null;
  const users = await userMap();
  const roommates = all
    .filter((a) => a.roomId === room.id && a.studentId !== studentId)
    .sort((a, b) => a.bed - b.bed)
    .map((a) => users.get(a.studentId)?.fullName ?? 'Bilinmeyen öğrenci');
  return { number: room.number, floor: room.floor, bed: mine.bed, roommates };
}

export interface StudentWithRoom extends PublicUser {
  roomId: string | null;
  roomNumber: string | null;
  bed: number | null;
}

/** Görevlinin öğrenci listesi: her öğrenci, varsa oda ve yatağıyla (ada göre sıralı). */
export async function listStudentsWithRooms(): Promise<StudentWithRoom[]> {
  const [students, all, roomList] = await Promise.all([listUsers('ogrenci'), allAssignments(), allRooms()]);
  const roomById = new Map(roomList.map((r) => [r.id, r]));
  const byStudent = new Map(all.map((a) => [a.studentId, a]));
  return students.map((s) => {
    const a = byStudent.get(s.id);
    return {
      ...s,
      roomId: a?.roomId ?? null,
      roomNumber: a ? (roomById.get(a.roomId)?.number ?? null) : null,
      bed: a?.bed ?? null,
    };
  });
}

/** Duyuru hedefi seçerken kullanılacak kat listesi. */
export async function listFloors(): Promise<number[]> {
  return [...new Set((await allRooms()).map((r) => r.floor))].sort((a, b) => a - b);
}
