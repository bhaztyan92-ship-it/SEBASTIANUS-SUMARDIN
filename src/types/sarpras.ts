export type KategoriSarpras =
  | 'Ruang Kelas'
  | 'Laboratorium'
  | 'Perpustakaan'
  | 'UKS'
  | 'Toilet'
  | 'Kantin'
  | 'Lapangan'
  | 'Meubelair'
  | 'Elektronik'
  | 'Alat Praktik Kejuruan'
  | 'Kendaraan'
  | 'Lainnya';

export type RuanganSarpras =
  | 'Kelas X'
  | 'Kelas XI'
  | 'Kelas XII'
  | 'Lab Komputer 1'
  | 'Lab Komputer 2'
  | 'Lab IPA'
  | 'Perpustakaan'
  | 'UKS'
  | 'Ruang Guru'
  | 'Ruang TU'
  | 'Gudang'
  | 'Lainnya';

export type SatuanSarpras = 'Unit' | 'Buah' | 'Set' | 'Paket';

export type SumberDanaSarpras =
  | 'BOS Reguler'
  | 'BOS Kinerja'
  | 'DAK'
  | 'Bantuan Pemerintah'
  | 'Hibah'
  | 'Komite'
  | 'Lainnya';

export type KondisiSarpras = 'Baik' | 'Rusak Ringan' | 'Rusak Berat';

export type PenanggungJawabSarpras =
  | 'Operator'
  | 'Kepala Sekolah'
  | 'Guru Mapel'
  | 'TU'
  | 'Penjaga Sekolah';

export type JenisLaporan = 'kategori' | 'ruangan' | 'rusak' | 'perbaikan_disetujui';

export type ActiveTab =
  | 'beranda'
  | 'input'
  | 'data'
  | 'laporan'
  | 'pengajuan'
  | 'pengaturan';

export type ThemeColorId = 'navy' | 'green' | 'maroon' | 'purple';

export interface AppPreferences {
  themeColor: ThemeColorId;
  notifyNewRequests: boolean;
  darkMode: boolean;
  showPhotosInTable: boolean;
  lastBackupAt?: string;
}

export type UserRole = 'operator' | 'kepsek' | 'tamu';

export interface UserAccount {
  username: string;
  password: string;
  name: string;
  role: UserRole;
}

export interface ActiveSession {
  username: string;
  name: string;
  role: UserRole;
}

export type RepairPriority = 'Rendah' | 'Sedang' | 'Mendesak';

export type RepairStatus =
  | 'Menunggu Persetujuan Kepsek'
  | 'Disetujui Kepsek - Siap Dikerjakan'
  | 'Ditolak'
  | 'Selesai Diperbaiki';

export interface RepairRequest {
  id: string;
  itemId: string;
  namaBarang: string;
  kodeBarang: string;
  ruangan: string;
  kondisiAwal: KondisiSarpras;
  judulPengajuan: string;
  deskripsiKerusakan: string;
  estimasiBiaya: number;
  prioritas: RepairPriority;
  fotoKerusakanDataUrl: string;
  tanggalPengajuan: string;
  pengaju: string;
  status: RepairStatus;
  catatanKepsek: string;
  createdAt: string;
  updatedAt: string;
}

export type DeletionStatus =
  | 'Menunggu Hapus - Persetujuan Kepsek'
  | 'Disetujui Hapus'
  | 'Ditolak Hapus';

export interface DeletionRequest {
  id: string;
  itemId: string;
  namaBarang: string;
  kodeBarang: string;
  ruangan: string;
  nilaiAset: number;
  alasanPenghapusan: string;
  pengaju: string;
  tanggalPengajuan: string;
  status: DeletionStatus;
  catatanKepsek: string;
  createdAt: string;
  updatedAt: string;
}

export interface SchoolProfile {
  namaSekolah: string;
  namaKopSekolah?: string;
  pemerintahDaerah?: string;
  dinasPendidikan?: string;
  cabangDinas?: string;
  wilayahCabang?: string;
  emailSekolah?: string;
  npsn: string;
  alamatSekolah: string;
  kecamatan?: string;
  kabupaten?: string;
  provinsi?: string;
  tahunPelajaran: string;
  semester?: 'Ganjil' | 'Genap';
  namaOperator: string;
  nipOperator?: string;
  namaKepalaSekolah: string;
  nipKepalaSekolah?: string;
  jumlahGuru?: number;
  jumlahSiswa?: number;
  jumlahRombel?: number;
  logoDataUrl?: string;
  logoDaerahDataUrl?: string;
  fotoSekolahDataUrl?: string;
  loginBgDataUrl?: string;
}

export interface ActivityLogEntry {
  id: string;
  actor: string;
  description: string;
  createdAt: string;
  type: 'input' | 'upload' | 'repair' | 'approve' | 'settings';
}

export interface KelengkapanDokumen {
  adaFaktur: boolean;
  adaFoto: boolean;
  adaBeritaAcara: boolean;
  adaLabelKode: boolean;
}

export interface SarprasItem {
  id: string;
  school: SchoolProfile;
  namaBarang: string;
  kodeBarang: string;
  kategori: KategoriSarpras;
  ruangan: RuanganSarpras;
  merk: string;
  spesifikasi: string;
  tahunPengadaan: string;
  jumlah: number;
  satuan: SatuanSarpras;
  hargaSatuan: number;
  totalHarga: number;
  sumberDana: SumberDanaSarpras;
  kondisi: KondisiSarpras;
  fotoDataUrl: string;
  kelengkapan: KelengkapanDokumen;
  urgensiPerbaikan: number; // 0 - 100
  penanggungJawab: PenanggungJawabSarpras;
  keterangan: string;
  catatanKepsek?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SarprasFormState {
  school: SchoolProfile;
  namaBarang: string;
  kodeBarang: string;
  kategori: KategoriSarpras;
  ruangan: RuanganSarpras;
  merk: string;
  spesifikasi: string;
  tahunPengadaan: string;
  jumlah: number;
  satuan: SatuanSarpras;
  hargaSatuan: number;
  sumberDana: SumberDanaSarpras;
  kondisi: KondisiSarpras;
  fotoDataUrl: string;
  kelengkapan: KelengkapanDokumen;
  urgensiPerbaikan: number;
  penanggungJawab: PenanggungJawabSarpras;
  keterangan: string;
}

export interface SarprasFilter {
  search: string;
  kategori: string;
  kondisi: string;
  ruangan: string;
  tahun: string;
  sumberDana: string;
}

export interface RekapGroupRow {
  namaGrup: string;
  jumlahJenis: number;
  totalUnit: number;
  baik: number;
  rusakRingan: number;
  rusakBerat: number;
  totalNilai: number;
}

export interface SarprasStats {
  totalJenis: number;
  totalUnit: number;
  kondisiBaikCount: number;
  kondisiBaikUnit: number;
  rusakRinganCount: number;
  rusakRinganUnit: number;
  rusakBeratCount: number;
  rusakBeratUnit: number;
  totalNilaiAset: number;
  siapAuditCount: number;
}

export const KATEGORI_OPTIONS: KategoriSarpras[] = [
  'Ruang Kelas',
  'Laboratorium',
  'Perpustakaan',
  'UKS',
  'Toilet',
  'Kantin',
  'Lapangan',
  'Meubelair',
  'Elektronik',
  'Alat Praktik Kejuruan',
  'Kendaraan',
  'Lainnya',
];

export const RUANGAN_OPTIONS: RuanganSarpras[] = [
  'Kelas X',
  'Kelas XI',
  'Kelas XII',
  'Lab Komputer 1',
  'Lab Komputer 2',
  'Lab IPA',
  'Perpustakaan',
  'UKS',
  'Ruang Guru',
  'Ruang TU',
  'Gudang',
  'Lainnya',
];

export const SATUAN_OPTIONS: SatuanSarpras[] = ['Unit', 'Buah', 'Set', 'Paket'];

export const SUMBER_DANA_OPTIONS: SumberDanaSarpras[] = [
  'BOS Reguler',
  'BOS Kinerja',
  'DAK',
  'Bantuan Pemerintah',
  'Hibah',
  'Komite',
  'Lainnya',
];

export const KONDISI_OPTIONS: KondisiSarpras[] = [
  'Baik',
  'Rusak Ringan',
  'Rusak Berat',
];

export const PENANGGUNG_JAWAB_OPTIONS: PenanggungJawabSarpras[] = [
  'Operator',
  'Kepala Sekolah',
  'Guru Mapel',
  'TU',
  'Penjaga Sekolah',
];

export const TAHUN_PELAJARAN_OPTIONS: string[] = [
  '2024/2025',
  '2025/2026',
  '2026/2027',
];

export const REPAIR_PRIORITY_OPTIONS: RepairPriority[] = [
  'Rendah',
  'Sedang',
  'Mendesak',
];
