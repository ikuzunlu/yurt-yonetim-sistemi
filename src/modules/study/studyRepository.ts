import { dbError, supabase } from '@/core/supabase';

export interface StudyOccupancy {
  inside: number;
  capacity: number;
  meInside: boolean;
  roomName: string;
}

/** FR-35: etüt salonunun anlık doluluğu ve öğrencinin içeride olup olmadığı. */
export async function getOccupancy(): Promise<StudyOccupancy | null> {
  const { data, error } = await supabase.rpc('study_occupancy');
  if (error) throw dbError(error);
  const rows = data as { inside: number; capacity: number; me_inside: boolean; room_name: string }[] | null;
  const r = rows?.[0];
  return r ? { inside: r.inside, capacity: r.capacity, meInside: r.me_inside, roomName: r.room_name } : null;
}

/** FR-34: salon kapısındaki QR okutuldu. Dönüş: 'giris' | 'cikis' */
export async function scanStudyRoom(code: string): Promise<'giris' | 'cikis'> {
  const { data, error } = await supabase.rpc('study_scan', { p_code: code });
  if (error) throw dbError(error, 'QR kod işlenemedi.');
  return data as 'giris' | 'cikis';
}

/** Görevlinin QR kodları ekranı için salon kodu. */
export async function getStudyRoomCode(): Promise<{ name: string; code: string } | null> {
  const { data, error } = await supabase.from('study_room').select('name, code').eq('id', 1).maybeSingle();
  if (error) throw dbError(error);
  return data;
}
