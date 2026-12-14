export type UserRole = 'mahasiswa' | 'dosen' | 'admin';

export type ConsultationStatus =
  | 'menunggu'
  | 'disetujui'
  | 'ditolak'
  | 'selesai'
  | 'dibatalkan';

export type NavigationTab =
  | 'dashboard'
  | 'ajukan'
  | 'persetujuan'
  | 'kalender'
  | 'riwayat'
  | 'notifikasi'
  | 'admin';

export interface AdvisorAvailability {
  /** Hari kerja aktif: 1 = Senin ... 6 = Sabtu, 0 = Minggu */
  activeDays: number[];
  /** Daftar jam konsultasi dalam format "HH:mm" (WIB) */
  timeSlots: string[];
  /** Tanggal yang diblokir pembimbing (YYYY-MM-DD) */
  blockedDates: string[];
  /** Lokasi atau tautan tatap muka default */
  meetingLocation: string;
}

export interface UserAccount {
  id: string;
  role: UserRole;
  name: string;
  /** NIM (misal 2530109061_01) atau NIP */
  identifier: string;
  email: string;
  department: string;
  specialization?: string;
  avatarUrl?: string;
  availability?: AdvisorAvailability;
  /** Hash sandi akun (SHA-256 tersalt) */
  passwordHash: string;
}

export interface ConsultationRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  advisorId: string;
  advisorName: string;
  topic: string;
  notes?: string;
  /** Format YYYY-MM-DD (WIB) */
  date: string;
  /** Format HH:mm (WIB) */
  time: string;
  mode: 'Tatap Muka' | 'Daring (Online)';
  locationOrLink: string;
  status: ConsultationStatus;
  rejectionReason?: string;
  completionNotes?: string;
  scheduleChangeNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  recipientUserId: string;
  consultationId?: string;
  title: string;
  message: string;
  type: 'disetujui' | 'ditolak' | 'perubahan' | 'pengajuan_baru' | 'selesai' | 'batal';
  isRead: boolean;
  createdAt: string;
}

export interface AppSettings {
  appName: string;
  slogan: string;
  institutionName: string;
  sessionDurationMinutes: number;
  announcementText: string;
}

export interface KonsulinkDatabase {
  users: UserAccount[];
  consultations: ConsultationRecord[];
  notifications: AppNotification[];
  settings: AppSettings;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}
