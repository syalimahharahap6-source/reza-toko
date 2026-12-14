import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Flame,
  HelpCircle,
  Lightbulb,
  Package,
  PlusCircle,
  Receipt,
  ShoppingCart,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { MenuKey, Product, SaleTransaction } from '../types/store';
import {
  formatNumber,
  formatRupiah,
  isSameLocalDay,
  isWithinLastDays,
} from '../utils/format';
import {
  computeProductSalesMap,
  generateProductAdvice,
} from '../utils/recommendations';

interface DashboardViewProps {
  products: Product[];
  sales: SaleTransaction[];
  onNavigate: (menu: MenuKey) => void;
  onQuickRestock: (productId: string) => void;
  onOpenGuide: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  products,
  sales,
  onNavigate,
  onQuickRestock,
  onOpenGuide,
}) => {
  const [bestSellerPeriod, setBestSellerPeriod] = useState<'today' | 'week'>('today');

  const now = new Date();

  const todayStats = useMemo(() => {
    const todaySales = sales.filter((s) => isSameLocalDay(s.tanggal, now));
    const revenue = todaySales.reduce((acc, s) => acc + s.totalHarga, 0);
    const profit = todaySales.reduce((acc, s) => acc + s.totalKeuntungan, 0);
    return {
      count: todaySales.length,
      revenue,
      profit,
    };
  }, [sales]);

  const inventoryStats = useMemo(() => {
    const totalTypes = products.length;
    const sembakoCount = products.filter((p) => p.kategori === 'Sembako').length;
    const bangunanCount = products.filter((p) => p.kategori === 'Bahan Bangunan').length;
    return { totalTypes, sembakoCount, bangunanCount };
  }, [products]);

  const lowStockProducts = useMemo(() => {
    return products
      .filter((p) => p.stok <= p.minStok)
      .sort((a, b) => {
        const ratioA = a.minStok > 0 ? a.stok / a.minStok : 1;
        const ratioB = b.minStok > 0 ? b.stok / b.minStok : 1;
        if (a.isFastMoving !== b.isFastMoving) return a.isFastMoving ? -1 : 1;
        return ratioA - ratioB;
      });
  }, [products]);

  const salesMap = useMemo(() => computeProductSalesMap(sales), [sales]);

  const bestSellers = useMemo(() => {
    const qtyByProduct: Record<
      string,
      {
        productId: string;
        nama: string;
        kode: string;
        kategori: string;
        satuan: string;
        qty: number;
        omzet: number;
      }
    > = {};

    for (const trx of sales) {
      const match =
        bestSellerPeriod === 'today'
          ? isSameLocalDay(trx.tanggal, now)
          : isWithinLastDays(trx.tanggal, 7, now);
      if (!match) continue;

      for (const item of trx.items) {
        if (!qtyByProduct[item.productId]) {
          qtyByProduct[item.productId] = {
            productId: item.productId,
            nama: item.nama,
            kode: item.kode,
            kategori: item.kategori,
            satuan: item.satuan,
            qty: 0,
            omzet: 0,
          };
        }
        qtyByProduct[item.productId].qty += item.qty;
        qtyByProduct[item.productId].omzet += item.subtotal;
      }
    }

    return Object.values(qtyByProduct)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);
  }, [sales, bestSellerPeriod]);

  const quickRestockAdvices = useMemo(() => {
    return products
      .map((p) => ({
        product: p,
        advice: generateProductAdvice(p, salesMap[p.id]),
      }))
      .filter(
        (entry) =>
          entry.advice.type === 'tambah_stok' ||
          entry.product.stok <= entry.product.minStok
      )
      .slice(0, 5);
  }, [products, salesMap]);

  return (
    <div className="space-y-6">
      {/* Quick Action Bar — Clear Entry Points so Users Never Feel Lost */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Mulai Aktivitas Toko
            </h2>
            <p className="text-xs text-slate-500">
              Pilih pekerjaan yang ingin Anda lakukan sekarang
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenGuide}
            className="text-xs font-semibold text-amber-800 hover:text-amber-950 inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Lihat Panduan Semua Menu</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('kasir')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-slate-900 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900">
                  Layani Pembeli (Kasir)
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Hitung belanjaan, kembalian & cetak nota
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('barang')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-amber-600 hover:bg-amber-50/35 transition-colors flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
                <Boxes className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900">
                  Cek Stok & Harga Barang
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Lihat untung per item & saran cepat laku
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('supplier')}
            className="text-left p-4 rounded-xl border border-slate-200 hover:border-amber-600 hover:bg-amber-50/35 transition-colors flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
                <Truck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900">
                  Catat Kulakan Supplier
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tambah stok masuk dari pemasok toko
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        </div>
      </section>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Total Jenis Barang</span>
            <Package className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {formatNumber(inventoryStats.totalTypes)} Jenis
          </div>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {inventoryStats.sembakoCount} Sembako · {inventoryStats.bangunanCount} Bahan
            Bangunan
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Transaksi Hari Ini</span>
            <Receipt className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {formatNumber(todayStats.count)} Nota
          </div>
          <p className="mt-1.5 text-xs text-slate-500">Tercatat di kasir hari ini</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Pendapatan Hari Ini</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {formatRupiah(todayStats.revenue)}
          </div>
          <p className="mt-1.5 text-xs text-emerald-700 font-medium font-mono tabular-nums">
            Laba bersih: {formatRupiah(todayStats.profit)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Stok Perlu Perhatian</span>
            <AlertTriangle
              className={`w-4 h-4 ${
                lowStockProducts.length > 0 ? 'text-amber-600' : 'text-slate-400'
              }`}
            />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {formatNumber(lowStockProducts.length)} Barang
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {lowStockProducts.length > 0
              ? 'Di bawah batas minimum stok'
              : 'Semua stok dalam batas aman'}
          </p>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Low Stock Alert Table */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <h2 className="text-base font-semibold text-slate-900 truncate">
                Notifikasi Stok Hampir Habis
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('barang')}
              className="text-xs font-medium text-amber-700 hover:text-amber-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-700">
                Semua stok barang masih aman.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Barang dengan stok di bawah batas minimum akan muncul otomatis di sini.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowStockProducts.map((item) => {
                const isCritical = item.stok <= Math.ceil(item.minStok / 2);
                return (
                  <div
                    key={item.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {item.nama}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono">{item.kode}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.kategori}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            isCritical
                              ? 'text-red-700 font-semibold'
                              : 'text-amber-700 font-semibold'
                          }
                        >
                          {isCritical ? 'Stok Kritis' : 'Hampir Habis'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <div
                          className={`text-sm font-bold font-mono tabular-nums ${
                            isCritical ? 'text-red-700' : 'text-amber-700'
                          }`}
                        >
                          {item.stok} {item.satuan}
                        </div>
                        <div className="text-xs text-slate-400 tabular-nums">
                          Min. {item.minStok} {item.satuan}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onQuickRestock(item.id)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-amber-100 hover:text-amber-900 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Tambah Stok</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Best Sellers */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Flame className="w-4 h-4 text-amber-600 shrink-0" />
              <h2 className="text-base font-semibold text-slate-900 truncate">
                Barang Terlaris
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setBestSellerPeriod('today')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  bestSellerPeriod === 'today'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={() => setBestSellerPeriod('week')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  bestSellerPeriod === 'week'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Minggu Ini
              </button>
            </div>
          </div>

          {bestSellers.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-700">
                Belum ada transaksi pada periode ini.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('kasir')}
                className="mt-3 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Buka Transaksi Kasir
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {bestSellers.map((row, idx) => (
                <div
                  key={row.productId}
                  className="px-5 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 text-xs font-mono font-semibold text-slate-400 tabular-nums shrink-0">
                      0{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {row.nama}
                      </div>
                      <div className="text-xs text-slate-500">
                        {row.kategori} · {formatRupiah(row.omzet)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                      {row.qty} {row.satuan}
                    </div>
                    <div className="text-xs text-slate-400">terjual</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Quick Suggestions Section */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" />
            <h2 className="text-base font-semibold text-slate-900">
              Saran Cepat Penambahan Stok
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Rekomendasi sistem — pemilik toko tetap menentukan jumlah stok akhir
          </span>
        </div>

        {quickRestockAdvices.length === 0 ? (
          <div className="p-6 text-sm text-slate-600">
            Stok barang cepat laku masih mencukupi untuk kebutuhan harian saat ini.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {quickRestockAdvices.map(({ product, advice }) => (
              <div
                key={product.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">
                    {product.nama}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({product.kategori})
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{advice.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onQuickRestock(product.id)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Catat Kulakan
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
