import React from 'react';
import { Ban, CheckCircle2, Clock, CheckCheck, XCircle } from 'lucide-react';
import { ConsultationStatus } from '../types/konsulink';

interface StatusIndicatorProps {
  status: ConsultationStatus;
}

const STATUS_MAP: Record<
  ConsultationStatus,
  {
    label: string;
    colorClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  menunggu: {
    label: 'Menunggu Persetujuan',
    colorClass: 'text-[#B45309]',
    Icon: Clock,
  },
  disetujui: {
    label: 'Disetujui',
    colorClass: 'text-[#15803D]',
    Icon: CheckCircle2,
  },
  ditolak: {
    label: 'Ditolak',
    colorClass: 'text-[#BE123C]',
    Icon: XCircle,
  },
  selesai: {
    label: 'Selesai',
    colorClass: 'text-[#5D3DA6]',
    Icon: CheckCheck,
  },
  dibatalkan: {
    label: 'Dibatalkan',
    colorClass: 'text-[#64748B]',
    Icon: Ban,
  },
};

export function StatusIndicator({ status }: StatusIndicatorProps) {
  const cfg = STATUS_MAP[status];
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${cfg.colorClass}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{cfg.label}</span>
    </span>
  );
}

export function getStatusLabel(status: ConsultationStatus): string {
  return STATUS_MAP[status].label;
}
