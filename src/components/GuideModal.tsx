import React from 'react';
import {
  ArrowRight,
  BarChart3,
  Boxes,
  Home,
  Receipt,
  Settings,
  Truck,
  X,
} from 'lucide-react';
import { MenuKey } from '../types/store';
import { RZLogo } from './RZLogo';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (menu: MenuKey) => void;
}

const GUIDE_STEPS: {
  menu: MenuKey;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    menu: 'beranda',
    title: '1. Beranda — Pantau Kondisi Toko Harian',
    desc: 'Lihat ringkasan omzet hari ini, barang apa saja yang stoknya hampir habis, dan daftar barang paling laris.',
    icon: Home,
  },
  {
    menu: 'barang',
    title: '2. Data Barang — Atur Stok & Harga Jual',
    desc: 'Tambah atau ubah barang sembako dan bangunan. Keuntungan (Rp dan %) terhitung otomatis, lengkap dengan saran cepat laku.',
    icon: Boxes,
  },
  {
    menu: 'supplier',
    title: '3. Data Supplier — Catat Kulakan & Pemasok',
    desc: 'Simpan kontak supplier dan catat barang yang baru datang agar stok di gudang otomatis bertambah.',
    icon: Truck,
  },
  {
    menu: 'kasir',
    title: '4. Transaksi Penjualan — Kasir & Nota',
    desc: 'Klik barang yang dibeli pelanggan, masukkan uang bayar untuk hitung kembalian otomatis, lalu cetak atau simpan nota.',
    icon: Receipt,
  },
  {
    menu: 'laporan',
    title: '5. Laporan & Saran — Cek Laba & Strategi',
    desc: 'Pantau modal, pendapatan, dan laba bersih harian/mingguan/bulanan serta ide harga optimal dan stok musiman.',
    icon: BarChart3,
  },
  {
    menu: 'pengaturan',
    title: '6. Pengaturan — Profil Toko & Akun',
    desc: 'Ubah nama toko, catatan nota struk, akun pengguna kasir, atau cadangkan data toko Anda.',
    icon: Settings,
  },
];

export const GuideModal: React.FC<GuideModalProps> = ({
  open,
  onClose,
  onNavigate,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <RZLogo size="sm" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Panduan Penggunaan Singkat
              </h2>
              <p className="text-xs text-slate-500">
                Pilih menu sesuai kebutuhan operasional toko Anda hari ini
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 divide-y divide-slate-100">
          {GUIDE_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.menu}
                className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {step.title}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate(step.menu);
                    onClose();
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-amber-100 hover:text-amber-950 rounded-lg inline-flex items-center gap-1 self-start sm:self-center whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Buka</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            Mengerti, Tutup Panduan
          </button>
        </div>
      </div>
    </div>
  );
};
