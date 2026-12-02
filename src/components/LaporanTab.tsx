import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  Building,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  FileUp,
  Layers,
  Printer,
  QrCode,
} from 'lucide-react';
import {
  ActiveSession,
  JenisLaporan,
  KATEGORI_OPTIONS,
  KONDISI_OPTIONS,
  RUANGAN_OPTIONS,
  RepairRequest,
  SarprasItem,
  SchoolProfile,
  ThemeColorId,
} from '../types/sarpras';
import {
  computeStats,
  filterSarprasItems,
  formatRupiah,
  getDamagedItems,
  groupSarprasByField,
} from '../utils/sarprasLogic';
import {
  downloadExcelImportTemplate,
  exportApprovedRepairsToExcel,
  exportSarprasToExcel,
  readExcelFileToSarpras,
} from '../utils/exportExcel';
import { exportSarprasToWord } from '../utils/exportWord';
import { THEME_PRESETS } from '../utils/authAndWorkflowLogic';
import { KopSuratBanner } from './KopSuratBanner';

interface LaporanTabProps {
  session: ActiveSession;
  themeColor: ThemeColorId;
  items: SarprasItem[];
  approvedRepairs: RepairRequest[];
  school: SchoolProfile;
  onImportItems: (imported: SarprasItem[]) => void;
  onOpenInventoryCards: (room?: string) => void;
  onLockedAction: () => void;
  onNotifySuccess: (msg: string) => void;
  onNotifyError: (msg: string) => void;
  autoOpenImportSeq?: number;
}

export const LaporanTab: React.FC<LaporanTabProps> = ({
  session,
  themeColor,
  items,
  approvedRepairs,
  school,
  onImportItems,
  onOpenInventoryCards,
  onLockedAction,
  onNotifySuccess,
  onNotifyError,
  autoOpenImportSeq,
}) => {
  const [jenisLaporan, setJenisLaporan] = useState<JenisLaporan>('kategori');
  const [filterKategori, setFilterKategori] = useState<string>('ALL');
  const [filterRuangan, setFilterRuangan] = useState<string>('ALL');
  const [filterKondisi, setFilterKondisi] = useState<string>('ALL');
  const [filterTahun, setFilterTahun] = useState<string>('ALL');
  const [isExportingWord, setIsExportingWord] = useState(false);

  const importInputRef = useRef<HTMLInputElement>(null);
  const importButtonRef = useRef<HTMLButtonElement>(null);
  const theme = THEME_PRESETS[themeColor] ?? THEME_PRESETS.navy;

  useEffect(() => {
    if (!autoOpenImportSeq || autoOpenImportSeq <= 0) return;
    importButtonRef.current?.focus();
    if (session.role === 'operator') {
      importInputRef.current?.click();
    }
  }, [autoOpenImportSeq, session.role]);

  const availableYears = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => {
      if (i.tahunPengadaan) set.add(i.tahunPengadaan);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [items]);

  const filteredItems = useMemo(
    () =>
      filterSarprasItems(items, {
        kategori: filterKategori,
        ruangan: filterRuangan,
        kondisi: filterKondisi,
        tahun: filterTahun,
      }),
    [items, filterKategori, filterRuangan, filterKondisi, filterTahun],
  );

  const groupedRows = useMemo(() => {
    if (jenisLaporan === 'kategori') {
      return groupSarprasByField(filteredItems, 'kategori');
    }
    if (jenisLaporan === 'ruangan') {
      return groupSarprasByField(filteredItems, 'ruangan');
    }
    return [];
  }, [filteredItems, jenisLaporan]);

  const damagedRows = useMemo(
    () => getDamagedItems(filteredItems),
    [filteredItems],
  );

  const stats = useMemo(() => computeStats(filteredItems), [filteredItems]);

  const effectiveSchool: SchoolProfile = useMemo(() => {
    const fallback = items[0]?.school;
    return {
      namaSekolah:
        school.namaSekolah.trim() || fallback?.namaSekolah || 'SMKN 1 Lembor Selatan',
      namaKopSekolah: school.namaKopSekolah?.trim() || '',
      pemerintahDaerah:
        school.pemerintahDaerah?.trim() ||
        'PEMERINTAH PROVINSI NUSA TENGGARA TIMUR',
      dinasPendidikan:
        school.dinasPendidikan?.trim() || 'DINAS PENDIDIKAN DAN KEBUDAYAAN',
      cabangDinas:
        school.cabangDinas?.trim() || 'CABANG DINAS PENDIDIKAN WILAYAH VI',
      wilayahCabang:
        school.wilayahCabang?.trim() ||
        '(KAB. MANGGARAI BARAT, KAB. MANGGARAI DAN KAB. MANGGARAI TIMUR)',
      emailSekolah:
        school.emailSekolah?.trim() || 'smknlemborselatan966@gmail.com',
      npsn: school.npsn.trim() || fallback?.npsn || '50308412',
      alamatSekolah:
        school.alamatSekolah.trim() ||
        fallback?.alamatSekolah ||
        'Wae Mege-Desa Watu Tiri-Kec. Lembor Selatan-Kab. Manggarai Barat-Prov.NTT',
      kecamatan: school.kecamatan?.trim() || fallback?.kecamatan || '',
      kabupaten: school.kabupaten?.trim() || fallback?.kabupaten || '',
      provinsi: school.provinsi?.trim() || fallback?.provinsi || '',
      tahunPelajaran:
        school.tahunPelajaran || fallback?.tahunPelajaran || '2025/2026',
      namaOperator: school.namaOperator.trim() || fallback?.namaOperator || 'Andi, S.Pd',
      nipOperator: school.nipOperator?.trim() || fallback?.nipOperator || '',
      namaKepalaSekolah:
        school.namaKepalaSekolah.trim() ||
        fallback?.namaKepalaSekolah ||
        'Kepala Sekolah',
      nipKepalaSekolah:
        school.nipKepalaSekolah?.trim() || fallback?.nipKepalaSekolah || '',
      logoDataUrl: school.logoDataUrl || '',
      logoDaerahDataUrl: school.logoDaerahDataUrl || '',
    };
  }, [school, items]);

  const handleDownloadExcel = () => {
    if (session.role === 'tamu') {
      onLockedAction();
      return;
    }
    if (jenisLaporan === 'perbaikan_disetujui') {
      if (approvedRepairs.length === 0) {
        onNotifyError('Belum ada pengajuan perbaikan yang disetujui Kepala Sekolah.');
        return;
      }
      try {
        exportApprovedRepairsToExcel(approvedRepairs, effectiveSchool);
        onNotifySuccess('File SIPRAS_Data_Sarpras.xlsx berhasil didownload.');
      } catch {
        onNotifyError('Gagal membuat file Excel.');
      }
      return;
    }
    if (filteredItems.length === 0) {
      onNotifyError('Tidak ada data untuk diexport ke Excel.');
      return;
    }
    try {
      exportSarprasToExcel(filteredItems, effectiveSchool, approvedRepairs);
      onNotifySuccess('File SIPRAS_Data_Sarpras.xlsx berhasil didownload.');
    } catch {
      onNotifyError('Gagal membuat file Excel.');
    }
  };

  const handleDownloadWord = async () => {
    if (session.role === 'tamu') {
      onLockedAction();
      return;
    }
    if (jenisLaporan === 'perbaikan_disetujui') {
      if (approvedRepairs.length === 0) {
        onNotifyError('Belum ada pengajuan perbaikan yang disetujui Kepala Sekolah.');
        return;
      }
    } else if (filteredItems.length === 0) {
      onNotifyError('Tidak ada data untuk diexport ke Word.');
      return;
    }
    setIsExportingWord(true);
    try {
      await exportSarprasToWord(
        filteredItems,
        effectiveSchool,
        jenisLaporan,
        approvedRepairs,
      );
      onNotifySuccess('File SIPRAS_Laporan_Sarpras.docx berhasil didownload.');
    } catch {
      onNotifyError('Gagal membuat dokumen Word.');
    } finally {
      setIsExportingWord(false);
    }
  };

  const handlePrintPdf = () => {
    if (
      jenisLaporan !== 'perbaikan_disetujui' &&
      filteredItems.length === 0
    ) {
      onNotifyError('Tidak ada data untuk dicetak.');
      return;
    }
    if (
      jenisLaporan === 'perbaikan_disetujui' &&
      approvedRepairs.length === 0
    ) {
      onNotifyError('Belum ada pengajuan perbaikan yang disetujui Kepala Sekolah.');
      return;
    }
    window.print();
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await readExcelFileToSarpras(file, effectiveSchool);
      if (imported.length === 0) {
        onNotifyError(
          'Tidak ditemukan baris barang yang valid di file Excel tersebut.',
        );
      } else {
        onImportItems(imported);
        onNotifySuccess(`Berhasil mengimpor ${imported.length} barang dari Excel.`);
      }
    } catch {
      onNotifyError(
        'Gagal membaca file Excel. Pastikan format file .xlsx/.xls/.csv valid.',
      );
    } finally {
      e.target.value = '';
    }
  };

  const reportTitle =
    jenisLaporan === 'kategori'
      ? 'LAPORAN REKAPITULASI SARANA PRASARANA PER KATEGORI'
      : jenisLaporan === 'ruangan'
        ? 'LAPORAN REKAPITULASI SARANA PRASARANA PER RUANGAN'
        : jenisLaporan === 'rusak'
          ? 'LAPORAN BARANG RUSAK & BUTUH PERBAIKAN'
          : 'LAPORAN PENGAJUAN PERBAIKAN YANG DISETUJUI KEPALA SEKOLAH';

  const totalBiayaPerbaikanDisetujui = approvedRepairs.reduce(
    (s, r) => s + r.estimasiBiaya,
    0,
  );

  const tanggalCetak = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Control Panel (hidden when printing) */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-[#0c1e3e]">
              Download Laporan Sarpras
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih jenis laporan, atur filter, lalu download dalam format Excel, Word, PDF/Cetak, atau Kartu Inventaris.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={importInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleImportExcel}
              className="hidden"
            />
            <button
              ref={importButtonRef}
              type="button"
              onClick={() => {
                if (session.role !== 'operator') {
                  if (session.role === 'tamu') onLockedAction();
                  else onNotifyError('Hanya Operator yang dapat mengimpor data Excel baru.');
                  return;
                }
                importInputRef.current?.click();
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <FileUp className="w-4 h-4" aria-hidden="true" />
              <span>Import Excel</span>
            </button>
            <button
              type="button"
              onClick={downloadExcelImportTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Template Excel</span>
            </button>
          </div>
        </div>

        {/* 4 Pilihan Jenis Laporan */}
        <div>
          <span className="block text-xs font-bold text-slate-700 mb-2.5">
            Pilihan Jenis Laporan
          </span>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                id: 'kategori' as const,
                title: '1. Laporan Rekap Sarpras Per Kategori',
                desc: 'Ringkasan jumlah unit, kondisi, dan total nilai aset dikelompokkan per kategori.',
                icon: Layers,
              },
              {
                id: 'ruangan' as const,
                title: '2. Laporan Rekap Per Ruangan',
                desc: 'Rekapitulasi seluruh sarana prasarana berdasarkan ruangan atau lokasi penempatan.',
                icon: Building,
              },
              {
                id: 'rusak' as const,
                title: '3. Laporan Barang Rusak & Butuh Perbaikan',
                desc: 'Daftar aset kondisi Rusak Ringan dan Rusak Berat diurutkan berdasarkan urgensi.',
                icon: AlertOctagon,
              },
              {
                id: 'perbaikan_disetujui' as const,
                title: '4. Laporan Pengajuan Perbaikan yang Disetujui Kepsek',
                desc: 'Daftar pengajuan perbaikan yang telah disetujui Kepala Sekolah beserta estimasi biaya.',
                icon: CheckCircle2,
              },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = jenisLaporan === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setJenisLaporan(opt.id)}
                  className={`text-left p-4 rounded-xl border-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-600 bg-blue-50/70'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      style={active ? { backgroundColor: theme.primaryBg } : undefined}
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        active
                          ? 'text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div>
                      <div
                        className={`text-sm font-bold ${
                          active ? 'text-[#0c1e3e]' : 'text-slate-800'
                        }`}
                      >
                        {opt.title}
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        {opt.desc}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Laporan */}
        <div>
          <span className="block text-xs font-bold text-slate-700 mb-2">
            Filter Laporan
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <select
              aria-label="Pilih Kategori Laporan"
              value={filterKategori}
              onChange={(e) => setFilterKategori(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">Pilih Kategori (Semua)</option>
              {KATEGORI_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>

            <select
              aria-label="Pilih Ruangan Laporan"
              value={filterRuangan}
              onChange={(e) => setFilterRuangan(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">Pilih Ruangan (Semua)</option>
              {RUANGAN_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <select
              aria-label="Pilih Kondisi Laporan"
              value={filterKondisi}
              onChange={(e) => setFilterKondisi(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">Pilih Kondisi (Semua)</option>
              {KONDISI_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>

            <select
              aria-label="Pilih Tahun Pengadaan Laporan"
              value={filterTahun}
              onChange={(e) => setFilterTahun(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">Pilih Tahun Pengadaan (Semua)</option>
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 4 Tombol Download Besar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <button
            type="button"
            onClick={handleDownloadExcel}
            className="inline-flex items-center justify-center gap-2 px-4 py-3.5 min-h-[50px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors cursor-pointer shadow-xs"
          >
            <FileSpreadsheet className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>DOWNLOAD EXCEL (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadWord}
            disabled={isExportingWord}
            className="inline-flex items-center justify-center gap-2 px-4 py-3.5 min-h-[50px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer shadow-xs"
          >
            <FileText className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>
              {isExportingWord ? 'MEMPROSES WORD...' : 'DOWNLOAD WORD (.docx)'}
            </span>
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center justify-center gap-2 px-4 py-3.5 min-h-[50px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold transition-colors cursor-pointer shadow-xs"
          >
            <Printer className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>DOWNLOAD PDF / CETAK</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenInventoryCards(filterRuangan !== 'ALL' ? filterRuangan : 'ALL')
            }
            className="inline-flex items-center justify-center gap-2 px-4 py-3.5 min-h-[50px] rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold transition-colors cursor-pointer shadow-xs"
          >
            <QrCode className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>DOWNLOAD KARTU INVENTARIS</span>
          </button>
        </div>
      </section>

      {/* Preview Laporan (Print Ready) */}
      <section
        aria-label="Preview Laporan Resmi Sekolah"
        className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs print-only-container"
      >
        {/* Kop Surat Resmi Sekolah */}
        <KopSuratBanner school={effectiveSchool} />

        {/* Report Title */}
        <div className="text-center my-6">
          <h4 className="text-base font-extrabold text-[#0c1e3e] uppercase">
            {reportTitle}
          </h4>
          <p className="text-xs text-slate-500 mt-1">
            {jenisLaporan === 'perbaikan_disetujui'
              ? `Dicetak pada ${tanggalCetak} · ${approvedRepairs.length} Pengajuan Disetujui · Total Estimasi Biaya ${formatRupiah(totalBiayaPerbaikanDisetujui)}`
              : `Dicetak pada ${tanggalCetak} · Total ${stats.totalJenis} Jenis Barang (${stats.totalUnit} Unit) · Nilai Aset ${formatRupiah(stats.totalNilaiAset)}`}
          </p>
        </div>

        {/* Table Content */}
        {jenisLaporan === 'perbaikan_disetujui' ? (
          approvedRepairs.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded-lg">
              Belum ada pengajuan perbaikan yang disetujui Kepala Sekolah untuk dilaporkan.
            </div>
          ) : (
            <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full text-left border-collapse border border-slate-300 text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#0c1e3e] text-white">
                    <th className="py-2.5 px-3 border border-slate-300 text-center w-12">
                      No
                    </th>
                    <th className="py-2.5 px-3 border border-slate-300">Tanggal</th>
                    <th className="py-2.5 px-3 border border-slate-300">Nama Barang</th>
                    <th className="py-2.5 px-3 border border-slate-300">Ruangan</th>
                    <th className="py-2.5 px-3 border border-slate-300">Uraian Perbaikan</th>
                    <th className="py-2.5 px-3 border border-slate-300">Prioritas</th>
                    <th className="py-2.5 px-3 border border-slate-300 text-right">
                      Estimasi Biaya
                    </th>
                    <th className="py-2.5 px-3 border border-slate-300">
                      Catatan Kepsek / Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {approvedRepairs.map((r, idx) => (
                    <tr key={r.id} className="even:bg-slate-50">
                      <td className="py-2 px-3 border border-slate-300 text-center font-mono-num">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-3 border border-slate-300 font-mono-num text-xs">
                        {r.tanggalPengajuan}
                      </td>
                      <td className="py-2 px-3 border border-slate-300 font-semibold text-slate-900">
                        {r.namaBarang}
                      </td>
                      <td className="py-2 px-3 border border-slate-300">{r.ruangan}</td>
                      <td className="py-2 px-3 border border-slate-300">
                        <div className="font-semibold">{r.judulPengajuan}</div>
                        <div className="text-xs text-slate-500">{r.deskripsiKerusakan}</div>
                      </td>
                      <td className="py-2 px-3 border border-slate-300 font-semibold">
                        {r.prioritas}
                      </td>
                      <td className="py-2 px-3 border border-slate-300 text-right font-mono-num font-bold text-[#0c1e3e]">
                        {formatRupiah(r.estimasiBiaya)}
                      </td>
                      <td className="py-2 px-3 border border-slate-300 text-slate-700">
                        {r.catatanKepsek || r.status}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-100 font-bold">
                    <td
                      colSpan={6}
                      className="py-2.5 px-3 border border-slate-300 text-center text-[#0c1e3e]"
                    >
                      TOTAL ESTIMASI BIAYA PERBAIKAN DISETUJUI
                    </td>
                    <td className="py-2.5 px-3 border border-slate-300 text-right font-mono-num text-[#0c1e3e]">
                      {formatRupiah(totalBiayaPerbaikanDisetujui)}
                    </td>
                    <td className="py-2.5 px-3 border border-slate-300 text-xs">
                      {approvedRepairs.length} Pengajuan
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )
        ) : filteredItems.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded-lg">
            Belum ada data barang yang sesuai dengan filter laporan untuk ditampilkan.
          </div>
        ) : jenisLaporan === 'kategori' || jenisLaporan === 'ruangan' ? (
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-left border-collapse border border-slate-300 text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#0c1e3e] text-white">
                  <th className="py-2.5 px-3 border border-slate-300 text-center w-12">
                    No
                  </th>
                  <th className="py-2.5 px-3 border border-slate-300">
                    {jenisLaporan === 'kategori' ? 'Kategori' : 'Ruangan / Lokasi'}
                  </th>
                  <th className="py-2.5 px-3 border border-slate-300 text-right">
                    Jml Jenis
                  </th>
                  <th className="py-2.5 px-3 border border-slate-300 text-right">
                    Total Unit
                  </th>
                  <th className="py-2.5 px-3 border border-slate-300 text-right">
                    Baik
                  </th>
                  <th className="py-2.5 px-3 border border-slate-300 text-right">
                    Rusak Ringan
                  </th>
                  <th className="py-2.5 px-3 border border-slate-300 text-right">
                    Rusak Berat
                  </th>
                  <th className="py-2.5 px-3 border border-slate-300 text-right">
                    Total Nilai Aset
                  </th>
                </tr>
              </thead>
              <tbody>
                {groupedRows.map((row, idx) => (
                  <tr key={row.namaGrup} className="even:bg-slate-50">
                    <td className="py-2 px-3 border border-slate-300 text-center font-mono-num">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-3 border border-slate-300 font-semibold text-slate-900">
                      {row.namaGrup}
                    </td>
                    <td className="py-2 px-3 border border-slate-300 text-right font-mono-num">
                      {row.jumlahJenis}
                    </td>
                    <td className="py-2 px-3 border border-slate-300 text-right font-mono-num">
                      {row.totalUnit}
                    </td>
                    <td className="py-2 px-3 border border-slate-300 text-right font-mono-num text-emerald-700 font-semibold">
                      {row.baik}
                    </td>
                    <td className="py-2 px-3 border border-slate-300 text-right font-mono-num text-amber-700 font-semibold">
                      {row.rusakRingan}
                    </td>
                    <td className="py-2 px-3 border border-slate-300 text-right font-mono-num text-rose-700 font-semibold">
                      {row.rusakBerat}
                    </td>
                    <td className="py-2 px-3 border border-slate-300 text-right font-mono-num font-bold text-[#0c1e3e]">
                      {formatRupiah(row.totalNilai)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-100 font-bold">
                  <td
                    colSpan={2}
                    className="py-2.5 px-3 border border-slate-300 text-center text-[#0c1e3e]"
                  >
                    TOTAL KESELURUHAN
                  </td>
                  <td className="py-2.5 px-3 border border-slate-300 text-right font-mono-num">
                    {stats.totalJenis}
                  </td>
                  <td className="py-2.5 px-3 border border-slate-300 text-right font-mono-num">
                    {stats.totalUnit}
                  </td>
                  <td className="py-2.5 px-3 border border-slate-300 text-right font-mono-num text-emerald-800">
                    {stats.kondisiBaikUnit}
                  </td>
                  <td className="py-2.5 px-3 border border-slate-300 text-right font-mono-num text-amber-800">
                    {stats.rusakRinganUnit}
                  </td>
                  <td className="py-2.5 px-3 border border-slate-300 text-right font-mono-num text-rose-800">
                    {stats.rusakBeratUnit}
                  </td>
                  <td className="py-2.5 px-3 border border-slate-300 text-right font-mono-num text-[#0c1e3e]">
                    {formatRupiah(stats.totalNilaiAset)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : damagedRows.length === 0 ? (
          <div className="py-10 text-center text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg font-semibold">
            Seluruh barang pada filter ini dalam kondisi Baik (tidak ada barang rusak).
          </div>
        ) : (
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-left border-collapse border border-slate-300 text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#0c1e3e] text-white">
                  <th className="py-2.5 px-3 border border-slate-300 text-center w-12">
                    No
                  </th>
                  <th className="py-2.5 px-3 border border-slate-300">Kode/NUP</th>
                  <th className="py-2.5 px-3 border border-slate-300">Nama Barang</th>
                  <th className="py-2.5 px-3 border border-slate-300">Ruangan</th>
                  <th className="py-2.5 px-3 border border-slate-300 text-right">
                    Jml
                  </th>
                  <th className="py-2.5 px-3 border border-slate-300">Kondisi</th>
                  <th className="py-2.5 px-3 border border-slate-300 text-right">
                    Urgensi
                  </th>
                  <th className="py-2.5 px-3 border border-slate-300">
                    Keterangan / Riwayat
                  </th>
                  <th className="py-2.5 px-3 border border-slate-300 text-right">
                    Nilai Aset
                  </th>
                </tr>
              </thead>
              <tbody>
                {damagedRows.map((item, idx) => (
                  <tr key={item.id} className="even:bg-slate-50">
                    <td className="py-2 px-3 border border-slate-300 text-center font-mono-num">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-3 border border-slate-300 font-mono-num text-xs">
                      {item.kodeBarang}
                    </td>
                    <td className="py-2 px-3 border border-slate-300 font-semibold text-slate-900">
                      {item.namaBarang}
                    </td>
                    <td className="py-2 px-3 border border-slate-300">
                      {item.ruangan}
                    </td>
                    <td className="py-2 px-3 border border-slate-300 text-right font-mono-num">
                      {item.jumlah} {item.satuan}
                    </td>
                    <td
                      className={`py-2 px-3 border border-slate-300 font-bold ${
                        item.kondisi === 'Rusak Berat'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {item.kondisi}
                    </td>
                    <td className="py-2 px-3 border border-slate-300 text-right font-mono-num font-bold">
                      {item.urgensiPerbaikan}%
                    </td>
                    <td className="py-2 px-3 border border-slate-300 text-slate-700">
                      {item.keterangan || '-'}
                    </td>
                    <td className="py-2 px-3 border border-slate-300 text-right font-mono-num font-semibold">
                      {formatRupiah(item.totalHarga)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Signature Block */}
        <div className="mt-10 grid grid-cols-2 gap-8 text-center text-xs sm:text-sm text-slate-800">
          <div>
            <div>Mengetahui,</div>
            <div className="font-bold mt-0.5">Kepala Sekolah</div>
            <div className="h-16" />
            <div className="font-bold underline decoration-slate-400 underline-offset-4">
              {effectiveSchool.namaKepalaSekolah}
            </div>
            {effectiveSchool.nipKepalaSekolah && (
              <div className="text-xs text-slate-600 font-mono-num mt-0.5">
                NIP. {effectiveSchool.nipKepalaSekolah}
              </div>
            )}
          </div>

          <div>
            <div>{tanggalCetak}</div>
            <div className="font-bold mt-0.5">Operator Sarpras Sekolah</div>
            <div className="h-16" />
            <div className="font-bold underline decoration-slate-400 underline-offset-4">
              {effectiveSchool.namaOperator}
            </div>
            {effectiveSchool.nipOperator && (
              <div className="text-xs text-slate-600 font-mono-num mt-0.5">
                NIP. {effectiveSchool.nipOperator}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
