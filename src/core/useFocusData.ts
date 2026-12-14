import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/**
 * Ekranların son yüklediği veri, uygulama açık kaldığı sürece bellekte tutulur.
 * Ekrana tekrar girilince bu veri anında gösterilir, yenisi arkada yüklenip
 * yerine geçer. Çıkış yapılınca temizlenir (bkz. clearFocusDataCache).
 */
const cache = new Map<string, unknown>();

/** Önbelleği boşaltır; oturum değişince başka kullanıcının verisi görünmesin diye. */
export function clearFocusDataCache() {
  cache.clear();
}

/**
 * Ekran her öne geldiğinde veriyi yeniden yükler. Böylece başka bir ekranda
 * yapılan değişiklik (ör. yeni izin talebi) listeye geri dönünce görünür.
 * `load` fonksiyonu useCallback ile sabitlenmiş olmalıdır.
 * `cacheKey` verilirse son veri saklanır ve ekran açılır açılmaz gösterilir;
 * anahtar, ekranı ve yüklediği kaydı (ör. oda id'si) tek başına belirtmelidir.
 */
export function useFocusData<T>(load: () => Promise<T>, cacheKey?: string) {
  const [data, setData] = useState<T | null>(() =>
    cacheKey && cache.has(cacheKey) ? (cache.get(cacheKey) as T) : null,
  );
  const [error, setError] = useState<string | null>(null);
  /** İlk yükleme bitti mi? (veri meşru olarak null olabildiği için ayrı tutulur) */
  const [loaded, setLoaded] = useState(() => !!cacheKey && cache.has(cacheKey));

  const reload = useCallback(async () => {
    try {
      const next = await load();
      if (cacheKey) cache.set(cacheKey, next);
      setData(next);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Veri yüklenemedi.');
    } finally {
      setLoaded(true);
    }
  }, [load, cacheKey]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { data, error, loaded, reload };
}
