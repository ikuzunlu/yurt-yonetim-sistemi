import { AppError } from '@/core/collection';
import { nowIso, todayIso } from '@/core/dates';
import { dbError, supabase, unwrap } from '@/core/supabase';
import { userMap } from '@/modules/auth/authRepository';

export type LeaveStatus = 'beklemede' | 'onaylandi' | 'reddedildi';

export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  beklemede: 'Beklemede',
  onaylandi: 'Onaylandı',
  reddedildi: 'Reddedildi',
};

export interface LeaveRequest {
  id: string;
  studentId: string;
  /** ISO gün "YYYY-AA-GG" */
  startDate: string;
  endDate: string;
  address: string;
  status: LeaveStatus;
  /** Ret gerekçesi (FR-12) */
  rejectReason?: string;
  createdAt: string;
  decidedAt?: string;
  decidedBy?: string;
}

export interface LeaveWithStudent extends LeaveRequest {
  studentName: string;
}

interface LeaveRow {
  id: string;
  student_id: string;
  start_date: string;
  end_date: string;
  address: string;
  status: LeaveStatus;
  reject_reason: string | null;
  created_at: string;
  decided_at: string | null;
  decided_by: string | null;
}

const COLUMNS = 'id, student_id, start_date, end_date, address, status, reject_reason, created_at, decided_at, decided_by';

function fromRow(r: LeaveRow): LeaveRequest {
  return {
    id: r.id,
    studentId: r.student_id,
    startDate: r.start_date,
    endDate: r.end_date,
    address: r.address,
    status: r.status,
    rejectReason: r.reject_reason ?? undefined,
    createdAt: r.created_at,
    decidedAt: r.decided_at ?? undefined,
    decidedBy: r.decided_by ?? undefined,
  };
}

export interface NewLeaveInput {
  /** ISO gün "YYYY-AA-GG" (takvimden seçilir) */
  start: string | null;
  end: string | null;
  address: string;
}

function isIsoDay(v: string | null): v is string {
  return !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

/** FR-11: öğrenci izin talebi oluşturur; talep "Beklemede" başlar. */
export async function createLeave(studentId: string, input: NewLeaveInput): Promise<LeaveRequest> {
  const startDate = isIsoDay(input.start) ? input.start : null;
  const endDate = isIsoDay(input.end) ? input.end : null;
  if (!startDate) throw new AppError('Başlangıç tarihini takvimden seçin.');
  if (!endDate) throw new AppError('Bitiş tarihini takvimden seçin.');
  if (startDate < todayIso()) throw new AppError('Başlangıç tarihi geçmişte olamaz.');
  if (endDate < startDate) throw new AppError('Bitiş tarihi başlangıçtan önce olamaz.');
  const address = input.address.trim();
  if (address.length < 5) throw new AppError('Gidilecek adresi girin.');

  const row = unwrap(
    await supabase
      .from('leave_requests')
      .insert({ student_id: studentId, start_date: startDate, end_date: endDate, address })
      .select(COLUMNS)
      .single<LeaveRow>(),
    'Talep gönderilemedi.',
  );
  return fromRow(row);
}

/** FR-14: öğrencinin kendi talepleri, en yenisi üstte. */
export async function listMyLeaves(studentId: string): Promise<LeaveRequest[]> {
  const rows = unwrap(
    await supabase
      .from('leave_requests')
      .select(COLUMNS)
      .eq('student_id', studentId)
      .order('created_at', { ascending: false })
      .returns<LeaveRow[]>(),
  );
  return rows.map(fromRow);
}

async function withNames(list: LeaveRequest[]): Promise<LeaveWithStudent[]> {
  const users = await userMap();
  return list.map((l) => ({ ...l, studentName: users.get(l.studentId)?.fullName ?? 'Bilinmeyen öğrenci' }));
}

/** FR-12 / US-03: bekleyen talepler, en eski üstte. */
export async function listPendingLeaves(): Promise<LeaveWithStudent[]> {
  const rows = unwrap(
    await supabase
      .from('leave_requests')
      .select(COLUMNS)
      .eq('status', 'beklemede')
      .order('created_at', { ascending: true })
      .returns<LeaveRow[]>(),
  );
  return withNames(rows.map(fromRow));
}

/** Sonuçlanmış talepler, en son karar verilen üstte. */
export async function listDecidedLeaves(): Promise<LeaveWithStudent[]> {
  const rows = unwrap(
    await supabase
      .from('leave_requests')
      .select(COLUMNS)
      .neq('status', 'beklemede')
      .order('decided_at', { ascending: false })
      .limit(50)
      .returns<LeaveRow[]>(),
  );
  return withNames(rows.map(fromRow));
}

async function decide(id: string, staffId: string, patch: { status: LeaveStatus; reject_reason?: string }) {
  // Yalnızca hâlâ bekleyen talep güncellenir; aynı anda iki görevli karar verirse ikincisi reddedilir.
  const { data, error } = await supabase
    .from('leave_requests')
    .update({ ...patch, decided_at: nowIso(), decided_by: staffId })
    .eq('id', id)
    .eq('status', 'beklemede')
    .select('id');
  if (error) throw dbError(error);
  if (!data?.length) throw new AppError('Bu talep zaten sonuçlandırılmış.');
}

/** FR-12: onay. */
export function approveLeave(id: string, staffId: string) {
  return decide(id, staffId, { status: 'onaylandi' });
}

/** FR-12: ret; gerekçe zorunlu. */
export function rejectLeave(id: string, staffId: string, reason: string) {
  const trimmed = reason.trim();
  if (trimmed.length < 3) throw new AppError('Reddetmek için bir gerekçe yazın.');
  return decide(id, staffId, { status: 'reddedildi', reject_reason: trimmed });
}
