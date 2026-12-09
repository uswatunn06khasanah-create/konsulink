import React, { useState } from 'react';
import { AdminView } from './components/AdminView';
import { ApprovalView } from './components/ApprovalView';
import { BookingFormView } from './components/BookingFormView';
import { CalendarView } from './components/CalendarView';
import { DashboardView } from './components/DashboardView';
import { Header } from './components/Header';
import { HistoryView } from './components/HistoryView';
import { LoginView } from './components/LoginView';
import { NotificationsView } from './components/NotificationsView';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { KonsulinkProvider, useKonsulink } from './context/KonsulinkContext';

function KonsulinkShell() {
  const { currentUser, activeTab } = useKonsulink();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!currentUser) {
    return (
      <>
        <LoginView />
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9FC] text-[#1F1B2E] flex">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {activeTab === 'dashboard' && <DashboardView />}
          {activeTab === 'ajukan' && currentUser.role === 'mahasiswa' && <BookingFormView />}
          {activeTab === 'persetujuan' && currentUser.role === 'dosen' && <ApprovalView />}
          {activeTab === 'kalender' && <CalendarView />}
          {activeTab === 'riwayat' && <HistoryView />}
          {activeTab === 'notifikasi' && <NotificationsView />}
          {activeTab === 'admin' && currentUser.role === 'admin' && <AdminView />}
        </main>
      </div>

      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <KonsulinkProvider>
      <KonsulinkShell />
    </KonsulinkProvider>
  );
}
