import * as XLSX from 'xlsx';
import { RepairRequest, SarprasItem, SchoolProfile } from '../types/sarpras';
import {
  groupSarprasByField,
  isAuditReady,
  parseImportedRows,
} from './sarprasLogic';

export const EXCEL_EXPORT_FILENAME = 'SIPRAS_Data_Sarpras.xlsx';

function sanitizeExcelText(value: unknown): string {
  // Remove XML 1.0 invalid control chars so Excel and WPS never show repair warnings
  return String(value ?? '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
}

function applyCurrencyFormat(
  ws: XLSX.WorkSheet,
  colIndices: number[],
  startRow: number,
  endRow: number,
) {
  for (let r = startRow; r <= endRow; r++) {
    for (const c of colIndices) {
      const cellRef = XLSX.utils.encode_cell({ r, c });
      const cell = ws[cellRef];
      if (cell && typeof cell.v === 'number') {
        cell.t = 'n';
        cell.z = '#,##0';
      }
    }
  }
}

export function buildApprovedRepairsSheet(
  repairs: RepairRequest[],
  schoolName: string,
): XLSX.WorkSheet {
  const header = [
    'No',
    'Tanggal Pengajuan',
    'Nama Barang',
    'Kode / NUP',
    'Ruangan',
    'Judul Pengajuan',
    'Deskripsi Kerusakan',
    'Prioritas',
    'Estimasi Biaya (Rp)',
    'Pengaju',
    'Status',
    'Catatan Kepala Sekolah',
  ];
  const rows = repairs.map((r, idx) => [
    idx + 1,
    sanitizeExcelText(r.tanggalPengajuan),
    sanitizeExcelText(r.namaBarang),
    sanitizeExcelText(r.kodeBarang),
    sanitizeExcelText(r.ruangan),
    sanitizeExcelText(r.judulPengajuan),
    sanitizeExcelText(r.deskripsiKerusakan),
    sanitizeExcelText(r.prioritas),
    r.estimasiBiaya,
    sanitizeExcelText(r.pengaju),
    sanitizeExcelText(r.status),
    sanitizeExcelText(r.catatanKepsek || '-'),
  ]);
  const totalBiaya = repairs.reduce((s, r) => s + r.estimasiBiaya, 0);
  const aoa = [
    [`LAPORAN PENGAJUAN PERBAIKAN DISETUJUI KEPALA SEKOLAH - ${schoolName}`],
    [],
    header,
    ...rows,
    ['', '', 'TOTAL ESTIMASI BIAYA PERBAIKAN', '', '', '', '', '', totalBiaya, '', '', ''],
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [
    { wch: 5 },
    { wch: 16 },
    { wch: 24 },
    { wch: 18 },
    { wch: 16 },
    { wch: 26 },
    { wch: 32 },
    { wch: 12 },
    { wch: 20 },
    { wch: 16 },
    { wch: 28 },
    { wch: 30 },
  ];
  ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 11 } }];
  applyCurrencyFormat(ws, [8], 3, 3 + rows.length);
  return ws;
}

export function buildSarprasWorkbook(
  items: SarprasItem[],
  school: SchoolProfile,
  approvedRepairs?: RepairRequest[],
): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const schoolName = sanitizeExcelText(school.namaSekolah || 'SEKOLAH');

  // Sheet 1: Data Sarpras
  const header1 = [
    'No',
    'Nama Barang',
    'Kode Barang / NUP',
    'Kategori',
    'Ruangan / Lokasi',
    'Merk',
    'Spesifikasi Singkat',
    'Tahun Pengadaan',
    'Jumlah',
    'Satuan',
    'Harga Satuan (Rp)',
    'Total Harga (Rp)',
    'Sumber Dana',
    'Kondisi',
    'Urgensi Perbaikan (%)',
    'Penanggung Jawab',
    'Status Audit',
    'Keterangan / Riwayat',
  ];

  const rows1 = items.map((item, idx) => [
    idx + 1,
    sanitizeExcelText(item.namaBarang),
    sanitizeExcelText(item.kodeBarang),
    sanitizeExcelText(item.kategori),
    sanitizeExcelText(item.ruangan),
    sanitizeExcelText(item.merk || '-'),
    sanitizeExcelText(item.spesifikasi || '-'),
    sanitizeExcelText(item.tahunPengadaan),
    item.jumlah,
    sanitizeExcelText(item.satuan),
    item.hargaSatuan,
    item.totalHarga,
    sanitizeExcelText(item.sumberDana),
    sanitizeExcelText(item.kondisi),
    item.urgensiPerbaikan,
    sanitizeExcelText(item.penanggungJawab),
    isAuditReady(item.kelengkapan) ? 'Lengkap - Siap Audit' : 'Belum Lengkap',
    sanitizeExcelText(item.keterangan || '-'),
  ]);

  const totalUnit = items.reduce((s, i) => s + i.jumlah, 0);
  const totalNilai = items.reduce((s, i) => s + i.totalHarga, 0);

  const aoa1 = [
    [`LAPORAN DATA SARANA & PRASARANA - ${schoolName}`],
    [
      `NPSN: ${sanitizeExcelText(school.npsn || '-')} | Tahun Pelajaran: ${sanitizeExcelText(school.tahunPelajaran || '2025/2026')} | Email: ${sanitizeExcelText(school.emailSekolah || '-')} | Alamat: ${sanitizeExcelText(school.alamatSekolah || '-')} | Operator: ${sanitizeExcelText(school.namaOperator || '-')}`,
    ],
    [],
    header1,
    ...rows1,
    [
      '',
      'TOTAL KESELURUHAN',
      '',
      '',
      '',
      '',
      '',
      '',
      totalUnit,
      'Unit/Item',
      '',
      totalNilai,
      '',
      '',
      '',
      '',
      '',
      '',
    ],
  ];

  const ws1 = XLSX.utils.aoa_to_sheet(aoa1);
  ws1['!cols'] = [
    { wch: 5 },
    { wch: 28 },
    { wch: 20 },
    { wch: 20 },
    { wch: 18 },
    { wch: 18 },
    { wch: 36 },
    { wch: 14 },
    { wch: 10 },
    { wch: 10 },
    { wch: 18 },
    { wch: 20 },
    { wch: 18 },
    { wch: 14 },
    { wch: 16 },
    { wch: 18 },
    { wch: 20 },
    { wch: 32 },
  ];
  ws1['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 17 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 17 } },
  ];
  applyCurrencyFormat(ws1, [10, 11], 4, 4 + rows1.length);
  XLSX.utils.book_append_sheet(wb, ws1, 'Data Sarpras');

  // Sheet 2: Rekap Kategori
  const rekapCat = groupSarprasByField(items, 'kategori');
  const header2 = [
    'No',
    'Kategori',
    'Jumlah Jenis Barang',
    'Total Kuantitas',
    'Kondisi Baik',
    'Rusak Ringan',
    'Rusak Berat',
    'Total Nilai Aset (Rp)',
  ];
  const rows2 = rekapCat.map((r, idx) => [
    idx + 1,
    sanitizeExcelText(r.namaGrup),
    r.jumlahJenis,
    r.totalUnit,
    r.baik,
    r.rusakRingan,
    r.rusakBerat,
    r.totalNilai,
  ]);
  const aoa2 = [
    [`REKAPITULASI SARPRAS PER KATEGORI - ${schoolName}`],
    [],
    header2,
    ...rows2,
    [
      '',
      'TOTAL',
      rekapCat.reduce((s, r) => s + r.jumlahJenis, 0),
      rekapCat.reduce((s, r) => s + r.totalUnit, 0),
      rekapCat.reduce((s, r) => s + r.baik, 0),
      rekapCat.reduce((s, r) => s + r.rusakRingan, 0),
      rekapCat.reduce((s, r) => s + r.rusakBerat, 0),
      rekapCat.reduce((s, r) => s + r.totalNilai, 0),
    ],
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(aoa2);
  ws2['!cols'] = [
    { wch: 5 },
    { wch: 26 },
    { wch: 18 },
    { wch: 16 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 22 },
  ];
  ws2['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 7 } }];
  applyCurrencyFormat(ws2, [7], 3, 3 + rows2.length);
  XLSX.utils.book_append_sheet(wb, ws2, 'Rekap Kategori');

  // Sheet 3: Rekap Ruangan
  const rekapRoom = groupSarprasByField(items, 'ruangan');
  const header3 = [
    'No',
    'Ruangan / Lokasi',
    'Jumlah Jenis Barang',
    'Total Kuantitas',
    'Kondisi Baik',
    'Rusak Ringan',
    'Rusak Berat',
    'Total Nilai Aset (Rp)',
  ];
  const rows3 = rekapRoom.map((r, idx) => [
    idx + 1,
    sanitizeExcelText(r.namaGrup),
    r.jumlahJenis,
    r.totalUnit,
    r.baik,
    r.rusakRingan,
    r.rusakBerat,
    r.totalNilai,
  ]);
  const aoa3 = [
    [`REKAPITULASI SARPRAS PER RUANGAN - ${schoolName}`],
    [],
    header3,
    ...rows3,
    [
      '',
      'TOTAL',
      rekapRoom.reduce((s, r) => s + r.jumlahJenis, 0),
      rekapRoom.reduce((s, r) => s + r.totalUnit, 0),
      rekapRoom.reduce((s, r) => s + r.baik, 0),
      rekapRoom.reduce((s, r) => s + r.rusakRingan, 0),
      rekapRoom.reduce((s, r) => s + r.rusakBerat, 0),
      rekapRoom.reduce((s, r) => s + r.totalNilai, 0),
    ],
  ];
  const ws3 = XLSX.utils.aoa_to_sheet(aoa3);
  ws3['!cols'] = ws2['!cols'];
  ws3['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 7 } }];
  applyCurrencyFormat(ws3, [7], 3, 3 + rows3.length);
  XLSX.utils.book_append_sheet(wb, ws3, 'Rekap Ruangan');

  if (approvedRepairs && approvedRepairs.length > 0) {
    const ws4 = buildApprovedRepairsSheet(approvedRepairs, schoolName);
    XLSX.utils.book_append_sheet(wb, ws4, 'Perbaikan Disetujui');
  }

  return wb;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function exportSarprasToExcel(
  items: SarprasItem[],
  school: SchoolProfile,
  approvedRepairs?: RepairRequest[],
): void {
  const wb = buildSarprasWorkbook(items, school, approvedRepairs);
  const out = XLSX.write(wb, {
    type: 'array',
    bookType: 'xlsx',
    compression: true,
  });
  const blob = new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, EXCEL_EXPORT_FILENAME);
}

export function exportApprovedRepairsToExcel(
  approvedRepairs: RepairRequest[],
  school: SchoolProfile,
): void {
  const wb = XLSX.utils.book_new();
  const schoolName = sanitizeExcelText(school.namaSekolah || 'SEKOLAH');
  const ws = buildApprovedRepairsSheet(approvedRepairs, schoolName);
  XLSX.utils.book_append_sheet(wb, ws, 'Perbaikan Disetujui');
  const out = XLSX.write(wb, {
    type: 'array',
    bookType: 'xlsx',
    compression: true,
  });
  const blob = new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, EXCEL_EXPORT_FILENAME);
}

export function downloadExcelImportTemplate(): void {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    [
      'Nama Barang',
      'Kode Barang',
      'Kategori',
      'Ruangan',
      'Merk',
      'Spesifikasi',
      'Tahun Pengadaan',
      'Jumlah',
      'Satuan',
      'Harga Satuan',
      'Sumber Dana',
      'Kondisi',
      'Penanggung Jawab',
      'Keterangan',
    ],
    [
      'Komputer PC Praktik',
      '02.06.03.02.099',
      'Alat Praktik Kejuruan',
      'Lab Komputer 1',
      'Lenovo',
      'Intel Core i5, RAM 8GB, SSD 512GB',
      '2025',
      5,
      'Unit',
      8000000,
      'BOS Kinerja',
      'Baik',
      'Operator',
      'Pengadaan baru Lab TKJ',
    ],
  ]);
  ws['!cols'] = [
    { wch: 24 },
    { wch: 18 },
    { wch: 20 },
    { wch: 16 },
    { wch: 14 },
    { wch: 30 },
    { wch: 14 },
    { wch: 10 },
    { wch: 10 },
    { wch: 16 },
    { wch: 16 },
    { wch: 14 },
    { wch: 18 },
    { wch: 26 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Template Import');
  const buf = XLSX.write(wb, {
    type: 'array',
    bookType: 'xlsx',
    compression: true,
  });
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, 'Template_Import_SIPRAS.xlsx');
}

export async function readExcelFileToSarpras(
  file: File,
  defaultSchool: SchoolProfile,
): Promise<SarprasItem[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName =
    workbook.SheetNames.find((n) => n.toLowerCase().includes('data')) ??
    workbook.SheetNames[0];
  if (!sheetName) return [];

  const ws = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, {
    header: 1,
    defval: '',
  });
  let headerRowIdx = 0;
  for (let i = 0; i < Math.min(matrix.length, 8); i++) {
    const rowStr = (matrix[i] || []).map((c) => String(c).toLowerCase()).join('|');
    if (rowStr.includes('nama barang') || rowStr.includes('kode barang')) {
      headerRowIdx = i;
      break;
    }
  }

  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
    range: headerRowIdx,
    defval: '',
  });
  return parseImportedRows(rawRows, defaultSchool);
}
