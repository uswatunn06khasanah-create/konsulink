import React, { useMemo, useState } from 'react';
import { CalendarOff, CheckCircle2, Clock, MapPin, Pencil, Plus, Trash2, XCircle } from 'lucide-react';
import { useKonsulink } from '../context/KonsulinkContext';
import { ConsultationRecord } from '../types/konsulink';
import {
  HARI_INDONESIA,
  formatJamWib,
  formatTanggalIndonesia,
  getTodayWibString,
} from '../utils/dateWib';
import { CompleteModal, RejectModal, RescheduleModal } from './ActionModals';
import { Avatar } from './Avatar';
import { StatusIndicator } from './StatusIndicator';

export function ApprovalView() {
  const {
    db,
    currentUser,
    approveConsultation,
    cancelConsultation,
    updateAdvisorAvailability,
  } = useKonsulink();

  const [filterStatus, setFilterStatus] = useState<'menunggu' | 'disetujui' | 'semua'>('menunggu');
  const [rejectTarget, setRejectTarget] = useState<ConsultationRecord | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<ConsultationRecord | null>(null);
  const [completeTarget, setCompleteTarget] = useState<ConsultationRecord | null>(null);

  // State pengaturan jadwal ketersediaan pembimbing
  const avail = currentUser?.availability ?? {
    activeDays: [1, 2, 3, 4, 5],
    timeSlots: ['09:00', '10:00', '11:00', '13:30', '14:30'],
    blockedDates: [],
    meetingLocation: 'Ruang Bimbingan Akademik',
  };
  const [activeDays, setActiveDays] = useState<number[]>(avail.activeDays);
  const [timeSlots, setTimeSlots] = useState<string[]>(avail.timeSlots);
  const [blockedDates, setBlockedDates] = useState<string[]>(avail.blockedDates);
  const [meetingLocation, setMeetingLocation] = useState<string>(avail.meetingLocation);
  const [newSlotInput, setNewSlotInput] = useState('15:00');
  const [newBlockedDate, setNewBlockedDate] = useState('');

  const advisorConsultations = useMemo(() => {
    if (!currentUser) return [];
    return db.consultations
      .filter((c) => c.advisorId === currentUser.id)
      .filter((c) => {
        if (filterStatus === 'semua') return c.status !== 'selesai' && c.status !== 'dibatalkan';
        return c.status === filterStatus;
      })
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  }, [currentUser, db.consultations, filterStatus]);

  if (!currentUser) return null;

  const toggleDay = (dayIdx: number) => {
    setActiveDays((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx].sort()
    );
  };

  const handleAddSlot = () => {
    if (!newSlotInput || timeSlots.includes(newSlotInput)) return;
    setTimeSlots((prev) => [...prev, newSlotInput].sort());
  };

  const handleRemoveSlot = (slot: string) => {
    if (timeSlots.length <= 1) return;
    setTimeSlots((prev) => prev.filter((s) => s !== slot));
  };

  const handleAddBlockedDate = () => {
    if (!newBlockedDate || blockedDates.includes(newBlockedDate)) return;
    setBlockedDates((prev) => [...prev, newBlockedDate].sort());
    setNewBlockedDate('');
  };

  const handleSaveAvailability = (e: React.FormEvent) => {
    e.preventDefault();
    updateAdvisorAvailability(currentUser.id, {
      activeDays,
      timeSlots,
      blockedDates,
      meetingLocation: meetingLocation.trim() || 'Ruang Bimbingan Akademik',
    });
  };

  return (
    <div className="space-y-6">
      {/* Bagian 1: Antrean Persetujuan Jadwal */}
      <section className="bg-white border border-[#E5DFF2] rounded-xl">
        <div className="px-5 py-4 border-b border-[#ECE7F5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#1F1B2E]">
              Persetujuan Pengajuan Bimbingan
            </h2>
            <p className="text-xs text-[#5E5773]">
              Setujui, tolak dengan alasan, ubah jadwal, atau tandai sesi selesai.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F3F0FA] rounded-lg self-start sm:self-auto">
            {(
              [
                { id: 'menunggu', label: 'Menunggu' },
                { id: 'disetujui', label: 'Disetujui' },
                { id: 'semua', label: 'Semua Aktif' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterStatus(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filterStatus === tab.id
                    ? 'bg-white text-[#1F1B2E] shadow-xs'
                    : 'text-[#5E5773] hover:text-[#1F1B2E]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {advisorConsultations.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5E5773]">
            Tidak ada pengajuan bimbingan pada kategori ini.
          </div>
        ) : (
          <div className="divide-y divide-[#ECE7F5]">
            {advisorConsultations.map((item) => {
              const student = db.users.find((u) => u.id === item.studentId);
              return (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <Avatar name={item.studentName} src={student?.avatarUrl} size="md" />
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
                        <span>{item.studentName}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">{item.studentIdentifier}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{item.mode}</span>
                      </p>
                      {item.notes && (
                        <p className="text-xs text-[#5E5773] italic">“{item.notes}”</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {item.status === 'menunggu' && (
                      <>
                        <button
                          type="button"
                          onClick={() => approveConsultation(item.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#15803D] hover:bg-[#166534] rounded-lg min-h-[38px]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Setujui</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectTarget(item)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#BE123C] bg-[#FFF1F2] hover:bg-[#FFE4E6] border border-[#FECDD3] rounded-lg min-h-[38px]"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Tolak</span>
                        </button>
                      </>
                    )}

                    {item.status === 'disetujui' && (
                      <button
                        type="button"
                        onClick={() => setCompleteTarget(item)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#734EC4] hover:bg-[#5D3DA6] rounded-lg min-h-[38px]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Tandai Selesai</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setRescheduleTarget(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#5D3DA6] bg-[#F3F0FA] hover:bg-[#E9E1F8] rounded-lg min-h-[38px]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Ubah Jadwal</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => cancelConsultation(item.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#5E5773] hover:text-[#BE123C] border border-[#E5DFF2] rounded-lg min-h-[38px]"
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

      {/* Bagian 2: Pengaturan Ketersediaan Jadwal Dosen/Guru */}
      <section className="bg-white border border-[#E5DFF2] rounded-xl p-5 sm:p-6">
        <div className="pb-4 border-b border-[#ECE7F5]">
          <h3 className="font-display font-bold text-base sm:text-lg text-[#1F1B2E]">
            Atur Ketersediaan Jadwal Bimbingan Saya
          </h3>
          <p className="text-xs text-[#5E5773] mt-0.5">
            Mahasiswa/siswa hanya dapat mengajukan bimbingan pada hari, jam (WIB), dan tanggal
            yang Anda aktifkan di sini.
          </p>
        </div>

        <form onSubmit={handleSaveAvailability} className="mt-5 space-y-5">
          {/* Hari Aktif */}
          <div>
            <span className="block text-xs font-semibold text-[#1F1B2E] mb-2">
              Hari Bimbingan Aktif
            </span>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6].map((dayIdx) => {
                const active = activeDays.includes(dayIdx);
                return (
                  <button
                    key={dayIdx}
                    type="button"
                    onClick={() => toggleDay(dayIdx)}
                    className={`px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors min-h-[38px] ${
                      active
                        ? 'bg-[#734EC4] border-[#734EC4] text-white'
                        : 'bg-white border-[#E5DFF2] text-[#5E5773] hover:bg-[#FAF9FC]'
                    }`}
                  >
                    {HARI_INDONESIA[dayIdx]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daftar Slot Jam WIB */}
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold text-[#1F1B2E]">
              Slot Jam Konsultasi (WIB)
            </span>
            <div className="flex flex-wrap gap-2">
              {timeSlots.map((slot) => (
                <div
                  key={slot}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#F3F0FA] border border-[#E1D7F5] text-xs font-mono tabular-nums text-[#3C296B]"
                >
                  <Clock className="w-3.5 h-3.5 text-[#734EC4]" />
                  <span>{formatJamWib(slot)}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(slot)}
                    aria-label={`Hapus slot ${slot}`}
                    className="text-[#5E5773] hover:text-[#BE123C] ml-1"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="time"
                value={newSlotInput}
                onChange={(e) => setNewSlotInput(e.target.value)}
                className="px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
              />
              <button
                type="button"
                onClick={handleAddSlot}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#5D3DA6] bg-[#F3F0FA] hover:bg-[#E9E1F8] rounded-lg min-h-[36px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Jam</span>
              </button>
            </div>
          </div>

          {/* Lokasi Default & Tanggal Diblokir */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1F1B2E] mb-1.5">
                Lokasi / Ruangan Bimbingan Default
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#734EC4] absolute left-3 top-3" />
                <input
                  type="text"
                  value={meetingLocation}
                  onChange={(e) => setMeetingLocation(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F1B2E] mb-1.5">
                Blokir Tanggal Tertentu (Rapat / Cuti)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  min={getTodayWibString()}
                  value={newBlockedDate}
                  onChange={(e) => setNewBlockedDate(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
                />
                <button
                  type="button"
                  onClick={handleAddBlockedDate}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#5D3DA6] bg-[#F3F0FA] hover:bg-[#E9E1F8] rounded-lg min-h-[38px]"
                >
                  <CalendarOff className="w-3.5 h-3.5" />
                  <span>Blokir</span>
                </button>
              </div>
              {blockedDates.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {blockedDates.map((bd) => (
                    <button
                      key={bd}
                      type="button"
                      onClick={() => setBlockedDates((prev) => prev.filter((x) => x !== bd))}
                      className="text-xs font-mono tabular-nums px-2.5 py-1 rounded-md bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3]"
                    >
                      {bd} ×
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#734EC4] hover:bg-[#5D3DA6] text-white text-sm font-medium rounded-lg transition-colors min-h-[42px]"
            >
              Simpan Pengaturan Ketersediaan
            </button>
          </div>
        </form>
      </section>

      <RejectModal record={rejectTarget} onClose={() => setRejectTarget(null)} />
      <RescheduleModal record={rescheduleTarget} onClose={() => setRescheduleTarget(null)} />
      <CompleteModal record={completeTarget} onClose={() => setCompleteTarget(null)} />
    </div>
  );
}
