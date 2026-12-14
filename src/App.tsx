import React, { useState } from 'react';
import {
  BarChart3,
  Boxes,
  HelpCircle,
  Home,
  Loader2,
  LogOut,
  Menu,
  Receipt,
  Settings,
  Truck,
  X,
} from 'lucide-react';
import { MenuKey } from './types/store';
import { useStoreData } from './hooks/useStoreData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RZLogo } from './components/RZLogo';
import { GuideModal } from './components/GuideModal';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { ProductsView } from './components/ProductsView';
import { SuppliersView } from './components/SuppliersView';
import { PosView } from './components/PosView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';

const NAV_ITEMS: {
  key: MenuKey;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'beranda', label: 'Beranda', hint: 'Ringkasan & stok menipis', icon: Home },
  { key: 'barang', label: 'Data Barang', hint: 'Stok, modal & saran jual', icon: Boxes },
  { key: 'supplier', label: 'Data Supplier', hint: 'Pemasok & catat kulakan', icon: Truck },
  { key: 'kasir', label: 'Transaksi Penjualan', hint: 'Kasir & cetak nota', icon: Receipt },
  { key: 'laporan', label: 'Laporan & Saran', hint: 'Omzet, laba & strategi', icon: BarChart3 },
  { key: 'pengaturan', label: 'Pengaturan', hint: 'Toko, akun & cadangan', icon: Settings },
];

const PAGE_TITLES: Record<MenuKey, { title: string; subtitle: string }> = {
  beranda: {
    title: 'Beranda Toko',
    subtitle: 'Ringkasan stok, transaksi hari ini, barang terlaris, dan prioritas kulakan',
  },
  barang: {
    title: 'Data Barang & Harga',
    subtitle:
      'Kelola stok sembako & bahan bangunan, margin keuntungan, dan saran cepat laku',
  },
  supplier: {
    title: 'Data Supplier & Kulakan',
    subtitle: 'Daftar pemasok barang serta catatan riwayat pengambilan stok',
  },
  kasir: {
    title: 'Transaksi Penjualan / Kasir',
    subtitle: 'Catat penjualan harian, hitung kembalian otomatis, dan cetak nota',
  },
  laporan: {
    title: 'Laporan & Saran Marketing',
    subtitle: 'Analisa modal, omzet, laba bersih, rekomendasi harga, dan tren musiman',
  },
  pengaturan: {
    title: 'Pengaturan Toko & Akun',
    subtitle: 'Atur identitas toko, akses pengguna kasir, dan cadangan data',
  },
};

function AppContent() {
  const {
    state,
    activeUser,
    authReady,
    authLoading,
    authError,
    cloudLoading,
    loginWithGoogle,
    login,
    registerAccount,
    quickLogin,
    logout,
    saveProduct,
    deleteProduct,
    updateProductPrice,
    saveSupplier,
    deleteSupplier,
    recordRestock,
    createSaleTransaction,
    deleteSaleTransaction,
    clearSalesHistory,
    updateSettings,
    saveUser,
    deleteUser,
    clearAllStoreData,
    resetToSeed,
    importState,
  } = useStoreData();

  const [activeMenu, setActiveMenu] = useState<MenuKey>('beranda');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [preselectedRestockProductId, setPreselectedRestockProductId] = useState<
    string | null
  >(null);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-600">
        <RZLogo size="lg" />
        <Loader2 className="w-5 h-5 animate-spin text-slate-900 mt-1" />
        <p className="text-xs font-medium">Menyiapkan sistem Toko RZ...</p>
      </div>
    );
  }

  if (!activeUser) {
    return (
      <LoginView
        settings={state.settings}
        authLoading={authLoading}
        authError={authError}
        onGoogleLogin={loginWithGoogle}
        onLogin={login}
        onRegister={registerAccount}
      />
    );
  }

  const handleQuickRestock = (productId: string) => {
    setPreselectedRestockProductId(productId);
    setActiveMenu('supplier');
    setMobileMenuOpen(false);
  };

  const handleNavigate = (menu: MenuKey) => {
    setActiveMenu(menu);
    setMobileMenuOpen(false);
  };

  const lowStockCount = state.products.filter((p) => p.stok <= p.minStok).length;
  const pageInfo = PAGE_TITLES[activeMenu];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-68 lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-3">
          <RZLogo size="md" />
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 truncate">
              {state.settings.namaToko}
            </div>
            <div className="text-xs text-slate-500 truncate">Bangunan & Sembako</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Menu Utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeMenu === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavigate(item.key)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{item.label}</div>
                    <div
                      className={`text-[11px] truncate ${
                        isActive ? 'text-slate-300' : 'text-slate-400'
                      }`}
                    >
                      {item.hint}
                    </div>
                  </div>
                </div>
                {item.key === 'barang' && lowStockCount > 0 && (
                  <span
                    className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${
                      isActive ? 'text-amber-300' : 'text-amber-700'
                    }`}
                  >
                    {lowStockCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200/70 rounded-lg transition-colors cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Panduan Pemakaian</span>
          </button>

          <div className="flex items-center gap-2.5 min-w-0 pt-1">
            {activeUser.photoURL ? (
              <img
                src={activeUser.photoURL}
                alt={activeUser.nama}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <RZLogo size="sm" />
            )}
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate">
                {activeUser.nama}
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                {activeUser.email || `${activeUser.peran} · ${state.settings.namaToko}`}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="px-4 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <RZLogo size="sm" />
                <span className="text-sm font-bold text-slate-900 truncate">
                  {state.settings.namaToko}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeMenu === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleNavigate(item.key)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-left ${
                      isActive
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{item.label}</div>
                        <div
                          className={`text-[11px] truncate ${
                            isActive ? 'text-slate-300' : 'text-slate-400'
                          }`}
                        >
                          {item.hint}
                        </div>
                      </div>
                    </div>
                    {item.key === 'barang' && lowStockCount > 0 && (
                      <span className="text-xs font-mono font-semibold">
                        {lowStockCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setGuideOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Panduan Pemakaian</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar Akun</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-8 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 truncate">
                {pageInfo.title}
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 truncate">
                {pageInfo.subtitle}
              </p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-4 text-xs text-slate-500 shrink-0">
            <span>{state.settings.namaToko}</span>
            <span aria-hidden="true">·</span>
            <span>{activeUser.nama}</span>
          </div>

          <div className="shrink-0">
            {activeMenu !== 'kasir' ? (
              <button
                type="button"
                onClick={() => handleNavigate('kasir')}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Buka Kasir
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNavigate('beranda')}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ke Beranda
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {cloudLoading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-slate-900" />
              <p className="text-sm font-medium text-slate-700">
                Memuat data Toko RZ dari akun Google Anda...
              </p>
            </div>
          ) : (
            <>
              {activeMenu === 'beranda' && (
                <DashboardView
                  products={state.products}
                  sales={state.sales}
                  onNavigate={handleNavigate}
                  onQuickRestock={handleQuickRestock}
                  onOpenGuide={() => setGuideOpen(true)}
                />
              )}

              {activeMenu === 'barang' && (
                <ProductsView
                  products={state.products}
                  sales={state.sales}
                  onSaveProduct={saveProduct}
                  onDeleteProduct={deleteProduct}
                  onUpdatePrice={updateProductPrice}
                  onQuickRestock={handleQuickRestock}
                />
              )}

              {activeMenu === 'supplier' && (
                <SuppliersView
                  suppliers={state.suppliers}
                  products={state.products}
                  restocks={state.restocks}
                  preselectedRestockProductId={preselectedRestockProductId}
                  onClearPreselectedRestock={() => setPreselectedRestockProductId(null)}
                  onSaveSupplier={saveSupplier}
                  onDeleteSupplier={deleteSupplier}
                  onRecordRestock={recordRestock}
                />
              )}

              {activeMenu === 'kasir' && (
                <PosView
                  products={state.products}
                  sales={state.sales}
                  settings={state.settings}
                  activeUser={activeUser}
                  onCreateSale={createSaleTransaction}
                  onDeleteSale={deleteSaleTransaction}
                  onClearSales={clearSalesHistory}
                />
              )}

              {activeMenu === 'laporan' && (
                <ReportsView
                  products={state.products}
                  sales={state.sales}
                  onUpdatePrice={updateProductPrice}
                  onQuickRestock={handleQuickRestock}
                />
              )}

              {activeMenu === 'pengaturan' && (
                <SettingsView
                  key={`${activeUser.id}-${state.settings.namaToko}`}
                  settings={state.settings}
                  users={state.users}
                  activeUser={activeUser}
                  fullState={state}
                  onUpdateSettings={updateSettings}
                  onSaveUser={saveUser}
                  onDeleteUser={deleteUser}
                  onSwitchUser={quickLogin}
                  onLogout={logout}
                  onClearAllData={clearAllStoreData}
                  onResetDemo={resetToSeed}
                  onImportState={importState}
                />
              )}
            </>
          )}
        </main>
      </div>

      <GuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onNavigate={handleNavigate}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
