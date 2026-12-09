import React, { useMemo, useState } from 'react';
import { Download, Eye, Search } from 'lucide-react';
import { useKonsulink } from '../context/KonsulinkContext';
import { ConsultationRecord, ConsultationStatus } from '../types/konsulink';
import { formatJamWib, formatTanggalSingkat } from '../utils/dateWib';
import { DetailModal } from './ActionModals';
import { StatusIndicator, getStatusLabel } from './StatusIndicator';

export function HistoryView() {
  const { db, currentUser } = useKonsulink();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'semua' | ConsultationStatus>('semua');
  const [detailTarget, setDetailTarget] = useState<ConsultationRecord | null>(null);

  const historyList = useMemo(() => {
    if (!currentUser) return [];
    return db.consultations
      .filter((c) => {
        if (currentUser.role === 'mahasiswa') return c.studentId === currentUser.id;
        if (currentUser.role === 'dosen') return c.advisorId === currentUser.id;
        return true;
      })
      .filter((c) => {
        if (statusFilter === 'semua') {
          return true;
        }
        return c.status === statusFilter;
      })
      .filter((c) => {
        const q = searchTerm.trim().toLowerCase();
        if (!q) return true;
        return (
          c.topic.toLowerCase().includes(q) ||
          c.advisorName.toLowerCase().includes(q) ||
          c.studentName.toLowerCase().includes(q) ||
          c.studentIdentifier.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  }, [currentUser, db.consultations, searchTerm, statusFilter]);

  if (!currentUser) return null;

  const handleDownloadCsv = () => {
    const headers = [
      'Tanggal',
      'Jam (WIB)',
      'Mahasiswa/Siswa',
      'NIM/NIS',
      'Pembimbing',
      'Topik',
      'Metode',
      'Status',
    ];
    const rows = historyList.map((c) => [
      c.date,
      formatJamWib(c.time),
      `"${c.studentName.replace(/"/g, '""')}"`,
      c.studentIdentifier,
      `"${c.advisorName.replace(/"/g, '""')}"`,
      `"${c.topic.replace(/"/g, '""')}"`,
      c.mode,
      getStatusLabel(c.status),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `riwayat-konsulink-${currentUser.identifier}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <section className="bg-white border border-[#E5DFF2] rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#ECE7F5]">
          <div>
            <h2 className="font-display font-bold text-lg text-[#1F1B2E]">
              Riwayat Bimbingan & Konsultasi
            </h2>
            <p className="text-xs text-[#5E5773]">
              Daftar lengkap konsultasi yang telah selesai, disetujui, ditolak, maupun dibatalkan.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={historyList.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#5D3DA6] bg-[#F3F0FA] hover:bg-[#E9E1F8] disabled:opacity-50 rounded-lg whitespace-nowrap self-start lg:self-auto min-h-[38px]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh CSV</span>
          </button>
        </div>

        {/* Pencarian & Filter Status */}
        <div className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#5E5773] absolute left-3 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari topik, nama pembimbing, atau NIM..."
              className="w-full pl-9 pr-3.5 py-2 text-sm rounded-lg border border-[#E1D7F5] bg-[#FAF9FC] focus:bg-white focus:outline-none focus:border-[#734EC4]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F0FA] rounded-lg">
            {(
              [
                { id: 'semua', label: 'Semua' },
                { id: 'selesai', label: 'Selesai' },
                { id: 'disetujui', label: 'Disetujui' },
                { id: 'menunggu', label: 'Menunggu' },
                { id: 'ditolak', label: 'Ditolak' },
                { id: 'dibatalkan', label: 'Dibatalkan' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === opt.id
                    ? 'bg-white text-[#1F1B2E] shadow-xs'
                    : 'text-[#5E5773] hover:text-[#1F1B2E]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tabel Responsif */}
        {historyList.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#5E5773]">
            Tidak ada data riwayat yang sesuai dengan filter Anda.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#ECE7F5] text-xs font-semibold text-[#5E5773]">
                  <th className="py-3 pr-4">Waktu (WIB)</th>
                  <th className="py-3 pr-4">Topik Bimbingan</th>
                  <th className="py-3 pr-4">
                    {currentUser.role === 'mahasiswa' ? 'Pembimbing' : 'Mahasiswa / Siswa'}
                  </th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE7F5] text-sm">
                {historyList.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FAF9FC]">
                    <td className="py-3 pr-4 whitespace-nowrap font-mono tabular-nums text-xs text-[#1F1B2E]">
                      <div>{formatTanggalSingkat(item.date)}</div>
                      <div className="text-[#5E5773]">{formatJamWib(item.time)}</div>
                    </td>
                    <td className="py-3 pr-4 max-w-xs">
                      <p className="font-medium text-[#1F1B2E] truncate">{item.topic}</p>
                      {(item.completionNotes || item.rejectionReason) && (
                        <p className="text-xs text-[#5E5773] truncate mt-0.5">
                          {item.completionNotes || item.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#5E5773] whitespace-nowrap">
                      {currentUser.role === 'mahasiswa' ? (
                        <span className="text-[#1F1B2E] font-medium">{item.advisorName}</span>
                      ) : (
                        <div>
                          <span className="text-[#1F1B2E] font-medium">{item.studentName}</span>
                          <div className="font-mono tabular-nums">{item.studentIdentifier}</div>
                        </div>
                      )}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <StatusIndicator status={item.status} />
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDetailTarget(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#5D3DA6] hover:bg-[#F3F0FA] rounded-lg"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Detail</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <DetailModal record={detailTarget} onClose={() => setDetailTarget(null)} />
    </div>
  );
}
