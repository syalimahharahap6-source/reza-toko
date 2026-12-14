import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Lightbulb,
  PackagePlus,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  AdviceType,
  Product,
  ProductCategory,
  SaleTransaction,
} from '../types/store';
import { formatNumber, formatPercent, formatRupiah } from '../utils/format';
import {
  computeProductSalesMap,
  generateProductAdvice,
} from '../utils/recommendations';

interface ProductsViewProps {
  products: Product[];
  sales: SaleTransaction[];
  onSaveProduct: (product: Omit<Product, 'id' | 'updatedAt'> & { id?: string }) => void;
  onDeleteProduct: (productId: string) => void;
  onUpdatePrice: (productId: string, newHargaJual: number) => void;
  onQuickRestock: (productId: string) => void;
}

interface ProductFormState {
  id?: string;
  kode: string;
  nama: string;
  kategori: ProductCategory;
  satuan: string;
  stok: string;
  minStok: string;
  hargaModal: string;
  hargaJual: string;
  hargaPasaran: string;
  bundleSuggestion: string;
  isFastMoving: boolean;
}

const EMPTY_FORM: ProductFormState = {
  kode: '',
  nama: '',
  kategori: 'Sembako',
  satuan: 'kg',
  stok: '10',
  minStok: '5',
  hargaModal: '',
  hargaJual: '',
  hargaPasaran: '',
  bundleSuggestion: '',
  isFastMoving: false,
};

function AdviceIcon({ type }: { type: AdviceType }) {
  switch (type) {
    case 'pertahankan':
      return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />;
    case 'turunkan_margin':
      return <TrendingDown className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />;
    case 'tambah_stok':
      return <TrendingUp className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />;
    default:
      return <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />;
  }
}

export const ProductsView: React.FC<ProductsViewProps> = ({
  products,
  sales,
  onSaveProduct,
  onDeleteProduct,
  onUpdatePrice,
  onQuickRestock,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | ProductCategory>('Semua');
  const [stockFilter, setStockFilter] = useState<'semua' | 'menipis'>('semua');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const salesMap = useMemo(() => computeProductSalesMap(sales), [sales]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'Semua' && p.kategori !== categoryFilter) return false;
      if (stockFilter === 'menipis' && p.stok > p.minStok) return false;
      if (q) {
        return (
          p.nama.toLowerCase().includes(q) ||
          p.kode.toLowerCase().includes(q) ||
          p.kategori.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, search, categoryFilter, stockFilter]);

  const openAddModal = () => {
    const nextNum = products.length + 1;
    setForm({
      ...EMPTY_FORM,
      kode: `BRG-${String(nextNum).padStart(3, '0')}`,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setForm({
      id: p.id,
      kode: p.kode,
      nama: p.nama,
      kategori: p.kategori,
      satuan: p.satuan,
      stok: String(p.stok),
      minStok: String(p.minStok),
      hargaModal: String(p.hargaModal),
      hargaJual: String(p.hargaJual),
      hargaPasaran: String(p.hargaPasaran),
      bundleSuggestion: p.bundleSuggestion ?? '',
      isFastMoving: Boolean(p.isFastMoving),
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const previewModal = Number(form.hargaModal) || 0;
  const previewJual = Number(form.hargaJual) || 0;
  const previewPasaran = Number(form.hargaPasaran) || 0;
  const previewProfit = previewJual - previewModal;
  const previewMarginPct = previewModal > 0 ? (previewProfit / previewModal) * 100 : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.kode.trim() || !form.nama.trim()) {
      setFormError('Kode barang dan nama barang wajib diisi.');
      return;
    }

    const stok = Number(form.stok);
    const minStok = Number(form.minStok);
    const hargaModal = Number(form.hargaModal);
    const hargaJual = Number(form.hargaJual);
    const hargaPasaran = Number(form.hargaPasaran) || hargaJual;

    if (
      Number.isNaN(stok) ||
      stok < 0 ||
      Number.isNaN(hargaModal) ||
      hargaModal < 0 ||
      Number.isNaN(hargaJual) ||
      hargaJual <= 0
    ) {
      setFormError('Pastikan stok, harga modal, dan harga jual bernilai angka yang valid.');
      return;
    }

    onSaveProduct({
      id: form.id,
      kode: form.kode.trim().toUpperCase(),
      nama: form.nama.trim(),
      kategori: form.kategori,
      satuan: form.satuan.trim() || 'pcs',
      stok,
      minStok: Number.isNaN(minStok) ? 5 : Math.max(0, minStok),
      hargaModal,
      hargaJual,
      hargaPasaran,
      bundleSuggestion: form.bundleSuggestion.trim() || undefined,
      isFastMoving: form.isFastMoving,
    });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode atau nama barang..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['Semua', 'Sembako', 'Bahan Bangunan'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setStockFilter('semua')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                stockFilter === 'semua'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Stok
            </button>
            <button
              type="button"
              onClick={() => setStockFilter('menipis')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                stockFilter === 'menipis'
                  ? 'bg-white text-amber-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Stok Menipis
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Barang</span>
        </button>
      </div>

      {/* Product Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-xs font-medium text-slate-500">
            Menampilkan <span className="font-semibold text-slate-900 tabular-nums">{filteredProducts.length}</span> dari{' '}
            <span className="tabular-nums">{products.length}</span> jenis barang
          </div>
          <div className="text-xs text-slate-500">
            Keuntungan otomatis dihitung dari Harga Jual − Harga Modal (saran sistem bersifat rekomendasi)
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              Tidak ada barang yang sesuai dengan pencarian atau filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('Semua');
                setStockFilter('semua');
              }}
              className="mt-3 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Barang</th>
                  <th className="py-3 px-3 text-right">Stok</th>
                  <th className="py-3 px-3 text-right">Harga Modal</th>
                  <th className="py-3 px-3 text-right">Harga Jual</th>
                  <th className="py-3 px-3 text-right">Pasaran</th>
                  <th className="py-3 px-3 text-right">Keuntungan</th>
                  <th className="py-3 px-4 min-w-[260px]">Saran Cepat Laku</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredProducts.map((p) => {
                  const profit = p.hargaJual - p.hargaModal;
                  const marginPct = p.hargaModal > 0 ? (profit / p.hargaModal) * 100 : 0;
                  const isLow = p.stok <= p.minStok;
                  const advice = generateProductAdvice(p, salesMap[p.id]);

                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50/60 transition-colors align-top"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{p.nama}</div>
                        <div className="mt-0.5 text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono">{p.kode}</span>
                          <span aria-hidden="true">·</span>
                          <span>{p.kategori}</span>
                          <span aria-hidden="true">·</span>
                          <span>Satuan {p.satuan}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <div
                          className={`font-mono font-semibold tabular-nums ${
                            p.stok === 0
                              ? 'text-red-700'
                              : isLow
                              ? 'text-amber-700'
                              : 'text-slate-900'
                          }`}
                        >
                          {formatNumber(p.stok)} {p.satuan}
                        </div>
                        <div className="text-xs text-slate-400 tabular-nums">
                          {isLow ? 'Menipis' : 'Aman'} (min {p.minStok})
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {formatRupiah(p.hargaModal)}
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                        {formatRupiah(p.hargaJual)}
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        <div>{formatRupiah(p.hargaPasaran)}</div>
                        <div className="text-xs">
                          {p.hargaJual > p.hargaPasaran ? (
                            <span className="text-amber-700">
                              +{formatRupiah(p.hargaJual - p.hargaPasaran)}
                            </span>
                          ) : p.hargaJual < p.hargaPasaran ? (
                            <span className="text-emerald-700">
                              -{formatRupiah(p.hargaPasaran - p.hargaJual)}
                            </span>
                          ) : (
                            <span>Sama</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <div
                          className={`font-semibold ${
                            profit > 0 ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {formatRupiah(profit)}
                        </div>
                        <div className="text-xs text-slate-500">
                          {formatPercent(marginPct)}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-start gap-2">
                          <AdviceIcon type={advice.type} />
                          <div className="text-xs text-slate-600 leading-relaxed">
                            <span className="font-semibold text-slate-800">
                              {advice.label}:
                            </span>{' '}
                            {advice.message}
                            {advice.suggestedPrice && advice.suggestedPrice < p.hargaJual && (
                              <button
                                type="button"
                                onClick={() => onUpdatePrice(p.id, advice.suggestedPrice!)}
                                className="mt-1 block text-xs font-semibold text-amber-700 hover:text-amber-900 underline cursor-pointer"
                              >
                                Terapkan saran harga {formatRupiah(advice.suggestedPrice)}
                              </button>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {confirmDeleteId === p.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProduct(p.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onQuickRestock(p.id)}
                              title="Catat Restock Barang"
                              className="p-2 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <PackagePlus className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              title="Edit Barang"
                              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(p.id)}
                              title="Hapus Barang"
                              className="p-2 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {form.id ? 'Edit Data Barang' : 'Tambah Data Barang Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kode Barang
                  </label>
                  <input
                    type="text"
                    value={form.kode}
                    onChange={(e) => setForm({ ...form, kode: e.target.value })}
                    placeholder="Contoh: SMB-006"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Barang
                  </label>
                  <input
                    type="text"
                    value={form.nama}
                    onChange={(e) => setForm({ ...form, nama: e.target.value })}
                    placeholder="Contoh: Beras Ramos 5kg / Semen 50kg"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    value={form.kategori}
                    onChange={(e) =>
                      setForm({ ...form, kategori: e.target.value as ProductCategory })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  >
                    <option value="Sembako">Sembako</option>
                    <option value="Bahan Bangunan">Bahan Bangunan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Satuan
                  </label>
                  <input
                    type="text"
                    value={form.satuan}
                    onChange={(e) => setForm({ ...form, satuan: e.target.value })}
                    placeholder="kg / sak / pcs"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Jumlah Stok
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.stok}
                    onChange={(e) => setForm({ ...form, stok: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Batas Min. Stok
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.minStok}
                    onChange={(e) => setForm({ ...form, minStok: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Harga Modal (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.hargaModal}
                    onChange={(e) => setForm({ ...form, hargaModal: e.target.value })}
                    placeholder="68000"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Harga Jual (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.hargaJual}
                    onChange={(e) => setForm({ ...form, hargaJual: e.target.value })}
                    placeholder="76000"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Harga Pasaran (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.hargaPasaran}
                    onChange={(e) => setForm({ ...form, hargaPasaran: e.target.value })}
                    placeholder="77500"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                </div>
              </div>

              {/* Live Auto Calculation Preview */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <div className="text-xs text-slate-500">Keuntungan / Unit</div>
                  <div
                    className={`mt-0.5 text-base font-bold font-mono tabular-nums ${
                      previewProfit >= 0 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {formatRupiah(previewProfit)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Persentase Keuntungan</div>
                  <div className="mt-0.5 text-base font-bold font-mono tabular-nums text-slate-900">
                    {formatPercent(previewMarginPct)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Posisi vs Harga Pasaran</div>
                  <div className="mt-0.5 text-xs font-semibold text-slate-700">
                    {previewPasaran === 0
                      ? 'Isi harga pasaran untuk acuan'
                      : previewJual > previewPasaran
                      ? `Lebih mahal ${formatRupiah(previewJual - previewPasaran)}`
                      : previewJual < previewPasaran
                      ? `Lebih murah ${formatRupiah(previewPasaran - previewJual)}`
                      : 'Sama dengan pasaran'}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ide Paket Bundling (Opsional)
                </label>
                <input
                  type="text"
                  value={form.bundleSuggestion}
                  onChange={(e) => setForm({ ...form, bundleSuggestion: e.target.value })}
                  placeholder="Contoh: Beli cat dapat diskon kuas 25%"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isFastMoving}
                  onChange={(e) => setForm({ ...form, isFastMoving: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <span>Tandai sebagai barang kebutuhan cepat habis (prioritas pantau stok)</span>
              </label>

              {formError && (
                <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {formError}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  {form.id ? 'Simpan Perubahan' : 'Simpan Barang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
