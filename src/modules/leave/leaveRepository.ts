import { AppError, collection } from '@/core/collection';
import { newId } from '@/core/crypto';
import { nowIso, todayIso } from '@/core/dates';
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

const leaves = collection<LeaveRequest>('leave-requests');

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

  return leaves.insert({
    id: newId(),
    studentId,
    startDate,
    endDate,
    address,
    status: 'beklemede',
    createdAt: nowIso(),
  });
}

/** FR-14: öğrencinin kendi talepleri, en yenisi üstte. */
export async function listMyLeaves(studentId: string): Promise<LeaveRequest[]> {
  return (await leaves.all())
    .filter((l) => l.studentId === studentId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function withNames(list: LeaveRequest[]): Promise<LeaveWithStudent[]> {
  const users = await userMap();
  return list.map((l) => ({ ...l, studentName: users.get(l.studentId)?.fullName ?? 'Bilinmeyen öğrenci' }));
}

/** FR-12 / US-03: bekleyen talepler, en eski üstte. */
export async function listPendingLeaves(): Promise<LeaveWithStudent[]> {
  const pending = (await leaves.all())
    .filter((l) => l.status === 'beklemede')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return withNames(pending);
}

/** Sonuçlanmış talepler, en son karar verilen üstte. */
export async function listDecidedLeaves(): Promise<LeaveWithStudent[]> {
  const decided = (await leaves.all())
    .filter((l) => l.status !== 'beklemede')
    .sort((a, b) => (b.decidedAt ?? '').localeCompare(a.decidedAt ?? ''));
  return withNames(decided);
}

async function decide(id: string, staffId: string, patch: Partial<LeaveRequest>) {
  const leave = await leaves.get(id);
  if (!leave) throw new AppError('Talep bulunamadı.');
  if (leave.status !== 'beklemede') throw new AppError('Bu talep zaten sonuçlandırılmış.');
  return leaves.update(id, { ...patch, decidedAt: nowIso(), decidedBy: staffId });
}

/** FR-12: onay. */
export function approveLeave(id: string, staffId: string) {
  return decide(id, staffId, { status: 'onaylandi' });
}

/** FR-12: ret; gerekçe zorunlu. */
export function rejectLeave(id: string, staffId: string, reason: string) {
  const trimmed = reason.trim();
  if (trimmed.length < 3) throw new AppError('Reddetmek için bir gerekçe yazın.');
  return decide(id, staffId, { status: 'reddedildi', rejectReason: trimmed });
}
