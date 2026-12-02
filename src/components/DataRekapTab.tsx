import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  BellRing,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Edit3,
  Eye,
  Lock,
  MessageSquare,
  Package,
  PlusCircle,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  ActiveSession,
  KATEGORI_OPTIONS,
  KONDISI_OPTIONS,
  RUANGAN_OPTIONS,
  SUMBER_DANA_OPTIONS,
  SarprasFilter,
  SarprasItem,
  ThemeColorId,
} from '../types/sarpras';
import {
  KepsekDashboardStats,
  THEME_PRESETS,
} from '../utils/authAndWorkflowLogic';
import {
  computeStats,
  filterSarprasItems,
  formatRupiah,
  groupSarprasByField,
} from '../utils/sarprasLogic';
import { AssetThumb } from './AssetThumb';
import { ChartsPanel } from './ChartsPanel';

interface DataRekapTabProps {
  session: ActiveSession;
  themeColor: ThemeColorId;
  items: SarprasItem[];
  kepsekStats: KepsekDashboardStats;
  notifyNewRequests: boolean;
  showPhotosInTable: boolean;
  onEditItem: (item: SarprasItem) => void;
  onDeleteItem: (id: string) => void;
  onViewDetail: (item: SarprasItem) => void;
  onGoToInput: () => void;
  onGoToPengajuan: () => void;
  onFillSampleData: () => void;
  onLockedAction: () => void;
  externalKondisiTrigger?: { value: string; seq: number } | null;
}

const INITIAL_FILTER: SarprasFilter = {
  search: '',
  kategori: 'ALL',
  kondisi: 'ALL',
  ruangan: 'ALL',
  tahun: 'ALL',
  sumberDana: 'ALL',
};

export const DataRekapTab: React.FC<DataRekapTabProps> = ({
  session,
  themeColor,
  items,
  kepsekStats,
  notifyNewRequests,
  showPhotosInTable,
  onEditItem,
  onDeleteItem,
  onViewDetail,
  onGoToInput,
  onGoToPengajuan,
  onFillSampleData,
  onLockedAction,
  externalKondisiTrigger,
}) => {
  const [filter, setFilter] = useState<SarprasFilter>(INITIAL_FILTER);
  const theme = THEME_PRESETS[themeColor] ?? THEME_PRESETS.navy;

  useEffect(() => {
    if (externalKondisiTrigger && externalKondisiTrigger.seq > 0) {
      setFilter({
        ...INITIAL_FILTER,
        kondisi: externalKondisiTrigger.value,
      });
    }
  }, [externalKondisiTrigger]);

  const availableYears = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => {
      if (i.tahunPengadaan) set.add(i.tahunPengadaan);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [items]);

  const filteredItems = useMemo(
    () => filterSarprasItems(items, filter),
    [items, filter],
  );

  const stats = useMemo(() => computeStats(items), [items]);
  const categoryGroups = useMemo(
    () => groupSarprasByField(items, 'kategori'),
    [items],
  );

  const hasActiveFilter =
    filter.search.trim() !== '' ||
    filter.kategori !== 'ALL' ||
    filter.kondisi !== 'ALL' ||
    filter.ruangan !== 'ALL' ||
    filter.tahun !== 'ALL' ||
    filter.sumberDana !== 'ALL';

  const baikPct =
    stats.totalJenis > 0
      ? Math.round((stats.kondisiBaikCount / stats.totalJenis) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Banner Notifikasi Pengajuan Baru (Clickable to Tab 4) */}
      {notifyNewRequests && kepsekStats.totalPending > 0 && (
        <button
          type="button"
          onClick={onGoToPengajuan}
          data-testid="pending-approval-banner"
          className="w-full text-left rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-amber-950">
                Ada {kepsekStats.totalPending} Pengajuan Perbaikan Baru dari Operator - Klik untuk Approve
              </div>
              <div className="text-xs text-amber-800 mt-0.5">
                {kepsekStats.pendingRepairs} pengajuan perbaikan · {kepsekStats.pendingDeletions} pengajuan penghapusan menunggu persetujuan Kepala Sekolah.
              </div>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold shrink-0">
            Buka Persetujuan
          </span>
        </button>
      )}

      {/* 3 Kartu Dashboard Kepsek: Pengajuan Menunggu, Estimasi Biaya, Selesai Bulan Ini */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-amber-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-800">
              Pengajuan Menunggu
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div
            data-testid="kepsek-stat-pending"
            className="text-2xl font-extrabold text-amber-700 font-mono-num mt-2"
          >
            {kepsekStats.totalPending} Pengajuan
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {kepsekStats.pendingRepairs} perbaikan · {kepsekStats.pendingDeletions} hapus barang
          </div>
        </div>

        <div className="bg-white rounded-xl border border-violet-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-violet-800">
              Total Estimasi Biaya Perbaikan
            </span>
            <div className="w-8 h-8 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div
            data-testid="kepsek-stat-cost"
            className="text-2xl font-extrabold text-violet-700 font-mono-num mt-2"
          >
            {formatRupiah(kepsekStats.totalEstimatedRepairCost)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Akumulasi usulan perbaikan aktif &amp; disetujui
          </div>
        </div>

        <div className="bg-white rounded-xl border border-blue-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-blue-800">
              Barang Selesai Diperbaiki Bulan Ini
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div
            data-testid="kepsek-stat-completed"
            className="text-2xl font-extrabold text-blue-700 font-mono-num mt-2"
          >
            {kepsekStats.completedThisMonth} Barang
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Otomatis pulih ke kondisi Baik setelah diperbaiki
          </div>
        </div>
      </div>

      {/* 4 Kartu Statistik + Total Nilai Aset */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Total Barang
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Package className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div
            data-testid="stat-total-barang"
            className="text-2xl font-extrabold text-[#0c1e3e] font-mono-num mt-2"
          >
            {stats.totalJenis} Jenis
          </div>
          <div className="text-xs text-slate-500 font-mono-num mt-1">
            {stats.totalUnit} total unit/buah
          </div>
        </div>

        <div className="bg-white rounded-xl border border-emerald-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700">
              Kondisi Baik
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div
            data-testid="stat-kondisi-baik"
            className="text-2xl font-extrabold text-emerald-700 font-mono-num mt-2"
          >
            {stats.kondisiBaikCount} Jenis
          </div>
          <div className="text-xs text-slate-500 font-mono-num mt-1">
            {stats.kondisiBaikUnit} unit ({baikPct}%)
          </div>
        </div>

        <div className="bg-white rounded-xl border border-amber-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-700">
              Rusak Ringan
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div
            data-testid="stat-rusak-ringan"
            className="text-2xl font-extrabold text-amber-700 font-mono-num mt-2"
          >
            {stats.rusakRinganCount} Jenis
          </div>
          <div className="text-xs text-slate-500 font-mono-num mt-1">
            {stats.rusakRinganUnit} unit perlu servis
          </div>
        </div>

        <div className="bg-white rounded-xl border border-rose-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700">
              Rusak Berat
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertOctagon className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div
            data-testid="stat-rusak-berat"
            className="text-2xl font-extrabold text-rose-700 font-mono-num mt-2"
          >
            {stats.rusakBeratCount} Jenis
          </div>
          <div className="text-xs text-slate-500 font-mono-num mt-1">
            {stats.rusakBeratUnit} unit prioritas ganti
          </div>
        </div>
      </div>

      {/* Total Nilai Aset Strip */}
      <div
        style={{ backgroundColor: theme.headerBg }}
        className="text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div>
          <div className="text-xs font-medium text-blue-200">
            Total Nilai Aset Inventaris Sekolah
          </div>
          <div
            data-testid="stat-total-nilai-aset"
            className="text-2xl sm:text-3xl font-extrabold font-mono-num mt-0.5"
          >
            {formatRupiah(stats.totalNilaiAset)}
          </div>
        </div>
        <div className="text-xs sm:text-sm text-blue-100 font-mono-num">
          Kelengkapan Siap Audit BOS/DAK:{' '}
          <strong className="text-emerald-300">
            {stats.siapAuditCount} / {stats.totalJenis}
          </strong>{' '}
          item
        </div>
      </div>

      {/* Charts */}
      <ChartsPanel categoryGroups={categoryGroups} stats={stats} />

      {/* Search & Filter Toolbar + Data Table */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0c1e3e]">
                Daftar Sarana &amp; Prasarana Tersimpan
              </h2>
              <p className="text-xs text-slate-500">
                Klik baris barang untuk melihat detail lengkap, foto ukuran penuh, dan QR Code.
              </p>
            </div>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => setFilter(INITIAL_FILTER)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer self-start sm:self-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Filter</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            {/* Search */}
            <div className="lg:col-span-2 relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Cari barang berdasarkan nama, kode, atau ruangan"
                value={filter.search}
                onChange={(e) =>
                  setFilter((prev) => ({ ...prev, search: e.target.value }))
                }
                placeholder="Cari nama, kode, merk, ruangan..."
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <select
              aria-label="Filter Kategori"
              value={filter.kategori}
              onChange={(e) =>
                setFilter((prev) => ({ ...prev, kategori: e.target.value }))
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">Semua Kategori</option>
              {KATEGORI_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter Kondisi"
              value={filter.kondisi}
              onChange={(e) =>
                setFilter((prev) => ({ ...prev, kondisi: e.target.value }))
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">Semua Kondisi</option>
              <option value="RUSAK_SEMUA">Rusak (Ringan &amp; Berat)</option>
              {KONDISI_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter Ruangan"
              value={filter.ruangan}
              onChange={(e) =>
                setFilter((prev) => ({ ...prev, ruangan: e.target.value }))
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">Semua Ruangan</option>
              {RUANGAN_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Filter Tahun Pengadaan"
                value={filter.tahun}
                onChange={(e) =>
                  setFilter((prev) => ({ ...prev, tahun: e.target.value }))
                }
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value="ALL">Tahun</option>
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter Sumber Dana"
                value={filter.sumberDana}
                onChange={(e) =>
                  setFilter((prev) => ({ ...prev, sumberDana: e.target.value }))
                }
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value="ALL">Dana</option>
                {SUMBER_DANA_OPTIONS.map((sd) => (
                  <option key={sd} value={sd}>
                    {sd}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Table or Empty State */}
        {items.length === 0 ? (
          <div className="p-10 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center">
              <Package className="w-7 h-7" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Belum Ada Data Sarpras Tersimpan
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
                Mulai input data sarana &amp; prasarana sekolah pada Tab Input Sarpras, atau muat 15 contoh data SMK siap pakai.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onGoToInput}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" aria-hidden="true" />
                <span>Input Barang Pertama</span>
              </button>
              <button
                type="button"
                onClick={onFillSampleData}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Isi Contoh Data (15 Barang)</span>
              </button>
            </div>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">
              Tidak ada barang yang cocok dengan filter pencarian.
            </p>
            <button
              type="button"
              onClick={() => setFilter(INITIAL_FILTER)}
              className="text-sm font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              Tampilkan semua data
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1050px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3 px-3 text-center w-12">No</th>
                  {showPhotosInTable && <th className="py-3 px-3 w-16">Foto</th>}
                  <th className="py-3 px-3">Nama Barang</th>
                  <th className="py-3 px-3">Kode Barang</th>
                  <th className="py-3 px-3">Kategori</th>
                  <th className="py-3 px-3">Ruangan</th>
                  <th className="py-3 px-3">Merk</th>
                  <th className="py-3 px-3 text-center">Tahun</th>
                  <th className="py-3 px-3 text-right">Jumlah</th>
                  <th className="py-3 px-3">Kondisi</th>
                  <th className="py-3 px-3">Sumber Dana</th>
                  <th className="py-3 px-3 text-right">Total Harga</th>
                  <th className="py-3 px-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredItems.map((item, idx) => {
                  const kondisiColor =
                    item.kondisi === 'Baik'
                      ? 'text-emerald-700 font-semibold'
                      : item.kondisi === 'Rusak Ringan'
                        ? 'text-amber-700 font-semibold'
                        : 'text-rose-700 font-semibold';

                  return (
                    <tr
                      key={item.id}
                      onClick={() => onViewDetail(item)}
                      className="hover:bg-blue-50/50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-3 text-center font-mono-num text-slate-500">
                        {idx + 1}
                      </td>
                      {showPhotosInTable && (
                        <td className="py-3 px-3">
                          <AssetThumb
                            fotoDataUrl={item.fotoDataUrl}
                            namaBarang={item.namaBarang}
                            kategori={item.kategori}
                            size="sm"
                          />
                        </td>
                      )}
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">
                          {item.namaBarang}
                        </div>
                        {item.spesifikasi && (
                          <div className="text-xs text-slate-500 truncate max-w-[200px]">
                            {item.spesifikasi}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono-num text-xs text-slate-700 whitespace-nowrap">
                        {item.kodeBarang}
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        {item.kategori}
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        {item.ruangan}
                      </td>
                      <td className="py-3 px-3 text-slate-700">
                        {item.merk || '-'}
                      </td>
                      <td className="py-3 px-3 text-center font-mono-num text-slate-700">
                        {item.tahunPengadaan}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-slate-900 whitespace-nowrap">
                        {item.jumlah} {item.satuan}
                      </td>
                      <td className={`py-3 px-3 whitespace-nowrap ${kondisiColor}`}>
                        {item.kondisi}
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        {item.sumberDana}
                      </td>
                      <td className="py-3 px-3 text-right font-bold font-mono-num text-[#0c1e3e] whitespace-nowrap">
                        {formatRupiah(item.totalHarga)}
                      </td>
                      <td
                        className="py-3 px-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewDetail(item)}
                            aria-label={`Lihat detail ${item.namaBarang}`}
                            title="Lihat Detail"
                            className="p-2 rounded-lg text-slate-600 hover:text-blue-700 hover:bg-blue-50 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          </button>

                          {session.role === 'operator' ? (
                            <button
                              type="button"
                              onClick={() => onEditItem(item)}
                              aria-label={`Edit ${item.namaBarang}`}
                              title="Edit Barang"
                              className="p-2 rounded-lg text-slate-600 hover:text-violet-700 hover:bg-violet-50 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          ) : session.role === 'kepsek' ? (
                            <button
                              type="button"
                              onClick={() => onViewDetail(item)}
                              aria-label={`Beri catatan ${item.namaBarang}`}
                              title="Beri Catatan Kepsek"
                              className="p-2 rounded-lg text-slate-600 hover:text-violet-700 hover:bg-violet-50 cursor-pointer"
                            >
                              <MessageSquare className="w-4 h-4" aria-hidden="true" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={onLockedAction}
                              aria-label={`Edit terkunci untuk ${item.namaBarang}`}
                              title="Terkunci untuk Tamu"
                              className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
                            >
                              <Lock className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              if (session.role === 'tamu') {
                                onLockedAction();
                                return;
                              }
                              onDeleteItem(item.id);
                            }}
                            aria-label={`Hapus ${item.namaBarang}`}
                            title={
                              session.role === 'operator'
                                ? 'Ajukan Penghapusan ke Kepsek'
                                : 'Hapus Barang'
                            }
                            className={`p-2 rounded-lg cursor-pointer ${
                              session.role === 'tamu'
                                ? 'text-slate-400 hover:bg-slate-100'
                                : 'text-slate-600 hover:text-rose-700 hover:bg-rose-50'
                            }`}
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
