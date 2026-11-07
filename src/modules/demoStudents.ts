import { readJson, writeJson } from '@/core/storage';

import { createStudent, listUsers } from './auth/authRepository';
import { assignStudent, ensureRoom, firstEmptyBed } from './rooms/roomRepository';

/**
 * Demo için 20 öğrenci hesabı. Uygulama bir kez açıldığında oluşturulur ve
 * oda sırasıyla (101, 102, ... 304) ilk boş yataklara yerleştirilir.
 * Hepsinin şifresi aynıdır: DEMO_PASSWORD.
 */
export const DEMO_PASSWORD = 'ogrenci123';

const NAMES = [
  'Ali Demir',
  'Emre Kaya',
  'Burak Şahin',
  'Can Yıldız',
  'Mert Çelik',
  'Kerem Aydın',
  'Oğuz Arslan',
  'Yusuf Doğan',
  'Furkan Kılıç',
  'Enes Aslan',
  'Hakan Çetin',
  'Berk Koç',
  'Serkan Kurt',
  'Onur Özdemir',
  'Tolga Şimşek',
  'Eren Polat',
  'Barış Erdoğan',
  'Umut Güneş',
  'Arda Yalçın',
  'Kaan Aksoy',
];

/** "Barış Erdoğan" -> "baris.erdogan@yurt.edu.tr" */
function emailFor(name: string): string {
  const ascii = name
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u');
  return `${ascii.replace(/\s+/g, '.')}@yurt.edu.tr`;
}

export const DEMO_STUDENTS = NAMES.map((fullName, i) => ({
  fullName,
  email: emailFor(fullName),
  phone: `0555 100 ${String(10 + i).padStart(2, '0')} ${String(20 + i).padStart(2, '0')}`,
}));

const FLAG = 'seed:demo-students-v1';

export async function ensureDemoStudents(): Promise<void> {
  if (await readJson<boolean>(FLAG, false)) return;

  // 22 öğrenci 8 odaya (20 yatak) sığmadığı için 3. kat eklenir.
  for (let i = 1; i <= 4; i++) await ensureRoom(`30${i}`, 3, 3);

  const existing = new Set((await listUsers()).map((u) => u.email));
  for (const s of DEMO_STUDENTS) {
    if (existing.has(s.email)) continue;
    const student = await createStudent({ ...s, password: DEMO_PASSWORD });
    const bed = await firstEmptyBed();
    if (bed) await assignStudent(student.id, bed.roomId, bed.bed);
  }
  await writeJson(FLAG, true);
}
