import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Eye, EyeOff, KeyRound, MapPin, X } from 'lucide-react';
import { useKonsulink } from '../context/KonsulinkContext';
import { ConsultationRecord } from '../types/konsulink';
import { formatJamWib, formatTanggalIndonesia, getTodayWibString } from '../utils/dateWib';
import { StatusIndicator } from './StatusIndicator';

interface RescheduleModalProps {
  record: ConsultationRecord | null;
  onClose: () => void;
}

export function RescheduleModal({ record, onClose }: RescheduleModalProps) {
  const { db, getAdvisorSlotStatus, rescheduleConsultation } = useKonsulink();
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (record) {
      setDate(record.date >= getTodayWibString() ? record.date : getTodayWibString());
      setTime(record.time);
      setNote('');
      setError(null);
    }
  }, [record]);

  if (!record) return null;

  const advisor = db.users.find((u) => u.id === record.advisorId);
  const timeSlots = advisor?.availability?.timeSlots ?? [
    '09:00',
    '10:00',
    '11:00',
    '13:00',
    '14:00',
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = rescheduleConsultation(record.id, date, time, note);
    if (!res.ok && res.error) {
      setError(res.error);
      return;
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reschedule-title"
      className="fixed inset-0 z-50 bg-[#1F1B2E]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#E5DFF2] rounded-xl w-full max-w-lg p-5 sm:p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#ECE7F5]">
          <div>
            <h3 id="reschedule-title" className="font-display font-bold text-lg text-[#1F1B2E]">
              Ubah Jadwal Konsultasi
            </h3>
            <p className="text-xs text-[#5E5773] mt-0.5 truncate max-w-sm">{record.topic}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela"
            className="p-1.5 rounded-lg text-[#5E5773] hover:text-[#1F1B2E] hover:bg-[#F3F0FA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-xs text-[#BE123C]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
              Tanggal Baru (WIB) *
            </label>
            <input
              type="date"
              required
              min={getTodayWibString()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
              Pilih Jam Baru (WIB) *
            </label>
            <div className="grid grid-cols-3 gap-2">
              {timeSlots.map((slot) => {
                const status = getAdvisorSlotStatus(record.advisorId, date, slot, record.id);
                const disabled = status !== 'tersedia';
                const selected = time === slot;

                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={disabled}
                    onClick={() => setTime(slot)}
                    className={`px-3 py-2 rounded-lg border text-xs font-mono tabular-nums transition-colors min-h-[40px] ${
                      disabled
                        ? 'bg-[#F8F7FB] border-[#ECE7F5] text-[#9A93AD] cursor-not-allowed line-through'
                        : selected
                          ? 'bg-[#734EC4] border-[#734EC4] text-white font-semibold'
                          : 'bg-white border-[#E1D7F5] text-[#1F1B2E] hover:bg-[#F3F0FA]'
                    }`}
                  >
                    {formatJamWib(slot)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
              Alasan / Catatan Perubahan (Opsional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Misal: Penyesuaian jadwal kuliah / rapat jurusan"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#ECE7F5]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-[#5E5773] hover:text-[#1F1B2E] rounded-lg border border-[#E5DFF2] min-h-[40px]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs sm:text-sm font-medium text-white bg-[#734EC4] hover:bg-[#5D3DA6] rounded-lg min-h-[40px]"
            >
              Simpan Perubahan Jadwal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface RejectModalProps {
  record: ConsultationRecord | null;
  onClose: () => void;
}

export function RejectModal({ record, onClose }: RejectModalProps) {
  const { rejectConsultation } = useKonsulink();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (record) {
      setReason('');
      setError(null);
    }
  }, [record]);

  if (!record) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = rejectConsultation(record.id, reason);
    if (!res.ok && res.error) {
      setError(res.error);
      return;
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reject-title"
      className="fixed inset-0 z-50 bg-[#1F1B2E]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#E5DFF2] rounded-xl w-full max-w-md p-5 sm:p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#ECE7F5]">
          <h3 id="reject-title" className="font-display font-bold text-lg text-[#1F1B2E]">
            Tolak Pengajuan Bimbingan
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-[#5E5773] hover:bg-[#F3F0FA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-xs text-[#5E5773]">
            Pengajuan dari <strong className="text-[#1F1B2E]">{record.studentName}</strong> (
            <span className="font-mono">{record.studentIdentifier}</span>) pada{' '}
            {formatTanggalIndonesia(record.date)} · {formatJamWib(record.time)}.
          </p>

          {error && (
            <div className="p-3 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-xs text-[#BE123C]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
              Alasan Penolakan *
            </label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Misal: Ada agenda rapat fakultas, silakan ajukan di hari Kamis pukul 10:00 WIB."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-[#5E5773] rounded-lg border border-[#E5DFF2] min-h-[40px]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs sm:text-sm font-medium text-white bg-[#BE123C] hover:bg-[#9F1239] rounded-lg min-h-[40px]"
            >
              Kirim Penolakan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CompleteModalProps {
  record: ConsultationRecord | null;
  onClose: () => void;
}

export function CompleteModal({ record, onClose }: CompleteModalProps) {
  const { completeConsultation } = useKonsulink();
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (record) setNotes('');
  }, [record]);

  if (!record) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    completeConsultation(record.id, notes);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-title"
      className="fixed inset-0 z-50 bg-[#1F1B2E]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#E5DFF2] rounded-xl w-full max-w-md p-5 sm:p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#ECE7F5]">
          <h3 id="complete-title" className="font-display font-bold text-lg text-[#1F1B2E]">
            Selesaikan Sesi Bimbingan
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-[#5E5773] hover:bg-[#F3F0FA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-xs text-[#5E5773]">
            Tandai bimbingan bersama <strong className="text-[#1F1B2E]">{record.studentName}</strong>{' '}
            sebagai selesai dan simpan catatan hasil bimbingan untuk riwayat.
          </p>

          <div>
            <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
              Catatan Hasil Bimbingan / Arahan Selanjutnya
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Misal: Perbaiki metodologi bab III dan siapkan instrumen kuesioner minggu depan."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-[#5E5773] rounded-lg border border-[#E5DFF2] min-h-[40px]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs sm:text-sm font-medium text-white bg-[#734EC4] hover:bg-[#5D3DA6] rounded-lg min-h-[40px]"
            >
              Tandai Selesai
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DetailModalProps {
  record: ConsultationRecord | null;
  onClose: () => void;
}

export function DetailModal({ record, onClose }: DetailModalProps) {
  if (!record) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-title"
      className="fixed inset-0 z-50 bg-[#1F1B2E]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#E5DFF2] rounded-xl w-full max-w-lg p-5 sm:p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#ECE7F5]">
          <div>
            <StatusIndicator status={record.status} />
            <h3 id="detail-title" className="font-display font-bold text-lg text-[#1F1B2E] mt-1">
              {record.topic}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-[#5E5773] hover:bg-[#F3F0FA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-lg bg-[#FAF9FC] border border-[#ECE7F5]">
            <div>
              <p className="text-xs text-[#5E5773]">Mahasiswa</p>
              <p className="font-semibold text-[#1F1B2E]">{record.studentName}</p>
              <p className="text-xs font-mono tabular-nums text-[#5E5773]">
                {record.studentIdentifier}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5E5773]">Dosen Pembimbing</p>
              <p className="font-semibold text-[#1F1B2E]">{record.advisorName}</p>
              <p className="text-xs text-[#5E5773]">{record.mode}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#1F1B2E]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#734EC4]" />
              <span>{formatTanggalIndonesia(record.date)}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <Clock className="w-4 h-4 text-[#734EC4]" />
              <span>{formatJamWib(record.time)}</span>
            </span>
          </div>

          <div className="flex items-start gap-1.5 text-xs sm:text-sm text-[#5E5773]">
            <MapPin className="w-4 h-4 text-[#734EC4] shrink-0 mt-0.5" />
            <span>{record.locationOrLink}</span>
          </div>

          {record.notes && (
            <div className="pt-2 border-t border-[#ECE7F5]">
              <p className="text-xs font-medium text-[#5E5773]">Catatan Pengajuan</p>
              <p className="text-sm text-[#1F1B2E] mt-1">{record.notes}</p>
            </div>
          )}

          {record.scheduleChangeNote && (
            <div className="p-3 rounded-lg bg-[#F3F0FA] text-xs text-[#4C3387]">
              <strong className="font-semibold">Catatan Perubahan Jadwal: </strong>
              {record.scheduleChangeNote}
            </div>
          )}

          {record.rejectionReason && (
            <div className="p-3 rounded-lg bg-[#FFF1F2] text-xs text-[#BE123C]">
              <strong className="font-semibold">Alasan Penolakan: </strong>
              {record.rejectionReason}
            </div>
          )}

          {record.completionNotes && (
            <div className="p-3 rounded-lg bg-[#F0FDF4] text-xs text-[#15803D]">
              <strong className="font-semibold">Catatan Hasil Bimbingan: </strong>
              {record.completionNotes}
            </div>
          )}
        </div>

        <div className="mt-5 pt-3 border-t border-[#ECE7F5] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs sm:text-sm font-medium bg-[#734EC4] hover:bg-[#5D3DA6] text-white rounded-lg min-h-[40px]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({ open, onClose }: ChangePasswordModalProps) {
  const { currentUser, changeOwnPassword } = useKonsulink();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswords(false);
      setError(null);
    }
  }, [open]);

  if (!open || !currentUser) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    const res = changeOwnPassword(oldPassword, newPassword);
    if (!res.ok && res.error) {
      setError(res.error);
      return;
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-title"
      className="fixed inset-0 z-50 bg-[#1F1B2E]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#E5DFF2] rounded-xl w-full max-w-md p-5 sm:p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#ECE7F5]">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#734EC4]" />
            <h3 id="change-password-title" className="font-display font-bold text-lg text-[#1F1B2E]">
              Ubah Kata Sandi Akun
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-[#5E5773] hover:bg-[#F3F0FA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-xs text-[#5E5773]">
            Akun: <strong className="text-[#1F1B2E]">{currentUser.name}</strong> (
            <span className="font-mono">{currentUser.identifier}</span>)
          </p>

          {error && (
            <div className="p-3 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-xs text-[#BE123C]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
              Kata Sandi Lama *
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              placeholder="Masukkan sandi saat ini"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
              Kata Sandi Baru (min. 4 karakter) *
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              minLength={4}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Masukkan sandi baru"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
              Ulangi Kata Sandi Baru *
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              minLength={4}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ketik ulang sandi baru"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5D3DA6] hover:underline"
          >
            {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showPasswords ? 'Sembunyikan sandi' : 'Tampilkan sandi'}</span>
          </button>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#ECE7F5]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-[#5E5773] rounded-lg border border-[#E5DFF2] min-h-[40px]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs sm:text-sm font-medium text-white bg-[#734EC4] hover:bg-[#5D3DA6] rounded-lg min-h-[40px]"
            >
              Simpan Sandi Baru
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

