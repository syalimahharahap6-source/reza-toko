import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Edit3,
  MapPin,
  PackagePlus,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Product, RestockRecord, Supplier } from '../types/store';
import { formatDateTime, formatNumber, formatRupiah } from '../utils/format';

interface SuppliersViewProps {
  suppliers: Supplier[];
  products: Product[];
  restocks: RestockRecord[];
  preselectedRestockProductId: string | null;
  onClearPreselectedRestock: () => void;
  onSaveSupplier: (supplier: Omit<Supplier, 'id'> & { id?: string }) => void;
  onDeleteSupplier: (supplierId: string) => void;
  onRecordRestock: (payload: {
    supplierId: string;
    productId: string;
    jumlah: number;
    hargaBeliSatuan: number;
    catatan: string;
    updateModalPrice: boolean;
  }) => void;
}

interface SupplierFormState {
  id?: string;
  kode: string;
  nama: string;
  alamat: string;
  telepon: string;
  kategoriUtama: 'Sembako' | 'Bahan Bangunan' | 'Campuran';
}

const EMPTY_SUPPLIER: SupplierFormState = {
  kode: '',
  nama: '',
  alamat: '',
  telepon: '',
  kategoriUtama: 'Campuran',
};

export const SuppliersView: React.FC<SuppliersViewProps> = ({
  suppliers,
  products,
  restocks,
  preselectedRestockProductId,
  onClearPreselectedRestock,
  onSaveSupplier,
  onDeleteSupplier,
  onRecordRestock,
}) => {
  const [search, setSearch] = useState('');
  const [selectedSupplierFilter, setSelectedSupplierFilter] = useState<string>('semua');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [supplierForm, setSupplierForm] = useState<SupplierFormState>(EMPTY_SUPPLIER);
  const [supplierError, setSupplierError] = useState<string | null>(null);

  const [isRestockModalOpen, setIsRestockModalOpen] = useState(false);
  const [restockSupplierId, setRestockSupplierId] = useState('');
  const [restockProductId, setRestockProductId] = useState('');
  const [restockQty, setRestockQty] = useState('10');
  const [restockPrice, setRestockPrice] = useState('');
  const [restockNote, setRestockNote] = useState('');
  const [updateModalPrice, setUpdateModalPrice] = useState(true);
  const [restockError, setRestockError] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedRestockProductId) {
      const prod = products.find((p) => p.id === preselectedRestockProductId);
      if (prod) {
        const matchingSup =
          suppliers.find((s) => s.kategoriUtama === prod.kategori) ?? suppliers[0];
        setRestockSupplierId(matchingSup?.id ?? '');
        setRestockProductId(prod.id);
        setRestockQty('10');
        setRestockPrice(String(prod.hargaModal));
        setRestockNote('Tambah stok hampir habis');
        setUpdateModalPrice(true);
        setRestockError(null);
        setIsRestockModalOpen(true);
      }
      onClearPreselectedRestock();
    }
  }, [preselectedRestockProductId, products, suppliers, onClearPreselectedRestock]);

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(
      (s) =>
        s.nama.toLowerCase().includes(q) ||
        s.kode.toLowerCase().includes(q) ||
        s.alamat.toLowerCase().includes(q)
    );
  }, [suppliers, search]);

  const filteredRestocks = useMemo(() => {
    if (selectedSupplierFilter === 'semua') return restocks;
    return restocks.filter((r) => r.supplierId === selectedSupplierFilter);
  }, [restocks, selectedSupplierFilter]);

  const openAddSupplier = () => {
    setSupplierForm({
      ...EMPTY_SUPPLIER,
      kode: `SUP-${String(suppliers.length + 1).padStart(2, '0')}`,
    });
    setSupplierError(null);
    setIsSupplierModalOpen(true);
  };

  const openEditSupplier = (s: Supplier) => {
    setSupplierForm({
      id: s.id,
      kode: s.kode,
      nama: s.nama,
      alamat: s.alamat,
      telepon: s.telepon,
      kategoriUtama: s.kategoriUtama,
    });
    setSupplierError(null);
    setIsSupplierModalOpen(true);
  };

  const openRestockModal = (defaultSupId?: string) => {
    const supId = defaultSupId || suppliers[0]?.id || '';
    const prod = products[0];
    setRestockSupplierId(supId);
    setRestockProductId(prod?.id ?? '');
    setRestockQty('10');
    setRestockPrice(prod ? String(prod.hargaModal) : '');
    setRestockNote('');
    setUpdateModalPrice(true);
    setRestockError(null);
    setIsRestockModalOpen(true);
  };

  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    setSupplierError(null);
    if (!supplierForm.kode.trim() || !supplierForm.nama.trim()) {
      setSupplierError('Kode dan nama supplier wajib diisi.');
      return;
    }
    onSaveSupplier({
      id: supplierForm.id,
      kode: supplierForm.kode.trim().toUpperCase(),
      nama: supplierForm.nama.trim(),
      alamat: supplierForm.alamat.trim() || '-',
      telepon: supplierForm.telepon.trim() || '-',
      kategoriUtama: supplierForm.kategoriUtama,
    });
    setIsSupplierModalOpen(false);
  };

  const handleProductChangeInRestock = (prodId: string) => {
    setRestockProductId(prodId);
    const prod = products.find((p) => p.id === prodId);
    if (prod) {
      setRestockPrice(String(prod.hargaModal));
    }
  };

  const handleRestockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRestockError(null);
    const qty = Number(restockQty);
    const price = Number(restockPrice);
    if (!restockSupplierId || !restockProductId) {
      setRestockError('Pilih supplier dan barang terlebih dahulu.');
      return;
    }
    if (Number.isNaN(qty) || qty <= 0 || Number.isNaN(price) || price < 0) {
      setRestockError('Jumlah dan harga beli harus berupa angka yang valid.');
      return;
    }

    onRecordRestock({
      supplierId: restockSupplierId,
      productId: restockProductId,
      jumlah: qty,
      hargaBeliSatuan: price,
      catatan: restockNote,
      updateModalPrice,
    });
    setIsRestockModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, kode, atau alamat supplier..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
          />
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => openRestockModal()}
            disabled={suppliers.length === 0 || products.length === 0}
            className="px-4 py-2 text-xs font-semibold text-slate-900 bg-amber-100 hover:bg-amber-200 disabled:opacity-50 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <PackagePlus className="w-4 h-4" />
            <span>Catat Pengambilan Barang</span>
          </button>
          <button
            type="button"
            onClick={openAddSupplier}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Supplier</span>
          </button>
        </div>
      </div>

      {/* Supplier Directory */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredSuppliers.map((sup) => {
          const supRestocks = restocks.filter((r) => r.supplierId === sup.id);
          return (
            <div
              key={sup.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-mono text-slate-500">
                      {sup.kode} · {sup.kategoriUtama}
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-slate-900 truncate">
                      {sup.nama}
                    </h3>
                  </div>

                  {confirmDeleteId === sup.id ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteSupplier(sup.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2 py-1 text-xs font-semibold bg-red-600 text-white rounded cursor-pointer"
                      >
                        Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 text-xs bg-slate-100 text-slate-600 rounded cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditSupplier(sup)}
                        title="Edit Supplier"
                        className="p-1.5 text-slate-400 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(sup.id)}
                        title="Hapus Supplier"
                        className="p-1.5 text-slate-400 hover:text-red-700 rounded-lg hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>{sup.alamat}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-mono">{sup.telepon}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 tabular-nums">
                  {supRestocks.length} riwayat pengambilan
                </span>
                <button
                  type="button"
                  onClick={() => openRestockModal(sup.id)}
                  className="text-xs font-semibold text-amber-700 hover:text-amber-900 cursor-pointer"
                >
                  + Ambil Barang
                </button>
              </div>
            </div>
          );
        })}

        {filteredSuppliers.length === 0 && (
          <div className="md:col-span-2 xl:col-span-3 bg-white border border-slate-200 rounded-xl p-10 text-center">
            <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="mt-2 text-sm font-medium text-slate-700">
              Belum ada supplier yang cocok.
            </p>
          </div>
        )}
      </section>

      {/* Restock History Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Riwayat Pengambilan Barang
            </h2>
            <p className="text-xs text-slate-500">
              Catatan masuknya stok dari supplier beserta harga beli satuan
            </p>
          </div>

          <select
            value={selectedSupplierFilter}
            onChange={(e) => setSelectedSupplierFilter(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
          >
            <option value="semua">Semua Supplier</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nama}
              </option>
            ))}
          </select>
        </div>

        {filteredRestocks.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Belum ada riwayat pengambilan barang untuk filter ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Tanggal & Jam</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">Barang</th>
                  <th className="py-3 px-3 text-right">Jumlah</th>
                  <th className="py-3 px-3 text-right">Harga Beli</th>
                  <th className="py-3 px-3 text-right">Total Biaya</th>
                  <th className="py-3 px-4">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRestocks.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 text-xs font-mono text-slate-500 whitespace-nowrap">
                      {formatDateTime(r.tanggal)}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {r.supplierNama}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{r.productNama}</div>
                      <div className="text-xs font-mono text-slate-400">{r.productKode}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-emerald-700 whitespace-nowrap">
                      +{formatNumber(r.jumlah)} {r.satuan}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatRupiah(r.hargaBeliSatuan)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {formatRupiah(r.totalBiaya)}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{r.catatan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Supplier Add/Edit Modal */}
      {isSupplierModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {supplierForm.id ? 'Edit Data Supplier' : 'Tambah Supplier Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsSupplierModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSupplier} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kode Supplier
                  </label>
                  <input
                    type="text"
                    value={supplierForm.kode}
                    onChange={(e) =>
                      setSupplierForm({ ...supplierForm, kode: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Supplier
                  </label>
                  <input
                    type="text"
                    value={supplierForm.nama}
                    onChange={(e) =>
                      setSupplierForm({ ...supplierForm, nama: e.target.value })
                    }
                    placeholder="Contoh: CV Maju Jaya"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nomor Telepon
                  </label>
                  <input
                    type="text"
                    value={supplierForm.telepon}
                    onChange={(e) =>
                      setSupplierForm({ ...supplierForm, telepon: e.target.value })
                    }
                    placeholder="0812-xxxx-xxxx"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kategori Utama
                  </label>
                  <select
                    value={supplierForm.kategoriUtama}
                    onChange={(e) =>
                      setSupplierForm({
                        ...supplierForm,
                        kategoriUtama: e.target.value as SupplierFormState['kategoriUtama'],
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  >
                    <option value="Sembako">Sembako</option>
                    <option value="Bahan Bangunan">Bahan Bangunan</option>
                    <option value="Campuran">Campuran</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Alamat Lengkap
                </label>
                <textarea
                  rows={2}
                  value={supplierForm.alamat}
                  onChange={(e) =>
                    setSupplierForm({ ...supplierForm, alamat: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>

              {supplierError && (
                <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {supplierError}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsSupplierModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Simpan Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Restock Modal */}
      {isRestockModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Catat Pengambilan Barang (Restock)
              </h3>
              <button
                type="button"
                onClick={() => setIsRestockModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRestockSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Supplier
                </label>
                <select
                  value={restockSupplierId}
                  onChange={(e) => setRestockSupplierId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.kode} — {s.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Barang yang Diambil
                </label>
                <select
                  value={restockProductId}
                  onChange={(e) => handleProductChangeInRestock(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.kode} — {p.nama} (Stok: {p.stok} {p.satuan})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Jumlah Masuk
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={restockQty}
                    onChange={(e) => setRestockQty(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Harga Beli Satuan (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={restockPrice}
                    onChange={(e) => setRestockPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 flex items-center justify-between text-xs">
                <span className="text-slate-600">Total Biaya Kulakan:</span>
                <span className="font-mono font-bold text-slate-900 text-sm tabular-nums">
                  {formatRupiah((Number(restockQty) || 0) * (Number(restockPrice) || 0))}
                </span>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={updateModalPrice}
                  onChange={(e) => setUpdateModalPrice(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-amber-600"
                />
                <span>Perbarui Harga Modal barang mengikuti harga beli terbaru ini</span>
              </label>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Pengambilan
                </label>
                <input
                  type="text"
                  value={restockNote}
                  onChange={(e) => setRestockNote(e.target.value)}
                  placeholder="Contoh: Nota supplier #882 / pengiriman pagi"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>

              {restockError && (
                <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {restockError}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsRestockModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Simpan & Tambah Stok
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
