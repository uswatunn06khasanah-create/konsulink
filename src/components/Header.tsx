import React from 'react';
import { Bell, Menu, Plus, ShieldAlert } from 'lucide-react';
import { useKonsulink } from '../context/KonsulinkContext';
import { NavigationTab } from '../types/konsulink';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

const TAB_TITLES: Record<NavigationTab, string> = {
  dashboard: 'Dashboard Ringkasan',
  ajukan: 'Ajukan Jadwal Bimbingan',
  persetujuan: 'Persetujuan & Ketersediaan Jadwal',
  kalender: 'Kalender Jadwal Konsultasi',
  riwayat: 'Riwayat Konsultasi',
  notifikasi: 'Pusat Notifikasi',
  admin: 'Panel Administrator',
};

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const {
    db,
    currentUser,
    isAdminSession,
    activeTab,
    setActiveTab,
    returnToAdmin,
  } = useKonsulink();

  if (!currentUser) return null;

  const unreadCount = db.notifications.filter(
    (n) => n.recipientUserId === currentUser.id && !n.isRead
  ).length;

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-[#E5DFF2] px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Kiri: Tombol Menu Mobile + Breadcrumb Kontekstual */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          className="lg:hidden p-2 -ml-2 rounded-lg text-[#5E5773] hover:bg-[#F3F0FA] min-w-[40px] min-h-[40px] flex items-center justify-center"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="font-display font-bold text-[#734EC4] hidden sm:inline whitespace-nowrap">
            {db.settings.appName}
          </span>
          <span className="text-[#CBB8ED] hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="font-display font-semibold text-[#1F1B2E] truncate">
            {TAB_TITLES[activeTab]}
          </h1>
        </div>
      </div>

      {/* Kanan: Notifikasi Nyata + Aksi Utama */}
      <div className="flex items-center gap-2.5 shrink-0">
        {isAdminSession && currentUser.role !== 'admin' && (
          <button
            type="button"
            onClick={returnToAdmin}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#5D3DA6] bg-[#F3F0FA] hover:bg-[#E9E1F8] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Kembali ke Admin</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setActiveTab('notifikasi')}
          aria-label={`Notifikasi (${unreadCount} belum dibaca)`}
          className="relative p-2 rounded-lg border border-[#E5DFF2] bg-white hover:bg-[#FAF9FC] text-[#5E5773] hover:text-[#1F1B2E] transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#734EC4] text-white text-[10px] font-mono tabular-nums font-semibold flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </button>

        {currentUser.role === 'mahasiswa' && activeTab !== 'ajukan' && (
          <button
            type="button"
            onClick={() => setActiveTab('ajukan')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#734EC4] hover:bg-[#5D3DA6] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span>Ajukan Bimbingan</span>
          </button>
        )}

        {currentUser.role === 'dosen' && activeTab !== 'persetujuan' && (
          <button
            type="button"
            onClick={() => setActiveTab('persetujuan')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#734EC4] hover:bg-[#5D3DA6] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <span>Kelola Persetujuan</span>
          </button>
        )}

        {currentUser.role === 'admin' && activeTab !== 'admin' && (
          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#734EC4] hover:bg-[#5D3DA6] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <span>Kelola Data</span>
          </button>
        )}
      </div>
    </header>
  );
}
