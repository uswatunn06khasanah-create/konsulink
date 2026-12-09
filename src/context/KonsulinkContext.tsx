import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialDatabase } from '../data/seedData';
import {
  AdvisorAvailability,
  AppNotification,
  AppSettings,
  ConsultationRecord,
  ConsultationStatus,
  KonsulinkDatabase,
  NavigationTab,
  ToastMessage,
  UserAccount,
  UserRole,
} from '../types/konsulink';
import {
  formatJamWib,
  formatTanggalSingkat,
  getDayOfWeekFromDateString,
  isPastDateWib,
  isPastSlotWib,
} from '../utils/dateWib';

const STORAGE_DB_KEY = 'konsulink_database_v1';
const STORAGE_SESSION_KEY = 'konsulink_session_v1';

interface SessionState {
  currentUserId: string | null;
  /** Menyimpan ID admin jika sedang menggunakan fitur alih peran Admin <-> Dosen <-> Mahasiswa */
  adminOriginUserId: string | null;
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface NewConsultationInput {
  advisorId: string;
  topic: string;
  notes?: string;
  date: string;
  time: string;
  mode: 'Tatap Muka' | 'Daring (Online)';
}

interface RegisterStudentInput {
  name: string;
  identifier: string;
  email: string;
  department: string;
}

interface KonsulinkContextValue {
  db: KonsulinkDatabase;
  currentUser: UserAccount | null;
  isAdminSession: boolean;
  activeTab: NavigationTab;
  setActiveTab: (tab: NavigationTab) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  loginByUserId: (userId: string) => void;
  loginByIdentifier: (identifierOrEmail: string, role: UserRole) => ActionResult;
  registerStudent: (input: RegisterStudentInput) => ActionResult;
  logout: () => void;
  switchRoleAsAdmin: (targetUserId: string) => void;
  returnToAdmin: () => void;
  getNextSuggestedNim: () => string;
  isSlotTakenByApproved: (advisorId: string, date: string, time: string, excludeId?: string) => boolean;
  getAdvisorSlotStatus: (
    advisorId: string,
    date: string,
    time: string,
    excludeId?: string
  ) => 'tersedia' | 'terisi' | 'terlewat' | 'hari_libur' | 'diblokir';
  createConsultation: (input: NewConsultationInput) => ActionResult;
  approveConsultation: (consultationId: string) => ActionResult;
  rejectConsultation: (consultationId: string, reason: string) => ActionResult;
  completeConsultation: (consultationId: string, completionNotes: string) => ActionResult;
  rescheduleConsultation: (
    consultationId: string,
    newDate: string,
    newTime: string,
    note?: string
  ) => ActionResult;
  cancelConsultation: (consultationId: string) => ActionResult;
  updateAdvisorAvailability: (advisorId: string, availability: AdvisorAvailability) => void;
  adminAddUser: (user: Omit<UserAccount, 'id'>) => ActionResult;
  adminUpdateUser: (userId: string, patch: Partial<Omit<UserAccount, 'id'>>) => ActionResult;
  adminDeleteUser: (userId: string) => ActionResult;
  adminUpdateSettings: (settings: AppSettings) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const KonsulinkContext = createContext<KonsulinkContextValue | null>(null);

function loadDatabase(): KonsulinkDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_DB_KEY);
    if (!raw) {
      const seeded = createInitialDatabase();
      localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as KonsulinkDatabase;
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.consultations)) {
      const seeded = createInitialDatabase();
      localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(seeded));
      return seeded;
    }

    // Pastikan foto profil berkerudung & penambahan mahasiswi baru tersinkronisasi pada data tersimpan
    let migrated = false;
    const migratedUsers = parsed.users.map((u) => {
      if (u.avatarUrl === '/src/assets/images/avatar_dosen_budi_1796791560098.jpg') {
        migrated = true;
        return {
          ...u,
          name: u.name === 'Budi Santoso, S.Pd., M.T.' ? 'Dra. Nurul Hidayah, M.T.' : u.name,
          email: u.email === 'budi.santoso@kampus.ac.id' ? 'nurul.hidayah@kampus.ac.id' : u.email,
          avatarUrl: '/src/assets/images/avatar_dosen_nurul_1796792381193.jpg',
        };
      }
      if (u.avatarUrl === '/src/assets/images/avatar_dosen_ratna_1796791560197.jpg') {
        migrated = true;
        return {
          ...u,
          avatarUrl: '/src/assets/images/avatar_dosen_ratna_hijab_1796792380467.jpg',
        };
      }
      if (
        u.id === 'mhs-1' &&
        u.avatarUrl === '/src/assets/images/avatar_mahasiswa_nadia_1796791559951.jpg'
      ) {
        migrated = true;
        return {
          ...u,
          avatarUrl: '/src/assets/images/avatar_mahasiswa_nadia_hijab_1796792627196.jpg',
        };
      }
      if (u.id === 'mhs-3' && !u.avatarUrl) {
        migrated = true;
        return {
          ...u,
          avatarUrl: '/src/assets/images/avatar_mahasiswa_aulia_hijab_1796792628374.jpg',
        };
      }
      return u;
    });

    const hasHalwa = migratedUsers.some(
      (u) => u.id === 'mhs-4' || u.name.toLowerCase() === 'halwa qonitah'
    );
    if (!hasHalwa) {
      migrated = true;
      migratedUsers.push({
        id: 'mhs-4',
        role: 'mahasiswa',
        name: 'Halwa Qonitah',
        identifier: '2530109061_04',
        email: 'halwa.2530109061_04@kampus.ac.id',
        department: 'Sistem Informasi — Semester 5',
        avatarUrl: '/src/assets/images/avatar_mahasiswa_halwa_cadar_1796792627527.jpg',
      });
    }

    const hasAmelia = migratedUsers.some(
      (u) => u.id === 'mhs-5' || u.name.toLowerCase() === 'amelia hasanah'
    );
    if (!hasAmelia) {
      migrated = true;
      migratedUsers.push({
        id: 'mhs-5',
        role: 'mahasiswa',
        name: 'Amelia Hasanah',
        identifier: '2530109061_05',
        email: 'amelia.2530109061_05@kampus.ac.id',
        department: 'Pendidikan Agama & Konseling — Semester 3',
        avatarUrl: '/src/assets/images/avatar_mahasiswa_amelia_hijab_1796792627932.jpg',
      });
    }

    const migratedConsultations = migrated
      ? parsed.consultations.map((c) =>
          c.advisorName === 'Budi Santoso, S.Pd., M.T.'
            ? { ...c, advisorName: 'Dra. Nurul Hidayah, M.T.' }
            : c
        )
      : parsed.consultations;

    if (migrated) {
      const updated = { ...parsed, users: migratedUsers, consultations: migratedConsultations };
      localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(updated));
      return updated;
    }

    return parsed;
  } catch {
    return createInitialDatabase();
  }
}

function loadSession(): SessionState {
  try {
    const raw = localStorage.getItem(STORAGE_SESSION_KEY);
    if (!raw) return { currentUserId: null, adminOriginUserId: null };
    return JSON.parse(raw) as SessionState;
  } catch {
    return { currentUserId: null, adminOriginUserId: null };
  }
}

export function KonsulinkProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<KonsulinkDatabase>(() => loadDatabase());
  const [session, setSession] = useState<SessionState>(() => loadSession());
  const [activeTab, setActiveTab] = useState<NavigationTab>('dashboard');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const persistDb = useCallback((updater: (prev: KonsulinkDatabase) => KonsulinkDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(next));
      } catch {
        // Abaikan error kuota browser jika penuh
      }
      return next;
    });
  }, []);

  const persistSession = useCallback((nextSession: SessionState) => {
    setSession(nextSession);
    try {
      localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(nextSession));
    } catch {
      // Abaikan
    }
  }, []);

  // Sinkronisasi antar-tab browser apabila dibuka bersamaan (mis. Dosen & Mahasiswa)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_DB_KEY && e.newValue) {
        try {
          setDb(JSON.parse(e.newValue) as KonsulinkDatabase);
        } catch {
          // Abaikan
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const currentUser = useMemo(() => {
    if (!session.currentUserId) return null;
    return db.users.find((u) => u.id === session.currentUserId) ?? null;
  }, [db.users, session.currentUserId]);

  const isAdminSession = useMemo(() => {
    if (!currentUser) return false;
    return currentUser.role === 'admin' || Boolean(session.adminOriginUserId);
  }, [currentUser, session.adminOriginUserId]);

  const loginByUserId = useCallback(
    (userId: string) => {
      const target = db.users.find((u) => u.id === userId);
      if (!target) return;
      persistSession({
        currentUserId: target.id,
        adminOriginUserId: target.role === 'admin' ? target.id : null,
      });
      setActiveTab('dashboard');
      pushToast(`Selamat datang, ${target.name}`, 'Berhasil masuk ke portal KONSULINK.', 'success');
    },
    [db.users, persistSession, pushToast]
  );

  const loginByIdentifier = useCallback(
    (identifierOrEmail: string, role: UserRole): ActionResult => {
      const needle = identifierOrEmail.trim().toLowerCase();
      if (!needle) {
        return { ok: false, error: 'Mohon masukkan NIM/NIS/NIP atau email yang terdaftar.' };
      }
      const match = db.users.find(
        (u) =>
          u.role === role &&
          (u.identifier.toLowerCase() === needle ||
            u.email.toLowerCase() === needle ||
            u.name.toLowerCase() === needle)
      );
      if (!match) {
        return {
          ok: false,
          error:
            role === 'mahasiswa'
              ? 'Akun mahasiswa/siswa tidak ditemukan. Silakan daftar nama terlebih dahulu di tab Daftar Baru.'
              : 'Akun tidak ditemukan untuk peran yang dipilih. Periksa kembali identitas Anda.',
        };
      }
      persistSession({
        currentUserId: match.id,
        adminOriginUserId: match.role === 'admin' ? match.id : null,
      });
      setActiveTab('dashboard');
      pushToast(`Masuk sebagai ${match.name}`, 'Sesi Anda telah aktif.', 'success');
      return { ok: true };
    },
    [db.users, persistSession, pushToast]
  );

  const getNextSuggestedNim = useCallback(() => {
    const prefix = '2530109061_';
    let maxSuffix = 0;
    for (const u of db.users) {
      if (u.identifier.startsWith(prefix)) {
        const suffixNum = parseInt(u.identifier.slice(prefix.length), 10);
        if (!Number.isNaN(suffixNum) && suffixNum > maxSuffix) {
          maxSuffix = suffixNum;
        }
      }
    }
    return `${prefix}${String(maxSuffix + 1).padStart(2, '0')}`;
  }, [db.users]);

  const registerStudent = useCallback(
    (input: RegisterStudentInput): ActionResult => {
      const name = input.name.trim();
      const identifier = input.identifier.trim();
      const email = input.email.trim();
      const department = input.department.trim();

      if (!name || !identifier || !department) {
        return { ok: false, error: 'Nama lengkap, NIM/NIS, dan kelas/prodi wajib diisi.' };
      }

      const duplicate = db.users.some(
        (u) => u.identifier.toLowerCase() === identifier.toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error: `NIM/NIS ${identifier} sudah terdaftar. Gunakan menu Masuk atau pakai nomor akhir lain.`,
        };
      }

      const newId = `mhs-${Date.now()}`;
      const newUser: UserAccount = {
        id: newId,
        role: 'mahasiswa',
        name,
        identifier,
        email: email || `${identifier.toLowerCase()}@konsulink.id`,
        department,
      };

      persistDb((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
      }));

      persistSession({ currentUserId: newId, adminOriginUserId: null });
      setActiveTab('ajukan');
      pushToast(
        'Pendaftaran Berhasil',
        `Nama ${name} (${identifier}) terdaftar dan siap mengajukan bimbingan.`,
        'success'
      );
      return { ok: true };
    },
    [db.users, persistDb, persistSession, pushToast]
  );

  const logout = useCallback(() => {
    persistSession({ currentUserId: null, adminOriginUserId: null });
    setActiveTab('dashboard');
    pushToast('Anda telah keluar', 'Silakan masuk kembali sesuai peran Anda.', 'info');
  }, [persistSession, pushToast]);

  const switchRoleAsAdmin = useCallback(
    (targetUserId: string) => {
      const originId =
        session.adminOriginUserId ??
        (currentUser?.role === 'admin' ? currentUser.id : null);
      if (!originId) return;
      const target = db.users.find((u) => u.id === targetUserId);
      if (!target) return;

      persistSession({
        currentUserId: target.id,
        adminOriginUserId: originId,
      });
      setActiveTab('dashboard');
      pushToast(
        `Beralih ke ${target.name}`,
        `Mode pratinjau peran ${target.role === 'admin' ? 'Admin' : target.role === 'dosen' ? 'Dosen/Guru' : 'Mahasiswa/Siswa'}.`,
        'info'
      );
    },
    [currentUser, db.users, persistSession, pushToast, session.adminOriginUserId]
  );

  const returnToAdmin = useCallback(() => {
    if (!session.adminOriginUserId) return;
    const adminUser = db.users.find((u) => u.id === session.adminOriginUserId);
    if (!adminUser) return;
    persistSession({
      currentUserId: adminUser.id,
      adminOriginUserId: adminUser.id,
    });
    setActiveTab('admin');
    pushToast('Kembali ke Dashboard Admin', 'Akses pengelola penuh aktif kembali.', 'success');
  }, [db.users, persistSession, pushToast, session.adminOriginUserId]);

  const isSlotTakenByApproved = useCallback(
    (advisorId: string, date: string, time: string, excludeId?: string) => {
      return db.consultations.some(
        (c) =>
          c.id !== excludeId &&
          c.advisorId === advisorId &&
          c.date === date &&
          c.time === time &&
          c.status === 'disetujui'
      );
    },
    [db.consultations]
  );

  const getAdvisorSlotStatus = useCallback(
    (advisorId: string, date: string, time: string, excludeId?: string) => {
      const advisor = db.users.find((u) => u.id === advisorId);
      const avail = advisor?.availability;
      if (avail) {
        if (avail.blockedDates.includes(date)) return 'diblokir';
        const dayIdx = getDayOfWeekFromDateString(date);
        if (!avail.activeDays.includes(dayIdx)) return 'hari_libur';
      }
      if (isPastSlotWib(date, time)) return 'terlewat';
      if (isSlotTakenByApproved(advisorId, date, time, excludeId)) return 'terisi';
      return 'tersedia';
    },
    [db.users, isSlotTakenByApproved]
  );

  const createNotification = (
    recipientUserId: string,
    title: string,
    message: string,
    type: AppNotification['type'],
    consultationId?: string
  ): AppNotification => ({
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    recipientUserId,
    consultationId,
    title,
    message,
    type,
    isRead: false,
    createdAt: new Date().toISOString(),
  });

  const createConsultation = useCallback(
    (input: NewConsultationInput): ActionResult => {
      if (!currentUser) {
        return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
      }
      const topic = input.topic.trim();
      if (!input.advisorId || !topic || !input.date || !input.time) {
        return { ok: false, error: 'Lengkapi dosen/guru pembimbing, topik, tanggal, dan jam WIB.' };
      }
      if (isPastDateWib(input.date) || isPastSlotWib(input.date, input.time)) {
        return {
          ok: false,
          error: 'Sistem tidak mengizinkan pengajuan pada tanggal atau jam yang sudah lewat (WIB).',
        };
      }
      const advisor = db.users.find((u) => u.id === input.advisorId && u.role === 'dosen');
      if (!advisor) {
        return { ok: false, error: 'Pembimbing tidak ditemukan.' };
      }

      const slotStatus = getAdvisorSlotStatus(advisor.id, input.date, input.time);
      if (slotStatus === 'hari_libur') {
        return { ok: false, error: 'Pembimbing tidak membuka jadwal bimbingan pada hari tersebut.' };
      }
      if (slotStatus === 'diblokir') {
        return { ok: false, error: 'Tanggal tersebut sedang diblokir oleh pembimbing.' };
      }
      if (slotStatus === 'terisi') {
        return {
          ok: false,
          error:
            'Jadwal pada tanggal dan jam tersebut sudah disetujui untuk pengguna lain. Silakan pilih waktu lain.',
        };
      }

      const duplicateOwnPending = db.consultations.some(
        (c) =>
          c.studentId === currentUser.id &&
          c.advisorId === advisor.id &&
          c.date === input.date &&
          c.time === input.time &&
          c.status === 'menunggu'
      );
      if (duplicateOwnPending) {
        return {
          ok: false,
          error: 'Anda sudah memiliki pengajuan yang menunggu persetujuan di slot yang sama.',
        };
      }

      const now = new Date().toISOString();
      const newRecord: ConsultationRecord = {
        id: `kon-${Date.now()}`,
        studentId: currentUser.id,
        studentName: currentUser.name,
        studentIdentifier: currentUser.identifier,
        advisorId: advisor.id,
        advisorName: advisor.name,
        topic,
        notes: input.notes?.trim() || undefined,
        date: input.date,
        time: input.time,
        mode: input.mode,
        locationOrLink:
          input.mode === 'Daring (Online)'
            ? 'Tautan pertemuan online (dikonfirmasi pembimbing)'
            : advisor.availability?.meetingLocation || 'Ruang Bimbingan Akademik',
        status: 'menunggu',
        createdAt: now,
        updatedAt: now,
      };

      const notif = createNotification(
        advisor.id,
        'Pengajuan Bimbingan Baru',
        `${currentUser.name} (${currentUser.identifier}) mengajukan konsultasi pada ${formatTanggalSingkat(input.date)} pukul ${formatJamWib(input.time)}.`,
        'pengajuan_baru',
        newRecord.id
      );

      persistDb((prev) => ({
        ...prev,
        consultations: [newRecord, ...prev.consultations],
        notifications: [notif, ...prev.notifications],
      }));

      pushToast(
        'Pengajuan Terkirim',
        `Menunggu persetujuan ${advisor.name} untuk ${formatTanggalSingkat(input.date)} · ${formatJamWib(input.time)}.`,
        'success'
      );
      return { ok: true };
    },
    [currentUser, db.consultations, db.users, getAdvisorSlotStatus, persistDb, pushToast]
  );

  const approveConsultation = useCallback(
    (consultationId: string): ActionResult => {
      const target = db.consultations.find((c) => c.id === consultationId);
      if (!target) return { ok: false, error: 'Data pengajuan tidak ditemukan.' };
      if (isPastSlotWib(target.date, target.time)) {
        return { ok: false, error: 'Tidak dapat menyetujui jadwal yang waktunya sudah lewat.' };
      }
      if (isSlotTakenByApproved(target.advisorId, target.date, target.time, target.id)) {
        return {
          ok: false,
          error:
            'Slot waktu ini sudah disetujui untuk pengajuan lain. Gunakan Ubah Jadwal atau Tolak.',
        };
      }

      const now = new Date().toISOString();
      const notif = createNotification(
        target.studentId,
        'Jadwal Bimbingan Disetujui',
        `Konsultasi "${target.topic}" dengan ${target.advisorName} disetujui pada ${formatTanggalSingkat(target.date)} pukul ${formatJamWib(target.time)}.`,
        'disetujui',
        target.id
      );

      persistDb((prev) => ({
        ...prev,
        consultations: prev.consultations.map((c) =>
          c.id === consultationId
            ? { ...c, status: 'disetujui' as ConsultationStatus, updatedAt: now }
            : c
        ),
        notifications: [notif, ...prev.notifications],
      }));

      pushToast('Jadwal Disetujui', `Slot ${formatJamWib(target.time)} telah dikunci.`, 'success');
      return { ok: true };
    },
    [db.consultations, isSlotTakenByApproved, persistDb, pushToast]
  );

  const rejectConsultation = useCallback(
    (consultationId: string, reason: string): ActionResult => {
      const target = db.consultations.find((c) => c.id === consultationId);
      if (!target) return { ok: false, error: 'Data pengajuan tidak ditemukan.' };
      const cleanReason = reason.trim();
      if (!cleanReason) {
        return { ok: false, error: 'Mohon tuliskan alasan penolakan agar mahasiswa/siswa paham.' };
      }

      const now = new Date().toISOString();
      const notif = createNotification(
        target.studentId,
        'Pengajuan Jadwal Ditolak',
        `Pengajuan "${target.topic}" pada ${formatTanggalSingkat(target.date)} (${formatJamWib(target.time)}) ditolak: ${cleanReason}`,
        'ditolak',
        target.id
      );

      persistDb((prev) => ({
        ...prev,
        consultations: prev.consultations.map((c) =>
          c.id === consultationId
            ? {
                ...c,
                status: 'ditolak' as ConsultationStatus,
                rejectionReason: cleanReason,
                updatedAt: now,
              }
            : c
        ),
        notifications: [notif, ...prev.notifications],
      }));

      pushToast('Pengajuan Ditolak', 'Notifikasi telah dikirim ke pengaju.', 'warning');
      return { ok: true };
    },
    [db.consultations, persistDb, pushToast]
  );

  const completeConsultation = useCallback(
    (consultationId: string, completionNotes: string): ActionResult => {
      const target = db.consultations.find((c) => c.id === consultationId);
      if (!target) return { ok: false, error: 'Data konsultasi tidak ditemukan.' };

      const now = new Date().toISOString();
      const notif = createNotification(
        target.studentId,
        'Konsultasi Telah Selesai',
        `Sesi bimbingan "${target.topic}" dengan ${target.advisorName} telah ditandai selesai dan masuk ke riwayat.`,
        'selesai',
        target.id
      );

      persistDb((prev) => ({
        ...prev,
        consultations: prev.consultations.map((c) =>
          c.id === consultationId
            ? {
                ...c,
                status: 'selesai' as ConsultationStatus,
                completionNotes: completionNotes.trim() || 'Bimbingan terlaksana dengan baik.',
                updatedAt: now,
              }
            : c
        ),
        notifications: [notif, ...prev.notifications],
      }));

      pushToast('Sesi Ditandai Selesai', 'Data tersimpan di halaman Riwayat Konsultasi.', 'success');
      return { ok: true };
    },
    [db.consultations, persistDb, pushToast]
  );

  const rescheduleConsultation = useCallback(
    (consultationId: string, newDate: string, newTime: string, note?: string): ActionResult => {
      const target = db.consultations.find((c) => c.id === consultationId);
      if (!target) return { ok: false, error: 'Data jadwal tidak ditemukan.' };
      if (isPastDateWib(newDate) || isPastSlotWib(newDate, newTime)) {
        return { ok: false, error: 'Tidak dapat memindahkan jadwal ke tanggal/jam yang sudah lewat.' };
      }

      const slotStatus = getAdvisorSlotStatus(target.advisorId, newDate, newTime, target.id);
      if (slotStatus !== 'tersedia') {
        return {
          ok: false,
          error:
            slotStatus === 'terisi'
              ? 'Waktu baru tersebut sudah dipakai jadwal disetujui lainnya.'
              : 'Pembimbing tidak tersedia pada tanggal/jam baru tersebut.',
        };
      }

      const actorIsAdvisor = currentUser?.role === 'dosen' || currentUser?.role === 'admin';
      const nextStatus: ConsultationStatus = actorIsAdvisor ? 'disetujui' : 'menunggu';
      const recipientId = actorIsAdvisor ? target.studentId : target.advisorId;
      const now = new Date().toISOString();

      const notif = createNotification(
        recipientId,
        'Perubahan Jadwal Konsultasi',
        `Jadwal "${target.topic}" diubah ke ${formatTanggalSingkat(newDate)} pukul ${formatJamWib(newTime)}${note?.trim() ? ` (${note.trim()})` : ''}.`,
        'perubahan',
        target.id
      );

      persistDb((prev) => ({
        ...prev,
        consultations: prev.consultations.map((c) =>
          c.id === consultationId
            ? {
                ...c,
                date: newDate,
                time: newTime,
                status: nextStatus,
                scheduleChangeNote: note?.trim() || 'Jadwal diperbarui.',
                updatedAt: now,
              }
            : c
        ),
        notifications: [notif, ...prev.notifications],
      }));

      pushToast(
        'Jadwal Berhasil Diubah',
        `Dipindahkan ke ${formatTanggalSingkat(newDate)} · ${formatJamWib(newTime)}.`,
        'success'
      );
      return { ok: true };
    },
    [currentUser, db.consultations, getAdvisorSlotStatus, persistDb, pushToast]
  );

  const cancelConsultation = useCallback(
    (consultationId: string): ActionResult => {
      const target = db.consultations.find((c) => c.id === consultationId);
      if (!target) return { ok: false, error: 'Data jadwal tidak ditemukan.' };

      const actorIsAdvisor = currentUser?.role === 'dosen' || currentUser?.role === 'admin';
      const recipientId = actorIsAdvisor ? target.studentId : target.advisorId;
      const now = new Date().toISOString();

      const notif = createNotification(
        recipientId,
        'Jadwal Konsultasi Dibatalkan',
        `Janji temu "${target.topic}" pada ${formatTanggalSingkat(target.date)} pukul ${formatJamWib(target.time)} telah dibatalkan.`,
        'batal',
        target.id
      );

      persistDb((prev) => ({
        ...prev,
        consultations: prev.consultations.map((c) =>
          c.id === consultationId
            ? { ...c, status: 'dibatalkan' as ConsultationStatus, updatedAt: now }
            : c
        ),
        notifications: [notif, ...prev.notifications],
      }));

      pushToast('Jadwal Dibatalkan', 'Slot waktu kini kembali tersedia.', 'info');
      return { ok: true };
    },
    [currentUser, db.consultations, persistDb, pushToast]
  );

  const updateAdvisorAvailability = useCallback(
    (advisorId: string, availability: AdvisorAvailability) => {
      persistDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === advisorId ? { ...u, availability } : u)),
      }));
      pushToast('Ketersediaan Disimpan', 'Jadwal ketersediaan pembimbing telah diperbarui.', 'success');
    },
    [persistDb, pushToast]
  );

  const adminAddUser = useCallback(
    (user: Omit<UserAccount, 'id'>): ActionResult => {
      if (!user.name.trim() || !user.identifier.trim()) {
        return { ok: false, error: 'Nama lengkap dan NIM/NIS/NIP wajib diisi.' };
      }
      const exists = db.users.some(
        (u) => u.identifier.toLowerCase() === user.identifier.trim().toLowerCase()
      );
      if (exists) {
        return { ok: false, error: 'NIM/NIS/NIP tersebut sudah digunakan oleh akun lain.' };
      }
      const prefix = user.role === 'dosen' ? 'dsn' : user.role === 'admin' ? 'adm' : 'mhs';
      const newUser: UserAccount = {
        ...user,
        id: `${prefix}-${Date.now()}`,
        name: user.name.trim(),
        identifier: user.identifier.trim(),
        email: user.email.trim() || `${user.identifier.trim().toLowerCase()}@konsulink.id`,
        department: user.department.trim() || 'Umum',
        availability:
          user.role === 'dosen'
            ? user.availability ?? {
                activeDays: [1, 2, 3, 4, 5],
                timeSlots: ['09:00', '10:00', '11:00', '13:30', '14:30'],
                blockedDates: [],
                meetingLocation: 'Ruang Bimbingan Akademik',
              }
            : undefined,
      };
      persistDb((prev) => ({ ...prev, users: [...prev.users, newUser] }));
      pushToast('Pengguna Ditambahkan', `${newUser.name} berhasil disimpan.`, 'success');
      return { ok: true };
    },
    [db.users, persistDb, pushToast]
  );

  const adminUpdateUser = useCallback(
    (userId: string, patch: Partial<Omit<UserAccount, 'id'>>): ActionResult => {
      persistDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)),
        consultations: prev.consultations.map((c) => {
          if (patch.name && c.studentId === userId) {
            return {
              ...c,
              studentName: patch.name,
              studentIdentifier: patch.identifier ?? c.studentIdentifier,
            };
          }
          if (patch.name && c.advisorId === userId) {
            return { ...c, advisorName: patch.name };
          }
          return c;
        }),
      }));
      pushToast('Data Diperbarui', 'Perubahan profil pengguna telah disimpan.', 'success');
      return { ok: true };
    },
    [persistDb, pushToast]
  );

  const adminDeleteUser = useCallback(
    (userId: string): ActionResult => {
      if (userId === currentUser?.id || userId === session.adminOriginUserId) {
        return { ok: false, error: 'Tidak dapat menghapus akun yang sedang digunakan.' };
      }
      persistDb((prev) => ({
        ...prev,
        users: prev.users.filter((u) => u.id !== userId),
      }));
      pushToast('Pengguna Dihapus', 'Akun telah dihapus dari daftar.', 'info');
      return { ok: true };
    },
    [currentUser?.id, persistDb, pushToast, session.adminOriginUserId]
  );

  const adminUpdateSettings = useCallback(
    (settings: AppSettings) => {
      persistDb((prev) => ({ ...prev, settings }));
      pushToast('Pengaturan Disimpan', 'Konfigurasi aplikasi KONSULINK telah diperbarui.', 'success');
    },
    [persistDb, pushToast]
  );

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      persistDb((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notificationId ? { ...n, isRead: true } : n
        ),
      }));
    },
    [persistDb]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    persistDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.recipientUserId === currentUser.id ? { ...n, isRead: true } : n
      ),
    }));
  }, [currentUser, persistDb]);

  const resetDemoData = useCallback(() => {
    const fresh = createInitialDatabase();
    localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(fresh));
    setDb(fresh);
    pushToast('Data Direset', 'Database dikembalikan ke data awal KONSULINK.', 'info');
  }, [pushToast]);

  const value: KonsulinkContextValue = {
    db,
    currentUser,
    isAdminSession,
    activeTab,
    setActiveTab,
    toasts,
    dismissToast,
    loginByUserId,
    loginByIdentifier,
    registerStudent,
    logout,
    switchRoleAsAdmin,
    returnToAdmin,
    getNextSuggestedNim,
    isSlotTakenByApproved,
    getAdvisorSlotStatus,
    createConsultation,
    approveConsultation,
    rejectConsultation,
    completeConsultation,
    rescheduleConsultation,
    cancelConsultation,
    updateAdvisorAvailability,
    adminAddUser,
    adminUpdateUser,
    adminDeleteUser,
    adminUpdateSettings,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
  };

  return <KonsulinkContext.Provider value={value}>{children}</KonsulinkContext.Provider>;
}

export function useKonsulink() {
  const ctx = useContext(KonsulinkContext);
  if (!ctx) throw new Error('useKonsulink harus digunakan di dalam KonsulinkProvider');
  return ctx;
}
