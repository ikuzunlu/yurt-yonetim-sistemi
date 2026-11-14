import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type PostgrestError } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import { AppError } from './collection';

/**
 * Supabase bağlantısı (PostgreSQL veritabanı + Auth).
 * Adres ve anahtar .env dosyasından gelir (EXPO_PUBLIC_ önekli değişkenler uygulamaya gömülür).
 * Buradaki "publishable/anon" anahtar herkese açık olacak şekilde tasarlanmıştır; verileri
 * veritabanındaki satır düzeyi güvenlik (RLS) politikaları korur.
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';

export const isSupabaseConfigured = url.startsWith('https://') && key.length > 20;

export const supabase = createClient(isSupabaseConfigured ? url : 'https://example.supabase.co', key || 'missing', {
  auth: {
    // Telefonda oturum AsyncStorage'da saklanır; tarayıcıda varsayılan localStorage kullanılır.
    storage: Platform.OS === 'web' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/** Veritabanı hatasını kullanıcıya gösterilecek Türkçe mesaja çevirir. */
export function dbError(error: PostgrestError | { message: string } | null, fallback = 'İşlem yapılamadı.'): AppError {
  const message = error?.message ?? '';
  if (/duplicate key|unique/i.test(message)) return new AppError('Bu kayıt zaten var (yatak dolu olabilir).');
  if (/row-level security|permission denied|yetkiniz/i.test(message)) return new AppError('Bu işlem için yetkiniz yok.');
  if (/network|fetch/i.test(message)) return new AppError('İnternet bağlantısı yok ya da sunucuya ulaşılamıyor.');
  // Kendi SQL fonksiyonlarımızın (create_student vb.) Türkçe hata mesajları olduğu gibi gösterilir.
  if (message && /[ğüşıöçĞÜŞİÖÇ]/.test(message)) return new AppError(message);
  return new AppError(fallback);
}

/** Supabase sorgusunun hatasını fırlatır, veriyi döndürür. */
export function unwrap<T>(result: { data: T | null; error: PostgrestError | null }, fallback?: string): T {
  if (result.error) throw dbError(result.error, fallback);
  return result.data as T;
}
