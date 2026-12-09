import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ConsultationRecord } from '../types/konsulink';
import { BULAN_INDONESIA, getTodayWibString } from '../utils/dateWib';

interface ConsultationChartProps {
  consultations: ConsultationRecord[];
  roleLabel: string;
}

type ChartMode = 'bulan' | 'topik';

function classifyTopicCategory(topic: string): string {
  const lower = topic.toLowerCase();
  if (lower.includes('skripsi') || lower.includes('tugas akhir') || lower.includes('bab ') || lower.includes('proposal')) {
    return 'Skripsi & Tugas Akhir';
  }
  if (lower.includes('krs') || lower.includes('nilai') || lower.includes('akademik') || lower.includes('jurusan') || lower.includes('snbp')) {
    return 'Akademik & Jurusan';
  }
  if (lower.includes('prototipe') || lower.includes('proyek') || lower.includes('aplikasi') || lower.includes('sistem')) {
    return 'Proyek & Praktikum';
  }
  if (lower.includes('karier') || lower.includes('magang') || lower.includes('pkl')) {
    return 'Karier & Magang';
  }
  return 'Konsultasi Lainnya';
}

interface TooltipPayloadEntry {
  name?: string;
  value?: number;
  color?: string;
}

function CustomChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="bg-white border border-[#E1D7F5] rounded-xl shadow-md px-3.5 py-2.5 text-xs space-y-1">
      <p className="font-display font-semibold text-[#1F1B2E]">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#5E5773]">
            <span
              className="w-2.5 h-2.5 rounded-xs shrink-0"
              style={{ backgroundColor: entry.color }}
            />
            <span>{entry.name}</span>
          </span>
          <span className="font-mono tabular-nums font-semibold text-[#1F1B2E]">
            {entry.value ?? 0} sesi
          </span>
        </div>
      ))}
    </div>
  );
}

export function ConsultationChart({ consultations, roleLabel }: ConsultationChartProps) {
  const [mode, setMode] = useState<ChartMode>('bulan');

  const monthlyData = useMemo(() => {
    const today = getTodayWibString();
    const [baseY, baseM] = today.split('-').map(Number);

    // Bangun rentang 6 bulan (3 bulan sebelumnya s.d. 2 bulan ke depan) agar tren bulanan selalu terbaca
    const buckets = new Map<
      string,
      { label: string; disetujuiSelesai: number; menunggu: number; lainnya: number }
    >();

    for (let offset = -3; offset <= 2; offset++) {
      const d = new Date(Date.UTC(baseY, baseM - 1 + offset, 1));
      const yy = d.getUTCFullYear();
      const mm = d.getUTCMonth();
      const key = `${yy}-${String(mm + 1).padStart(2, '0')}`;
      const shortMonth = BULAN_INDONESIA[mm].slice(0, 3);
      buckets.set(key, {
        label: `${shortMonth} ${yy}`,
        disetujuiSelesai: 0,
        menunggu: 0,
        lainnya: 0,
      });
    }

    for (const c of consultations) {
      const key = c.date.slice(0, 7);
      if (!buckets.has(key)) {
        const [yy, mmStr] = key.split('-').map(Number);
        const shortMonth = (BULAN_INDONESIA[(mmStr || 1) - 1] ?? '').slice(0, 3);
        buckets.set(key, {
          label: `${shortMonth} ${yy}`,
          disetujuiSelesai: 0,
          menunggu: 0,
          lainnya: 0,
        });
      }
      const entry = buckets.get(key)!;
      if (c.status === 'disetujui' || c.status === 'selesai') {
        entry.disetujuiSelesai += 1;
      } else if (c.status === 'menunggu') {
        entry.menunggu += 1;
      } else {
        entry.lainnya += 1;
      }
    }

    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => val);
  }, [consultations]);

  const topicData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of consultations) {
      const category = classifyTopicCategory(c.topic);
      counts.set(category, (counts.get(category) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([topik, jumlah]) => ({ topik, jumlah }))
      .sort((a, b) => b.jumlah - a.jumlah);
  }, [consultations]);

  return (
    <section className="bg-white border border-[#E5DFF2] rounded-xl p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#ECE7F5]">
        <div>
          <h3 className="font-display font-bold text-base sm:text-lg text-[#1F1B2E]">
            Statistik Jumlah Bimbingan
          </h3>
          <p className="text-xs text-[#5E5773] mt-0.5">
            {mode === 'bulan'
              ? `Distribusi pengajuan dan sesi bimbingan per bulan (${roleLabel}).`
              : `Pengelompokan jumlah bimbingan berdasarkan topik pembahasan (${roleLabel}).`}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F3F0FA] rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode('bulan')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'bulan'
                ? 'bg-white text-[#1F1B2E] shadow-xs'
                : 'text-[#5E5773] hover:text-[#1F1B2E]'
            }`}
          >
            Per Bulan
          </button>
          <button
            type="button"
            onClick={() => setMode('topik')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'topik'
                ? 'bg-white text-[#1F1B2E] shadow-xs'
                : 'text-[#5E5773] hover:text-[#1F1B2E]'
            }`}
          >
            Per Topik
          </button>
        </div>
      </div>

      {consultations.length === 0 ? (
        <div className="h-[240px] flex items-center justify-center text-sm text-[#5E5773]">
          Belum ada data bimbingan untuk ditampilkan pada grafik.
        </div>
      ) : (
        <div className="mt-5 w-full min-w-0 h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            {mode === 'bulan' ? (
              <BarChart
                data={monthlyData}
                margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#ECE7F5" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#5E5773', fontSize: 12 }}
                  axisLine={{ stroke: '#E5DFF2' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#5E5773', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomChartTooltip />} cursor={{ fill: '#FAF9FC' }} />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                  iconType="square"
                />
                <Bar
                  dataKey="disetujuiSelesai"
                  name="Disetujui & Selesai"
                  fill="#734EC4"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="menunggu"
                  name="Menunggu"
                  fill="#CBB8ED"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="lainnya"
                  name="Ditolak / Dibatalkan"
                  fill="#CBD5E1"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            ) : (
              <BarChart
                data={topicData}
                layout="vertical"
                margin={{ top: 8, right: 20, left: 12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#ECE7F5" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: '#5E5773', fontSize: 12 }}
                  axisLine={{ stroke: '#E5DFF2' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="topik"
                  width={150}
                  tick={{ fill: '#1F1B2E', fontSize: 12 }}
                  axisLine={{ stroke: '#E5DFF2' }}
                  tickLine={false}
                />
                <Tooltip content={<CustomChartTooltip />} cursor={{ fill: '#FAF9FC' }} />
                <Bar
                  dataKey="jumlah"
                  name="Jumlah Bimbingan"
                  fill="#734EC4"
                  radius={[0, 6, 6, 0]}
                  barSize={26}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
