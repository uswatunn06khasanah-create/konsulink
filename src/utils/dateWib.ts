const WIB_TIMEZONE = 'Asia/Jakarta';

export const HARI_INDONESIA = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

export const HARI_SINGKAT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;

export const BULAN_INDONESIA = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

/** Mendapatkan tanggal hari ini di zona waktu WIB dalam format YYYY-MM-DD */
export function getTodayWibString(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: WIB_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

/** Mendapatkan jam:menit saat ini di WIB dalam format "HH:mm" */
export function getCurrentWibTimeString(): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: WIB_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());

  const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return `${hour}:${minute}`;
}

/** Menambah hari pada string YYYY-MM-DD secara aman tanpa bug timezone */
export function addDaysToDateString(dateStr: string, daysToAdd: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + daysToAdd));
  const yy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(utc.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/** Mengambil indeks hari (0 = Minggu ... 6 = Sabtu) dari string YYYY-MM-DD */
export function getDayOfWeekFromDateString(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Memeriksa apakah tanggal sudah lewat dibanding hari ini (WIB) */
export function isPastDateWib(dateStr: string): boolean {
  return dateStr < getTodayWibString();
}

/** Memeriksa apakah slot waktu sudah lewat pada hari ini (WIB) */
export function isPastSlotWib(dateStr: string, timeStr: string): boolean {
  const today = getTodayWibString();
  if (dateStr < today) return true;
  if (dateStr > today) return false;
  return timeStr <= getCurrentWibTimeString();
}

/** Memformat tanggal menjadi teks Indonesia lengkap, mis. "Senin, 14 Desember 2026" */
export function formatTanggalIndonesia(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dayIdx = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const dayName = HARI_INDONESIA[dayIdx];
  const monthName = BULAN_INDONESIA[m - 1] ?? '';
  return `${dayName}, ${d} ${monthName} ${y}`;
}

/** Format ringkas: "14 Des 2026" */
export function formatTanggalSingkat(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const monthName = (BULAN_INDONESIA[m - 1] ?? '').slice(0, 3);
  return `${d} ${monthName} ${y}`;
}

/** Format jam dengan label WIB */
export function formatJamWib(timeStr: string): string {
  return `${timeStr} WIB`;
}

/** Format ISO timestamp menjadi waktu WIB ringkas */
export function formatTimestampWib(isoStr: string): string {
  try {
    const date = new Date(isoStr);
    const formatted = new Intl.DateTimeFormat('id-ID', {
      timeZone: WIB_TIMEZONE,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
    return `${formatted.replace('.', ':')} WIB`;
  } catch {
    return isoStr;
  }
}

/** Menghasilkan grid hari untuk kalender bulanan (mulai Senin) */
export function buildMonthCalendarGrid(year: number, monthIndex: number): Array<{
  dateStr: string;
  dayNumber: number;
  isCurrentMonth: boolean;
}> {
  const firstDayUtc = new Date(Date.UTC(year, monthIndex, 1));
  const firstWeekday = firstDayUtc.getUTCDay(); // 0 = Min, 1 = Sen
  const offsetFromMonday = (firstWeekday + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  const cells: Array<{ dateStr: string; dayNumber: number; isCurrentMonth: boolean }> = [];
  const totalCells = Math.ceil((offsetFromMonday + daysInMonth) / 7) * 7;

  for (let i = 0; i < totalCells; i++) {
    const dayOffset = i - offsetFromMonday + 1;
    const cellDate = new Date(Date.UTC(year, monthIndex, dayOffset));
    const yy = cellDate.getUTCFullYear();
    const mm = String(cellDate.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(cellDate.getUTCDate()).padStart(2, '0');
    cells.push({
      dateStr: `${yy}-${mm}-${dd}`,
      dayNumber: cellDate.getUTCDate(),
      isCurrentMonth: cellDate.getUTCMonth() === monthIndex,
    });
  }

  return cells;
}

/** Mencari tanggal hari kerja aktif terdekat mulai hari ini atau besok */
export function findNextWorkingDate(activeDays: number[], offsetDays = 1): string {
  let cursor = addDaysToDateString(getTodayWibString(), offsetDays);
  for (let i = 0; i < 14; i++) {
    const dayIdx = getDayOfWeekFromDateString(cursor);
    if (activeDays.includes(dayIdx)) {
      return cursor;
    }
    cursor = addDaysToDateString(cursor, 1);
  }
  return cursor;
}
