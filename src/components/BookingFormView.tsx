import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Lock, Send } from 'lucide-react';
import { useKonsulink } from '../context/KonsulinkContext';
import {
  HARI_INDONESIA,
  findNextWorkingDate,
  formatJamWib,
  formatTanggalIndonesia,
  getDayOfWeekFromDateString,
  getTodayWibString,
} from '../utils/dateWib';
import { Avatar } from './Avatar';

export function BookingFormView() {
  const { db, currentUser, getAdvisorSlotStatus, createConsultation, setActiveTab } =
    useKonsulink();

  const advisors = useMemo(() => db.users.filter((u) => u.role === 'dosen'), [db.users]);

  const [advisorId, setAdvisorId] = useState<string>(() => advisors[0]?.id ?? '');
  const [date, setDate] = useState<string>(() => {
    const firstDays = advisors[0]?.availability?.activeDays ?? [1, 2, 3, 4, 5];
    return findNextWorkingDate(firstDays, 1);
  });
  const [time, setTime] = useState<string>('');
  const [mode, setMode] = useState<'Tatap Muka' | 'Daring (Online)'>('Tatap Muka');
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const selectedAdvisor = useMemo(
    () => advisors.find((a) => a.id === advisorId) ?? advisors[0],
    [advisorId, advisors]
  );

  const timeSlots = selectedAdvisor?.availability?.timeSlots ?? [
    '09:00',
    '10:00',
    '11:00',
    '13:00',
    '14:00',
  ];

  // Pilih otomatis slot pertama yang tersedia saat ganti dosen atau tanggal
  useEffect(() => {
    if (!selectedAdvisor) return;
    const firstAvailable = timeSlots.find(
      (slot) => getAdvisorSlotStatus(selectedAdvisor.id, date, slot) === 'tersedia'
    );
    setTime(firstAvailable ?? '');
  }, [date, getAdvisorSlotStatus, selectedAdvisor, timeSlots]);

  if (!currentUser) return null;

  const selectedDayIdx = date ? getDayOfWeekFromDateString(date) : 1;
  const isAdvisorWorkingDay =
    selectedAdvisor?.availability?.activeDays.includes(selectedDayIdx) ?? true;
  const isDateBlocked =
    selectedAdvisor?.availability?.blockedDates.includes(date) ?? false;

  const handleAdvisorChange = (newId: string) => {
    setAdvisorId(newId);
    const adv = advisors.find((a) => a.id === newId);
    if (adv?.availability?.activeDays?.length) {
      setDate(findNextWorkingDate(adv.availability.activeDays, 1));
    }
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!selectedAdvisor) {
      setError('Silakan pilih dosen atau guru pembimbing.');
      return;
    }
    const res = createConsultation({
      advisorId: selectedAdvisor.id,
      topic,
      notes,
      date,
      time,
      mode,
    });
    if (!res.ok && res.error) {
      setError(res.error);
      return;
    }
    setTopic('');
    setNotes('');
    setActiveTab('dashboard');
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="bg-white border border-[#E5DFF2] rounded-xl p-5 sm:p-6">
        <div className="pb-4 border-b border-[#ECE7F5]">
          <h2 className="font-display font-bold text-lg sm:text-xl text-[#1F1B2E]">
            Form Pengajuan Jadwal Bimbingan & Konsultasi
          </h2>
          <p className="text-xs sm:text-sm text-[#5E5773] mt-1">
            Lengkapi topik bimbingan, pilih pembimbing, lalu tentukan tanggal dan jam (WIB) yang
            tersedia. Slot yang sudah disetujui untuk pengguna lain otomatis terkunci.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-6">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-xs sm:text-sm text-[#BE123C]"
            >
              {error}
            </div>
          )}

          {/* Identitas Mahasiswa/Siswa (Otomatis dari Akun) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[#FAF9FC] border border-[#ECE7F5]">
            <div>
              <label className="block text-xs font-medium text-[#5E5773]">
                Nama Lengkap Mahasiswa / Siswa
              </label>
              <p className="text-sm font-semibold text-[#1F1B2E] mt-1">{currentUser.name}</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E5773]">NIM / NIS</label>
              <p className="text-sm font-mono tabular-nums font-semibold text-[#1F1B2E] mt-1">
                {currentUser.identifier}
              </p>
            </div>
          </div>

          {/* 1. Pilih Dosen / Guru Pembimbing */}
          <div className="space-y-2.5">
            <label className="block text-xs sm:text-sm font-semibold text-[#1F1B2E]">
              1. Pilih Dosen / Guru Pembimbing *
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {advisors.map((adv) => {
                const isSelected = selectedAdvisor?.id === adv.id;
                const activeDaysText =
                  adv.availability?.activeDays
                    .map((d) => HARI_INDONESIA[d].slice(0, 3))
                    .join(', ') ?? 'Sen–Jum';

                return (
                  <button
                    key={adv.id}
                    type="button"
                    onClick={() => handleAdvisorChange(adv.id)}
                    className={`p-3.5 rounded-xl border text-left transition-colors flex flex-col justify-between gap-2.5 ${
                      isSelected
                        ? 'bg-[#F3F0FA] border-[#734EC4]'
                        : 'bg-white border-[#E5DFF2] hover:bg-[#FAF9FC]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <Avatar name={adv.name} src={adv.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-[#1F1B2E] leading-snug">
                          {adv.name}
                        </p>
                        <p className="text-[11px] text-[#5E5773] truncate mt-0.5">
                          {adv.department}
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#5E5773]">
                      Hari aktif: <span className="font-medium text-[#1F1B2E]">{activeDaysText}</span>
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Pilih Tanggal & Cek Ketersediaan Jam WIB */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-2">
              <label
                htmlFor="booking-date"
                className="block text-xs sm:text-sm font-semibold text-[#1F1B2E]"
              >
                2. Tanggal Konsultasi (WIB) *
              </label>
              <div className="relative">
                <input
                  id="booking-date"
                  type="date"
                  required
                  min={getTodayWibString()}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setError(null);
                  }}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-[#E1D7F5] bg-white focus:outline-none focus:border-[#734EC4] min-h-[44px]"
                />
              </div>
              <p className="text-xs text-[#5E5773] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#734EC4] shrink-0" />
                <span>{formatTanggalIndonesia(date)}</span>
              </p>

              {(!isAdvisorWorkingDay || isDateBlocked) && (
                <p className="p-2.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#B45309]">
                  {isDateBlocked
                    ? 'Tanggal ini ditandai tidak tersedia oleh pembimbing. Silakan pilih tanggal lain.'
                    : `Pembimbing tidak membuka bimbingan di hari ${HARI_INDONESIA[selectedDayIdx]}. Pilih hari kerja pembimbing.`}
                </p>
              )}
            </div>

            <div className="lg:col-span-7 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-semibold text-[#1F1B2E]">
                  3. Pilih Jam Tersedia (WIB) *
                </span>
                <span className="text-[11px] text-[#5E5773]">
                  Durasi ±{db.settings.sessionDurationMinutes} menit
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {timeSlots.map((slot) => {
                  const status = selectedAdvisor
                    ? getAdvisorSlotStatus(selectedAdvisor.id, date, slot)
                    : 'tersedia';
                  const disabled = status !== 'tersedia';
                  const isSelected = time === slot && !disabled;

                  const subLabel =
                    status === 'terisi'
                      ? 'Sudah Terisi'
                      : status === 'terlewat'
                        ? 'Terlewat'
                        : status === 'diblokir'
                          ? 'Diblokir'
                          : status === 'hari_libur'
                            ? 'Tutup'
                            : 'Tersedia';

                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setTime(slot);
                        setError(null);
                      }}
                      className={`px-3 py-2.5 rounded-lg border text-left transition-colors min-h-[54px] flex flex-col justify-center ${
                        disabled
                          ? 'bg-[#F8F7FB] border-[#ECE7F5] text-[#9A93AD] cursor-not-allowed'
                          : isSelected
                            ? 'bg-[#734EC4] border-[#734EC4] text-white'
                            : 'bg-white border-[#E1D7F5] text-[#1F1B2E] hover:bg-[#F3F0FA]'
                      }`}
                    >
                      <span className="text-xs sm:text-sm font-mono tabular-nums font-semibold flex items-center justify-between gap-1">
                        <span>{formatJamWib(slot)}</span>
                        {status === 'terisi' && <Lock className="w-3 h-3 shrink-0" />}
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                      </span>
                      <span
                        className={`text-[11px] mt-0.5 ${
                          isSelected
                            ? 'text-white/90'
                            : disabled
                              ? 'text-[#9A93AD]'
                              : 'text-[#15803D]'
                        }`}
                      >
                        {subLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4. Topik, Metode Pertemuan & Catatan */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="booking-topic"
                  className="block text-xs sm:text-sm font-semibold text-[#1F1B2E] mb-1.5"
                >
                  4. Topik atau Tujuan Bimbingan *
                </label>
                <input
                  id="booking-topic"
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Contoh: Konsultasi Bab III Metodologi Penelitian"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] bg-white focus:outline-none focus:border-[#734EC4] min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-[#1F1B2E] mb-1.5">
                  Metode Pertemuan *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Tatap Muka', 'Daring (Online)'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className={`px-3 py-2.5 text-xs sm:text-sm font-medium rounded-lg border transition-colors min-h-[44px] ${
                        mode === m
                          ? 'bg-[#F3F0FA] border-[#734EC4] text-[#5D3DA6]'
                          : 'bg-white border-[#E1D7F5] text-[#5E5773] hover:bg-[#FAF9FC]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-notes"
                className="block text-xs sm:text-sm font-semibold text-[#1F1B2E] mb-1.5"
              >
                Catatan Tambahan untuk Pembimbing (Opsional)
              </label>
              <textarea
                id="booking-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tuliskan hal spesifik yang ingin dibahas atau dokumen yang akan dibawa..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] bg-white focus:outline-none focus:border-[#734EC4]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#ECE7F5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-[#5E5773] flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#734EC4] shrink-0" />
              <span>
                {time
                  ? `Ringkasan: ${formatTanggalIndonesia(date)} · ${formatJamWib(time)}`
                  : 'Pilih tanggal dan jam tersedia terlebih dahulu'}
              </span>
            </div>

            <button
              type="submit"
              disabled={!time}
              className="px-6 py-2.5 bg-[#734EC4] hover:bg-[#5D3DA6] disabled:bg-[#CBB8ED] disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2 min-h-[44px]"
            >
              <Send className="w-4 h-4" />
              <span>Kirim Pengajuan Konsultasi</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
