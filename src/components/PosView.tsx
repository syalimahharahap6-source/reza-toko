import React, { useEffect, useMemo, useState } from 'react';
import { RZLogo } from './RZLogo';
import {
  CheckCircle2,
  Minus,
  Plus,
  Printer,
  Receipt,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import {
  Product,
  ProductCategory,
  SaleItem,
  SaleTransaction,
  StoreSettings,
  UserAccount,
} from '../types/store';
import {
  formatDateTime,
  formatNumber,
  formatRupiah,
  getLocalDateKey,
  isSameLocalDay,
} from '../utils/format';

interface PosViewProps {
  products: Product[];
  sales: SaleTransaction[];
  settings: StoreSettings;
  activeUser: UserAccount;
  onCreateSale: (trx: Omit<SaleTransaction, 'id'>) => SaleTransaction;
  onDeleteSale: (saleId: string) => void;
  onClearSales: () => void;
}

export const PosView: React.FC<PosViewProps> = ({
  products,
  sales,
  settings,
  activeUser,
  onCreateSale,
  onDeleteSale,
  onClearSales,
}) => {
  const [subTab, setSubTab] = useState<'kasir' | 'riwayat'>('kasir');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | ProductCategory>('Semua');

  const [nowClock, setNowClock] = useState<Date>(() => new Date());
  const [namaPembeli, setNamaPembeli] = useState('');
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [uangBayarInput, setUangBayarInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [receiptTrx, setReceiptTrx] = useState<SaleTransaction | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'today' | 'all'>('today');
  const [historySearch, setHistorySearch] = useState('');
  const [confirmDeleteSaleId, setConfirmDeleteSaleId] = useState<string | null>(null);
  const [confirmClearSales, setConfirmClearSales] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNowClock(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const nextNotaNumber = useMemo(() => {
    const todayKey = getLocalDateKey(nowClock);
    const todayCount = sales.filter((s) => isSameLocalDay(s.tanggal, nowClock)).length + 1;
    return `NT-${todayKey}-${String(todayCount).padStart(3, '0')}`;
  }, [sales, nowClock]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'Semua' && p.kategori !== categoryFilter) return false;
      if (q) {
        return p.nama.toLowerCase().includes(q) || p.kode.toLowerCase().includes(q);
      }
      return true;
    });
  }, [products, search, categoryFilter]);

  const totalHarga = useMemo(
    () => cart.reduce((acc, item) => acc + item.subtotal, 0),
    [cart]
  );

  const totalModal = useMemo(
    () => cart.reduce((acc, item) => acc + item.hargaModal * item.qty, 0),
    [cart]
  );

  const uangBayar = Number(uangBayarInput) || 0;
  const kembalian = uangBayar - totalHarga;

  const addToCart = (product: Product) => {
    setErrorMsg(null);
    if (product.stok <= 0) {
      setErrorMsg(`Stok ${product.nama} sedang kosong.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        if (existing.qty + 1 > product.stok) {
          setErrorMsg(
            `Stok ${product.nama} tersisa ${product.stok} ${product.satuan}.`
          );
          return prev;
        }
        return prev.map((i) =>
          i.productId === product.id
            ? {
                ...i,
                qty: i.qty + 1,
                subtotal: (i.qty + 1) * i.hargaJual,
              }
            : i
        );
      }

      return [
        ...prev,
        {
          productId: product.id,
          kode: product.kode,
          nama: product.nama,
          kategori: product.kategori,
          satuan: product.satuan,
          qty: 1,
          hargaModal: product.hargaModal,
          hargaJual: product.hargaJual,
          subtotal: product.hargaJual,
        },
      ];
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    setErrorMsg(null);
    const prod = products.find((p) => p.id === productId);
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return null;
          if (prod && nextQty > prod.stok) {
            setErrorMsg(`Stok maksimal ${prod.nama}: ${prod.stok} ${prod.satuan}.`);
            return item;
          }
          return {
            ...item,
            qty: nextQty,
            subtotal: nextQty * item.hargaJual,
          };
        })
        .filter((item): item is SaleItem => item !== null)
    );
  };

  const setExactCartQty = (productId: string, qtyVal: number) => {
    setErrorMsg(null);
    const prod = products.find((p) => p.id === productId);
    if (qtyVal <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    if (prod && qtyVal > prod.stok) {
      setErrorMsg(`Stok ${prod.nama} hanya tersisa ${prod.stok} ${prod.satuan}.`);
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId
          ? { ...i, qty: qtyVal, subtotal: qtyVal * i.hargaJual }
          : i
      )
    );
  };

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (cart.length === 0) {
      setErrorMsg('Tambahkan minimal 1 barang ke daftar belanja.');
      return;
    }
    if (uangBayar < totalHarga) {
      setErrorMsg('Uang bayar masih kurang dari total harga belanja.');
      return;
    }

    const saved = onCreateSale({
      nomorNota: nextNotaNumber,
      tanggal: new Date().toISOString(),
      namaPembeli: namaPembeli.trim() || 'Pelanggan Umum',
      kasir: activeUser.nama,
      items: cart,
      totalHarga,
      totalModal,
      totalKeuntungan: totalHarga - totalModal,
      uangBayar,
      kembalian,
    });

    setCart([]);
    setNamaPembeli('');
    setUangBayarInput('');
    setReceiptTrx(saved);
  };

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return sales.filter((s) => {
      if (historyFilter === 'today' && !isSameLocalDay(s.tanggal, nowClock)) {
        return false;
      }
      if (q) {
        return (
          s.nomorNota.toLowerCase().includes(q) ||
          s.namaPembeli.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [sales, historyFilter, historySearch, nowClock]);

  const historySummary = useMemo(() => {
    return {
      count: filteredHistory.length,
      omzet: filteredHistory.reduce((acc, s) => acc + s.totalHarga, 0),
      laba: filteredHistory.reduce((acc, s) => acc + s.totalKeuntungan, 0),
    };
  }, [filteredHistory]);

  return (
    <div className="space-y-5">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setSubTab('kasir')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              subTab === 'kasir'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Kasir (Transaksi Baru)</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('riwayat')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              subTab === 'riwayat'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Riwayat Penjualan ({sales.length})</span>
          </button>
        </div>

        <div className="text-xs text-slate-500 font-mono">
          Kasir aktif: <span className="font-semibold text-slate-800">{activeUser.nama}</span>
        </div>
      </div>

      {subTab === 'kasir' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Product Picker */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari barang (beras, semen, cat, kode)..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                />
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
                {(['Semua', 'Sembako', 'Bahan Bangunan'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
              {filteredCatalog.map((p) => {
                const inCart = cart.find((i) => i.productId === p.id);
                const outOfStock = p.stok <= 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => addToCart(p)}
                    className="w-full text-left px-4 py-3 flex items-center justify-between gap-4 hover:bg-amber-50/40 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {p.nama}
                        </span>
                        {inCart && (
                          <span className="text-xs font-semibold text-amber-800 font-mono">
                            ({inCart.qty} di keranjang)
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 flex items-center gap-1.5">
                        <span className="font-mono">{p.kode}</span>
                        <span aria-hidden="true">·</span>
                        <span>{p.kategori}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            outOfStock
                              ? 'text-red-700 font-semibold'
                              : p.stok <= p.minStok
                              ? 'text-amber-700 font-medium'
                              : ''
                          }
                        >
                          Stok: {formatNumber(p.stok)} {p.satuan}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0 flex items-center gap-3">
                      <div>
                        <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                          {formatRupiah(p.hargaJual)}
                        </div>
                        <div className="text-xs text-slate-400">per {p.satuan}</div>
                      </div>
                      <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                        <Plus className="w-4 h-4" />
                      </span>
                    </div>
                  </button>
                );
              })}

              {filteredCatalog.length === 0 && (
                <div className="p-8 text-center text-sm text-slate-500">
                  Barang tidak ditemukan.
                </div>
              )}
            </div>
          </div>

          {/* Right: Active Nota / Cart */}
          <form
            onSubmit={handleCheckout}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50/60">
              <div>
                <div className="text-xs text-slate-500">Nomor Nota</div>
                <div className="text-sm font-bold font-mono text-slate-900">
                  {nextNotaNumber}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500">Tanggal & Jam</div>
                <div className="text-xs font-mono font-medium text-slate-800">
                  {formatDateTime(nowClock.toISOString())}
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Pembeli (Opsional)
                </label>
                <input
                  type="text"
                  value={namaPembeli}
                  onChange={(e) => setNamaPembeli(e.target.value)}
                  placeholder="Boleh kosong (otomatis: Pelanggan Umum)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                />
              </div>

              {/* Cart Items */}
              <div className="border-t border-b border-slate-200 py-3">
                <div className="text-xs font-semibold text-slate-600 mb-2">
                  Daftar Belanja ({cart.length} item)
                </div>

                {cart.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    Klik barang di sebelah kiri untuk memasukkan ke daftar belanja.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                    {cart.map((item) => (
                      <div
                        key={item.productId}
                        className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {item.nama}
                          </div>
                          <div className="text-xs text-slate-500 font-mono tabular-nums">
                            {formatRupiah(item.hargaJual)} / {item.satuan}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, -1)}
                            className="w-7 h-7 rounded border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <input
                            type="number"
                            min="1"
                            value={item.qty}
                            onChange={(e) =>
                              setExactCartQty(item.productId, Number(e.target.value) || 0)
                            }
                            className="w-12 py-1 text-center text-xs font-mono font-semibold border border-slate-200 rounded"
                          />
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, 1)}
                            className="w-7 h-7 rounded border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="text-right min-w-[85px] shrink-0">
                          <div className="text-xs font-bold font-mono tabular-nums text-slate-900">
                            {formatRupiah(item.subtotal)}
                          </div>
                          <button
                            type="button"
                            onClick={() => setExactCartQty(item.productId, 0)}
                            className="text-xs text-red-600 hover:underline inline-flex items-center gap-0.5 mt-0.5 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Totals & Payment */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-700">Total Harga</span>
                  <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                    {formatRupiah(totalHarga)}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Uang Bayar (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={uangBayarInput}
                    onChange={(e) => setUangBayarInput(e.target.value)}
                    placeholder="Masukkan nominal bayar"
                    className="w-full px-3 py-2.5 text-base font-mono font-semibold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {totalHarga > 0 && (
                      <button
                        type="button"
                        onClick={() => setUangBayarInput(String(totalHarga))}
                        className="px-2.5 py-1 text-xs font-medium bg-amber-100 text-amber-900 hover:bg-amber-200 rounded-md cursor-pointer"
                      >
                        Uang Pas
                      </button>
                    )}
                    {[50000, 100000, 200000, 500000].map((nom) => (
                      <button
                        key={nom}
                        type="button"
                        onClick={() => setUangBayarInput(String(nom))}
                        className="px-2.5 py-1 text-xs font-mono font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-md cursor-pointer"
                      >
                        {formatRupiah(nom)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">Kembalian</span>
                  <span
                    className={`text-lg font-bold font-mono tabular-nums ${
                      uangBayarInput === ''
                        ? 'text-slate-400'
                        : kembalian >= 0
                        ? 'text-emerald-700'
                        : 'text-red-700'
                    }`}
                  >
                    {uangBayarInput === ''
                      ? 'Rp 0'
                      : kembalian >= 0
                      ? formatRupiah(kembalian)
                      : `Kurang ${formatRupiah(Math.abs(kembalian))}`}
                  </span>
                </div>
              </div>

              {errorMsg && (
                <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Simpan Transaksi & Cetak Nota</span>
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* Sales History View */
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Cari nomor nota atau nama pembeli..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
                <button
                  type="button"
                  onClick={() => setHistoryFilter('today')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    historyFilter === 'today'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryFilter('all')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    historyFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semua Riwayat
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="text-xs text-slate-600 font-mono tabular-nums flex items-center gap-3">
                <span>{historySummary.count} transaksi</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-slate-900">
                  Omzet: {formatRupiah(historySummary.omzet)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-emerald-700">
                  Laba: {formatRupiah(historySummary.laba)}
                </span>
              </div>

              {sales.length > 0 &&
                (confirmClearSales ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClearSales();
                        setConfirmClearSales(false);
                        setConfirmDeleteSaleId(null);
                      }}
                      className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
                    >
                      Ya, Kosongkan
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearSales(false)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearSales(true)}
                    className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Kosongkan Riwayat</span>
                  </button>
                ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {filteredHistory.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-slate-500">
                  Belum ada riwayat transaksi penjualan pada pilihan ini.
                </p>
                <button
                  type="button"
                  onClick={() => setSubTab('kasir')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Buat Transaksi Baru</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Nomor Nota</th>
                      <th className="py-3 px-4">Tanggal & Jam</th>
                      <th className="py-3 px-4">Pembeli</th>
                      <th className="py-3 px-4">Item</th>
                      <th className="py-3 px-3 text-right">Total Harga</th>
                      <th className="py-3 px-3 text-right">Bayar</th>
                      <th className="py-3 px-3 text-right">Kembalian</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredHistory.map((trx) => (
                      <tr key={trx.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {trx.nomorNota}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                          {formatDateTime(trx.tanggal)}
                        </td>
                        <td className="py-3 px-4 text-slate-800">{trx.namaPembeli}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {trx.items.map((i) => `${i.nama} (${i.qty})`).join(', ')}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                          {formatRupiah(trx.totalHarga)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          {formatRupiah(trx.uangBayar)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                          {formatRupiah(trx.kembalian)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setReceiptTrx(trx)}
                              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Lihat Nota</span>
                            </button>

                            {confirmDeleteSaleId === trx.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteSale(trx.id);
                                    setConfirmDeleteSaleId(null);
                                  }}
                                  className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
                                >
                                  Hapus?
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSaleId(null)}
                                  className="px-2 py-1.5 text-xs text-slate-600 bg-slate-100 rounded-lg cursor-pointer"
                                >
                                  Batal
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSaleId(trx.id)}
                                title="Hapus Riwayat Nota"
                                className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Receipt / Nota Modal */}
      {receiptTrx && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
            <div className="no-print px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">
                Nota Penjualan
              </span>
              <button
                type="button"
                onClick={() => setReceiptTrx(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 font-mono text-xs text-slate-800 space-y-4">
              <div className="text-center border-b border-dashed border-slate-300 pb-3">
                <RZLogo size="sm" className="mx-auto mb-2" />
                <div className="text-sm font-bold text-slate-900 uppercase">
                  {settings.namaToko}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">{settings.alamat}</div>
                <div className="text-[11px] text-slate-500">Telp: {settings.telepon}</div>
              </div>

              <div className="space-y-1 border-b border-dashed border-slate-300 pb-3">
                <div className="flex justify-between">
                  <span>No. Nota:</span>
                  <span className="font-semibold">{receiptTrx.nomorNota}</span>
                </div>
                <div className="flex justify-between">
                  <span>Waktu:</span>
                  <span>{formatDateTime(receiptTrx.tanggal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pembeli:</span>
                  <span>{receiptTrx.namaPembeli}</span>
                </div>
                <div className="flex justify-between">
                  <span>Kasir:</span>
                  <span>{receiptTrx.kasir}</span>
                </div>
              </div>

              <div className="space-y-2 border-b border-dashed border-slate-300 pb-3">
                {receiptTrx.items.map((item, idx) => (
                  <div key={`${item.productId}-${idx}`}>
                    <div className="font-semibold text-slate-900">{item.nama}</div>
                    <div className="flex justify-between text-slate-600 tabular-nums">
                      <span>
                        {item.qty} {item.satuan} x {formatRupiah(item.hargaJual)}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatRupiah(item.subtotal)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 tabular-nums">
                <div className="flex justify-between text-sm font-bold text-slate-900">
                  <span>TOTAL</span>
                  <span>{formatRupiah(receiptTrx.totalHarga)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Bayar</span>
                  <span>{formatRupiah(receiptTrx.uangBayar)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Kembalian</span>
                  <span>{formatRupiah(receiptTrx.kembalian)}</span>
                </div>
              </div>

              <div className="text-center text-[11px] text-slate-500 pt-2 border-t border-dashed border-slate-300">
                {settings.catatanStruk}
              </div>
            </div>

            <div className="no-print px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-2 bg-slate-50">
              <button
                type="button"
                onClick={() => setReceiptTrx(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak Nota</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
