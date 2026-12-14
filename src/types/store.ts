export type ProductCategory = 'Sembako' | 'Bahan Bangunan';

export interface Product {
  id: string;
  kode: string;
  nama: string;
  kategori: ProductCategory;
  satuan: string;
  stok: number;
  minStok: number;
  hargaModal: number;
  hargaJual: number;
  hargaPasaran: number;
  bundleSuggestion?: string;
  isFastMoving?: boolean;
  updatedAt: string;
}

export interface Supplier {
  id: string;
  kode: string;
  nama: string;
  alamat: string;
  telepon: string;
  kategoriUtama: 'Sembako' | 'Bahan Bangunan' | 'Campuran';
}

export interface RestockRecord {
  id: string;
  tanggal: string;
  supplierId: string;
  supplierNama: string;
  productId: string;
  productKode: string;
  productNama: string;
  satuan: string;
  jumlah: number;
  hargaBeliSatuan: number;
  totalBiaya: number;
  catatan: string;
}

export interface SaleItem {
  productId: string;
  kode: string;
  nama: string;
  kategori: ProductCategory;
  satuan: string;
  qty: number;
  hargaModal: number;
  hargaJual: number;
  subtotal: number;
}

export interface SaleTransaction {
  id: string;
  nomorNota: string;
  tanggal: string;
  namaPembeli: string;
  kasir: string;
  items: SaleItem[];
  totalHarga: number;
  totalModal: number;
  totalKeuntungan: number;
  uangBayar: number;
  kembalian: number;
}

export interface StoreSettings {
  namaToko: string;
  alamat: string;
  telepon: string;
  catatanStruk: string;
}

export interface UserAccount {
  id: string;
  nama: string;
  username: string;
  password: string;
  contact?: string;
  peran: 'Pemilik' | 'Kasir';
  email?: string;
  photoURL?: string;
  isGoogleAccount?: boolean;
}

export type MenuKey =
  | 'beranda'
  | 'barang'
  | 'supplier'
  | 'kasir'
  | 'laporan'
  | 'pengaturan';

export type AdviceType =
  | 'pertahankan'
  | 'turunkan_margin'
  | 'bundling'
  | 'tambah_stok'
  | 'promosi_lambat';

export interface ProductAdvice {
  type: AdviceType;
  label: string;
  message: string;
  salesToday: number;
  salesWeek: number;
  salesMonth: number;
  suggestedPrice?: number;
}

export interface StoreState {
  products: Product[];
  suppliers: Supplier[];
  restocks: RestockRecord[];
  sales: SaleTransaction[];
  settings: StoreSettings;
  users: UserAccount[];
  activeUserId: string | null;
}
