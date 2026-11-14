import { addDays, weekDays } from '@/core/dates';
import { dbError, supabase, unwrap } from '@/core/supabase';

/** Bir günün menüsü; id olarak ISO gün ("YYYY-AA-GG") kullanılır. */
export interface MenuDay {
  id: string;
  breakfast: string;
  dinner: string;
}

interface MenuRow {
  day: string;
  breakfast: string;
  dinner: string;
}

function fromRow(r: MenuRow): MenuDay {
  return { id: r.day, breakfast: r.breakfast, dinner: r.dinner };
}

/** FR-27: tek bir günün menüsü (girilmemişse null). */
export async function getMenu(day: string): Promise<MenuDay | null> {
  const { data, error } = await supabase
    .from('menu_days')
    .select('day, breakfast, dinner')
    .eq('day', day)
    .maybeSingle<MenuRow>();
  if (error) throw dbError(error);
  return data ? fromRow(data) : null;
}

/** FR-27: verilen günün haftası (pazartesi-pazar); girilmeyen günler boş gelir. */
export async function getWeek(day: string): Promise<MenuDay[]> {
  const days = weekDays(day);
  const rows = unwrap(
    await supabase
      .from('menu_days')
      .select('day, breakfast, dinner')
      .gte('day', days[0])
      .lte('day', addDays(days[0], 6))
      .returns<MenuRow[]>(),
  );
  return days.map((id) => {
    const r = rows.find((x) => x.day === id);
    return r ? fromRow(r) : { id, breakfast: '', dinner: '' };
  });
}

/** FR-26: görevli haftalık menüyü girer. Boş bırakılan günler silinir. */
export async function saveWeek(days: MenuDay[]): Promise<void> {
  const cleaned = days.map((d) => ({ day: d.id, breakfast: d.breakfast.trim(), dinner: d.dinner.trim() }));
  const filled = cleaned.filter((d) => d.breakfast || d.dinner);
  const empty = cleaned.filter((d) => !d.breakfast && !d.dinner).map((d) => d.day);
  if (filled.length) {
    const { error } = await supabase.from('menu_days').upsert(filled);
    if (error) throw dbError(error, 'Menü kaydedilemedi.');
  }
  if (empty.length) {
    const { error } = await supabase.from('menu_days').delete().in('day', empty);
    if (error) throw dbError(error, 'Menü kaydedilemedi.');
  }
}
