import { dbError, supabase, unwrap } from '@/core/supabase';

/** Her katta bir etüt salonu vardır. */
export interface StudyRoom {
  id: number;
  name: string;
  floor: number;
  inside: number;
  capacity: number;
  /** Öğrenci şu an bu salonda mı */
  meInside: boolean;
}

/** FR-35: bütün salonların anlık doluluğu (kat sırasıyla). */
export async function listStudyRooms(): Promise<StudyRoom[]> {
  const { data, error } = await supabase.rpc('study_occupancy');
  if (error) throw dbError(error);
  const rows = (data ?? []) as {
    room_id: number;
    room_name: string;
    floor: number;
    inside: number;
    capacity: number;
    me_inside: boolean;
  }[];
  return rows
    .map((r) => ({
      id: r.room_id,
      name: r.room_name,
      floor: r.floor,
      inside: r.inside,
      capacity: r.capacity,
      meInside: r.me_inside,
    }))
    .sort((a, b) => a.floor - b.floor);
}

/** FR-34: salon kapısındaki QR okutuldu. Başka salondaysa oradan çıkılıp buraya girilir. */
export async function scanStudyRoom(code: string): Promise<'giris' | 'cikis'> {
  const { data, error } = await supabase.rpc('study_scan', { p_code: code });
  if (error) throw dbError(error, 'QR kod işlenemedi.');
  return data as 'giris' | 'cikis';
}

/** Görevlinin QR kodları ekranı için salonlar. */
export async function listStudyRoomCodes(): Promise<{ name: string; code: string; floor: number }[]> {
  return unwrap(
    await supabase
      .from('study_room')
      .select('name, code, floor')
      .order('floor')
      .returns<{ name: string; code: string; floor: number }[]>(),
  );
}
