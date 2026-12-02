import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  GraduationCap,
  History,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Monitor,
  Plus,
  Settings,
  Table2,
  Upload,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import schoolCampusImg from '../assets/images/school_campus_building_1796184458991.jpg';
import {
  ActiveSession,
  ActiveTab,
  ActivityLogEntry,
  SarprasItem,
  SchoolProfile,
  ThemeColorId,
} from '../types/sarpras';
import {
  THEME_PRESETS,
  formatRelativeActivityTime,
  formatRoleGreeting,
  getTopUrgentDamagedItems,
} from '../utils/authAndWorkflowLogic';
import {
  computeStats,
  formatRupiah,
  groupSarprasByField,
  resolveKopSuratLines,
} from '../utils/sarprasLogic';
import { AssetThumb } from './AssetThumb';
import { ChartsPanel } from './ChartsPanel';
import { DefaultNttEmblem, DefaultSchoolEmblem } from './KopSuratBanner';

interface BerandaTabProps {
  session: ActiveSession | null;
  themeColor: ThemeColorId;
  school: SchoolProfile;
  items: SarprasItem[];
  pendingCount: number;
  activities: ActivityLogEntry[];
  onNavigateTab: (tab: ActiveTab) => void;
  onViewDamagedItems: () => void;
  onTriggerUploadExcel: () => void;
  onRequestRepairForItem: (itemId: string) => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export const BerandaTab: React.FC<BerandaTabProps> = ({
  session,
  themeColor,
  school,
  items,
  pendingCount,
  activities,
  onNavigateTab,
  onViewDamagedItems,
  onTriggerUploadExcel,
  onRequestRepairForItem,
  onOpenLogin,
  onLogout,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [campusImgFailed, setCampusImgFailed] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const theme = THEME_PRESETS[themeColor] ?? THEME_PRESETS.navy;
  const kop = useMemo(() => resolveKopSuratLines(school), [school]);
  const stats = useMemo(() => computeStats(items), [items]);
  const categoryGroups = useMemo(
    () => groupSarprasByField(items, 'kategori'),
    [items],
  );
  const urgentItems = useMemo(
    () => getTopUrgentDamagedItems(items, 5),
    [items],
  );

  const baikPercent =
    stats.totalUnit > 0
      ? Math.round((stats.kondisiBaikUnit / stats.totalUnit) * 100)
      : 0;
  const damagedUnitTotal = stats.rusakRinganUnit + stats.rusakBeratUnit;

  const formattedDate = now.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const formattedTime = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const schoolPhotoSrc = school.fotoSekolahDataUrl || schoolCampusImg;
  const latestActivities = activities.slice(0, 5);
  const schoolDisplayName = school.namaSekolah?.trim() || 'SMKN 1 Lembor Selatan';

  const quickMenuCards = [
    {
      id: 'input',
      title: 'Input Sarpras',
      desc: 'Tambah Barang Baru',
      icon: Plus,
      iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      onClick: () => onNavigateTab('input'),
    },
    {
      id: 'upload',
      title: 'Upload Excel',
      desc: 'Upload Data Massal',
      icon: Upload,
      iconBg: 'bg-blue-50 text-blue-700 border-blue-200',
      onClick: onTriggerUploadExcel,
    },
    {
      id: 'data',
      title: 'Data Sarpras',
      desc: 'Lihat & Cari Barang',
      icon: Table2,
      iconBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      onClick: () => onNavigateTab('data'),
    },
    {
      id: 'pengajuan',
      title: 'Pengajuan Perbaikan',
      desc: 'Ajukan Perbaikan Barang Rusak',
      icon: Wrench,
      iconBg: 'bg-amber-50 text-amber-700 border-amber-200',
      badge: pendingCount,
      onClick: () => onNavigateTab('pengajuan'),
    },
    {
      id: 'laporan',
      title: 'Download Laporan',
      desc: 'Download Excel, Word & PDF',
      icon: Download,
      iconBg: 'bg-violet-50 text-violet-700 border-violet-200',
      onClick: () => onNavigateTab('laporan'),
    },
    {
      id: 'pengaturan',
      title: 'Pengaturan',
      desc: 'Ganti Logo, Nama Sekolah, Sandi',
      icon: Settings,
      iconBg: 'bg-slate-100 text-slate-700 border-slate-300',
      onClick: () => onNavigateTab('pengaturan'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* 2. HERO / BANNER UTAMA BERANDA */}
      <section
        aria-label="Banner Utama Beranda SIPRAS"
        data-hero-banner="true"
        style={{
          background: `linear-gradient(125deg, ${theme.headerBg} 0%, ${theme.primaryBg} 100%)`,
        }}
        className="relative rounded-2xl overflow-hidden text-white shadow-md border border-white/10"
      >
        {/* Background photo samar + dark scrim */}
        {!campusImgFailed && (
          <img
            src={schoolPhotoSrc}
            alt={`Lingkungan ${schoolDisplayName}`}
            referrerPolicy="no-referrer"
            onError={() => setCampusImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-luminosity pointer-events-none"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#091833]/85 via-[#0f2b5c]/75 to-[#163f80]/65 pointer-events-none"
        />

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Kiri Banner */}
          <div className="lg:col-span-7 space-y-4">
            {/* Auth status strip on Hero */}
            <div className="flex flex-wrap items-center gap-2.5">
              {session ? (
                <div className="inline-flex flex-wrap items-center gap-2 rounded-lg bg-white/15 border border-white/20 px-3 py-1.5 text-xs font-semibold text-white">
                  <span data-testid="beranda-greeting">{formatRoleGreeting(session)}</span>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold shadow-xs cursor-pointer transition-colors"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>LOGIN OPERATOR / KEPSEK</span>
                </button>
              )}
              <span className="text-xs text-blue-100/90 font-medium">
                {kop.cabangDinas}
              </span>
            </div>

            <div>
              <h2 className="text-[28px] sm:text-[32px] font-extrabold tracking-tight text-white leading-tight [text-wrap:balance]">
                Selamat Datang di SIPRAS
              </h2>
              <p className="text-base sm:text-[18px] font-semibold text-blue-100 mt-1">
                Sistem Informasi Sarana Prasarana
              </p>
              <p className="text-xs sm:text-sm text-blue-100/90 mt-2.5 leading-relaxed max-w-2xl">
                Pendataan, Pengelolaan, dan Pelaporan Sarpras {schoolDisplayName} - Cepat, Akurat, Siap Audit BOS &amp; DAK, Terhubung Langsung ke {kop.cabangDinas}
              </p>
            </div>

            {/* 3 Tombol Besar */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigateTab('input')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs sm:text-[13px] font-extrabold shadow-sm cursor-pointer whitespace-nowrap transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>MULAI INPUT SARPRAS</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('data')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-blue-50 text-[#0c1e3e] text-xs sm:text-[13px] font-extrabold shadow-sm cursor-pointer whitespace-nowrap transition-colors"
              >
                <Table2 className="w-4 h-4" aria-hidden="true" />
                <span>LIHAT DATA SARPRAS</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('laporan')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-[13px] font-extrabold shadow-sm cursor-pointer whitespace-nowrap transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                <span>DOWNLOAD LAPORAN</span>
              </button>
            </div>
          </div>

          {/* Kanan Banner: Kotak KOP Mini + Jam & Tanggal Otomatis */}
          <div className="lg:col-span-5">
            <div className="rounded-xl bg-white text-slate-900 p-4 sm:p-5 shadow-lg border border-blue-200/60 space-y-3">
              {/* KOP Mini */}
              <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2.5 pb-3 border-b-2 border-[#0c1e3e]">
                <div className="shrink-0">
                  {school.logoDaerahDataUrl ? (
                    <img
                      src={school.logoDaerahDataUrl}
                      alt="Logo Provinsi NTT"
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 object-contain"
                    />
                  ) : (
                    <DefaultNttEmblem sizeClass="w-10 h-10" />
                  )}
                </div>

                <div className="text-center leading-tight min-w-0">
                  <div className="text-[10px] font-bold text-[#0c1e3e] uppercase">
                    {kop.pemerintahDaerah}
                  </div>
                  <div className="text-[10px] font-bold text-[#0c1e3e] uppercase">
                    {kop.dinasPendidikan}
                  </div>
                  <div className="text-[9.5px] font-bold text-blue-900 uppercase">
                    {kop.cabangDinas}
                  </div>
                  <div className="text-xs font-extrabold text-[#0c1e3e] uppercase mt-0.5 truncate">
                    {schoolDisplayName}
                  </div>
                  <div className="text-[9.5px] text-slate-600 truncate mt-0.5">
                    {kop.emailSekolah} · {kop.alamatLengkap}
                  </div>
                </div>

                <div className="shrink-0">
                  {school.logoDataUrl ? (
                    <img
                      src={school.logoDataUrl}
                      alt={`Logo ${schoolDisplayName}`}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-slate-300"
                    />
                  ) : (
                    <DefaultSchoolEmblem sizeClass="w-10 h-10" />
                  )}
                </div>
              </div>

              {/* Jam & Tanggal Hari Ini + Tahun Pelajaran */}
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 text-slate-700 font-semibold">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Clock className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                    <span data-testid="beranda-live-date" className="truncate">
                      {formattedDate}
                    </span>
                  </div>
                  <span
                    data-testid="beranda-live-clock"
                    className="font-mono-num text-sm font-extrabold text-[#0c1e3e] shrink-0"
                  >
                    {formattedTime}
                  </span>
                </div>

                <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">
                    Periode Aktif
                  </span>
                  <span className="text-[11px] sm:text-xs font-extrabold text-blue-800 font-mono-num text-right">
                    Tahun Pelajaran {school.tahunPelajaran || '2025/2026'} - Semester{' '}
                    {school.semester || 'Ganjil'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 4 KARTU STATISTIK CEPAT */}
      <section aria-label="Statistik Cepat Sarana Prasarana">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Kartu 1: Total Sarpras (Biru) */}
          <div className="bg-white rounded-xl border border-blue-200 p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-800">Total Sarpras</span>
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
                <Monitor className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div
              data-testid="beranda-stat-total"
              className="text-2xl font-extrabold text-[#0c1e3e] font-mono-num mt-2"
            >
              {stats.totalUnit}
            </div>
            <div className="text-xs text-slate-500 font-mono-num mt-1">
              {stats.totalJenis} jenis barang terdaftar
            </div>
          </div>

          {/* Kartu 2: Kondisi Baik (Hijau + %) */}
          <div className="bg-white rounded-xl border border-emerald-200 p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-800">Kondisi Baik</span>
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div
              data-testid="beranda-stat-baik"
              className="text-2xl font-extrabold text-emerald-700 font-mono-num mt-2"
            >
              {stats.kondisiBaikUnit}
            </div>
            <div className="text-xs font-bold text-emerald-700 font-mono-num mt-1">
              {baikPercent}% Baik ({stats.kondisiBaikCount} jenis)
            </div>
          </div>

          {/* Kartu 3: Rusak Ringan & Rusak Berat (Kuning & Merah + tombol Lihat Yang Rusak) */}
          <div className="bg-white rounded-xl border border-amber-200 p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-rose-800">
                Rusak Ringan &amp; Rusak Berat
              </span>
              <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div className="flex items-baseline gap-2.5 mt-2">
              <span
                data-testid="beranda-stat-rusak"
                className="text-2xl font-extrabold text-rose-700 font-mono-num"
              >
                {damagedUnitTotal}
              </span>
              <span className="text-xs font-mono-num text-amber-700 font-semibold">
                {stats.rusakRinganUnit} Ringan ·{' '}
                <span className="text-rose-700">{stats.rusakBeratUnit} Berat</span>
              </span>
            </div>
            <div className="mt-2">
              <button
                type="button"
                onClick={onViewDamagedItems}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer"
              >
                <span>Lihat Yang Rusak</span>
              </button>
            </div>
          </div>

          {/* Kartu 4: Total Nilai Aset (Ungu) */}
          <div className="bg-white rounded-xl border border-violet-200 p-4 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-violet-800">
                Total Nilai Aset
              </span>
              <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-700 flex items-center justify-center">
                <Wallet className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div
              data-testid="beranda-stat-nilai"
              className="text-xl sm:text-2xl font-extrabold text-violet-800 font-mono-num mt-2 truncate"
              title={formatRupiah(stats.totalNilaiAset)}
            >
              {formatRupiah(stats.totalNilaiAset)}
            </div>
            <div className="text-xs text-slate-500 font-mono-num mt-1">
              {stats.siapAuditCount} / {stats.totalJenis} siap audit BOS &amp; DAK
            </div>
          </div>
        </div>
      </section>

      {/* 4. MENU CEPAT / FITUR UTAMA (6 KARTU) */}
      <section aria-labelledby="heading-menu-cepat" className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2
              id="heading-menu-cepat"
              className="text-base sm:text-lg font-bold text-[#0c1e3e]"
            >
              Menu Cepat &amp; Fitur Utama
            </h2>
            <p className="text-xs text-slate-500">
              Pilih modul untuk langsung mulai bekerja tanpa memuat ulang halaman.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickMenuCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={card.onClick}
                className="text-left bg-white rounded-xl border border-slate-200 hover:border-blue-400 hover:shadow-sm p-4 transition-all cursor-pointer flex items-center justify-between gap-3 group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${card.iconBg}`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#0c1e3e] group-hover:text-blue-700 truncate">
                      {card.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 truncate">
                      {card.desc}
                    </div>
                  </div>
                </div>

                {typeof card.badge === 'number' && card.badge > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-xs font-extrabold font-mono-num shrink-0">
                    {card.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. INFORMASI SEKOLAH & SARPRAS (2 KOLOM) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Kolom Kiri: Profil Singkat Sekolah */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#0c1e3e]">
                  Profil Singkat Sekolah
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('pengaturan')}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Edit di Pengaturan
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-5 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[16/10]">
                {!campusImgFailed ? (
                  <img
                    src={schoolPhotoSrc}
                    alt={`Foto ${schoolDisplayName}`}
                    referrerPolicy="no-referrer"
                    onError={() => setCampusImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                    <Building2 className="w-8 h-8 mb-1" aria-hidden="true" />
                    <span className="text-xs font-semibold">{schoolDisplayName}</span>
                  </div>
                )}
              </div>

              <div className="sm:col-span-7 space-y-1.5 text-xs">
                <div className="text-sm font-extrabold text-[#0c1e3e]">
                  {schoolDisplayName}
                </div>
                <div className="text-slate-600 font-mono-num">
                  NPSN: <strong className="text-slate-900">{school.npsn || '-'}</strong>
                </div>
                <div className="text-slate-600">
                  Kepala Sekolah:{' '}
                  <strong className="text-slate-900">
                    {school.namaKepalaSekolah || '-'}
                  </strong>
                </div>
                <div className="text-slate-600 flex items-start gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{kop.emailSekolah || '-'}</span>
                </div>
                <div className="text-slate-600 flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{kop.alamatLengkap || '-'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-center">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
              <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                <Users className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                <span>Jumlah Guru</span>
              </div>
              <div className="text-lg font-extrabold font-mono-num text-[#0c1e3e] mt-0.5">
                {school.jumlahGuru ?? 42}
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
              <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                <GraduationCap className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Jumlah Siswa</span>
              </div>
              <div className="text-lg font-extrabold font-mono-num text-[#0c1e3e] mt-0.5">
                {school.jumlahSiswa ?? 540}
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
              <div className="text-[11px] text-slate-500">Jumlah Rombel</div>
              <div className="text-lg font-extrabold font-mono-num text-[#0c1e3e] mt-0.5">
                {school.jumlahRombel ?? 18}
              </div>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Sarpras Perlu Perhatian Segera */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#0c1e3e]">
                  Sarpras Perlu Perhatian Segera
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                Kondisi Rusak Berat Terbaru
              </span>
            </div>

            {urgentItems.length === 0 ? (
              <div
                data-testid="beranda-all-good"
                className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-2"
              >
                <CheckCircle2
                  className="w-8 h-8 text-emerald-600 mx-auto"
                  aria-hidden="true"
                />
                <div className="text-sm font-extrabold text-emerald-800">
                  Alhamdulillah, Semua Sarpras Dalam Kondisi Baik
                </div>
                <p className="text-xs text-emerald-700">
                  {items.length === 0
                    ? 'Belum ada barang Rusak Berat yang tercatat di sistem.'
                    : stats.rusakRinganCount > 0
                      ? `Tidak ada barang Rusak Berat. Terdapat ${stats.rusakRinganCount} jenis barang Rusak Ringan yang dapat dicek di Data Sarpras.`
                      : 'Seluruh inventaris sekolah terpantau aman dan siap menunjang pembelajaran.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {urgentItems.map((item) => (
                  <div
                    key={item.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AssetThumb
                        fotoDataUrl={item.fotoDataUrl}
                        namaBarang={item.namaBarang}
                        kategori={item.kategori}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 truncate">
                          {item.namaBarang}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {item.ruangan} ·{' '}
                          <span className="font-semibold text-rose-700">
                            Rusak Berat ({item.jumlah} {item.satuan})
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRequestRepairForItem(item.id)}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      Ajukan Perbaikan
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Menampilkan maks. 5 barang Rusak Berat terbaru</span>
            <button
              type="button"
              onClick={onViewDamagedItems}
              className="font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Lihat Semua Barang Rusak
            </button>
          </div>
        </div>
      </section>

      {/* 6. BAGIAN GRAFIK & AKTIVITAS TERAKHIR */}
      <section aria-label="Grafik dan Aktivitas Terakhir" className="space-y-6">
        <ChartsPanel categoryGroups={categoryGroups} stats={stats} />

        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <History className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-base font-bold text-[#0c1e3e]">
                  Aktivitas Terakhir
                </h2>
                <p className="text-xs text-slate-500">
                  5 catatan aktivitas input, upload Excel, dan persetujuan terbaru di SIPRAS.
                </p>
              </div>
            </div>
          </div>

          {latestActivities.length === 0 ? (
            <div className="p-6 text-center text-xs sm:text-sm text-slate-500">
              Belum ada aktivitas tercatat. Aktivitas akan muncul otomatis saat Operator atau Kepala Sekolah menambah data, mengunggah Excel, atau memproses pengajuan.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                    <th className="py-2.5 px-4 w-12 text-center">No</th>
                    <th className="py-2.5 px-4">Pelaku</th>
                    <th className="py-2.5 px-4">Aktivitas</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {latestActivities.map((act, idx) => (
                    <tr key={act.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 text-center font-mono-num text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-4 font-bold text-[#0c1e3e] whitespace-nowrap">
                        {act.actor}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700">{act.description}</td>
                      <td className="py-2.5 px-4 text-right font-mono-num text-xs text-slate-500 whitespace-nowrap">
                        {formatRelativeActivityTime(act.createdAt, now.getTime())}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* 7. FOOTER BERANDA (3 KOLOM) */}
      <footer
        style={{ backgroundColor: theme.headerBg }}
        className="rounded-2xl text-white overflow-hidden shadow-sm border border-white/10 no-print"
      >
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 border-b border-white/15">
          {/* Kolom 1: Logo + Nama Sekolah + Alamat + Email */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0 overflow-hidden p-0.5">
                {school.logoDataUrl ? (
                  <img
                    src={school.logoDataUrl}
                    alt={`Logo ${schoolDisplayName}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <DefaultSchoolEmblem sizeClass="w-9 h-9" />
                )}
              </div>
              <div className="font-extrabold text-sm leading-snug">
                {kop.namaSekolahKop}
              </div>
            </div>
            <p className="text-xs text-blue-100/90 leading-relaxed">
              {kop.alamatLengkap}
            </p>
            <p className="text-xs text-blue-200 font-medium">
              Email: {kop.emailSekolah}
            </p>
          </div>

          {/* Kolom 2: Link Cepat */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-200">
              Link Cepat
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm">
              {[
                { label: 'Beranda', tab: 'beranda' as const },
                { label: 'Input Sarpras', tab: 'input' as const },
                { label: 'Data Sarpras', tab: 'data' as const },
                { label: 'Laporan', tab: 'laporan' as const },
                { label: 'Pengaturan', tab: 'pengaturan' as const },
              ].map((lnk) => (
                <li key={lnk.tab}>
                  <button
                    type="button"
                    onClick={() => onNavigateTab(lnk.tab)}
                    className="text-blue-100 hover:text-white hover:underline cursor-pointer"
                  >
                    {lnk.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Kolom 3: Kontak */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-200">
              Kontak &amp; Instansi Pembina
            </div>
            <div className="space-y-1.5 text-xs text-blue-100/90 leading-relaxed">
              <div>
                <strong className="text-white">Email:</strong> {kop.emailSekolah}
              </div>
              <div>
                <strong className="text-white">Alamat:</strong> {kop.alamatLengkap}
              </div>
              <div>
                <strong className="text-white">Cabang Dinas:</strong> {kop.cabangDinas}
              </div>
              <div className="text-[11px] text-blue-200">{kop.wilayahCabang}</div>
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-blue-100">
          <div>
            © 2026 SIPRAS - {schoolDisplayName} | Dibuat untuk Pendataan Sarpras Berbasis Data
          </div>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kembali ke Atas</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
