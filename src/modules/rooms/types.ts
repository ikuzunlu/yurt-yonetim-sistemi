import type { PublicUser } from '@/modules/auth/types';

export interface Room {
  id: string;
  /** Kapıdaki numara, ör. "101" */
  number: string;
  floor: number;
  /** Yatak sayısı; yataklar 1..capacity diye numaralanır. */
  capacity: number;
}

/** Bir öğrencinin bir odadaki bir yatağa ataması. Bir öğrencinin en fazla bir ataması olur. */
export interface Assignment {
  id: string;
  studentId: string;
  roomId: string;
  bed: number;
}

export interface BedView {
  bed: number;
  student: PublicUser | null;
}

export interface RoomView extends Room {
  beds: BedView[];
  occupied: number;
}
