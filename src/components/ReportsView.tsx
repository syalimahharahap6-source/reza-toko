import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarRange,
  Download,
  Lightbulb,
  Sparkles,
  Tag,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Product, SaleTransaction } from '../types/store';
import {
  downloadCsv,
  formatNumber,
  formatPercent,
  formatRupiah,
  isSameLocalDay,
  isWithinLastDays,
} from '../utils/format';
import {
  computeProductSalesMap,
  getSeasonalRecommendations,
  getSuggestedOptimalPrice,
} from '../utils/recommendations';

interface ReportsViewProps {
  products: Product[];
  sales: SaleTransaction[];
  onUpdatePrice: (productId: string, newHargaJual: number) => void;
  onQuickRestock: (productId: string) => void;
}

type PeriodType = 'harian' | 'mingguan' | 'bulanan';

export const ReportsView: React.FC<ReportsViewProps> = ({
  products,
  sales,
  onUpdatePrice,
  onQuickRestock,
}) => {
  const [sectionTab, setSectionTab] = useState<'laporan' | 'strategi'>('laporan');
  const [period, setPeriod] = useState<PeriodType>('mingguan');
  const [appliedPriceId, setAppliedPriceId] = useState<string | null>(null);

  const now = new Date();

  const periodSales = useMemo(() => {
    return sales.filter((trx) => {
      if (period === 'harian') return isSameLocalDay(trx.tanggal, now);
      if (period === 'mingguan') return isWithinLastDays(trx.tanggal, 7, now);
      return isWithinLastDays(trx.tanggal, 30, now);
    });
  }, [sales, period]);

  const financialSummary = useMemo(() => {
    const totalPendapatan = periodSales.reduce((acc, s) => acc + s.totalHarga, 0);
    const totalModal = periodSales.reduce((acc, s) => acc + s.totalModal, 0);
    const keuntunganBersih = totalPendapatan - totalModal;
    const marginPct = totalModal > 0 ? (keuntunganBersih / totalModal) * 100 : 0;
    return {
      jumlahTransaksi: periodSales.length,
      totalPendapatan,
      totalModal,
      keuntunganBersih,
      marginPct,
    };
  }, [periodSales]);

  const profitPerProduct = useMemo(() => {
    const map: Record<
      string,
      {
        productId: string;
        kode: string;
        nama: string;
        kategori: string;
        satuan: string;
        qty: number;
        modal: number;
        pendapatan: number;
        keuntungan: number;
      }
    > = {};

    for (const p of products) {
      map[p.id] = {
        productId: p.id,
        kode: p.kode,
        nama: p.nama,
        kategori: p.kategori,
        satuan: p.satuan,
        qty: 0,
        modal: 0,
        pendapatan: 0,
        keuntungan: 0,
      };
    }

    for (const trx of periodSales) {
      for (const item of trx.items) {
        if (!map[item.productId]) {
          map[item.productId] = {
            productId: item.productId,
            kode: item.kode,
            nama: item.nama,
            kategori: item.kategori,
            satuan: item.satuan,
            qty: 0,
            modal: 0,
            pendapatan: 0,
            keuntungan: 0,
          };
        }
        const entry = map[item.productId];
        entry.qty += item.qty;
        entry.modal += item.hargaModal * item.qty;
        entry.pendapatan += item.subtotal;
        entry.keuntungan += (item.hargaJual - item.hargaModal) * item.qty;
      }
    }

    return Object.values(map).sort((a, b) => b.keuntungan - a.keuntungan);
  }, [products, periodSales]);

  const stockSummary = useMemo(() => {
    const lowStock = products
      .filter((p) => p.stok <= p.minStok)
      .sort((a, b) => a.stok - b.stok);
    const totalAssetModal = products.reduce((acc, p) => acc + p.stok * p.hargaModal, 0);
    return { lowStock, totalAssetModal };
  }, [products]);

  const salesMap30d = useMemo(() => computeProductSalesMap(sales), [sales]);

  const optimalPriceList = useMemo(() => {
    return products
      .map((p) => {
        const optimal = getSuggestedOptimalPrice(p);
        const diff = p.hargaJual - optimal;
        const currentMarginPct =
          p.hargaModal > 0 ? ((p.hargaJual - p.hargaModal) / p.hargaModal) * 100 : 0;
        const newMarginPct =
          p.hargaModal > 0 ? ((optimal - p.hargaModal) / p.hargaModal) * 100 : 0;
        const vsPasaran = p.hargaJual - p.hargaPasaran;
        return {
          product: p,
          optimal,
          diff,
          currentMarginPct,
          newMarginPct,
          vsPasaran,
        };
      })
      .filter((item) => Math.abs(item.diff) >= 500 || item.vsPasaran > 0)
      .sort((a, b) => b.vsPasaran - a.vsPasaran);
  }, [products]);

  const slowMovingProducts = useMemo(() => {
    return products
      .map((p) => ({
        product: p,
        qtyMonth: salesMap30d[p.id]?.qtyMonth ?? 0,
      }))
      .filter((entry) => entry.qtyMonth <= 2)
      .sort((a, b) => a.qtyMonth - b.qtyMonth);
  }, [products, salesMap30d]);

  const seasonalTips = useMemo(() => getSeasonalRecommendations(now.getMonth()), []);

  const handleExportCsv = () => {
    const headers = [
      'Kode Barang',
      'Nama Barang',
      'Kategori',
      'Qty Terjual',
      'Satuan',
      'Total Modal (Rp)',
      'Total Pendapatan (Rp)',
      'Keuntungan Bersih (Rp)',
    ];
    const rows = profitPerProduct.map((r) => [
      r.kode,
      r.nama,
      r.kategori,
      r.qty,
      r.satuan,
      r.modal,
      r.pendapatan,
      r.keuntungan,
    ]);
    downloadCsv(`laporan-keuntungan-${period}.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Top Sub-Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setSectionTab('laporan')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              sectionTab === 'laporan'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Laporan Keuangan & Stok
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('strategi')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              sectionTab === 'strategi'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Saran Strategi Penjualan
          </button>
        </div>

        {sectionTab === 'laporan' && (
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['harian', 'mingguan', 'bulanan'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                    period === p
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh CSV</span>
            </button>
          </div>
        )}
      </div>

      {sectionTab === 'laporan' ? (
        <div className="space-y-6">
          {/* Financial Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">
                Total Modal Terjual ({period})
              </div>
              <div className="mt-2 text-xl font-bold font-mono tabular-nums text-slate-900">
                {formatRupiah(financialSummary.totalModal)}
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                Dari {financialSummary.jumlahTransaksi} transaksi
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">
                Total Pendapatan ({period})
              </div>
              <div className="mt-2 text-xl font-bold font-mono tabular-nums text-slate-900">
                {formatRupiah(financialSummary.totalPendapatan)}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Omzet kotor penjualan
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Keuntungan Bersih</span>
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-xl font-bold font-mono tabular-nums text-emerald-700">
                {formatRupiah(financialSummary.keuntunganBersih)}
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                Rata-rata margin {formatPercent(financialSummary.marginPct)}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">
                Nilai Modal Stok Gudang
              </div>
              <div className="mt-2 text-xl font-bold font-mono tabular-nums text-slate-900">
                {formatRupiah(stockSummary.totalAssetModal)}
              </div>
              <div className="mt-1 text-xs text-amber-700 font-medium tabular-nums">
                {stockSummary.lowStock.length} barang stok menipis
              </div>
            </div>
          </div>

          {/* Profit Per Product Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Laporan Keuntungan per Barang ({period})
                </h2>
                <p className="text-xs text-slate-500">
                  Diurutkan dari penyumbang keuntungan terbesar hingga barang yang belum terjual
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Barang</th>
                    <th className="py-3 px-3 text-right">Qty Terjual</th>
                    <th className="py-3 px-3 text-right">Total Modal</th>
                    <th className="py-3 px-3 text-right">Total Pendapatan</th>
                    <th className="py-3 px-3 text-right">Keuntungan Bersih</th>
                    <th className="py-3 px-4 text-right">Kontribusi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {profitPerProduct.map((row) => {
                    const sharePct =
                      financialSummary.keuntunganBersih > 0
                        ? (row.keuntungan / financialSummary.keuntunganBersih) * 100
                        : 0;
                    return (
                      <tr key={row.productId} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{row.nama}</div>
                          <div className="text-xs text-slate-500">
                            <span className="font-mono">{row.kode}</span> · {row.kategori}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                          {formatNumber(row.qty)} {row.satuan}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          {formatRupiah(row.modal)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                          {formatRupiah(row.pendapatan)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                          <span
                            className={
                              row.keuntungan > 0 ? 'text-emerald-700' : 'text-slate-400'
                            }
                          >
                            {formatRupiah(row.keuntungan)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                          {row.qty > 0 ? formatPercent(sharePct) : 'Belum terjual'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Low Stock Report */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  Laporan Stok Barang Menipis
                </h2>
              </div>
              <span className="text-xs text-slate-500">
                Prioritas pembelian ulang ke supplier
              </span>
            </div>

            {stockSummary.lowStock.length === 0 ? (
              <div className="p-6 text-sm text-slate-600">
                Semua stok barang berada di atas batas minimum.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Barang</th>
                      <th className="py-3 px-3 text-right">Sisa Stok</th>
                      <th className="py-3 px-3 text-right">Batas Min.</th>
                      <th className="py-3 px-3 text-right">Estimasi Modal Restock (10x)</th>
                      <th className="py-3 px-4 text-right">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {stockSummary.lowStock.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{p.nama}</div>
                          <div className="text-xs text-slate-500">
                            <span className="font-mono">{p.kode}</span> · {p.kategori}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-red-700 tabular-nums whitespace-nowrap">
                          {p.stok} {p.satuan}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-500 tabular-nums whitespace-nowrap">
                          {p.minStok} {p.satuan}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                          {formatRupiah(p.hargaModal * 10)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onQuickRestock(p.id)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                          >
                            Catat Pengambilan
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Marketing Strategy Recommendations */
        <div className="space-y-6">
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl px-5 py-3.5 flex items-start gap-3">
            <Lightbulb className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-950 leading-relaxed">
              <span className="font-semibold">Catatan Keputusan Pemilik:</span>{' '}
              Seluruh rekomendasi harga jual, promosi barang lambat, dan stok musiman di bawah ini
              dihitung otomatis dari data penjualan serta acuan harga pasaran. Pemilik toko tetap
              memegang keputusan akhir atas harga jual dan jumlah pembelian stok.
            </p>
          </div>

          {/* 1. Rekomendasi Harga Jual Terbaik */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
              <Tag className="w-4 h-4 text-amber-600" />
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Rekomendasi Harga Jual Terbaik (Cepat Laku & Tetap Untung)
                </h2>
                <p className="text-xs text-slate-500">
                  Menjaga harga tetap bersaing dibanding toko lain tanpa menggerus modal
                </p>
              </div>
            </div>

            {optimalPriceList.length === 0 ? (
              <div className="p-6 text-sm text-slate-600">
                Harga jual seluruh barang saat ini sudah selaras dengan harga pasaran.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Barang</th>
                      <th className="py-3 px-3 text-right">Modal</th>
                      <th className="py-3 px-3 text-right">Harga Sekarang</th>
                      <th className="py-3 px-3 text-right">Harga Pasaran</th>
                      <th className="py-3 px-3 text-right">Saran Harga</th>
                      <th className="py-3 px-4">Alasan</th>
                      <th className="py-3 px-4 text-right">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {optimalPriceList.map(
                      ({
                        product,
                        optimal,
                        currentMarginPct,
                        newMarginPct,
                        vsPasaran,
                      }) => (
                        <tr key={product.id} className="hover:bg-slate-50/60">
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900">{product.nama}</div>
                            <div className="text-xs text-slate-500">{product.kategori}</div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                            {formatRupiah(product.hargaModal)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                            <div>{formatRupiah(product.hargaJual)}</div>
                            <div className="text-xs text-slate-400">
                              Margin {formatPercent(currentMarginPct)}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                            {formatRupiah(product.hargaPasaran)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                            <div className="font-bold text-amber-800">
                              {formatRupiah(optimal)}
                            </div>
                            <div className="text-xs text-emerald-700">
                              Margin {formatPercent(newMarginPct)}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">
                            {vsPasaran > 0
                              ? `Harga saat ini lebih mahal ${formatRupiah(
                                  vsPasaran
                                )} dari pasaran. Turunkan sedikit agar pelanggan tidak pindah.`
                              : 'Sesuaikan tipis mendekati harga pasar agar margin optimal.'}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {appliedPriceId === product.id ? (
                              <span className="text-xs font-semibold text-emerald-700">
                                Diperbarui
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdatePrice(product.id, optimal);
                                  setAppliedPriceId(product.id);
                                }}
                                className="px-3 py-1.5 text-xs font-semibold text-slate-900 bg-amber-100 hover:bg-amber-200 rounded-lg transition-colors cursor-pointer"
                              >
                                Terapkan Harga
                              </button>
                            )}
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 2. Barang yang Kurang Laku */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-slate-600" />
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Barang Kurang Laku & Saran Promosi
                </h2>
                <p className="text-xs text-slate-500">
                  Barang dengan penjualan terendah dalam 30 hari terakhir
                </p>
              </div>
            </div>

            {slowMovingProducts.length === 0 ? (
              <div className="p-6 text-sm text-slate-600">
                Semua barang memiliki perputaran penjualan yang baik bulan ini.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {slowMovingProducts.map(({ product, qtyMonth }) => (
                  <div
                    key={product.id}
                    className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-900">
                        {product.nama}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 font-mono">
                        Terjual {qtyMonth} {product.satuan} (30 hari) · Stok sisa{' '}
                        {product.stok} {product.satuan} · Margin{' '}
                        {formatRupiah(product.hargaJual - product.hargaModal)}
                      </div>
                    </div>
                    <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 md:max-w-md">
                      {product.bundleSuggestion
                        ? `Saran: ${product.bundleSuggestion} dan letakkan di rak depan dekat kasir.`
                        : 'Saran: Berikan diskon promo akhir pekan (5–10%) atau pindahkan ke etalase depan agar lebih terlihat pembeli.'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. Barang Musiman */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
              <CalendarRange className="w-4 h-4 text-amber-600" />
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Kalender Stok Musiman (Sembako & Bahan Bangunan)
                </h2>
                <p className="text-xs text-slate-500">
                  Waktu terbaik menambah stok sebelum permintaan naik
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
              {seasonalTips.map((tip) => (
                <div
                  key={tip.periode}
                  className={`p-5 space-y-2.5 ${
                    tip.isCurrentHighlight ? 'bg-amber-50/35' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-amber-800">{tip.fokusKategori}</span>
                    {tip.isCurrentHighlight && (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <Sparkles className="w-3 h-3" />
                        Periode Aktif Saat Ini
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono text-slate-500">{tip.periode}</div>
                  <h3 className="text-sm font-semibold text-slate-900">{tip.judul}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {tip.rekomendasi}
                  </p>
                  <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">Fokus barang: </span>
                    {tip.contohBarang.join(' · ')}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
