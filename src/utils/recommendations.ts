import { Product, ProductAdvice, SaleTransaction } from '../types/store';
import { formatRupiah, isSameLocalDay, isWithinLastDays } from './format';

export interface ProductSalesMetrics {
  productId: string;
  qtyToday: number;
  qtyWeek: number;
  qtyMonth: number;
  revenueMonth: number;
  costMonth: number;
  profitMonth: number;
}

export function computeProductSalesMap(sales: SaleTransaction[]): Record<string, ProductSalesMetrics> {
  const now = new Date();
  const map: Record<string, ProductSalesMetrics> = {};

  for (const trx of sales) {
    const isToday = isSameLocalDay(trx.tanggal, now);
    const isWeek = isWithinLastDays(trx.tanggal, 7, now);
    const isMonth = isWithinLastDays(trx.tanggal, 30, now);

    for (const item of trx.items) {
      if (!map[item.productId]) {
        map[item.productId] = {
          productId: item.productId,
          qtyToday: 0,
          qtyWeek: 0,
          qtyMonth: 0,
          revenueMonth: 0,
          costMonth: 0,
          profitMonth: 0,
        };
      }
      const m = map[item.productId];
      if (isToday) m.qtyToday += item.qty;
      if (isWeek) m.qtyWeek += item.qty;
      if (isMonth) {
        m.qtyMonth += item.qty;
        m.revenueMonth += item.subtotal;
        m.costMonth += item.hargaModal * item.qty;
        m.profitMonth += (item.hargaJual - item.hargaModal) * item.qty;
      }
    }
  }

  return map;
}

export function getSuggestedOptimalPrice(product: Product): number {
  const { hargaModal, hargaJual, hargaPasaran } = product;
  // Aim to stay at or slightly below market price (98-100% of market) while keeping at least 8% margin over modal if possible
  const minHealthy = Math.ceil((hargaModal * 1.08) / 500) * 500;
  if (hargaPasaran > minHealthy) {
    const competitive = Math.floor((hargaPasaran * 0.98) / 500) * 500;
    return Math.max(minHealthy, competitive);
  }
  return Math.max(hargaJual, minHealthy);
}

export function generateProductAdvice(
  product: Product,
  metrics?: ProductSalesMetrics
): ProductAdvice {
  const salesToday = metrics?.qtyToday ?? 0;
  const salesWeek = metrics?.qtyWeek ?? 0;
  const salesMonth = metrics?.qtyMonth ?? 0;

  const isLowStock = product.stok <= product.minStok;
  const isHighDemand = salesWeek >= 3 || product.isFastMoving;
  const marketDiff = product.hargaJual - product.hargaPasaran;
  const isOverpriced = product.hargaPasaran > 0 && marketDiff > 500;

  // Priority 1: Permintaan naik & stok menipis -> tambah stok segera
  if (isLowStock && (isHighDemand || salesWeek > 0)) {
    return {
      type: 'tambah_stok',
      label: 'Tambah Stok Segera',
      message: `Permintaan naik (${salesWeek} ${product.satuan} terjual minggu ini) & sisa stok ${product.stok} ${product.satuan} — tambah stok segera agar tidak kehabisan.`,
      salesToday,
      salesWeek,
      salesMonth,
    };
  }

  // Priority 2: Harga lebih mahal dari pasaran & pergerakan lambat/sedang
  if (isOverpriced && salesWeek <= 2) {
    const suggestedPrice = getSuggestedOptimalPrice(product);
    return {
      type: 'turunkan_margin',
      label: 'Sesuaikan Harga',
      message: `Sedikit turunkan keuntungan — harga pasaran (${formatRupiah(product.hargaPasaran)}) lebih murah Rp${marketDiff.toLocaleString('id-ID')}, pelanggan bisa pindah ke toko lain.`,
      salesToday,
      salesWeek,
      salesMonth,
      suggestedPrice,
    };
  }

  // Priority 3: Bundling suggestion
  if (product.bundleSuggestion && salesWeek <= 3) {
    return {
      type: 'bundling',
      label: 'Paket Bundling',
      message: `Gabungkan dengan barang lain — contoh: ${product.bundleSuggestion}.`,
      salesToday,
      salesWeek,
      salesMonth,
    };
  }

  // Priority 4: Selalu laku cepat -> pertahankan
  if (salesWeek >= 3 || (product.isFastMoving && product.hargaJual <= product.hargaPasaran)) {
    return {
      type: 'pertahankan',
      label: 'Pertahankan',
      message: 'Barang ini selalu laku cepat — pertahankan stok dan harga saat ini.',
      salesToday,
      salesWeek,
      salesMonth,
    };
  }

  // Priority 5: Kurang laku
  if (salesMonth <= 1) {
    const suggestedPrice = isOverpriced ? getSuggestedOptimalPrice(product) : undefined;
    return {
      type: 'promosi_lambat',
      label: 'Perlu Promosi',
      message:
        'Penjualan lambat bulan ini — pertimbangkan diskon kecil, paket promo, atau pindahkan ke rak depan.',
      salesToday,
      salesWeek,
      salesMonth,
      suggestedPrice,
    };
  }

  return {
    type: 'pertahankan',
    label: 'Stabil',
    message: 'Perputaran barang stabil — pantau harga pasaran secara berkala.',
    salesToday,
    salesWeek,
    salesMonth,
  };
}

export interface SeasonalTip {
  periode: string;
  fokusKategori: 'Sembako' | 'Bahan Bangunan' | 'Keduanya';
  judul: string;
  rekomendasi: string;
  contohBarang: string[];
  isCurrentHighlight?: boolean;
}

export function getSeasonalRecommendations(currentMonthIndex: number = new Date().getMonth()): SeasonalTip[] {
  // currentMonthIndex: 0 = Jan ... 11 = Dec
  const isYearEndOrHoliday = currentMonthIndex === 11 || currentMonthIndex === 0 || currentMonthIndex === 2 || currentMonthIndex === 3;
  const isRainySeason = currentMonthIndex >= 10 || currentMonthIndex <= 2;
  const isDryBuildSeason = currentMonthIndex >= 4 && currentMonthIndex <= 9;

  return [
    {
      periode: 'Menjelang Hari Raya & Akhir Tahun',
      fokusKategori: 'Sembako',
      judul: 'Lonjakan Permintaan Bahan Pokok Rumah Tangga',
      rekomendasi:
        'Tambah stok 2–3 minggu sebelum hari raya atau libur panjang. Siapkan paket sembako hemat agar perputaran modal lebih cepat.',
      contohBarang: ['Beras Premium 5kg', 'Minyak Goreng 2L', 'Gula Pasir 1kg', 'Telur Ayam', 'Tepung Terigu'],
      isCurrentHighlight: isYearEndOrHoliday,
    },
    {
      periode: 'Musim Penghujan (Nov – Mar)',
      fokusKategori: 'Bahan Bangunan',
      judul: 'Perbaikan Atap, Dinding Lembap & Pengecatan Ulang',
      rekomendasi:
        'Permintaan perbaikan rumah meningkat saat hujan. Stok lebih banyak cat pelapis, kuas, semen tambal cepat, dan pipa saluran air.',
      contohBarang: ['Cat Tembok 5kg', 'Kuas Cat 3 Inch', 'Semen Portland 50kg', 'Pipa PVC'],
      isCurrentHighlight: isRainySeason,
    },
    {
      periode: 'Musim Kemarau / Musim Bangun Rumah (Mei – Okt)',
      fokusKategori: 'Bahan Bangunan',
      judul: 'Puncak Pembangunan & Proyek Renovasi Skala Besar',
      rekomendasi:
        'Amankan pasokan dari supplier utama sebelum harga naik. Tawarkan diskon volume untuk tukang atau proyek renovasi.',
      contohBarang: ['Semen Portland 50kg', 'Pasir Cor / Halus', 'Paku Kayu', 'Cat Tembok'],
      isCurrentHighlight: isDryBuildSeason,
    },
  ];
}
