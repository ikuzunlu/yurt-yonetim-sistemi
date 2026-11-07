import { AppError, collection } from '@/core/collection';
import { newId } from '@/core/crypto';
import { readJson, writeJson } from '@/core/storage';
import { listUsers, userMap } from '@/modules/auth/authRepository';
import type { PublicUser } from '@/modules/auth/types';

import type { Assignment, Room, RoomView } from './types';

const rooms = collection<Room>('rooms');
const assignments = collection<Assignment>('room-assignments');
const SEEDED_KEY = 'rooms:seeded';

/** Demo için 2 katlı, 8 odalı bir yurt; test öğrencileri 101'e yerleşik. */
export async function ensureSeeded(): Promise<void> {
  if (await readJson<boolean>(SEEDED_KEY, false)) return;
  const list: Room[] = [];
  for (const floor of [1, 2]) {
    for (let i = 1; i <= 4; i++) {
      list.push({ id: newId(), number: `${floor}0${i}`, floor, capacity: i <= 2 ? 2 : 3 });
    }
  }
  await rooms.replaceAll(list);

  const students = await listUsers('ogrenci');
  const room101 = list[0];
  const seeded: Assignment[] = students
    .filter((s) => s.email === 'ogrenci@yurt.edu.tr' || s.email === 'ogrenci2@yurt.edu.tr')
    .map((s, i) => ({ id: newId(), studentId: s.id, roomId: room101.id, bed: i + 1 }));
  await assignments.replaceAll(seeded);
  await writeJson(SEEDED_KEY, true);
}

/** Verilen numarada oda yoksa ekler (demo verisini genişletmek için). */
export async function ensureRoom(number: string, floor: number, capacity: number): Promise<void> {
  if ((await rooms.all()).some((r) => r.number === number)) return;
  await rooms.insert({ id: newId(), number, floor, capacity });
}

/** Oda sırasıyla ilk boş yatak; boş yatak yoksa null. */
export async function firstEmptyBed(): Promise<{ roomId: string; bed: number } | null> {
  for (const r of await listRooms()) {
    const empty = r.beds.find((b) => !b.student);
    if (empty) return { roomId: r.id, bed: empty.bed };
  }
  return null;
}

function sortRooms(a: Room, b: Room) {
  return a.floor - b.floor || a.number.localeCompare(b.number, 'tr', { numeric: true });
}

/** FR-09: tüm odalar, yatak yatak doluluk bilgisiyle. */
export async function listRooms(): Promise<RoomView[]> {
  const [all, assigned, users] = await Promise.all([rooms.all(), assignments.all(), userMap()]);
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
 * FR-06 / FR-07: öğrenciyi boş bir yatağa atar. Yatak doluysa reddeder.
 * Öğrencinin başka bir yatağı varsa oradan taşınır (tek atama kuralı).
 */
export async function assignStudent(studentId: string, roomId: string, bed: number): Promise<void> {
  const room = await rooms.get(roomId);
  if (!room) throw new AppError('Oda bulunamadı.');
  if (!Number.isInteger(bed) || bed < 1 || bed > room.capacity) throw new AppError('Geçersiz yatak numarası.');

  const all = await assignments.all();
  if (all.some((a) => a.roomId === roomId && a.bed === bed)) {
    throw new AppError(`Oda ${room.number}, yatak ${bed} zaten dolu.`);
  }
  const rest = all.filter((a) => a.studentId !== studentId);
  rest.push({ id: newId(), studentId, roomId, bed });
  await assignments.replaceAll(rest);
}

/**
 * Yerleşik bir öğrencinin yatağını değiştirir (aynı odada ya da başka odaya).
 * Hedef yatak boşsa öğrenci oraya taşınır; doluysa iki öğrenci yer değiştirir.
 * Her iki durumda da bir yatakta tek öğrenci kuralı (FR-07) korunur.
 */
export async function moveStudent(studentId: string, roomId: string, bed: number): Promise<'moved' | 'swapped'> {
  const room = await rooms.get(roomId);
  if (!room) throw new AppError('Oda bulunamadı.');
  if (!Number.isInteger(bed) || bed < 1 || bed > room.capacity) throw new AppError('Geçersiz yatak numarası.');

  const all = await assignments.all();
  const mine = all.find((a) => a.studentId === studentId);
  if (!mine) throw new AppError('Öğrencinin bir yatağı yok; önce atama yapın.');
  if (mine.roomId === roomId && mine.bed === bed) throw new AppError('Öğrenci zaten bu yatakta.');

  const other = all.find((a) => a.roomId === roomId && a.bed === bed);
  const updated = all.map((a) => {
    if (a.id === mine.id) return { ...a, roomId, bed };
    if (other && a.id === other.id) return { ...a, roomId: mine.roomId, bed: mine.bed };
    return a;
  });
  await assignments.replaceAll(updated);
  return other ? 'swapped' : 'moved';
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
  await assignments.replaceAll((await assignments.all()).filter((a) => a.studentId !== studentId));
}

/** Henüz odası olmayan aktif öğrenciler (atama ekranında seçilebilecekler). */
export async function listUnassignedStudents() {
  const assigned = new Set((await assignments.all()).map((a) => a.studentId));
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
  const all = await assignments.all();
  const mine = all.find((a) => a.studentId === studentId);
  if (!mine) return null;
  const room = await rooms.get(mine.roomId);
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
  const [students, all, roomList] = await Promise.all([listUsers('ogrenci'), assignments.all(), rooms.all()]);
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

/** Kata özel duyurular için öğrencinin kat numarası (odası yoksa null). */
export async function getStudentFloor(studentId: string): Promise<number | null> {
  return (await getMyRoom(studentId))?.floor ?? null;
}

/** Duyuru hedefi seçerken kullanılacak kat listesi. */
export async function listFloors(): Promise<number[]> {
  return [...new Set((await rooms.all()).map((r) => r.floor))].sort((a, b) => a - b);
}
