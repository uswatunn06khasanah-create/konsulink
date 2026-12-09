import React, { useMemo, useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { useKonsulink } from '../context/KonsulinkContext';
import {
  BULAN_INDONESIA,
  HARI_SINGKAT,
  buildMonthCalendarGrid,
  formatJamWib,
  formatTanggalIndonesia,
  getTodayWibString,
} from '../utils/dateWib';
import { StatusIndicator } from './StatusIndicator';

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

  if (!currentUser) return null;

  // Pembatasan privasi:
  // - Mahasiswa melihat janji miliknya sendiri + slot pembimbing lain yang sudah disetujui secara anonim ("Slot Terisi")
  // - Dosen melihat semua jadwal yang ditujukan kepadanya
  // - Admin melihat seluruh jadwal
  const visibleOwnOrScoped = useMemo(() => {
    return db.consultations.filter((c) => {
      if (advisorFilter !== 'semua' && c.advisorId !== advisorFilter) return false;
      if (currentUser.role === 'mahasiswa') return c.studentId === currentUser.id;
      if (currentUser.role === 'dosen') return c.advisorId === currentUser.id;
      return true;
    });
  }, [advisorFilter, currentUser.id, currentUser.role, db.consultations]);

  const anonymousOccupiedSlots = useMemo(() => {
    if (currentUser.role !== 'mahasiswa') return [];
    return db.consultations.filter((c) => {
      if (c.studentId === currentUser.id) return false;
      if (c.status !== 'disetujui') return false;
      if (advisorFilter !== 'semua' && c.advisorId !== advisorFilter) return false;
      return true;
    });
  }, [advisorFilter, currentUser.id, currentUser.role, db.consultations]);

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

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Kolom Kalender Bulanan */}
      <section className="xl:col-span-8 bg-white border border-[#E5DFF2] rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#ECE7F5]">
          <div className="flex items-center gap-3">
            <h2 className="font-display font-bold text-lg text-[#1F1B2E]">
              {BULAN_INDONESIA[viewMonth]} {viewYear}
            </h2>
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
                aria-label="Filter pembimbing"
                className="px-3 py-2 text-xs rounded-lg border border-[#E1D7F5] bg-[#FAF9FC] text-[#1F1B2E] focus:outline-none focus:border-[#734EC4]"
              >
                <option value="semua">Semua Pembimbing</option>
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
        <div className="grid grid-cols-7 gap-1.5 mt-1">
          {gridCells.map((cell) => {
            const isSelected = cell.dateStr === selectedDate;
            const isToday = cell.dateStr === todayWib;
            const itemsOnDay = visibleOwnOrScoped.filter((c) => c.date === cell.dateStr);
            const occupiedOnDay = anonymousOccupiedSlots.filter((c) => c.date === cell.dateStr);

            return (
              <button
                key={cell.dateStr}
                type="button"
                onClick={() => setSelectedDate(cell.dateStr)}
                className={`min-h-[68px] sm:min-h-[82px] p-2 rounded-xl border text-left flex flex-col justify-between transition-colors ${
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
                  {itemsOnDay.length > 0 && (
                    <span className="text-[10px] font-mono tabular-nums font-semibold text-[#734EC4]">
                      {itemsOnDay.length}
                    </span>
                  )}
                </div>

                <div className="space-y-0.5 w-full overflow-hidden">
                  {itemsOnDay.slice(0, 2).map((ev) => (
                    <div
                      key={ev.id}
                      className={`text-[10px] font-mono tabular-nums truncate px-1.5 py-0.5 rounded ${
                        ev.status === 'disetujui'
                          ? 'bg-[#DCFCE7] text-[#166534]'
                          : ev.status === 'menunggu'
                            ? 'bg-[#FEF3C7] text-[#92400E]'
                            : ev.status === 'selesai'
                              ? 'bg-[#EFE9FA] text-[#5D3DA6]'
                              : 'bg-[#F1F5F9] text-[#475569]'
                      }`}
                    >
                      {ev.time}
                    </div>
                  ))}
                  {itemsOnDay.length === 0 && occupiedOnDay.length > 0 && (
                    <div className="text-[10px] truncate px-1.5 py-0.5 rounded bg-[#F1F5F9] text-[#64748B]">
                      {occupiedOnDay.length} terisi
                    </div>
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
          <p className="text-xs font-medium text-[#734EC4]">Agenda Harian (WIB)</p>
          <h3 className="font-display font-bold text-base text-[#1F1B2E] mt-0.5">
            {formatTanggalIndonesia(selectedDate)}
          </h3>
        </div>

        {dayConsultations.length === 0 && dayAnonymousOccupied.length === 0 ? (
          <div className="py-6 text-center space-y-3">
            <p className="text-xs sm:text-sm text-[#5E5773]">
              Belum ada jadwal konsultasi pada tanggal {HARI_SINGKAT[new Date(selectedDate).getUTCDay()]} ini.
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
                className="p-3.5 rounded-xl border border-[#E5DFF2] bg-[#FAF9FC] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono tabular-nums font-semibold text-[#1F1B2E]">
                    {formatJamWib(item.time)}
                  </span>
                  <StatusIndicator status={item.status} />
                </div>
                <p className="text-sm font-semibold text-[#1F1B2E]">{item.topic}</p>
                <p className="text-xs text-[#5E5773]">
                  {currentUser.role === 'mahasiswa'
                    ? `Pembimbing: ${item.advisorName}`
                    : `${item.studentName} (${item.studentIdentifier})`}
                </p>
                <p className="text-[11px] text-[#5E5773]">{item.locationOrLink}</p>
              </div>
            ))}

            {dayAnonymousOccupied.length > 0 && (
              <div className="pt-2 border-t border-[#ECE7F5] space-y-2">
                <p className="text-xs font-medium text-[#5E5773]">
                  Slot Pembimbing Sudah Terisi (Terkunci)
                </p>
                {dayAnonymousOccupied.map((occ) => (
                  <div
                    key={occ.id}
                    className="p-2.5 rounded-lg border border-[#ECE7F5] bg-[#F8F7FB] flex items-center justify-between text-xs text-[#5E5773]"
                  >
                    <span className="truncate">{occ.advisorName}</span>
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
  );
}
