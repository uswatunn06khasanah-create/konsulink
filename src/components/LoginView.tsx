import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useKonsulink } from '../context/KonsulinkContext';
import { UserRole } from '../types/konsulink';
import { Avatar } from './Avatar';

export function LoginView() {
  const {
    db,
    loginByUserId,
    loginByIdentifier,
    registerStudent,
    getNextSuggestedNim,
  } = useKonsulink();

  const [selectedRole, setSelectedRole] = useState<UserRole>('mahasiswa');
  const [authMode, setAuthMode] = useState<'masuk' | 'daftar'>('masuk');
  const [identifierInput, setIdentifierInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // State form daftar mahasiswa/siswa baru
  const [regName, setRegName] = useState('');
  const [regIdentifier, setRegIdentifier] = useState(() => getNextSuggestedNim());
  const [regDepartment, setRegDepartment] = useState('');
  const [regEmail, setRegEmail] = useState('');

  const usersForSelectedRole = db.users.filter((u) => u.role === selectedRole);

  const handleManualLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = loginByIdentifier(identifierInput, selectedRole);
    if (!res.ok && res.error) {
      setErrorMsg(res.error);
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = registerStudent({
      name: regName,
      identifier: regIdentifier,
      email: regEmail,
      department: regDepartment,
    });
    if (!res.ok && res.error) {
      setErrorMsg(res.error);
    }
  };

  const handleRoleSwitch = (role: UserRole) => {
    setSelectedRole(role);
    setErrorMsg(null);
    if (role !== 'mahasiswa') {
      setAuthMode('masuk');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9FC] text-[#1F1B2E] flex flex-col">
      {/* Header 3-zona ringkas */}
      <header className="w-full border-b border-[#E8E3F3] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#734EC4] text-white flex items-center justify-center font-display font-bold text-sm">
              K
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-[#1F1B2E] whitespace-nowrap">
              {db.settings.appName}
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5E5773]">
            <a href="#panduan" className="hover:text-[#1F1B2E] whitespace-nowrap shrink-0">
              Cara Daftar & Bimbingan
            </a>
            <a href="#masuk-portal" className="hover:text-[#1F1B2E] whitespace-nowrap shrink-0">
              Pilih Peran
            </a>
          </nav>

          <button
            type="button"
            onClick={() => {
              handleRoleSwitch('mahasiswa');
              setAuthMode('daftar');
              setRegIdentifier(getNextSuggestedNim());
              document.getElementById('masuk-portal')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#734EC4] hover:bg-[#5D3DA6] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            Daftar Bimbingan
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Kolom Kiri: Identitas, Slogan & Panduan */}
          <div className="lg:col-span-5 flex flex-col justify-start gap-6">
            <div className="bg-white border border-[#E5DFF2] rounded-xl p-6 space-y-3">
              <p className="text-xs font-medium text-[#734EC4]">
                {db.settings.institutionName}
              </p>
              <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#1F1B2E] leading-tight text-balance">
                {db.settings.slogan}
              </h1>
              <p className="text-sm sm:text-base text-[#5E5773] leading-relaxed max-w-prose">
                Sistem informasi jadwal bimbingan dan konsultasi online antara mahasiswa atau siswa
                dengan dosen atau guru pembimbing. Pilih waktu yang tersedia, pantau persetujuan,
                dan simpan seluruh riwayat secara tertib dalam waktu WIB.
              </p>
            </div>

            {/* Panduan sederhana 3 langkah (menjawab cara daftar nama bimbingan) */}
            <section
              id="panduan"
              className="bg-white border border-[#E5DFF2] rounded-xl p-6 space-y-3"
            >
              <h2 className="font-display font-semibold text-sm text-[#1F1B2E]">
                Cara Mudah Mendaftar Nama untuk Bimbingan
              </h2>
              <ol className="space-y-2.5 text-xs sm:text-sm text-[#5E5773]">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono font-semibold text-[#734EC4] shrink-0">01.</span>
                  <span>
                    Pilih tab <strong className="text-[#1F1B2E]">Daftar Baru</strong> di samping,
                    isi nama lengkap dan NIM (misal{' '}
                    <span className="font-mono text-[#1F1B2E]">2530109061_04</span>) atau NIS.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono font-semibold text-[#734EC4] shrink-0">02.</span>
                  <span>
                    Pilih dosen/guru pembimbing, tulis topik, lalu pilih tanggal dan jam WIB yang
                    masih tersedia.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono font-semibold text-[#734EC4] shrink-0">03.</span>
                  <span>
                    Tunggu notifikasi persetujuan. Jadwal yang disetujui otomatis terkunci agar
                    tidak bentrok.
                  </span>
                </li>
              </ol>
            </section>
          </div>

          {/* Kolom Kanan: Panel Masuk / Daftar Peran */}
          <div
            id="masuk-portal"
            className="lg:col-span-7 bg-white border border-[#E5DFF2] rounded-xl p-5 sm:p-8 flex flex-col justify-between"
          >
            <div className="space-y-6">
              <div>
                <h2 className="font-display font-bold text-xl sm:text-2xl text-[#1F1B2E]">
                  Masuk ke Portal KONSULINK
                </h2>
                <p className="text-sm text-[#5E5773] mt-1">
                  Pilih peran Anda terlebih dahulu, lalu masuk dengan akun tersedia atau daftarkan
                  nama baru.
                </p>
              </div>

              {/* Pilihan Peran: Mahasiswa / Dosen / Admin */}
              <div>
                <span className="block text-xs font-medium text-[#5E5773] mb-2">
                  Pilih Peran Pengguna
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('mahasiswa')}
                    className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl border text-left transition-colors min-h-[44px] ${
                      selectedRole === 'mahasiswa'
                        ? 'bg-[#F3F0FA] border-[#734EC4] text-[#1F1B2E]'
                        : 'bg-white border-[#E5DFF2] text-[#5E5773] hover:bg-[#FAF9FC]'
                    }`}
                  >
                    <GraduationCap
                      className={`w-4 h-4 shrink-0 ${
                        selectedRole === 'mahasiswa' ? 'text-[#734EC4]' : 'text-[#5E5773]'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold whitespace-nowrap">Mahasiswa / Siswa</p>
                      <p className="text-xs text-[#5E5773] truncate">Ajukan bimbingan</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('dosen')}
                    className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl border text-left transition-colors min-h-[44px] ${
                      selectedRole === 'dosen'
                        ? 'bg-[#F3F0FA] border-[#734EC4] text-[#1F1B2E]'
                        : 'bg-white border-[#E5DFF2] text-[#5E5773] hover:bg-[#FAF9FC]'
                    }`}
                  >
                    <BookOpen
                      className={`w-4 h-4 shrink-0 ${
                        selectedRole === 'dosen' ? 'text-[#734EC4]' : 'text-[#5E5773]'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold whitespace-nowrap">Dosen / Guru</p>
                      <p className="text-xs text-[#5E5773] truncate">Setujui & atur jadwal</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('admin')}
                    className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl border text-left transition-colors min-h-[44px] ${
                      selectedRole === 'admin'
                        ? 'bg-[#F3F0FA] border-[#734EC4] text-[#1F1B2E]'
                        : 'bg-white border-[#E5DFF2] text-[#5E5773] hover:bg-[#FAF9FC]'
                    }`}
                  >
                    <ShieldCheck
                      className={`w-4 h-4 shrink-0 ${
                        selectedRole === 'admin' ? 'text-[#734EC4]' : 'text-[#5E5773]'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold whitespace-nowrap">Admin</p>
                      <p className="text-xs text-[#5E5773] truncate">Kelola & ganti peran</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Sub-tab Masuk vs Daftar Baru (khusus Mahasiswa/Siswa) */}
              {selectedRole === 'mahasiswa' && (
                <div className="flex items-center gap-1 p-1 bg-[#F3F0FA] rounded-lg w-fit">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('masuk');
                      setErrorMsg(null);
                    }}
                    className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                      authMode === 'masuk'
                        ? 'bg-white text-[#1F1B2E] shadow-xs'
                        : 'text-[#5E5773] hover:text-[#1F1B2E]'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Masuk Akun Terdaftar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('daftar');
                      setErrorMsg(null);
                      setRegIdentifier(getNextSuggestedNim());
                    }}
                    className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                      authMode === 'daftar'
                        ? 'bg-white text-[#1F1B2E] shadow-xs'
                        : 'text-[#5E5773] hover:text-[#1F1B2E]'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Daftar Nama Baru</span>
                  </button>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-xs sm:text-sm text-[#BE123C]"
                >
                  {errorMsg}
                </div>
              )}

              {/* Form Daftar Nama Mahasiswa/Siswa Baru */}
              {selectedRole === 'mahasiswa' && authMode === 'daftar' ? (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                        Nama Lengkap Mahasiswa / Siswa *
                      </label>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="Contoh: Rizky Ramadhan"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] bg-white focus:outline-none focus:border-[#734EC4] min-h-[42px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                        NIM / NIS *
                      </label>
                      <input
                        type="text"
                        required
                        value={regIdentifier}
                        onChange={(e) => setRegIdentifier(e.target.value)}
                        placeholder="2530109061_04"
                        className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-[#E1D7F5] bg-white focus:outline-none focus:border-[#734EC4] min-h-[42px]"
                      />
                      <p className="text-[11px] text-[#5E5773] mt-1">
                        Format NIM kampus: <span className="font-mono">2530109061_...</span> (ubah
                        angka akhir jika perlu).
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                        Program Studi / Kelas *
                      </label>
                      <input
                        type="text"
                        required
                        value={regDepartment}
                        onChange={(e) => setRegDepartment(e.target.value)}
                        placeholder="Contoh: Sistem Informasi / XII IPA 1"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] bg-white focus:outline-none focus:border-[#734EC4] min-h-[42px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                        Email (Opsional)
                      </label>
                      <input
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="nama@kampus.ac.id"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] bg-white focus:outline-none focus:border-[#734EC4] min-h-[42px]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full sm:w-auto px-6 py-2.5 bg-[#734EC4] hover:bg-[#5D3DA6] text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2 min-h-[44px]"
                  >
                    <span>Daftar & Lanjut Ajukan Bimbingan</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <div className="space-y-5">
                  {/* Form masuk manual dengan NIM/NIS/NIP atau Email */}
                  <form onSubmit={handleManualLogin} className="space-y-3">
                    <label className="block text-xs font-medium text-[#1F1B2E]">
                      {selectedRole === 'mahasiswa'
                        ? 'Masuk dengan NIM / NIS atau Nama Lengkap'
                        : selectedRole === 'dosen'
                          ? 'Masuk dengan NIP atau Email Pembimbing'
                          : 'Masuk dengan ID Admin atau Email'}
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        value={identifierInput}
                        onChange={(e) => setIdentifierInput(e.target.value)}
                        placeholder={
                          selectedRole === 'mahasiswa'
                            ? 'Contoh: 2530109061_01'
                            : selectedRole === 'dosen'
                              ? 'Contoh: sari.wahyuni@kampus.ac.id'
                              : 'Contoh: ADMIN-01'
                        }
                        className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] bg-white focus:outline-none focus:border-[#734EC4] min-h-[44px]"
                      />
                      <button
                        type="submit"
                        className="px-5 py-2.5 bg-[#734EC4] hover:bg-[#5D3DA6] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
                      >
                        Masuk
                      </button>
                    </div>
                  </form>

                  {/* Pilihan cepat akun terdaftar untuk peran ini */}
                  <div className="pt-4 border-t border-[#ECE7F5]">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs font-medium text-[#5E5773] flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#734EC4]" />
                        <span>Atau pilih akun tersedia (masuk 1 klik):</span>
                      </p>
                      <span className="text-xs font-mono tabular-nums text-[#5E5773]">
                        {usersForSelectedRole.length} akun
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2">
                      {usersForSelectedRole.map((user) => (
                        <button
                          key={user.id}
                          type="button"
                          onClick={() => loginByUserId(user.id)}
                          className="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-[#E5DFF2] bg-[#FAF9FC] hover:bg-[#F3F0FA] hover:border-[#CBB8ED] transition-colors text-left min-h-[56px]"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar name={user.name} src={user.avatarUrl} size="md" />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#1F1B2E] truncate">
                                {user.name}
                              </p>
                              <p className="text-xs text-[#5E5773] truncate">
                                <span className="font-mono tabular-nums">{user.identifier}</span>
                                {' · '}
                                <span>{user.department}</span>
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-medium text-[#734EC4] whitespace-nowrap shrink-0 inline-flex items-center gap-1">
                            <span>Masuk</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <p className="mt-6 pt-4 border-t border-[#ECE7F5] text-xs text-[#5E5773]">
              Seluruh data jadwal dan riwayat tersimpan otomatis di peramban Anda dan tidak hilang
              saat halaman dimuat ulang.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
