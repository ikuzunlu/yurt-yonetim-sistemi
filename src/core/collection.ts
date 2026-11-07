import { readJson, writeJson } from './storage';

/**
 * Yerel depoda (AsyncStorage) bir "tablo" gibi davranan basit koleksiyon.
 * Her modülün repository dosyası verisini bunun üzerinden saklar.
 */
export interface Collection<T extends { id: string }> {
  all(): Promise<T[]>;
  get(id: string): Promise<T | undefined>;
  insert(item: T): Promise<T>;
  update(id: string, patch: Partial<T>): Promise<T>;
  replaceAll(items: T[]): Promise<void>;
}

export function collection<T extends { id: string }>(key: string): Collection<T> {
  const all = () => readJson<T[]>(key, []);
  return {
    all,
    async get(id) {
      return (await all()).find((x) => x.id === id);
    },
    async insert(item) {
      const items = await all();
      items.push(item);
      await writeJson(key, items);
      return item;
    },
    async update(id, patch) {
      const items = await all();
      const i = items.findIndex((x) => x.id === id);
      if (i < 0) throw new Error(`Kayıt bulunamadı: ${key}/${id}`);
      items[i] = { ...items[i], ...patch };
      await writeJson(key, items);
      return items[i];
    },
    replaceAll(items) {
      return writeJson(key, items);
    },
  };
}

/** Kullanıcıya gösterilecek, beklenen hatalar (form doğrulama, iş kuralı ihlali). */
export class AppError extends Error {}
