import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Camera,
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  HelpCircle,
  ImagePlus,
  KeyRound,
  Lock,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ActiveSession,
  AppPreferences,
  DeletionRequest,
  RepairRequest,
  SarprasItem,
  SchoolProfile,
  TAHUN_PELAJARAN_OPTIONS,
  ThemeColorId,
  UserAccount,
} from '../types/sarpras';
import {
  RolePermissions,
  THEME_PRESETS,
  evaluatePasswordStrength,
} from '../utils/authAndWorkflowLogic';
import { compressImageFile } from '../utils/qrHelper';

interface SettingsTabProps {
  session: ActiveSession;
  permissions: RolePermissions;
  school: SchoolProfile;
  accounts: UserAccount[];
  preferences: AppPreferences;
  items: SarprasItem[];
  repairs: RepairRequest[];
  deletions: DeletionRequest[];
  onSaveSchoolIdentity: (nextSchool: SchoolProfile) => void;
  onRestoreDefaultLogo: () => void;
  onSelectThemeColor: (color: ThemeColorId) => void;
  onChangePasswordAndRelogin: (
    targetUsername: string,
    oldPassword: string,
    newPassword: string,
  ) => { ok: boolean; error?: string };
  onResetOperatorPassword: () => { ok: boolean; error?: string };
  onBackupData: () => void;
  onRestoreDataFile: (file: File) => void;
  onWipeAllData: () => void;
  onUpdatePreferences: (patch: Partial<AppPreferences>) => void;
  onNotifyError: (msg: string) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  session,
  permissions,
  school,
  accounts,
  preferences,
  items,
  repairs,
  deletions,
  onSaveSchoolIdentity,
  onRestoreDefaultLogo,
  onSelectThemeColor,
  onChangePasswordAndRelogin,
  onResetOperatorPassword,
  onBackupData,
  onRestoreDataFile,
  onWipeAllData,
  onUpdatePreferences,
  onNotifyError,
}) => {
  // Card 1: School Identity draft
  const [schoolDraft, setSchoolDraft] = useState<SchoolProfile>(() => ({
    namaSekolah: school.namaSekolah || '',
    namaKopSekolah: school.namaKopSekolah || '',
    pemerintahDaerah:
      school.pemerintahDaerah ?? 'PEMERINTAH PROVINSI NUSA TENGGARA TIMUR',
    dinasPendidikan:
      school.dinasPendidikan ?? 'DINAS PENDIDIKAN DAN KEBUDAYAAN',
    cabangDinas:
      school.cabangDinas ?? 'CABANG DINAS PENDIDIKAN WILAYAH VI',
    wilayahCabang:
      school.wilayahCabang ??
      '(KAB. MANGGARAI BARAT, KAB. MANGGARAI DAN KAB. MANGGARAI TIMUR)',
    emailSekolah: school.emailSekolah ?? 'smknlemborselatan966@gmail.com',
    npsn: school.npsn || '',
    alamatSekolah: school.alamatSekolah || '',
    kecamatan: school.kecamatan || '',
    kabupaten: school.kabupaten || '',
    provinsi: school.provinsi || '',
    tahunPelajaran: school.tahunPelajaran || '2025/2026',
    semester: school.semester || 'Ganjil',
    jumlahGuru: school.jumlahGuru ?? 42,
    jumlahSiswa: school.jumlahSiswa ?? 540,
    jumlahRombel: school.jumlahRombel ?? 18,
    namaOperator: school.namaOperator || '',
    nipOperator: school.nipOperator || '',
    namaKepalaSekolah: school.namaKepalaSekolah || '',
    nipKepalaSekolah: school.nipKepalaSekolah || '',
    logoDataUrl: school.logoDataUrl || '',
    logoDaerahDataUrl: school.logoDaerahDataUrl || '',
    fotoSekolahDataUrl: school.fotoSekolahDataUrl || '',
    loginBgDataUrl: school.loginBgDataUrl || '',
  }));

  const logoGalleryRef = useRef<HTMLInputElement>(null);
  const logoCameraRef = useRef<HTMLInputElement>(null);
  const logoDaerahGalleryRef = useRef<HTMLInputElement>(null);
  const schoolPhotoRef = useRef<HTMLInputElement>(null);
  const loginBgRef = useRef<HTMLInputElement>(null);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  // Card 2: Password Change
  const [selectedAccountUsername, setSelectedAccountUsername] = useState<string>(() =>
    session.role === 'kepsek' ? 'kepsek' : 'operator',
  );
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [showNewFieldEye, setShowNewFieldEye] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showForgotAdminModal, setShowForgotAdminModal] = useState(false);

  // Card 3: Data Wipe 2-step confirmation
  const [wipeStep, setWipeStep] = useState<0 | 1 | 2>(0);
  const [wipeConfirmText, setWipeConfirmText] = useState('');

  const pwdStrength = useMemo(
    () => evaluatePasswordStrength(newPassword),
    [newPassword],
  );

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 360, 0.85);
      const next = { ...schoolDraft, logoDataUrl: dataUrl };
      setSchoolDraft(next);
      onSaveSchoolIdentity(next);
    } catch {
      onNotifyError('Gagal memproses file logo. Gunakan gambar JPG atau PNG.');
    } finally {
      e.target.value = '';
    }
  };

  const handleLogoDaerahUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 360, 0.85);
      const next = { ...schoolDraft, logoDaerahDataUrl: dataUrl };
      setSchoolDraft(next);
      onSaveSchoolIdentity(next);
    } catch {
      onNotifyError('Gagal memproses file logo provinsi/daerah. Gunakan JPG atau PNG.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSchoolPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 960, 0.82);
      const next = { ...schoolDraft, fotoSekolahDataUrl: dataUrl };
      setSchoolDraft(next);
      onSaveSchoolIdentity(next);
    } catch {
      onNotifyError('Gagal memproses foto gedung sekolah. Gunakan gambar JPG atau PNG.');
    } finally {
      e.target.value = '';
    }
  };

  const handleLoginBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 1440, 0.85);
      const next = { ...schoolDraft, loginBgDataUrl: dataUrl };
      setSchoolDraft(next);
      onSaveSchoolIdentity(next);
    } catch {
      onNotifyError('Gagal memproses foto background login. Gunakan gambar JPG atau PNG.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmitSchool = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolDraft.namaSekolah.trim()) {
      onNotifyError('Nama Sekolah wajib diisi.');
      return;
    }
    onSaveSchoolIdentity(schoolDraft);
  };

  const handleRestoreLogoClick = () => {
    setSchoolDraft((prev) => ({
      ...prev,
      logoDataUrl: '',
      logoDaerahDataUrl: '',
    }));
    onRestoreDefaultLogo();
  };

  const handleSubmitPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPassword) {
      setPwdError('Password Lama wajib diisi.');
      return;
    }
    if (newPassword.trim().length < 6) {
      setPwdError('Password Baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwdError('Password Baru Tidak Sama!');
      return;
    }
    const res = onChangePasswordAndRelogin(
      selectedAccountUsername,
      oldPassword,
      newPassword,
    );
    if (!res.ok) {
      setPwdError(res.error || 'Gagal mengubah password.');
      return;
    }
    setPwdError(null);
    setOldPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
  };

  const handleRestoreFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onRestoreDataFile(file);
    e.target.value = '';
  };

  const theme = THEME_PRESETS[preferences.themeColor] ?? THEME_PRESETS.navy;
  const totalPengajuan = repairs.length + deletions.length;
  const formattedLastBackup = preferences.lastBackupAt
    ? new Date(preferences.lastBackupAt).toLocaleString('id-ID')
    : 'Belum pernah backup';

  return (
    <div className="space-y-6">
      {/* KARTU 1 - IDENTITAS SEKOLAH */}
      <section
        aria-labelledby="heading-kartu-identitas"
        className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="heading-kartu-identitas"
                className="text-lg font-bold text-[#0c1e3e]"
              >
                1. Identitas Sekolah, Logo &amp; Tema Warna
              </h2>
              <p className="text-xs text-slate-500">
                Perubahan nama sekolah dan logo langsung berlaku pada Header, Login, Dashboard, dan Kop Laporan Excel/Word/PDF.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmitSchool} className="mt-5 space-y-6">
          {/* Logo Sekolah Upload & Theme Selector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Logo Sekolah & Logo NTT */}
            <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="text-xs font-bold text-slate-800">
                Logo Sekolah &amp; Logo Daerah (Kop Surat)
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div className="w-20 h-20 rounded-full border-2 border-slate-300 bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
                  {schoolDraft.logoDataUrl ? (
                    <img
                      src={schoolDraft.logoDataUrl}
                      alt="Logo Sekolah"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Building2 className="w-9 h-9 text-slate-400" aria-hidden="true" />
                  )}
                </div>

                <div className="space-y-2 flex-1 min-w-[200px]">
                  <input
                    ref={logoGalleryRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <input
                    ref={logoCameraRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <input
                    ref={logoDaerahGalleryRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={handleLogoDaerahUpload}
                    className="hidden"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => logoGalleryRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                      <span>Upload Logo Sekolah</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => logoCameraRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-violet-600" aria-hidden="true" />
                      <span>Kamera</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => logoDaerahGalleryRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                      <span>Upload Logo Prov. NTT</span>
                    </button>
                    <input
                      ref={schoolPhotoRef}
                      type="file"
                      accept="image/png,image/jpeg,image/jpg"
                      onChange={handleSchoolPhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => schoolPhotoRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Upload Foto Sekolah</span>
                    </button>
                    <input
                      ref={loginBgRef}
                      type="file"
                      accept="image/png,image/jpeg,image/jpg"
                      onChange={handleLoginBgUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => loginBgRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
                      <span>Upload Background Login</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Disarankan rasio 1:1 untuk logo (JPG/PNG). Foto Sekolah tampil di Beranda, Background Login tampil di Halaman Login.
                  </p>
                </div>
              </div>
            </div>

            {/* Pilih Warna Tema */}
            <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <Palette className="w-4 h-4 text-violet-600" aria-hidden="true" />
                <span>PILIH WARNA TEMA</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(Object.keys(THEME_PRESETS) as ThemeColorId[]).map((colorId) => {
                  const preset = THEME_PRESETS[colorId];
                  const active = preferences.themeColor === colorId;
                  return (
                    <button
                      key={colorId}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectThemeColor(colorId)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-white ring-2 ring-blue-600/20 shadow-xs'
                          : 'border-slate-200 bg-white hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-5 h-5 rounded-md border border-black/15 shrink-0"
                          style={{ backgroundColor: preset.swatchHex }}
                        />
                        <span className="text-xs font-bold text-slate-800">
                          {preset.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500">
                Klik warna untuk langsung mengubah tampilan header atas dan tombol utama aplikasi.
              </p>
            </div>
          </div>

          {/* School Identity Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="set-nama-sekolah"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Nama Sekolah <span className="text-rose-600">*</span>
              </label>
              <input
                id="set-nama-sekolah"
                type="text"
                value={schoolDraft.namaSekolah}
                onChange={(e) =>
                  setSchoolDraft((p) => ({ ...p, namaSekolah: e.target.value }))
                }
                placeholder="Contoh: SMKN 1 Lembor Selatan"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-npsn"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                NPSN
              </label>
              <input
                id="set-npsn"
                type="text"
                value={schoolDraft.npsn}
                onChange={(e) =>
                  setSchoolDraft((p) => ({ ...p, npsn: e.target.value }))
                }
                placeholder="Contoh: 50308412"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-num text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-email-sekolah"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Email Sekolah (Kop Surat)
              </label>
              <input
                id="set-email-sekolah"
                type="email"
                value={schoolDraft.emailSekolah || ''}
                onChange={(e) =>
                  setSchoolDraft((p) => ({ ...p, emailSekolah: e.target.value }))
                }
                placeholder="smknlemborselatan966@gmail.com"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="set-pemerintah-daerah"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Instansi Pembina / Pemerintah Provinsi (Baris 1 Kop)
              </label>
              <input
                id="set-pemerintah-daerah"
                type="text"
                value={schoolDraft.pemerintahDaerah || ''}
                onChange={(e) =>
                  setSchoolDraft((p) => ({ ...p, pemerintahDaerah: e.target.value }))
                }
                placeholder="PEMERINTAH PROVINSI NUSA TENGGARA TIMUR"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-dinas-pendidikan"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Dinas Pendidikan (Baris 2 Kop)
              </label>
              <input
                id="set-dinas-pendidikan"
                type="text"
                value={schoolDraft.dinasPendidikan || ''}
                onChange={(e) =>
                  setSchoolDraft((p) => ({ ...p, dinasPendidikan: e.target.value }))
                }
                placeholder="DINAS PENDIDIKAN DAN KEBUDAYAAN"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-cabang-dinas"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Cabang Dinas (Baris 3 Kop)
              </label>
              <input
                id="set-cabang-dinas"
                type="text"
                value={schoolDraft.cabangDinas || ''}
                onChange={(e) =>
                  setSchoolDraft((p) => ({ ...p, cabangDinas: e.target.value }))
                }
                placeholder="CABANG DINAS PENDIDIKAN WILAYAH VI"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-wilayah-cabang"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Cakupan Wilayah Cabang (Baris 4 Kop)
              </label>
              <input
                id="set-wilayah-cabang"
                type="text"
                value={schoolDraft.wilayahCabang || ''}
                onChange={(e) =>
                  setSchoolDraft((p) => ({ ...p, wilayahCabang: e.target.value }))
                }
                placeholder="(KAB. MANGGARAI BARAT, KAB. MANGGARAI DAN KAB. MANGGARAI TIMUR)"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label
                htmlFor="set-alamat"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Alamat Lengkap Sekolah (Kop Surat)
              </label>
              <textarea
                id="set-alamat"
                rows={2}
                value={schoolDraft.alamatSekolah}
                onChange={(e) =>
                  setSchoolDraft((p) => ({ ...p, alamatSekolah: e.target.value }))
                }
                placeholder="Wae Mege-Desa Watu Tiri-Kec. Lembor Selatan-Kab. Manggarai Barat-Prov.NTT"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-kecamatan"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Kecamatan
              </label>
              <input
                id="set-kecamatan"
                type="text"
                value={schoolDraft.kecamatan || ''}
                onChange={(e) =>
                  setSchoolDraft((p) => ({ ...p, kecamatan: e.target.value }))
                }
                placeholder="Contoh: Lembor Selatan"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-kabupaten"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Kabupaten / Kota
              </label>
              <input
                id="set-kabupaten"
                type="text"
                value={schoolDraft.kabupaten || ''}
                onChange={(e) =>
                  setSchoolDraft((p) => ({ ...p, kabupaten: e.target.value }))
                }
                placeholder="Contoh: Manggarai Barat"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-provinsi"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Provinsi
              </label>
              <input
                id="set-provinsi"
                type="text"
                value={schoolDraft.provinsi || ''}
                onChange={(e) =>
                  setSchoolDraft((p) => ({ ...p, provinsi: e.target.value }))
                }
                placeholder="Contoh: Nusa Tenggara Timur"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-tahun-pelajaran"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Tahun Pelajaran
              </label>
              <select
                id="set-tahun-pelajaran"
                value={schoolDraft.tahunPelajaran}
                onChange={(e) =>
                  setSchoolDraft((p) => ({ ...p, tahunPelajaran: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {TAHUN_PELAJARAN_OPTIONS.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="set-nama-kepsek"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Nama Kepala Sekolah
              </label>
              <input
                id="set-nama-kepsek"
                type="text"
                value={schoolDraft.namaKepalaSekolah}
                onChange={(e) =>
                  setSchoolDraft((p) => ({
                    ...p,
                    namaKepalaSekolah: e.target.value,
                  }))
                }
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-nip-kepsek"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                NIP Kepala Sekolah
              </label>
              <input
                id="set-nip-kepsek"
                type="text"
                value={schoolDraft.nipKepalaSekolah || ''}
                onChange={(e) =>
                  setSchoolDraft((p) => ({
                    ...p,
                    nipKepalaSekolah: e.target.value,
                  }))
                }
                placeholder="Contoh: 196908121995121002"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-num text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-nama-operator"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Nama Operator
              </label>
              <input
                id="set-nama-operator"
                type="text"
                value={schoolDraft.namaOperator}
                onChange={(e) =>
                  setSchoolDraft((p) => ({ ...p, namaOperator: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-nip-operator"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                NIP Operator
              </label>
              <input
                id="set-nip-operator"
                type="text"
                value={schoolDraft.nipOperator || ''}
                onChange={(e) =>
                  setSchoolDraft((p) => ({ ...p, nipOperator: e.target.value }))
                }
                placeholder="Contoh: 199403152020121004"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-num text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-semester"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Semester Aktif (Beranda)
              </label>
              <select
                id="set-semester"
                value={schoolDraft.semester || 'Ganjil'}
                onChange={(e) =>
                  setSchoolDraft((p) => ({
                    ...p,
                    semester: e.target.value as 'Ganjil' | 'Genap',
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:col-span-2">
              <div>
                <label
                  htmlFor="set-jumlah-guru"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Jumlah Guru
                </label>
                <input
                  id="set-jumlah-guru"
                  type="number"
                  min={0}
                  value={schoolDraft.jumlahGuru ?? 42}
                  onChange={(e) =>
                    setSchoolDraft((p) => ({
                      ...p,
                      jumlahGuru: Math.max(0, parseInt(e.target.value, 10) || 0),
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono-num text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="set-jumlah-siswa"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Jumlah Siswa
                </label>
                <input
                  id="set-jumlah-siswa"
                  type="number"
                  min={0}
                  value={schoolDraft.jumlahSiswa ?? 540}
                  onChange={(e) =>
                    setSchoolDraft((p) => ({
                      ...p,
                      jumlahSiswa: Math.max(0, parseInt(e.target.value, 10) || 0),
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono-num text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="set-jumlah-rombel"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Jumlah Rombel
                </label>
                <input
                  id="set-jumlah-rombel"
                  type="number"
                  min={0}
                  value={schoolDraft.jumlahRombel ?? 18}
                  onChange={(e) =>
                    setSchoolDraft((p) => ({
                      ...p,
                      jumlahRombel: Math.max(0, parseInt(e.target.value, 10) || 0),
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono-num text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
            <button
              type="submit"
              style={{ backgroundColor: theme.primaryBg }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-white text-sm font-bold hover:opacity-95 transition-opacity cursor-pointer shadow-xs"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>SIMPAN IDENTITAS SEKOLAH</span>
            </button>

            <button
              type="button"
              onClick={handleRestoreLogoClick}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-sm font-bold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>KEMBALIKAN LOGO DEFAULT</span>
            </button>
          </div>
        </form>
      </section>

      {/* KARTU 2 - UBAH SANDI / PASSWORD */}
      <section
        aria-labelledby="heading-kartu-sandi"
        className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="heading-kartu-sandi"
                className="text-lg font-bold text-[#0c1e3e]"
              >
                2. Ubah Sandi / Password Akun
              </h2>
              <p className="text-xs text-slate-500">
                {session.role === 'operator'
                  ? 'Operator dapat mengubah password akun Operator sendiri (tidak dapat mengubah/mereset password Kepala Sekolah).'
                  : 'Kepala Sekolah dapat mengubah password Kepala Sekolah/Operator dan mereset password Operator ke default.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowForgotAdminModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer self-start sm:self-auto"
          >
            <HelpCircle className="w-4 h-4 text-blue-600" aria-hidden="true" />
            <span>Lupa Password? Hubungi Admin</span>
          </button>
        </div>

        {/* Tabel 2 Akun */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse border border-slate-200 rounded-lg text-sm">
            <thead>
              <tr className="bg-slate-50 text-xs font-bold text-slate-600">
                <th className="py-2.5 px-3 border-b border-slate-200 w-12 text-center">
                  No
                </th>
                <th className="py-2.5 px-3 border-b border-slate-200">Peran / Role</th>
                <th className="py-2.5 px-3 border-b border-slate-200">Username</th>
                <th className="py-2.5 px-3 border-b border-slate-200">Nama Akun</th>
                <th className="py-2.5 px-3 border-b border-slate-200">Hak Akses Ubah Sandi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accounts.map((acc, idx) => {
                const isKepsekAcc = acc.role === 'kepsek';
                const lockedForOperator = session.role === 'operator' && isKepsekAcc;
                return (
                  <tr key={acc.username}>
                    <td className="py-2.5 px-3 text-center font-mono-num text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-[#0c1e3e]">
                      {acc.role === 'operator' ? 'Operator' : 'Kepala Sekolah'}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-800">
                      {acc.username}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{acc.name}</td>
                    <td className="py-2.5 px-3 text-xs">
                      {lockedForOperator ? (
                        <span className="inline-flex items-center gap-1 text-slate-500 font-semibold">
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Terkunci untuk Operator</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Dapat Diubah</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Form Ubah Sandi */}
        <form onSubmit={handleSubmitPassword} className="space-y-4">
          {pwdError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{pwdError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="pwd-select-account"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Pilih Akun
              </label>
              <select
                id="pwd-select-account"
                value={selectedAccountUsername}
                onChange={(e) => {
                  setSelectedAccountUsername(e.target.value);
                  setPwdError(null);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="operator">Operator</option>
                <option
                  value="kepsek"
                  disabled={!permissions.canChangeKepsekPassword}
                >
                  Kepala Sekolah {!permissions.canChangeKepsekPassword ? '(Terkunci untuk Operator)' : ''}
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="pwd-username-readonly"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Username Lama (Otomatis)
              </label>
              <input
                id="pwd-username-readonly"
                type="text"
                readOnly
                value={selectedAccountUsername}
                className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-mono-num text-slate-700 cursor-not-allowed"
              />
            </div>

            <div>
              <label
                htmlFor="pwd-old-input"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Password Lama <span className="text-rose-600">*</span>
              </label>
              <input
                id="pwd-old-input"
                type={showPasswords ? 'text' : 'password'}
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Masukkan password saat ini"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="pwd-new-input"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Password Baru (minimal 6 karakter)
              </label>
              <div className="relative">
                <input
                  id="pwd-new-input"
                  type={showPasswords || showNewFieldEye ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-lg border border-slate-300 pl-3.5 pr-10 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNewFieldEye((v) => !v)}
                  aria-label="Lihat atau sembunyikan password baru"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {showNewFieldEye ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {/* Indikator Kekuatan Password */}
              {newPassword.length > 0 && (
                <div className="mt-2 space-y-1" data-testid="password-strength-indicator">
                  <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        pwdStrength.color === 'red'
                          ? 'bg-rose-600'
                          : pwdStrength.color === 'yellow'
                            ? 'bg-amber-500'
                            : 'bg-emerald-600'
                      }`}
                      style={{ width: `${pwdStrength.percent}%` }}
                    />
                  </div>
                  <div
                    className={`text-xs font-bold ${
                      pwdStrength.color === 'red'
                        ? 'text-rose-600'
                        : pwdStrength.color === 'yellow'
                          ? 'text-amber-600'
                          : 'text-emerald-600'
                    }`}
                  >
                    Kekuatan Password: {pwdStrength.label}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="pwd-confirm-input"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Konfirmasi Password Baru
              </label>
              <input
                id="pwd-confirm-input"
                type={showPasswords ? 'text' : 'password'}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Ulangi password baru"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 font-medium cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showPasswords}
                  onChange={(e) => setShowPasswords(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600"
                />
                <span>Tampilkan Password</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer shadow-xs"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>UBAH SANDI</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!permissions.canResetOperatorPassword) {
                  onNotifyError('Hanya Kepala Sekolah yang dapat mereset password Operator.');
                  return;
                }
                setShowResetConfirm(true);
              }}
              disabled={!permissions.canResetOperatorPassword}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs sm:text-sm font-bold cursor-pointer disabled:cursor-not-allowed"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>RESET PASSWORD KE DEFAULT</span>
            </button>
          </div>
        </form>
      </section>

      {/* KARTU 3 - PENGATURAN DATA & KEAMANAN */}
      <section
        aria-labelledby="heading-kartu-keamanan"
        className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5"
      >
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-200 text-violet-700 flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="heading-kartu-keamanan"
              className="text-lg font-bold text-[#0c1e3e]"
            >
              3. Pengaturan Data, Backup &amp; Preferensi Tampilan
            </h2>
            <p className="text-xs text-slate-500">
              Cadangkan data JSON, pulihkan dari file backup, atau atur preferensi tampilan SIPRAS.
            </p>
          </div>
        </div>

        {/* Info Summary Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <div className="text-xs text-slate-500">Total Barang</div>
            <div className="text-lg font-extrabold font-mono-num text-[#0c1e3e] mt-0.5">
              {items.length} Barang
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <div className="text-xs text-slate-500">Total Pengajuan</div>
            <div className="text-lg font-extrabold font-mono-num text-[#0c1e3e] mt-0.5">
              {totalPengajuan} Pengajuan
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <div className="text-xs text-slate-500">Terakhir Backup</div>
            <div className="text-xs font-bold text-slate-800 mt-1">
              {formattedLastBackup}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <div className="text-xs text-slate-500">Versi Aplikasi</div>
            <div className="text-sm font-extrabold text-blue-700 mt-1">
              SIPRAS v2.0
            </div>
          </div>
        </div>

        {/* Backup / Restore / Wipe Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackupData}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>BACKUP DATA</span>
          </button>

          <input
            ref={restoreInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleRestoreFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>RESTORE DATA</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setWipeConfirmText('');
              setWipeStep(1);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold cursor-pointer"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>HAPUS SEMUA DATA</span>
          </button>
        </div>

        {/* 3 ON/OFF Toggles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          {[
            {
              key: 'notifyNewRequests' as const,
              label: 'Aktifkan Notifikasi Pengajuan Baru',
              desc: 'Tampilkan banner pengajuan baru di atas Dashboard.',
              value: preferences.notifyNewRequests,
            },
            {
              key: 'darkMode' as const,
              label: 'Mode Gelap',
              desc: 'Gunakan tampilan gelap agar nyaman di ruang minim cahaya.',
              value: preferences.darkMode,
            },
            {
              key: 'showPhotosInTable' as const,
              label: 'Tampilkan Foto di Tabel',
              desc: 'Tampilkan atau sembunyikan kolom thumbnail foto di Data Sarpras.',
              value: preferences.showPhotosInTable,
            },
          ].map((tog) => (
            <div
              key={tog.key}
              className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between gap-3"
            >
              <div>
                <div className="text-xs font-bold text-slate-900">{tog.label}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{tog.desc}</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={tog.value}
                aria-label={tog.label}
                onClick={() => onUpdatePreferences({ [tog.key]: !tog.value })}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors shrink-0 cursor-pointer ${
                  tog.value
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-300 text-slate-700'
                }`}
              >
                {tog.value ? 'ON' : 'OFF'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Modal Konfirmasi Reset Password Operator */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowResetConfirm(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Yakin ingin reset password Operator?
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Password akun <strong>operator</strong> akan dikembalikan ke default (<strong>operator123</strong>).
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetOperatorPassword();
                  setShowResetConfirm(false);
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-sm font-bold text-white cursor-pointer"
              >
                Ya, Reset ke Default
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Lupa Password / Cara Reset Manual */}
      {showForgotAdminModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowForgotAdminModal(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0c1e3e]">
                Panduan Reset Password Manual
              </h3>
              <button
                type="button"
                onClick={() => setShowForgotAdminModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="text-xs text-slate-700 space-y-2 leading-relaxed">
              <p>
                <strong>1. Jika Operator lupa password:</strong> Minta Kepala Sekolah login, buka Tab <strong>Pengaturan</strong> → Kartu 2 → klik tombol <strong>RESET PASSWORD KE DEFAULT</strong> (password kembali ke <code>operator123</code>).
              </p>
              <p>
                <strong>2. Jika Kepala Sekolah lupa password:</strong> Sebelum menghapus cache, lakukan <strong>BACKUP DATA</strong> jika masih terbuka, lalu hapus data situs browser atau reset key LocalStorage <code>sipras_accounts_v1</code> melalui DevTools (Application → Local Storage) agar akun kembali ke default (<code>kepsek</code> / <code>kepsek123</code>).
              </p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowForgotAdminModal(false)}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-bold cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi 2x Hapus Semua Data */}
      {wipeStep > 0 && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => setWipeStep(0)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {wipeStep === 1
                    ? 'Peringatan: Hapus Semua Data?'
                    : 'Konfirmasi Akhir Penghapusan'}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {wipeStep === 1
                    ? `Seluruh ${items.length} barang sarpras, ${repairs.length} pengajuan perbaikan, dan ${deletions.length} pengajuan penghapusan akan dihapus permanen. Pastikan Anda sudah BACKUP DATA terlebih dahulu.`
                    : 'Ketik HAPUS untuk konfirmasi penghapusan permanen seluruh data inventaris dan pengajuan.'}
                </p>
              </div>
            </div>

            {wipeStep === 2 && (
              <div>
                <label
                  htmlFor="wipe-confirm-input"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Ketik HAPUS untuk konfirmasi
                </label>
                <input
                  id="wipe-confirm-input"
                  type="text"
                  value={wipeConfirmText}
                  onChange={(e) => setWipeConfirmText(e.target.value)}
                  placeholder="HAPUS"
                  className="w-full rounded-lg border border-rose-300 px-3 py-2 text-sm font-mono-num text-slate-900 focus:border-rose-600 focus:outline-none"
                />
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setWipeStep(0)}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              {wipeStep === 1 ? (
                <button
                  type="button"
                  onClick={() => setWipeStep(2)}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-sm font-bold text-white cursor-pointer"
                >
                  Lanjutkan Konfirmasi
                </button>
              ) : (
                <button
                  type="button"
                  disabled={wipeConfirmText.trim() !== 'HAPUS'}
                  onClick={() => {
                    onWipeAllData();
                    setWipeStep(0);
                    setWipeConfirmText('');
                  }}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-sm font-bold text-white cursor-pointer disabled:cursor-not-allowed"
                >
                  Ya, Hapus Permanen
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
