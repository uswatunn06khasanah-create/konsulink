import React from 'react';
import { BellOff, Check, CheckCheck, Clock, RefreshCw, XCircle } from 'lucide-react';
import { useKonsulink } from '../context/KonsulinkContext';
import { formatTimestampWib } from '../utils/dateWib';

export function NotificationsView() {
  const { db, currentUser, markNotificationRead, markAllNotificationsRead } = useKonsulink();

  if (!currentUser) return null;

  const myNotifications = db.notifications
    .filter((n) => n.recipientUserId === currentUser.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const unreadCount = myNotifications.filter((n) => !n.isRead).length;

  return (
    <div className="max-w-3xl space-y-5">
      <section className="bg-white border border-[#E5DFF2] rounded-xl">
        <div className="px-5 py-4 border-b border-[#ECE7F5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#1F1B2E]">
              Notifikasi Jadwal Konsultasi
            </h2>
            <p className="text-xs text-[#5E5773]">
              Pemberitahuan saat pengajuan disetujui, ditolak, mengalami perubahan jadwal, atau
              dibatalkan.
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#5D3DA6] bg-[#F3F0FA] hover:bg-[#E9E1F8] rounded-lg whitespace-nowrap self-start sm:self-auto"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Tandai Semua Sudah Dibaca</span>
            </button>
          )}
        </div>

        {myNotifications.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <BellOff className="w-8 h-8 text-[#CBB8ED] mx-auto" />
            <p className="text-sm font-medium text-[#1F1B2E]">Belum ada notifikasi baru</p>
            <p className="text-xs text-[#5E5773]">
              Aktivitas persetujuan, penolakan, dan perubahan jadwal akan muncul di halaman ini.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#ECE7F5]">
            {myNotifications.map((notif) => {
              const Icon =
                notif.type === 'disetujui' || notif.type === 'selesai'
                  ? Check
                  : notif.type === 'ditolak' || notif.type === 'batal'
                    ? XCircle
                    : notif.type === 'perubahan'
                      ? RefreshCw
                      : Clock;

              const iconStyle =
                notif.type === 'disetujui' || notif.type === 'selesai'
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : notif.type === 'ditolak' || notif.type === 'batal'
                    ? 'bg-[#FFF1F2] text-[#BE123C]'
                    : notif.type === 'perubahan'
                      ? 'bg-[#FEF3C7] text-[#B45309]'
                      : 'bg-[#EFE9FA] text-[#734EC4]';

              return (
                <div
                  key={notif.id}
                  className={`p-4 sm:px-5 flex items-start justify-between gap-4 transition-colors ${
                    notif.isRead ? 'bg-white' : 'bg-[#FAF9FC]'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg shrink-0 flex items-center justify-center ${iconStyle}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#1F1B2E]">{notif.title}</p>
                        {!notif.isRead && (
                          <span className="text-[11px] font-medium text-[#734EC4]">Baru</span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-[#5E5773] leading-relaxed">
                        {notif.message}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-[#5E5773]">
                        {formatTimestampWib(notif.createdAt)}
                      </p>
                    </div>
                  </div>

                  {!notif.isRead && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(notif.id)}
                      className="text-xs font-medium text-[#734EC4] hover:underline whitespace-nowrap shrink-0"
                    >
                      Tandai dibaca
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
