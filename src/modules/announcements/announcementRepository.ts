import { AppError, collection } from '@/core/collection';
import { newId } from '@/core/crypto';
import { nowIso } from '@/core/dates';
import { readJson, writeJson } from '@/core/storage';
import { getStudentFloor } from '@/modules/rooms/roomRepository';

export interface Announcement {
  id: string;
  title: string;
  body: string;
  /** null = tüm yurt, sayı = yalnızca o kat (FR-22) */
  floor: number | null;
  /** FR-25 */
  urgent: boolean;
  authorId: string;
  createdAt: string;
}

const announcements = collection<Announcement>('announcements');
const SEEDED_KEY = 'announcements:seeded';

export async function ensureSeeded(): Promise<void> {
  if (await readJson<boolean>(SEEDED_KEY, false)) return;
  await announcements.replaceAll([
    {
      id: newId(),
      title: 'Uygulamaya hoş geldiniz',
      body: 'İzin talepleri, arıza bildirimleri ve yurt duyuruları artık bu uygulama üzerinden yürütülecektir.',
      floor: null,
      urgent: false,
      authorId: 'system',
      createdAt: nowIso(),
    },
  ]);
  await writeJson(SEEDED_KEY, true);
}

/** FR-22 / FR-25: görevli tüm yurda veya bir kata duyuru yayınlar. */
export async function publishAnnouncement(
  authorId: string,
  input: { title: string; body: string; floor: number | null; urgent: boolean },
): Promise<Announcement> {
  const title = input.title.trim();
  const body = input.body.trim();
  if (title.length < 3) throw new AppError('Başlık en az 3 karakter olmalı.');
  if (body.length < 5) throw new AppError('Duyuru metnini yazın.');
  return announcements.insert({
    id: newId(),
    title,
    body,
    floor: input.floor,
    urgent: input.urgent,
    authorId,
    createdAt: nowIso(),
  });
}

function newestFirst(a: Announcement, b: Announcement) {
  return b.createdAt.localeCompare(a.createdAt);
}

/** FR-24: öğrencinin görebileceği duyurular (tüm yurt + kendi katı), yeniden eskiye. */
export async function listForStudent(studentId: string): Promise<Announcement[]> {
  const floor = await getStudentFloor(studentId);
  return (await announcements.all()).filter((a) => a.floor === null || a.floor === floor).sort(newestFirst);
}

/** Görevli için tüm duyurular. */
export async function listAll(): Promise<Announcement[]> {
  return (await announcements.all()).sort(newestFirst);
}
