import { collection } from '@/core/collection';
import { addDays, todayIso, weekDays } from '@/core/dates';
import { readJson, writeJson } from '@/core/storage';

/** Bir günün menüsü; id olarak ISO gün ("YYYY-AA-GG") kullanılır. */
export interface MenuDay {
  id: string;
  breakfast: string;
  dinner: string;
}

const menus = collection<MenuDay>('menu');
const SEEDED_KEY = 'menu:seeded';

const SAMPLE: Omit<MenuDay, 'id'>[] = [
  { breakfast: 'Haşlanmış yumurta, beyaz peynir, zeytin, domates, salatalık, çay', dinner: 'Mercimek çorbası, tavuk sote, pirinç pilavı, ayran' },
  { breakfast: 'Menemen, kaşar peyniri, bal, tereyağı, çay', dinner: 'Ezogelin çorbası, kuru fasulye, bulgur pilavı, turşu' },
  { breakfast: 'Patates kızartması, beyaz peynir, reçel, zeytin, çay', dinner: 'Domates çorbası, karnıyarık, makarna, yoğurt' },
  { breakfast: 'Sucuklu yumurta, peynir, domates, çay', dinner: 'Yayla çorbası, etli nohut, pirinç pilavı, salata' },
  { breakfast: 'Simit, kaşar peyniri, zeytin, tahin-pekmez, çay', dinner: 'Tarhana çorbası, fırın köfte, patates püresi, cacık' },
  { breakfast: 'Omlet, beyaz peynir, domates, salatalık, çay', dinner: 'Mercimek çorbası, tavuk döner, bulgur pilavı, ayran' },
  { breakfast: 'Serpme kahvaltı: peynir çeşitleri, yumurta, bal, kaymak, çay', dinner: 'Sebze çorbası, etli türlü, pirinç pilavı, sütlaç' },
];

/** Demo için bu haftanın ve gelecek haftanın menüsü. */
export async function ensureSeeded(): Promise<void> {
  if (await readJson<boolean>(SEEDED_KEY, false)) return;
  const days = [...weekDays(todayIso()), ...weekDays(addDays(todayIso(), 7))];
  await menus.replaceAll(days.map((id, i) => ({ id, ...SAMPLE[i % SAMPLE.length] })));
  await writeJson(SEEDED_KEY, true);
}

/** FR-27: tek bir günün menüsü (girilmemişse null). */
export async function getMenu(day: string): Promise<MenuDay | null> {
  return (await menus.get(day)) ?? null;
}

/** FR-27: verilen günün haftası (pazartesi-pazar); girilmeyen günler boş gelir. */
export async function getWeek(day: string): Promise<MenuDay[]> {
  const all = await menus.all();
  return weekDays(day).map((id) => all.find((m) => m.id === id) ?? { id, breakfast: '', dinner: '' });
}

/** FR-26: görevli haftalık menüyü girer. Boş bırakılan günler silinir. */
export async function saveWeek(days: MenuDay[]): Promise<void> {
  const ids = new Set(days.map((d) => d.id));
  const others = (await menus.all()).filter((m) => !ids.has(m.id));
  const filled = days
    .map((d) => ({ id: d.id, breakfast: d.breakfast.trim(), dinner: d.dinner.trim() }))
    .filter((d) => d.breakfast || d.dinner);
  await menus.replaceAll([...others, ...filled]);
}
