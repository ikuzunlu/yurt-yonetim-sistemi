import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Cihaz üzerindeki yerel veri deposu (AsyncStorage) için küçük bir sarmalayıcı.
 * Tüm modüller veriyi buradan okur/yazar; ileride bir sunucuya geçilirse
 * yalnızca repository katmanı değişir.
 */
const PREFIX = 'yurt:';

export async function readJson<T>(key: string, fallback: T): Promise<T> {
  const raw = await AsyncStorage.getItem(PREFIX + key);
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function writeJson<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(PREFIX + key, JSON.stringify(value));
}

export async function removeKey(key: string): Promise<void> {
  await AsyncStorage.removeItem(PREFIX + key);
}
