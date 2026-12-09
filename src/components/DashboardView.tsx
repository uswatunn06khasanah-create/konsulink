import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CalendarPlus,
  Clock,
  Eye,
  MapPin,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useKonsulink } from '../context/KonsulinkContext';
import { ConsultationRecord } from '../types/konsulink';
import { formatJamWib, formatTanggalIndonesia, getTodayWibString } from '../utils/dateWib';
import { CompleteModal, DetailModal, RejectModal, RescheduleModal } from './ActionModals';
import { Avatar } from './Avatar';
import { ConsultationChart } from './ConsultationChart';
import { StatusIndicator } from './StatusIndicator';

export function DashboardView() {
  const {
    db,
    currentUser,
    setActiveTab,
    approveConsultation,
    cancelConsultation,
    switchRoleAsAdmin,
  } = useKonsulink();

  const [rescheduleTarget, setRescheduleTarget] = useState<ConsultationRecord | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ConsultationRecord | null>(null);
  const [completeTarget, setCompleteTarget] = useState<ConsultationRecord | null>(null);
  const [detailTarget, setDetailTarget] = useState<ConsultationRecord | null>(null);

  if (!currentUser) return null;

  // Pembatasan hak akses data: Mahasiswa hanya melihat jadwal miliknya, Dosen hanya melihat jadwal yang ditujukan kepadanya
  const scopedConsultations = useMemo(() => {
    const list = db.consultations.filter((c) => {
      if (currentUser.role === 'mahasiswa') return c.studentId === currentUser.id;
      if (currentUser.role === 'dosen') return c.advisorId === currentUser.id;
      return true;
    });
    return [...list].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  }, [currentUser.id, currentUser.role, db.consultations]);

  const counts = useMemo(() => {
    return {
      total: scopedConsultations.length,
      menunggu: scopedConsultations.filter((c) => c.status === 'menunggu').length,
      disetujui: scopedConsultations.filter((c) => c.status === 'disetujui').length,
      selesai: scopedConsultations.filter((c) => c.status === 'selesai').length,
    };
  }, [scopedConsultations]);

  const activeUpcoming = useMemo(() => {
    const today = getTodayWibString();
    return scopedConsultations.filter(
      (c) => (c.status === 'menunggu' || c.status === 'disetujui') && c.date >= today
    );
  }, [scopedConsultations]);

  const advisors = db.users.filter((u) => u.role === 'dosen');
  const students = db.users.filter((u) => u.role === 'mahasiswa');

  return (
    <div className="space-y-6">
      {/* Banner Sambutan Ringkas */}
      <section className="bg-white border border-[#E5DFF2] rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#734EC4]">
            {db.settings.appName} · {db.settings.slogan}
          </p>
          <h2 className="font-display font-bold text-xl sm:text-2xl text-[#1F1B2E]">
            Halo, {currentUser.name}
          </h2>
          <p className="text-sm text-[#5E5773] max-w-2xl">
            {currentUser.role === 'mahasiswa' &&
              'Pantau status pengajuan bimbingan Anda, cek ketersediaan pembimbing, dan ajukan jadwal baru dalam waktu WIB.'}
            {currentUser.role === 'dosen' &&
              'Tinjau pengajuan bimbingan masuk, setujui atau jadwalkan ulang janji temu, dan atur ketersediaan jam konsultasi Anda.'}
            {currentUser.role === 'admin' &&
              'Kelola daftar dosen, mahasiswa/siswa, seluruh jadwal konsultasi, atau beralih peran untuk memeriksa tampilan pengguna.'}
          </p>
        </div>

        {currentUser.role === 'mahasiswa' && (
          <button
            type="button"
            onClick={() => setActiveTab('ajukan')}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#734EC4] hover:bg-[#5D3DA6] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Ajukan Bimbingan Baru</span>
          </button>
        )}

        {currentUser.role === 'dosen' && (
          <button
            type="button"
            onClick={() => setActiveTab('persetujuan')}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#734EC4] hover:bg-[#5D3DA6] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <span>Buka Halaman Persetujuan</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}

        {currentUser.role === 'admin' && (
          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#734EC4] hover:bg-[#5D3DA6] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <span>Kelola Data Pengguna</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </section>

      {/* Strip Statistik 4-Kolom dengan Angka Tabular */}
      <section aria-label="Ringkasan statistik jadwal" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5DFF2] rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#5E5773]">Total Pengajuan</p>
          <p className="font-display font-bold text-2xl sm:text-3xl text-[#1F1B2E] font-mono tabular-nums mt-1.5">
            {counts.total}
          </p>
          <p className="text-xs text-[#5E5773] mt-1">Seluruh catatan aktif & riwayat</p>
        </div>

        <div className="bg-white border border-[#E5DFF2] rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#B45309]">Menunggu Persetujuan</p>
          <p className="font-display font-bold text-2xl sm:text-3xl text-[#1F1B2E] font-mono tabular-nums mt-1.5">
            {counts.menunggu}
          </p>
          <p className="text-xs text-[#5E5773] mt-1">Perlu konfirmasi jadwal</p>
        </div>

        <div className="bg-white border border-[#E5DFF2] rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#15803D]">Jadwal Disetujui</p>
          <p className="font-display font-bold text-2xl sm:text-3xl text-[#1F1B2E] font-mono tabular-nums mt-1.5">
            {counts.disetujui}
          </p>
          <p className="text-xs text-[#5E5773] mt-1">Terkunci & siap dilaksanakan</p>
        </div>

        <div className="bg-white border border-[#E5DFF2] rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#5D3DA6]">Bimbingan Selesai</p>
          <p className="font-display font-bold text-2xl sm:text-3xl text-[#1F1B2E] font-mono tabular-nums mt-1.5">
            {counts.selesai}
          </p>
          <p className="text-xs text-[#5E5773] mt-1">Tersimpan di riwayat</p>
        </div>
      </section>

      {/* Grafik Statistik Bimbingan (Khusus Dashboard Dosen & Admin) */}
      {(currentUser.role === 'admin' || currentUser.role === 'dosen') && (
        <ConsultationChart
          consultations={scopedConsultations}
          roleLabel={currentUser.role === 'admin' ? 'Seluruh Institusi' : currentUser.name}
        />
      )}

      {/* Pengumuman Sistem */}
      {db.settings.announcementText && (
        <section className="bg-[#F3F0FA] border border-[#E1D7F5] rounded-xl px-5 py-4 text-xs sm:text-sm text-[#3C296B]">
          <strong className="font-semibold">Informasi Penjadwalan (WIB): </strong>
          {db.settings.announcementText}
        </section>
      )}

      {/* Daftar Jadwal Aktif & Mendatang */}
      <section className="bg-white border border-[#E5DFF2] rounded-xl">
        <div className="px-5 py-4 border-b border-[#ECE7F5] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-semibold text-base text-[#1F1B2E]">
              Jadwal Konsultasi Aktif & Mendatang
            </h3>
            <p className="text-xs text-[#5E5773]">
              Menampilkan pengajuan berstatus menunggu persetujuan dan disetujui.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('kalender')}
            className="text-xs font-medium text-[#734EC4] hover:underline whitespace-nowrap self-start sm:self-auto"
          >
            Lihat di Kalender Bulanan
          </button>
        </div>

        {activeUpcoming.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm font-medium text-[#1F1B2E]">
              Belum ada jadwal konsultasi aktif saat ini.
            </p>
            <p className="text-xs text-[#5E5773] max-w-md mx-auto">
              {currentUser.role === 'mahasiswa'
                ? 'Anda dapat langsung memilih dosen atau guru pembimbing dan menentukan jadwal konsultasi baru.'
                : 'Pengajuan baru dari mahasiswa atau siswa akan muncul di daftar ini.'}
            </p>
            {currentUser.role === 'mahasiswa' && (
              <button
                type="button"
                onClick={() => setActiveTab('ajukan')}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#734EC4] hover:bg-[#5D3DA6] text-white text-xs sm:text-sm font-medium rounded-lg"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Ajukan Jadwal Pertama</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#ECE7F5]">
            {activeUpcoming.map((item) => {
              const peerUser =
                currentUser.role === 'mahasiswa'
                  ? db.users.find((u) => u.id === item.advisorId)
                  : db.users.find((u) => u.id === item.studentId);

              return (
                <div
                  key={item.id}
                  className="p-4 sm:px-5 sm:py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF9FC] transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <Avatar
                      name={peerUser?.name ?? item.advisorName}
                      src={peerUser?.avatarUrl}
                      size="md"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <StatusIndicator status={item.status} />
                        <span className="text-xs text-[#CBB8ED]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs font-mono tabular-nums text-[#5E5773]">
                          {formatTanggalIndonesia(item.date)} · {formatJamWib(item.time)}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-[#1F1B2E]">{item.topic}</p>

                      <p className="text-xs text-[#5E5773]">
                        {currentUser.role === 'mahasiswa' ? (
                          <span>Pembimbing: {item.advisorName}</span>
                        ) : (
                          <span>
                            Pengaju: {item.studentName} (
                            <span className="font-mono tabular-nums">{item.studentIdentifier}</span>
                            )
                            {currentUser.role === 'admin' && ` → ${item.advisorName}`}
                          </span>
                        )}
                        <span aria-hidden="true"> · </span>
                        <span>{item.mode}</span>
                      </p>

                      <p className="text-xs text-[#5E5773] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#734EC4] shrink-0" />
                        <span className="truncate">{item.locationOrLink}</span>
                      </p>
                    </div>
                  </div>

                  {/* Tombol Aksi */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDetailTarget(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#5E5773] hover:text-[#1F1B2E] border border-[#E5DFF2] bg-white rounded-lg min-h-[36px]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Detail</span>
                    </button>

                    {(currentUser.role === 'dosen' || currentUser.role === 'admin') &&
                      item.status === 'menunggu' && (
                        <>
                          <button
                            type="button"
                            onClick={() => approveConsultation(item.id)}
                            className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#15803D] hover:bg-[#166534] rounded-lg min-h-[36px]"
                          >
                            Setujui
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectTarget(item)}
                            className="px-3.5 py-1.5 text-xs font-medium text-[#BE123C] bg-[#FFF1F2] hover:bg-[#FFE4E6] border border-[#FECDD3] rounded-lg min-h-[36px]"
                          >
                            Tolak
                          </button>
                        </>
                      )}

                    {(currentUser.role === 'dosen' || currentUser.role === 'admin') &&
                      item.status === 'disetujui' && (
                        <button
                          type="button"
                          onClick={() => setCompleteTarget(item)}
                          className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#734EC4] hover:bg-[#5D3DA6] rounded-lg min-h-[36px]"
                        >
                          Tandai Selesai
                        </button>
                      )}

                    <button
                      type="button"
                      onClick={() => setRescheduleTarget(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#5D3DA6] bg-[#F3F0FA] hover:bg-[#E9E1F8] rounded-lg min-h-[36px]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Ubah Jadwal</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => cancelConsultation(item.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#5E5773] hover:text-[#BE123C] border border-[#E5DFF2] hover:border-[#FECDD3] rounded-lg min-h-[36px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Batalkan</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Seksi Tambahan Sesuai Peran */}
      {currentUser.role === 'mahasiswa' && (
        <section className="bg-white border border-[#E5DFF2] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-semibold text-base text-[#1F1B2E]">
                Daftar Dosen & Guru Pembimbing Tersedia
              </h3>
              <p className="text-xs text-[#5E5773]">
                Periksa bidang bimbingan dan jam operasional WIB sebelum mengajukan janji temu.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {advisors.map((adv) => (
              <div
                key={adv.id}
                className="border border-[#E5DFF2] rounded-xl p-4 flex flex-col justify-between gap-3 bg-[#FAF9FC]"
              >
                <div className="flex items-start gap-3">
                  <Avatar name={adv.name} src={adv.avatarUrl} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1F1B2E]">{adv.name}</p>
                    <p className="text-xs text-[#5E5773]">{adv.department}</p>
                  </div>
                </div>
                <p className="text-xs text-[#5E5773] leading-relaxed">{adv.specialization}</p>
                <div className="pt-2 border-t border-[#ECE7F5] flex items-center justify-between text-xs">
                  <span className="text-[#5E5773] font-mono tabular-nums inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#734EC4]" />
                    <span>{adv.availability?.timeSlots.length ?? 0} slot/hari</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ajukan')}
                    className="font-medium text-[#734EC4] hover:underline"
                  >
                    Ajukan Jadwal
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {currentUser.role === 'admin' && (
        <section className="bg-white border border-[#E5DFF2] rounded-xl p-5 space-y-4">
          <div>
            <h3 className="font-display font-semibold text-base text-[#1F1B2E]">
              Akses Cepat Masuk Sebagai Dosen atau Mahasiswa
            </h3>
            <p className="text-xs text-[#5E5773]">
              Klik salah satu akun di bawah untuk mencoba alur persetujuan dosen atau pengajuan
              mahasiswa, lalu kembali ke mode Admin kapan saja.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#5E5773]">Dosen / Guru Pembimbing</p>
              {advisors.map((dsn) => (
                <div
                  key={dsn.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg border border-[#E5DFF2] bg-[#FAF9FC]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={dsn.name} src={dsn.avatarUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1F1B2E] truncate">{dsn.name}</p>
                      <p className="text-[11px] text-[#5E5773] truncate">{dsn.department}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchRoleAsAdmin(dsn.id)}
                    className="px-3 py-1.5 text-xs font-medium text-[#5D3DA6] bg-[#F3F0FA] hover:bg-[#E9E1F8] rounded-lg whitespace-nowrap shrink-0"
                  >
                    Masuk sebagai Dosen
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#5E5773]">Mahasiswa / Siswa</p>
              {students.map((mhs) => (
                <div
                  key={mhs.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg border border-[#E5DFF2] bg-[#FAF9FC]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={mhs.name} src={mhs.avatarUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1F1B2E] truncate">{mhs.name}</p>
                      <p className="text-[11px] font-mono tabular-nums text-[#5E5773] truncate">
                        {mhs.identifier}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchRoleAsAdmin(mhs.id)}
                    className="px-3 py-1.5 text-xs font-medium text-[#5D3DA6] bg-[#F3F0FA] hover:bg-[#E9E1F8] rounded-lg whitespace-nowrap shrink-0"
                  >
                    Masuk sebagai Mahasiswa
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <RescheduleModal record={rescheduleTarget} onClose={() => setRescheduleTarget(null)} />
      <RejectModal record={rejectTarget} onClose={() => setRejectTarget(null)} />
      <CompleteModal record={completeTarget} onClose={() => setCompleteTarget(null)} />
      <DetailModal record={detailTarget} onClose={() => setDetailTarget(null)} />
    </div>
  );
}
