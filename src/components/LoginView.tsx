import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Boxes,
  CheckCircle2,
  Eye,
  EyeOff,
  Lightbulb,
  Loader2,
  Lock,
  Mail,
  Receipt,
  User,
  UserPlus,
} from 'lucide-react';
import { StoreSettings } from '../types/store';
import { RZLogo } from './RZLogo';

interface LoginViewProps {
  settings: StoreSettings;
  authLoading: boolean;
  authError: string | null;
  onGoogleLogin: () => Promise<{ ok: boolean; error?: string }>;
  onLogin: (identifier: string, password: string) => { ok: boolean; error?: string };
  onRegister: (payload: {
    contact: string;
    username: string;
    password: string;
    nama?: string;
  }) => { ok: boolean; error?: string };
}

const HERO_IMAGE_PATH =
  '/assets/aistudio/WhatsApp_Image_2026-12-14_at_13.34.20_de3c2500.jpeg';

const WELCOME_MARQUEE_ITEMS = [
  'Selamat Datang di Toko RZ',
  'Toko Bangunan & Sembako Lengkap',
  'Kelola Stok, Modal & Laba Harian Lebih Mudah',
  'Selamat Datang di Toko RZ',
  'Kasir Cepat, Cetak Nota & Saran Strategi Penjualan',
];

export const LoginView: React.FC<LoginViewProps> = ({
  settings,
  authLoading,
  authError,
  onGoogleLogin,
  onLogin,
  onRegister,
}) => {
  const [authTab, setAuthTab] = useState<'masuk' | 'daftar'>('masuk');

  // Masuk state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);

  // Daftar state
  const [regContact, setRegContact] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPw, setShowRegPw] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!loginIdentifier.trim() || !loginPassword) {
      setFormError('Mohon masukkan username (atau email/no. HP) dan kata sandi Anda.');
      return;
    }
    const res = onLogin(loginIdentifier, loginPassword);
    if (!res.ok && res.error) {
      setFormError(res.error);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = onRegister({
      contact: regContact,
      username: regUsername,
      password: regPassword,
    });
    if (!res.ok && res.error) {
      setFormError(res.error);
    }
  };

  const displayError = formError || authError;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 px-6 lg:px-10 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <RZLogo size="md" />
            <span className="text-lg font-bold tracking-tight text-slate-900">
              {settings.namaToko}
            </span>
          </div>

          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#cara-pakai"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Cara Pakai
            </a>
            <a
              href="#fitur-utama"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Fitur Toko
            </a>
          </nav>
        </div>
      </header>

      {/* Smooth Animated Welcome Marquee */}
      <div className="bg-slate-900 text-amber-300 border-b border-slate-800 overflow-hidden py-2.5">
        <div className="animate-welcome-marquee">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center shrink-0">
              {WELCOME_MARQUEE_ITEMS.map((text, idx) => (
                <span
                  key={`${dup}-${idx}`}
                  className="inline-flex items-center gap-5 px-5 text-xs sm:text-sm font-semibold tracking-wide whitespace-nowrap"
                >
                  <span className="text-white">{text}</span>
                  <span aria-hidden="true" className="text-amber-400">
                    ✦
                  </span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Main Split Hero + Login/Daftar Section */}
      <main className="flex-1 px-6 lg:px-10 py-8 lg:py-10">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left: Visual Store Showcase */}
            <div className="lg:col-span-7 flex flex-col bg-slate-900 rounded-2xl overflow-hidden border border-slate-200">
              <div className="bg-white p-4 sm:p-6 flex items-center justify-center border-b border-slate-200">
                {!imgFailed ? (
                  <img
                    src={HERO_IMAGE_PATH}
                    alt="Reza Tanjung - Solusi Lengkap Kebutuhan Bangunan Anda"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full max-h-[300px] sm:max-h-[340px] object-contain mx-auto"
                  />
                ) : (
                  <div className="w-full h-56 rounded-xl bg-gradient-to-br from-slate-100 to-amber-50 flex items-center justify-center">
                    <RZLogo size="lg" />
                  </div>
                )}
              </div>

              <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <RZLogo size="md" className="border-white/20 shadow-sm" />
                    <div>
                      <div className="text-xs font-semibold text-amber-300 tracking-wide">
                        Selamat Datang di {settings.namaToko}
                      </div>
                      <div className="text-xs text-slate-300">
                        Sistem Manajemen Toko Bangunan & Sembako
                      </div>
                    </div>
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight [text-wrap:balance] max-w-2xl">
                    Kelola Stok, Modal, Kasir, dan Strategi Jual Cepat Tanpa Bingung.
                  </h1>

                  <p className="text-sm text-slate-300 max-w-xl leading-relaxed">
                    Pantau stok beras, telur, semen, pasir, hingga cat secara real-time.
                    Hitung keuntungan otomatis per barang dan cetak nota kasir dalam
                    hitungan detik.
                  </p>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300 border-t border-slate-800">
                  <span>Kasir & Cetak Nota</span>
                  <span aria-hidden="true">·</span>
                  <span>Peringatan Stok Menipis</span>
                  <span aria-hidden="true">·</span>
                  <span>Laporan Laba Bersih</span>
                </div>
              </div>
            </div>

            {/* Right: Login / Daftar Panel */}
            <div
              id="panel-akun"
              className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-center"
            >
              <div className="flex items-center gap-3.5 pb-5 border-b border-slate-100">
                <RZLogo size="lg" />
                <div>
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                    Akun {settings.namaToko}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Masuk dengan akun terdaftar, daftar baru, atau login cepat Google
                  </p>
                </div>
              </div>

              {/* Tab Switcher: Masuk | Daftar Akun */}
              <div className="mt-5 grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('masuk');
                    setFormError(null);
                  }}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    authTab === 'masuk'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('daftar');
                    setFormError(null);
                  }}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    authTab === 'daftar'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Daftar Akun
                </button>
              </div>

              {authTab === 'masuk' ? (
                <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="login-id"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Username atau Email / No. HP
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-id"
                        type="text"
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        placeholder="Masukkan username yang sudah didaftarkan"
                        className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="login-pw"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Kata Sandi
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-pw"
                        type={showLoginPw ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Masukkan kata sandi"
                        className="w-full pl-9 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPw((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        aria-label="Tampilkan kata sandi"
                      >
                        {showLoginPw ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {displayError && (
                    <div
                      role="alert"
                      className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                    >
                      {displayError}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    <span>Masuk Sekarang</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <p className="text-center text-xs text-slate-500">
                    Belum punya akun?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('daftar');
                        setFormError(null);
                      }}
                      className="font-semibold text-amber-800 hover:underline cursor-pointer"
                    >
                      Daftar Akun di sini
                    </button>
                  </p>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3.5">
                  <div>
                    <label
                      htmlFor="reg-contact"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Email atau Nomor HP
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="reg-contact"
                        type="text"
                        value={regContact}
                        onChange={(e) => setRegContact(e.target.value)}
                        placeholder="contoh: nama@email.com atau 0812xxxx"
                        className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-username"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Buat Username
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="reg-username"
                        type="text"
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        placeholder="Dipakai untuk masuk nanti (misal: rzshop)"
                        className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-pw"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Buat Kata Sandi
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="reg-pw"
                        type={showRegPw ? 'text' : 'password'}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Minimal 4 karakter"
                        className="w-full pl-9 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPw((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        aria-label="Tampilkan kata sandi"
                      >
                        {showRegPw ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {displayError && (
                    <div
                      role="alert"
                      className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                    >
                      {displayError}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Daftar & Masuk ke Toko</span>
                  </button>
                </form>
              )}

              {/* Divider */}
              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-xs text-slate-400 whitespace-nowrap">
                  atau login cepat
                </span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              {/* Google Quick Login */}
              <button
                type="button"
                onClick={onGoogleLogin}
                disabled={authLoading}
                className="w-full flex items-center justify-center gap-3 py-2.5 px-4 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-900 border border-slate-300 rounded-xl text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {authLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin text-slate-600" />
                ) : (
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                )}
                <span>
                  {authLoading
                    ? 'Memproses Login Google...'
                    : 'Login Cepat dengan Google'}
                </span>
              </button>
            </div>
          </div>

          {/* Clear 3-Step Guide */}
          <section
            id="cara-pakai"
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-5 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Alur Kerja Sederhana untuk Sehari-hari
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tiga langkah utama yang langsung bisa Anda jalankan setelah masuk
                </p>
              </div>
              <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Siap pakai tanpa pengaturan rumit
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <div className="text-xs font-mono font-semibold text-amber-700">
                  Langkah 01
                </div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Masuk & Cek Peringatan Stok
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Di halaman Beranda, langsung terlihat barang cepat habis seperti beras,
                  telur, semen, dan pasir agar toko tidak kehabisan stok.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-mono font-semibold text-amber-700">
                  Langkah 02
                </div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Layani Pembeli Lewat Kasir
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Buka menu Kasir, klik barang belanjaan, masukkan uang bayar untuk melihat
                  kembalian, lalu simpan & cetak nota untuk pelanggan.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-mono font-semibold text-amber-700">
                  Langkah 03
                </div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Pantau Untung & Ikuti Saran Jual
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Cek keuntungan bersih per barang serta saran harga bersaing agar dagangan
                  cepat laku tapi tetap untung sehat.
                </p>
              </div>
            </div>
          </section>

          {/* 4-Column Feature Strip */}
          <section
            id="fitur-utama"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <Boxes className="w-5 h-5 text-amber-700" />
              <h3 className="text-sm font-semibold text-slate-900">
                01. Kontrol Stok Kritis
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pantau stok sembako dan bahan bangunan dengan peringatan otomatis sebelum
                barang cepat laku habis.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <Receipt className="w-5 h-5 text-amber-700" />
              <h3 className="text-sm font-semibold text-slate-900">
                02. Kasir & Cetak Nota
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Proses transaksi harian lebih cepat lengkap dengan nomor nota otomatis,
                uang kembalian, dan struk siap cetak.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <BarChart3 className="w-5 h-5 text-amber-700" />
              <h3 className="text-sm font-semibold text-slate-900">
                03. Modal & Laba Otomatis
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Sistem langsung menghitung selisih harga modal, harga jual, persentase
                keuntungan, dan perbandingan pasar.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <Lightbulb className="w-5 h-5 text-amber-700" />
              <h3 className="text-sm font-semibold text-slate-900">
                04. Saran Strategi Jual
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Rekomendasi harga terbaik, ide paket bundling cat dan kuas, serta pengingat
                stok musiman hari raya & renovasi.
              </p>
            </div>
          </section>
        </div>
      </main>

      {/* Clean Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white px-6 lg:px-10 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <RZLogo size="sm" />
            <span>© 2026 {settings.namaToko}</span>
          </div>
          <span>Sistem Manajemen Toko Bangunan & Sembako</span>
        </div>
      </footer>
    </div>
  );
};
