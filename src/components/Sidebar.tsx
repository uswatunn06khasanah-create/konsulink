import React from 'react';
import {
  Bell,
  CalendarDays,
  CheckSquare,
  FilePlus2,
  History,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Shield,
  X,
} from 'lucide-react';
import { useKonsulink } from '../context/KonsulinkContext';
import { NavigationTab } from '../types/konsulink';
import { Avatar } from './Avatar';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const {
    db,
    currentUser,
    isAdminSession,
    activeTab,
    setActiveTab,
    switchRoleAsAdmin,
    returnToAdmin,
    logout,
  } = useKonsulink();

  if (!currentUser) return null;

  const unreadNotifCount = db.notifications.filter(
    (n) => n.recipientUserId === currentUser.id && !n.isRead
  ).length;

  const pendingApprovalsCount =
    currentUser.role === 'dosen'
      ? db.consultations.filter(
          (c) => c.advisorId === currentUser.id && c.status === 'menunggu'
        ).length
      : currentUser.role === 'admin'
        ? db.consultations.filter((c) => c.status === 'menunggu').length
        : 0;

  const navItems: Array<{
    id: NavigationTab;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    ...(currentUser.role === 'mahasiswa'
      ? [{ id: 'ajukan' as NavigationTab, label: 'Ajukan Bimbingan', Icon: FilePlus2 }]
      : []),
    ...(currentUser.role === 'dosen'
      ? [
          {
            id: 'persetujuan' as NavigationTab,
            label: 'Persetujuan Jadwal',
            Icon: CheckSquare,
            count: pendingApprovalsCount,
          },
        ]
      : []),
    { id: 'kalender', label: 'Kalender Jadwal', Icon: CalendarDays },
    { id: 'riwayat', label: 'Riwayat Konsultasi', Icon: History },
    {
      id: 'notifikasi',
      label: 'Notifikasi',
      Icon: Bell,
      count: unreadNotifCount,
    },
    ...(currentUser.role === 'admin'
      ? [{ id: 'admin' as NavigationTab, label: 'Kelola Data & Aplikasi', Icon: Shield }]
      : []),
  ];

  const roleLabel =
    currentUser.role === 'admin'
      ? 'Admin'
      : currentUser.role === 'dosen'
        ? 'Dosen / Guru'
        : 'Mahasiswa / Siswa';

  const handleNavClick = (tab: NavigationTab) => {
    setActiveTab(tab);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E5DFF2] w-64 shrink-0">
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-[#ECE7F5] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#734EC4] text-white flex items-center justify-center font-display font-bold text-sm shrink-0">
              K
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-[#1F1B2E] truncate">
              {db.settings.appName}
            </span>
          </div>
          <p className="text-[11px] text-[#5E5773] mt-1.5 leading-snug">{db.settings.slogan}</p>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu"
          className="lg:hidden p-1.5 rounded-lg text-[#5E5773] hover:bg-[#F3F0FA]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigasi Utama */}
      <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map(({ id, label, Icon, count }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNavClick(id)}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[42px] ${
                isActive
                  ? 'bg-[#F3F0FA] text-[#5D3DA6] font-semibold'
                  : 'text-[#5E5773] hover:bg-[#FAF9FC] hover:text-[#1F1B2E]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#734EC4]' : 'text-[#5E5773]'}`}
                />
                <span className="truncate">{label}</span>
              </span>
              {typeof count === 'number' && count > 0 && (
                <span className="font-mono tabular-nums text-xs font-semibold text-[#734EC4] shrink-0">
                  {count}
                </span>
              )}
            </button>
          );
        })}

        {/* Fitur Keluar-Masuk Peran Khusus Admin */}
        {isAdminSession && (
          <div className="pt-4 mt-4 border-t border-[#ECE7F5] space-y-2 px-1">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-[#5E5773] flex items-center gap-1.5">
                <RefreshCw className="w-3 h-3 text-[#734EC4]" />
                <span>Masuk / Keluar Peran</span>
              </p>
            </div>

            {currentUser.role !== 'admin' && (
              <button
                type="button"
                onClick={() => {
                  returnToAdmin();
                  onCloseMobile();
                }}
                className="w-full px-3 py-2 text-xs font-medium text-white bg-[#734EC4] hover:bg-[#5D3DA6] rounded-lg transition-colors text-left"
              >
                Kembali ke Mode Admin
              </button>
            )}

            <label className="block">
              <span className="sr-only">Pilih akun peran lain</span>
              <select
                value={currentUser.id}
                onChange={(e) => {
                  const targetId = e.target.value;
                  const target = db.users.find((u) => u.id === targetId);
                  if (target?.role === 'admin') {
                    returnToAdmin();
                  } else {
                    switchRoleAsAdmin(targetId);
                  }
                  onCloseMobile();
                }}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#E1D7F5] bg-[#FAF9FC] text-[#1F1B2E] focus:outline-none focus:border-[#734EC4]"
              >
                <optgroup label="Administrator">
                  {db.users
                    .filter((u) => u.role === 'admin')
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        Admin — {u.name}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Masuk Sebagai Dosen / Guru">
                  {db.users
                    .filter((u) => u.role === 'dosen')
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        Dosen — {u.name}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Masuk Sebagai Mahasiswa / Siswa">
                  {db.users
                    .filter((u) => u.role === 'mahasiswa')
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        Mhs — {u.name} ({u.identifier})
                      </option>
                    ))}
                </optgroup>
              </select>
            </label>
          </div>
        )}
      </nav>

      {/* Profil Pengguna & Tombol Keluar */}
      <div className="p-3.5 border-t border-[#ECE7F5] space-y-3 bg-[#FAF9FC]">
        <div className="flex items-center gap-2.5 min-w-0">
          <Avatar name={currentUser.name} src={currentUser.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#1F1B2E] truncate">{currentUser.name}</p>
            <p className="text-[11px] text-[#5E5773] truncate">
              <span>{roleLabel}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono tabular-nums">{currentUser.identifier}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#5E5773] hover:text-[#BE123C] bg-white hover:bg-[#FFF1F2] border border-[#E5DFF2] rounded-lg transition-colors min-h-[38px]"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Keluar / Ganti Akun</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex h-screen sticky top-0">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1F1B2E]/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
