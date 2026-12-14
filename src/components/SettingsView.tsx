import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  LogOut,
  RotateCcw,
  Store,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { StoreSettings, StoreState, UserAccount } from '../types/store';

interface SettingsViewProps {
  settings: StoreSettings;
  users: UserAccount[];
  activeUser: UserAccount;
  fullState: StoreState;
  onUpdateSettings: (settings: StoreSettings) => void;
  onSaveUser: (user: Omit<UserAccount, 'id'> & { id?: string }) => void;
  onDeleteUser: (userId: string) => void;
  onSwitchUser: (userId: string) => void;
  onLogout: () => void;
  onClearAllData: () => void;
  onResetDemo: () => void;
  onImportState: (state: StoreState) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  users,
  activeUser,
  fullState,
  onUpdateSettings,
  onSaveUser,
  onDeleteUser,
  onSwitchUser,
  onLogout,
  onClearAllData,
  onResetDemo,
  onImportState,
}) => {
  const [storeForm, setStoreForm] = useState<StoreSettings>(settings);
  const [storeSaved, setStoreSaved] = useState(false);

  const [profileNama, setProfileNama] = useState(activeUser.nama);
  const [profileContact, setProfileContact] = useState(activeUser.contact ?? '');
  const [profileUsername, setProfileUsername] = useState(activeUser.username);
  const [profilePassword, setProfilePassword] = useState(activeUser.password);
  const [profileSaved, setProfileSaved] = useState(false);

  const [newContact, setNewContact] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [userError, setUserError] = useState<string | null>(null);

  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveStore = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      namaToko: storeForm.namaToko.trim() || 'Toko RZ',
      alamat: storeForm.alamat.trim() || '-',
      telepon: storeForm.telepon.trim() || '-',
      catatanStruk: storeForm.catatanStruk.trim() || 'Terima kasih.',
    });
    setStoreSaved(true);
    setTimeout(() => setStoreSaved(false), 2500);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileNama.trim() || !profileUsername.trim() || !profilePassword) return;
    onSaveUser({
      id: activeUser.id,
      nama: profileNama.trim(),
      contact: profileContact.trim(),
      username: profileUsername.trim(),
      password: profilePassword,
      peran: activeUser.peran,
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2500);
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    setUserError(null);
    if (!newContact.trim() || !newUsername.trim() || !newPassword) {
      setUserError('Lengkapi Email/No. HP, Username, dan Kata Sandi akun baru.');
      return;
    }
    if (newPassword.length < 4) {
      setUserError('Kata sandi minimal 4 karakter.');
      return;
    }
    const exists = users.some(
      (u) =>
        u.username.toLowerCase() === newUsername.trim().toLowerCase() ||
        (u.contact ?? '').toLowerCase() === newContact.trim().toLowerCase()
    );
    if (exists) {
      setUserError('Username atau Email/No. HP tersebut sudah terdaftar.');
      return;
    }
    onSaveUser({
      nama: newUsername.trim(),
      contact: newContact.trim(),
      username: newUsername.trim(),
      password: newPassword,
      peran: 'Pemilik',
    });
    setNewContact('');
    setNewUsername('');
    setNewPassword('');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(fullState, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup-toko-rz-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setBackupMessage('File cadangan data berhasil diunduh.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as StoreState;
        if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.sales)) {
          onImportState(parsed);
          setBackupMessage('Data cadangan berhasil dipulihkan.');
        } else {
          setBackupMessage('Format file cadangan tidak valid.');
        }
      } catch {
        setBackupMessage('Gagal membaca file JSON cadangan.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* 1. Profil Toko */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2.5">
          <Store className="w-4 h-4 text-slate-600" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Identitas & Alamat Toko
            </h2>
            <p className="text-xs text-slate-500">
              Tampil pada dasbor utama dan cetakan nota transaksi kasir
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveStore} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Toko
              </label>
              <input
                type="text"
                value={storeForm.namaToko}
                onChange={(e) => setStoreForm({ ...storeForm, namaToko: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Telepon Toko
              </label>
              <input
                type="text"
                value={storeForm.telepon}
                onChange={(e) => setStoreForm({ ...storeForm, telepon: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Alamat Toko (untuk Nota Cetak)
            </label>
            <textarea
              rows={2}
              value={storeForm.alamat}
              onChange={(e) => setStoreForm({ ...storeForm, alamat: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Catatan Kaki Struk / Nota
            </label>
            <input
              type="text"
              value={storeForm.catatanStruk}
              onChange={(e) =>
                setStoreForm({ ...storeForm, catatanStruk: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            {storeSaved ? (
              <span className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                <Check className="w-4 h-4" />
                Profil toko tersimpan
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              Simpan Profil Toko
            </button>
          </div>
        </form>
      </section>

      {/* 2. Akun Pengguna */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2.5">
          <Users className="w-4 h-4 text-slate-600" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Akun Pengguna
            </h2>
            <p className="text-xs text-slate-500">
              {activeUser.isGoogleAccount
                ? 'Anda sedang masuk menggunakan Akun Google dengan penyimpanan cloud'
                : 'Kelola detail akun yang sedang digunakan atau tambahkan akun baru'}
            </p>
          </div>
        </div>

        {activeUser.isGoogleAccount ? (
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {activeUser.photoURL ? (
                <img
                  src={activeUser.photoURL}
                  alt={activeUser.nama}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-slate-900 text-white flex items-center justify-center text-sm font-bold shrink-0">
                  {activeUser.nama.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 truncate">
                  {activeUser.nama}
                </div>
                <div className="text-xs font-mono text-slate-600 truncate">
                  {activeUser.email}
                </div>
                <div className="text-xs text-emerald-700 font-medium mt-0.5">
                  Sinkronisasi Cloud Firestore aktif
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar / Ganti Akun</span>
            </button>
          </div>
        ) : (
          <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Edit Active Local Account */}
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Akun Aktif
              </h3>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Tampilan
                </label>
                <input
                  type="text"
                  value={profileNama}
                  onChange={(e) => setProfileNama(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email / Nomor HP
                </label>
                <input
                  type="text"
                  value={profileContact}
                  onChange={(e) => setProfileContact(e.target.value)}
                  placeholder="Email atau nomor HP"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    value={profileUsername}
                    onChange={(e) => setProfileUsername(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kata Sandi
                  </label>
                  <input
                    type="password"
                    value={profilePassword}
                    onChange={(e) => setProfilePassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                {profileSaved ? (
                  <span className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                    <Check className="w-4 h-4" />
                    Akun diperbarui
                  </span>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Simpan Akun Saya
                </button>
              </div>
            </form>

            {/* List & Add Local Accounts */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Daftar Akun Terdaftar
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {users.map((u) => {
                  const isCurrent = u.id === activeUser.id;
                  return (
                    <div
                      key={u.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {u.username} {isCurrent ? '(Aktif)' : ''}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {u.contact || u.nama}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isCurrent && (
                          <>
                            <button
                              type="button"
                              onClick={() => onSwitchUser(u.id)}
                              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                            >
                              Masuk Akun Ini
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteUser(u.id)}
                              title="Hapus Akun"
                              className="p-1.5 text-slate-400 hover:text-red-700 rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleAddUser} className="pt-2 space-y-2.5">
                <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Tambah Akun Baru</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={newContact}
                    onChange={(e) => setNewContact(e.target.value)}
                    placeholder="Email / No. HP"
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="Username"
                    className="px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Kata sandi"
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                {userError && <div className="text-xs text-red-700">{userError}</div>}
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-900 bg-amber-100 hover:bg-amber-200 rounded-lg cursor-pointer"
                >
                  + Tambah Akun
                </button>
              </form>
            </div>
          </div>
        )}
      </section>

      {/* 3. Cadangan & Reset Data */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Cadangan & Pemulihan Data Toko
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {activeUser.isGoogleAccount
              ? 'Data tersimpan di Cloud Firestore. Anda tetap dapat mengunduh atau memulihkan cadangan JSON kapan saja.'
              : 'Data tersimpan otomatis di perangkat ini. Anda dapat mengunduh atau memulihkan cadangan kapan saja.'}
          </p>
          {backupMessage && (
            <p className="text-xs font-semibold text-emerald-700 mt-1.5">{backupMessage}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportJson}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor Backup</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Impor Backup</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportJson}
            className="hidden"
          />

          {confirmClearAll ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClearAll(false);
                  setBackupMessage(
                    'Semua barang, supplier, dan riwayat dikosongkan. Siap input data baru.'
                  );
                }}
                className="px-3 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Ya, Kosongkan
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setConfirmClearAll(true);
                setConfirmReset(false);
              }}
              className="px-3.5 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Kosongkan Semua Data</span>
            </button>
          )}

          {confirmReset ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  setConfirmReset(false);
                  setBackupMessage('Data dikembalikan ke contoh awal.');
                }}
                className="px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Ya, Isi Contoh
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setConfirmReset(true);
                setConfirmClearAll(false);
              }}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Data Contoh</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
