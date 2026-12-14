import React, { useMemo, useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, Info, Lock } from 'lucide-react';
import { useKonsulink } from '../context/KonsulinkContext';
import {
  BULAN_INDONESIA,
  HARI_INDONESIA,
  buildMonthCalendarGrid,
  formatJamWib,
  formatTanggalIndonesia,
  getDayOfWeekFromDateString,
  getTodayWibString,
} from '../utils/dateWib';
import { StatusIndicator } from './StatusIndicator';

function getCompactName(fullName: string): string {
  const clean = fullName.trim();
  const parts = clean.split(/\s+/);
  if (parts.length <= 2) return clean;
  // Pertahankan gelar depan jika ada (mis. Dr. Sari, Dra. Nurul)
  if (parts[0].endsWith('.')) {
    return `${parts[0]} ${parts[1]}`;
  }
  return `${parts[0]} ${parts[1]}`;
}

export function CalendarView() {
  const { db, currentUser, setActiveTab } = useKonsulink();

  const todayWib = getTodayWibString();
  const [initY, initM] = todayWib.split('-').map(Number);

  const [viewYear, setViewYear] = useState(initY);
  const [viewMonth, setViewMonth] = useState(initM - 1);
  const [selectedDate, setSelectedDate] = useState(todayWib);

  const advisors = useMemo(() => db.users.filter((u) => u.role === 'dosen'), [db.users]);
  const [advisorFilter, setAdvisorFilter] = useState<string>('semua');

  const gridCells = useMemo(
    () => buildMonthCalendarGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  // Pembatasan privasi:
  // - Mahasiswa melihat janji miliknya sendiri + slot dosen lain yang sudah disetujui (dengan nama dosen pembimbing)
  // - Dosen melihat semua jadwal bimbingan mahasiswa yang ditujukan kepadanya
  // - Admin melihat seluruh jadwal bimbingan dosen & mahasiswa
  const visibleOwnOrScoped = useMemo(() => {
    if (!currentUser) return [];
    return db.consultations.filter((c) => {
      if (advisorFilter !== 'semua' && c.advisorId !== advisorFilter) return false;
      if (currentUser.role === 'mahasiswa') return c.studentId === currentUser.id;
      if (currentUser.role === 'dosen') return c.advisorId === currentUser.id;
      return true;
    });
  }, [advisorFilter, currentUser, db.consultations]);

  const anonymousOccupiedSlots = useMemo(() => {
    if (!currentUser || currentUser.role !== 'mahasiswa') return [];
    return db.consultations.filter((c) => {
      if (c.studentId === currentUser.id) return false;
      if (c.status !== 'disetujui') return false;
      if (advisorFilter !== 'semua' && c.advisorId !== advisorFilter) return false;
      return true;
    });
  }, [advisorFilter, currentUser, db.consultations]);

  if (!currentUser) return null;

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const dayConsultations = visibleOwnOrScoped
    .filter((c) => c.date === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  const dayAnonymousOccupied = anonymousOccupiedSlots
    .filter((c) => c.date === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  const selectedDayName = HARI_INDONESIA[getDayOfWeekFromDateString(selectedDate)];

  return (
    <div className="space-y-5">
      {/* Penjelasan Cara Kerja Kalender Jadwal */}
      <section className="bg-white border border-[#E5DFF2] rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#F3F0FA] text-[#734EC4] flex items-center justify-center shrink-0 mt-0.5">
            <Info className="w-4 h-4" />
          </div>
          <div className="space-y-1 min-w-0">
            <h2 className="font-display font-bold text-sm sm:text-base text-[#1F1B2E]">
              Panduan Kalender Jadwal Bimbingan (WIB)
            </h2>
            <p className="text-xs sm:text-sm text-[#5E5773] leading-relaxed">
              Kalender ini terisi secara otomatis setiap kali ada pengajuan atau persetujuan jadwal
              bimbingan. Setiap tanggal menampilkan <strong className="text-[#1F1B2E]">jam WIB</strong>{' '}
              beserta <strong className="text-[#1F1B2E]">nama dosen dan mahasiswa</strong> yang
              terjadwal. Klik kotak tanggal mana saja untuk melihat topik, lokasi/tautan, serta
              status bimbingan secara lengkap di panel samping.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 border-t border-[#ECE7F5] text-xs text-[#5E5773]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#15803D]" aria-hidden="true" />
            <span>Disetujui (Jadwal Terkunci)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]" aria-hidden="true" />
            <span>Menunggu Persetujuan</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#734EC4]" aria-hidden="true" />
            <span>Selesai</span>
          </span>
          {currentUser.role === 'mahasiswa' && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#64748B]" aria-hidden="true" />
              <span>Slot Dosen Terisi Mahasiswa Lain</span>
            </span>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Kolom Kalender Bulanan */}
        <section className="xl:col-span-8 bg-white border border-[#E5DFF2] rounded-xl p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#ECE7F5]">
            <div className="flex items-center gap-3">
              <h3 className="font-display font-bold text-lg text-[#1F1B2E]">
                {BULAN_INDONESIA[viewMonth]} {viewYear}
              </h3>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={goPrevMonth}
                  aria-label="Bulan sebelumnya"
                  className="p-1.5 rounded-lg border border-[#E5DFF2] hover:bg-[#F3F0FA] text-[#5E5773]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={goNextMonth}
                  aria-label="Bulan berikutnya"
                  className="p-1.5 rounded-lg border border-[#E5DFF2] hover:bg-[#F3F0FA] text-[#5E5773]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {currentUser.role !== 'dosen' && (
                <select
                  value={advisorFilter}
                  onChange={(e) => setAdvisorFilter(e.target.value)}
                  aria-label="Filter dosen pembimbing"
                  className="px-3 py-2 text-xs rounded-lg border border-[#E1D7F5] bg-[#FAF9FC] text-[#1F1B2E] focus:outline-none focus:border-[#734EC4]"
                >
                  <option value="semua">Semua Dosen Pembimbing</option>
                  {advisors.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => {
                  setViewYear(initY);
                  setViewMonth(initM - 1);
                  setSelectedDate(todayWib);
                }}
                className="px-3 py-2 text-xs font-medium text-[#5D3DA6] bg-[#F3F0FA] hover:bg-[#E9E1F8] rounded-lg whitespace-nowrap"
              >
                Hari Ini
              </button>
            </div>
          </div>

          {/* Nama Hari */}
          <div className="grid grid-cols-7 gap-1 mt-4 text-center">
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((h) => (
              <div key={h} className="py-2 text-xs font-semibold text-[#5E5773]">
                {h}
              </div>
            ))}
          </div>

          {/* Grid Tanggal */}
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 mt-1">
            {gridCells.map((cell) => {
              const isSelected = cell.dateStr === selectedDate;
              const isToday = cell.dateStr === todayWib;
              const itemsOnDay = visibleOwnOrScoped
                .filter((c) => c.date === cell.dateStr)
                .sort((a, b) => a.time.localeCompare(b.time));
              const occupiedOnDay = anonymousOccupiedSlots
                .filter((c) => c.date === cell.dateStr)
                .sort((a, b) => a.time.localeCompare(b.time));

              const totalEvents = itemsOnDay.length + occupiedOnDay.length;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr)}
                  className={`min-h-[84px] sm:min-h-[104px] p-1.5 sm:p-2 rounded-xl border text-left flex flex-col justify-between gap-1 transition-colors overflow-hidden ${
                    isSelected
                      ? 'bg-[#F3F0FA] border-[#734EC4]'
                      : cell.isCurrentMonth
                        ? 'bg-white border-[#ECE7F5] hover:bg-[#FAF9FC]'
                        : 'bg-[#FAF9FC] border-transparent text-[#9A93AD]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-mono tabular-nums font-semibold ${
                        isToday
                          ? 'text-[#734EC4] underline underline-offset-4'
                          : cell.isCurrentMonth
                            ? 'text-[#1F1B2E]'
                            : 'text-[#9A93AD]'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>
                    {totalEvents > 0 && (
                      <span className="text-[10px] font-mono tabular-nums font-semibold text-[#734EC4]">
                        {totalEvents}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 w-full overflow-hidden">
                    {itemsOnDay.slice(0, 2).map((ev) => {
                      const peerLabel =
                        currentUser.role === 'mahasiswa'
                          ? `${getCompactName(ev.studentName)} · ${getCompactName(ev.advisorName)}`
                          : currentUser.role === 'dosen'
                            ? getCompactName(ev.studentName)
                            : `${getCompactName(ev.studentName)} → ${getCompactName(ev.advisorName)}`;

                      return (
                        <div
                          key={ev.id}
                          title={`${formatJamWib(ev.time)} — ${ev.studentName} & ${ev.advisorName}`}
                          className={`text-[10px] leading-tight px-1.5 py-1 rounded truncate ${
                            ev.status === 'disetujui'
                              ? 'bg-[#DCFCE7] text-[#166534]'
                              : ev.status === 'menunggu'
                                ? 'bg-[#FEF3C7] text-[#92400E]'
                                : ev.status === 'selesai'
                                  ? 'bg-[#EFE9FA] text-[#5D3DA6]'
                                  : 'bg-[#F1F5F9] text-[#475569]'
                          }`}
                        >
                          <span className="font-mono tabular-nums font-semibold">{ev.time}</span>
                          <span className="hidden sm:inline"> · {peerLabel}</span>
                        </div>
                      );
                    })}

                    {itemsOnDay.length < 2 &&
                      occupiedOnDay.slice(0, 2 - itemsOnDay.length).map((occ) => (
                        <div
                          key={occ.id}
                          title={`${formatJamWib(occ.time)} — ${occ.advisorName} (Slot sudah terisi)`}
                          className="text-[10px] leading-tight px-1.5 py-1 rounded truncate bg-[#F1F5F9] text-[#475569]"
                        >
                          <span className="font-mono tabular-nums font-semibold">{occ.time}</span>
                          <span className="hidden sm:inline">
                            {' '}
                            · {getCompactName(occ.advisorName)} (Terisi)
                          </span>
                        </div>
                      ))}

                    {totalEvents > 2 && (
                      <p className="text-[10px] font-medium text-[#5D3DA6] px-1 truncate">
                        +{totalEvents - 2} jadwal lagi
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Kolom Detail Agenda Tanggal Terpilih */}
        <aside className="xl:col-span-4 bg-white border border-[#E5DFF2] rounded-xl p-5 space-y-4">
          <div className="pb-3 border-b border-[#ECE7F5]">
            <p className="text-xs font-medium text-[#734EC4]">Agenda Harian Otomatis (WIB)</p>
            <h3 className="font-display font-bold text-base text-[#1F1B2E] mt-0.5">
              {formatTanggalIndonesia(selectedDate)}
            </h3>
          </div>

          {dayConsultations.length === 0 && dayAnonymousOccupied.length === 0 ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-xs sm:text-sm text-[#5E5773]">
                Belum ada jadwal konsultasi pada hari {selectedDayName} ini.
              </p>
              {currentUser.role === 'mahasiswa' && selectedDate >= todayWib && (
                <button
                  type="button"
                  onClick={() => setActiveTab('ajukan')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#734EC4] hover:bg-[#5D3DA6] rounded-lg"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  <span>Ajukan di Tanggal Ini</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {dayConsultations.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-[#E5DFF2] bg-[#FAF9FC] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono tabular-nums font-semibold text-[#1F1B2E]">
                      {formatJamWib(item.time)}
                    </span>
                    <StatusIndicator status={item.status} />
                  </div>
                  <p className="text-sm font-semibold text-[#1F1B2E]">{item.topic}</p>
                  <div className="space-y-0.5 text-xs text-[#5E5773]">
                    <p>
                      <span className="text-[#1F1B2E] font-medium">Dosen:</span> {item.advisorName}
                    </p>
                    <p>
                      <span className="text-[#1F1B2E] font-medium">Mahasiswa:</span>{' '}
                      {item.studentName} (
                      <span className="font-mono tabular-nums">{item.studentIdentifier}</span>)
                    </p>
                  </div>
                  <p className="text-[11px] text-[#5E5773]">
                    {item.mode} · {item.locationOrLink}
                  </p>
                </div>
              ))}

              {dayAnonymousOccupied.length > 0 && (
                <div className="pt-2 border-t border-[#ECE7F5] space-y-2">
                  <p className="text-xs font-medium text-[#5E5773]">
                    Slot Dosen Sudah Terisi (Terkunci)
                  </p>
                  {dayAnonymousOccupied.map((occ) => (
                    <div
                      key={occ.id}
                      className="p-2.5 rounded-lg border border-[#ECE7F5] bg-[#F8F7FB] flex items-center justify-between gap-2 text-xs text-[#5E5773]"
                    >
                      <span className="truncate font-medium text-[#1F1B2E]">{occ.advisorName}</span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums shrink-0">
                        <Lock className="w-3 h-3" />
                        <span>{formatJamWib(occ.time)}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
