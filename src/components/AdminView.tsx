import React, { useState } from 'react';
import {
  Edit3,
  Plus,
  RotateCcw,
  Save,
  Settings,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useKonsulink } from '../context/KonsulinkContext';
import { UserAccount, UserRole } from '../types/konsulink';
import { formatJamWib, formatTanggalSingkat } from '../utils/dateWib';
import { Avatar } from './Avatar';
import { StatusIndicator } from './StatusIndicator';

export function AdminView() {
  const {
    db,
    adminAddUser,
    adminUpdateUser,
    adminDeleteUser,
    adminUpdateSettings,
    getNextSuggestedNim,
    resetDemoData,
  } = useKonsulink();

  const [subTab, setSubTab] = useState<'pengguna' | 'jadwal' | 'pengaturan'>('pengguna');

  // Form tambah / edit pengguna
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [formRole, setFormRole] = useState<UserRole>('mahasiswa');
  const [formName, setFormName] = useState('');
  const [formIdentifier, setFormIdentifier] = useState(() => getNextSuggestedNim());
  const [formDepartment, setFormDepartment] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formSpecialization, setFormSpecialization] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [userError, setUserError] = useState<string | null>(null);

  // Form pengaturan aplikasi
  const [appName, setAppName] = useState(db.settings.appName);
  const [slogan, setSlogan] = useState(db.settings.slogan);
  const [institutionName, setInstitutionName] = useState(db.settings.institutionName);
  const [duration, setDuration] = useState(db.settings.sessionDurationMinutes);
  const [announcementText, setAnnouncementText] = useState(db.settings.announcementText);

  const resetUserForm = (role: UserRole = 'mahasiswa') => {
    setEditingUserId(null);
    setFormRole(role);
    setFormName('');
    setFormIdentifier(role === 'mahasiswa' ? getNextSuggestedNim() : '');
    setFormDepartment('');
    setFormEmail('');
    setFormSpecialization('');
    setFormPassword('');
    setUserError(null);
  };

  const handleStartEdit = (user: UserAccount) => {
    setEditingUserId(user.id);
    setFormRole(user.role);
    setFormName(user.name);
    setFormIdentifier(user.identifier);
    setFormDepartment(user.department);
    setFormEmail(user.email);
    setFormSpecialization(user.specialization ?? '');
    setFormPassword('');
    setUserError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    setUserError(null);
    if (editingUserId) {
      const res = adminUpdateUser(editingUserId, {
        role: formRole,
        name: formName.trim(),
        identifier: formIdentifier.trim(),
        department: formDepartment.trim(),
        email: formEmail.trim(),
        specialization: formRole === 'dosen' ? formSpecialization.trim() : undefined,
        ...(formPassword.trim() ? { password: formPassword.trim() } : {}),
      });
      if (!res.ok && res.error) {
        setUserError(res.error);
        return;
      }
      resetUserForm(formRole);
      return;
    }

    const res = adminAddUser({
      role: formRole,
      name: formName,
      identifier: formIdentifier,
      department: formDepartment,
      email: formEmail,
      specialization: formRole === 'dosen' ? formSpecialization.trim() : undefined,
      password: formPassword.trim() || undefined,
    });
    if (!res.ok && res.error) {
      setUserError(res.error);
      return;
    }
    resetUserForm(formRole);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    adminUpdateSettings({
      appName: appName.trim() || 'KONSULINK',
      slogan: slogan.trim() || 'Hubungkan Jadwal, Mudahkan Bimbingan.',
      institutionName: institutionName.trim() || 'Portal Akademik & Bimbingan Terpadu',
      sessionDurationMinutes: Number(duration) || 45,
      announcementText: announcementText.trim(),
    });
  };

  const dosenList = db.users.filter((u) => u.role === 'dosen');
  const mahasiswaList = db.users.filter((u) => u.role === 'mahasiswa');

  return (
    <div className="space-y-6">
      {/* Sub-navigasi Panel Admin */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#F3F0FA] rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('pengguna')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
              subTab === 'pengguna'
                ? 'bg-white text-[#1F1B2E] shadow-xs'
                : 'text-[#5E5773] hover:text-[#1F1B2E]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Data Dosen & Mahasiswa</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('jadwal')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'jadwal'
                ? 'bg-white text-[#1F1B2E] shadow-xs'
                : 'text-[#5E5773] hover:text-[#1F1B2E]'
            }`}
          >
            Semua Jadwal ({db.consultations.length})
          </button>

          <button
            type="button"
            onClick={() => setSubTab('pengaturan')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
              subTab === 'pengaturan'
                ? 'bg-white text-[#1F1B2E] shadow-xs'
                : 'text-[#5E5773] hover:text-[#1F1B2E]'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Edit Aplikasi</span>
          </button>
        </div>

        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#5E5773] hover:text-[#1F1B2E] border border-[#E5DFF2] bg-white rounded-lg"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Data Awal</span>
        </button>
      </div>

      {subTab === 'pengguna' && (
        <div className="space-y-6">
          {/* Form Tambah / Edit Dosen atau Mahasiswa */}
          <section className="bg-white border border-[#E5DFF2] rounded-xl p-5 sm:p-6">
            <div className="pb-4 border-b border-[#ECE7F5] flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base sm:text-lg text-[#1F1B2E] flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#734EC4]" />
                  <span>
                    {editingUserId
                      ? 'Edit Data Pengguna'
                      : 'Tambah Nama Dosen atau Mahasiswa'}
                  </span>
                </h2>
                <p className="text-xs text-[#5E5773] mt-0.5">
                  Admin dapat memasukkan data baru dan mengedit profil pengguna secara aman.
                </p>
              </div>
              {editingUserId && (
                <button
                  type="button"
                  onClick={() => resetUserForm('mahasiswa')}
                  className="text-xs font-medium text-[#734EC4] hover:underline"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <form onSubmit={handleSaveUser} className="mt-4 space-y-4">
              {userError && (
                <div className="p-3 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-xs text-[#BE123C]">
                  {userError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                    Peran Pengguna *
                  </label>
                  <select
                    value={formRole}
                    onChange={(e) => {
                      const nextRole = e.target.value as UserRole;
                      setFormRole(nextRole);
                      if (!editingUserId) {
                        setFormIdentifier(nextRole === 'mahasiswa' ? getNextSuggestedNim() : '');
                      }
                    }}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#E1D7F5] bg-white focus:outline-none focus:border-[#734EC4]"
                  >
                    <option value="mahasiswa">Mahasiswa</option>
                    <option value="dosen">Dosen</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                    Nama Lengkap *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder={
                      formRole === 'dosen' ? 'Contoh: Dr. Hendra Wijaya' : 'Contoh: Siti Aminah'
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                    {formRole === 'mahasiswa' ? 'NIM *' : 'NIP / ID *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={formIdentifier}
                    onChange={(e) => setFormIdentifier(e.target.value)}
                    placeholder={formRole === 'mahasiswa' ? '2530109061_06' : '198801012015041001'}
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                    Program Studi / Unit *
                  </label>
                  <input
                    type="text"
                    required
                    value={formDepartment}
                    onChange={(e) => setFormDepartment(e.target.value)}
                    placeholder="Contoh: Sistem Informasi — Semester 5"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                    Email (Opsional)
                  </label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="email@institusi.ac.id"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {formRole === 'dosen' && (
                  <div>
                    <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                      Bidang Keahlian / Topik Bimbingan
                    </label>
                    <input
                      type="text"
                      value={formSpecialization}
                      onChange={(e) => setFormSpecialization(e.target.value)}
                      placeholder="Contoh: Bimbingan Skripsi, Jaringan Komputer & Riset"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                    {editingUserId
                      ? 'Ubah / Reset Kata Sandi (Opsional)'
                      : 'Kata Sandi Awal (Opsional)'}
                  </label>
                  <input
                    type="password"
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder={
                      editingUserId
                        ? 'Kosongkan jika sandi tetap'
                        : 'Minimal 4 karakter (kosongkan untuk sandi standar)'
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#734EC4] hover:bg-[#5D3DA6] text-white text-sm font-medium rounded-lg min-h-[42px]"
              >
                {editingUserId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>{editingUserId ? 'Simpan Perubahan' : 'Tambahkan ke KONSULINK'}</span>
              </button>
            </form>
          </section>

          {/* Daftar Dosen & Mahasiswa */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daftar Dosen */}
            <section className="bg-white border border-[#E5DFF2] rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#ECE7F5]">
                <h3 className="font-display font-bold text-base text-[#1F1B2E]">
                  Daftar Dosen ({dosenList.length})
                </h3>
              </div>
              <div className="divide-y divide-[#ECE7F5]">
                {dosenList.map((dsn) => (
                  <div key={dsn.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={dsn.name} src={dsn.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1F1B2E] truncate">{dsn.name}</p>
                        <p className="text-xs text-[#5E5773] truncate">
                          <span className="font-mono tabular-nums">{dsn.identifier}</span>
                          {' · '}
                          <span>{dsn.department}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(dsn)}
                        title="Edit data"
                        className="p-2 rounded-lg text-[#5E5773] hover:bg-[#FAF9FC] border border-[#E5DFF2]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => adminDeleteUser(dsn.id)}
                        title="Hapus akun"
                        className="p-2 rounded-lg text-[#5E5773] hover:text-[#BE123C] border border-[#E5DFF2]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Daftar Mahasiswa */}
            <section className="bg-white border border-[#E5DFF2] rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#ECE7F5]">
                <h3 className="font-display font-bold text-base text-[#1F1B2E]">
                  Daftar Mahasiswa ({mahasiswaList.length})
                </h3>
              </div>
              <div className="divide-y divide-[#ECE7F5]">
                {mahasiswaList.map((mhs) => (
                  <div key={mhs.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={mhs.name} src={mhs.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1F1B2E] truncate">{mhs.name}</p>
                        <p className="text-xs text-[#5E5773] truncate">
                          <span className="font-mono tabular-nums">{mhs.identifier}</span>
                          {' · '}
                          <span>{mhs.department}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(mhs)}
                        title="Edit data"
                        className="p-2 rounded-lg text-[#5E5773] hover:bg-[#FAF9FC] border border-[#E5DFF2]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => adminDeleteUser(mhs.id)}
                        title="Hapus akun"
                        className="p-2 rounded-lg text-[#5E5773] hover:text-[#BE123C] border border-[#E5DFF2]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {subTab === 'jadwal' && (
        <section className="bg-white border border-[#E5DFF2] rounded-xl p-5">
          <h3 className="font-display font-bold text-base text-[#1F1B2E] pb-3 border-b border-[#ECE7F5]">
            Seluruh Jadwal Bimbingan & Konsultasi
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#ECE7F5] text-xs font-semibold text-[#5E5773]">
                  <th className="py-3 pr-4">Waktu (WIB)</th>
                  <th className="py-3 pr-4">Mahasiswa</th>
                  <th className="py-3 pr-4">Pembimbing</th>
                  <th className="py-3 pr-4">Topik</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE7F5] text-xs sm:text-sm">
                {db.consultations.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FAF9FC]">
                    <td className="py-3 pr-4 font-mono tabular-nums whitespace-nowrap">
                      <div>{formatTanggalSingkat(c.date)}</div>
                      <div className="text-xs text-[#5E5773]">{formatJamWib(c.time)}</div>
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <div className="font-medium text-[#1F1B2E]">{c.studentName}</div>
                      <div className="text-xs font-mono tabular-nums text-[#5E5773]">
                        {c.studentIdentifier}
                      </div>
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap text-[#5E5773]">{c.advisorName}</td>
                    <td className="py-3 pr-4 max-w-xs truncate text-[#1F1B2E]">{c.topic}</td>
                    <td className="py-3 whitespace-nowrap">
                      <StatusIndicator status={c.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {subTab === 'pengaturan' && (
        <section className="bg-white border border-[#E5DFF2] rounded-xl p-5 sm:p-6 max-w-2xl">
          <h3 className="font-display font-bold text-lg text-[#1F1B2E] pb-3 border-b border-[#ECE7F5]">
            Edit Identitas & Pengaturan Aplikasi
          </h3>

          <form onSubmit={handleSaveSettings} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                  Nama Aplikasi
                </label>
                <input
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                  Durasi Bimbingan Default (Menit)
                </label>
                <input
                  type="number"
                  min={15}
                  max={180}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                Nama Institusi / Fakultas / Kampus
              </label>
              <input
                type="text"
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                Slogan Aplikasi
              </label>
              <input
                type="text"
                value={slogan}
                onChange={(e) => setSlogan(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1F1B2E] mb-1.5">
                Pesan Pengumuman Dashboard
              </label>
              <textarea
                rows={3}
                value={announcementText}
                onChange={(e) => setAnnouncementText(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E1D7F5] focus:outline-none focus:border-[#734EC4]"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#734EC4] hover:bg-[#5D3DA6] text-white text-sm font-medium rounded-lg min-h-[42px]"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Pengaturan Aplikasi</span>
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
