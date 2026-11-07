import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/**
 * Ekran her öne geldiğinde veriyi yeniden yükler. Böylece başka bir ekranda
 * yapılan değişiklik (ör. yeni izin talebi) listeye geri dönünce görünür.
 * `load` fonksiyonu useCallback ile sabitlenmiş olmalıdır.
 */
export function useFocusData<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** İlk yükleme bitti mi? (veri meşru olarak null olabildiği için ayrı tutulur) */
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    try {
      setData(await load());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Veri yüklenemedi.');
    } finally {
      setLoaded(true);
    }
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { data, error, loaded, reload };
}
