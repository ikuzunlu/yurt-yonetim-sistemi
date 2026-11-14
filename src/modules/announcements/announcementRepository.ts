import { AppError } from '@/core/collection';
import { supabase, unwrap } from '@/core/supabase';

export interface Announcement {
  id: string;
  title: string;
  body: string;
  /** null = tüm yurt, sayı = yalnızca o kat (FR-22) */
  floor: number | null;
  /** FR-25 */
  urgent: boolean;
  authorId: string | null;
  createdAt: string;
}

interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  floor: number | null;
  urgent: boolean;
  author_id: string | null;
  created_at: string;
}

const COLUMNS = 'id, title, body, floor, urgent, author_id, created_at';

function fromRow(r: AnnouncementRow): Announcement {
  return {
    id: r.id,
    title: r.title,
    body: r.body,
    floor: r.floor,
    urgent: r.urgent,
    authorId: r.author_id,
    createdAt: r.created_at,
  };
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
  const row = unwrap(
    await supabase
      .from('announcements')
      .insert({ title, body, floor: input.floor, urgent: input.urgent, author_id: authorId })
      .select(COLUMNS)
      .single<AnnouncementRow>(),
    'Duyuru yayınlanamadı.',
  );
  return fromRow(row);
}

/**
 * Yeniden eskiye duyurular. Öğrenciye hangilerinin görüneceğini (tüm yurt + kendi katı)
 * veritabanındaki güvenlik kuralı belirler; görevli hepsini görür.
 */
async function listVisible(): Promise<Announcement[]> {
  return unwrap(
    await supabase.from('announcements').select(COLUMNS).order('created_at', { ascending: false }).returns<AnnouncementRow[]>(),
  ).map(fromRow);
}

/** FR-24: öğrencinin görebileceği duyurular (süzme veritabanında, oturumdaki kullanıcıya göre). */
export async function listForStudent(): Promise<Announcement[]> {
  return listVisible();
}

/** Görevli için tüm duyurular. */
export async function listAll(): Promise<Announcement[]> {
  return listVisible();
}
