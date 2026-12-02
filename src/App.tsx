import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import {
  ActiveSession,
  ActiveTab,
  ActivityLogEntry,
  AppPreferences,
  DeletionRequest,
  RepairPriority,
  RepairRequest,
  SarprasFormState,
  SarprasItem,
  SchoolProfile,
  ThemeColorId,
  UserAccount,
} from './types/sarpras';
import {
  calculateTotalHarga,
  computeStats,
  createEmptyFormState,
  validateSarprasForm,
} from './utils/sarprasLogic';
import {
  DEFAULT_ACCOUNTS,
  DEFAULT_PREFERENCES,
  appendActivityLog,
  authenticateUser,
  buildBackupPayload,
  changeUserPassword,
  completeRepairAndUpdateItems,
  computeKepsekStats,
  getApprovedRepairs,
  getRolePermissions,
  parseBackupPayload,
  resetOperatorPasswordToDefault,
  resolveDeletionRequest,
  updateRepairStatus,
} from './utils/authAndWorkflowLogic';
import {
  DEFAULT_SCHOOL_PROFILE,
  PresetPaket,
  generateSampleSarprasData,
} from './utils/sampleData';
import { HeaderNav } from './components/HeaderNav';
import { BerandaTab } from './components/BerandaTab';
import { InputSarprasTab } from './components/InputSarprasTab';
import { DataRekapTab } from './components/DataRekapTab';
import { LaporanTab } from './components/LaporanTab';
import { PengajuanTab } from './components/PengajuanTab';
import { SettingsTab } from './components/SettingsTab';
import { ItemDetailModal } from './components/ItemDetailModal';
import { InventoryCardsModal } from './components/InventoryCardsModal';
import { LoginPage } from './components/LoginPage';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { DeleteApprovalModal } from './components/DeleteApprovalModal';

const STORAGE_ITEMS_KEY = 'sipras_sarpras_items_v1';
const STORAGE_SCHOOL_KEY = 'sipras_school_profile_v1';
const STORAGE_ACCOUNTS_KEY = 'sipras_accounts_v1';
const STORAGE_SESSION_KEY = 'sipras_session_v1';
const STORAGE_REPAIRS_KEY = 'sipras_repairs_v1';
const STORAGE_DELETIONS_KEY = 'sipras_deletions_v1';
const STORAGE_PREFS_KEY = 'sipras_preferences_v1';
const STORAGE_ACTIVITIES_KEY = 'sipras_activities_v1';

interface ToastState {
  type: 'success' | 'error' | 'info';
  message: string;
}

type PendingDeepAction =
  | { type: 'none' }
  | { type: 'view_damaged' }
  | { type: 'upload_excel' }
  | { type: 'repair_item'; itemId: string };

function loadJsonArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedSchool(): SchoolProfile {
  try {
    const raw = localStorage.getItem(STORAGE_SCHOOL_KEY);
    if (!raw) return { ...DEFAULT_SCHOOL_PROFILE };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_SCHOOL_PROFILE };
    }
    const isLegacyAddress =
      typeof parsed.alamatSekolah === 'string' &&
      parsed.alamatSekolah.startsWith('Jl. Trans Flores Km. 18');
    return {
      ...DEFAULT_SCHOOL_PROFILE,
      ...parsed,
      namaSekolah: parsed.namaSekolah || DEFAULT_SCHOOL_PROFILE.namaSekolah,
      alamatSekolah: isLegacyAddress
        ? DEFAULT_SCHOOL_PROFILE.alamatSekolah
        : parsed.alamatSekolah || DEFAULT_SCHOOL_PROFILE.alamatSekolah,
    };
  } catch {
    return { ...DEFAULT_SCHOOL_PROFILE };
  }
}

function loadSavedAccounts(): UserAccount[] {
  const saved = loadJsonArray<UserAccount>(STORAGE_ACCOUNTS_KEY);
  return saved.length > 0 ? saved : DEFAULT_ACCOUNTS;
}

function loadSavedSession(): ActiveSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.username === 'string' &&
      typeof parsed.role === 'string'
    ) {
      return parsed as ActiveSession;
    }
    return null;
  } catch {
    return null;
  }
}

function loadSavedPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? { ...DEFAULT_PREFERENCES, ...parsed }
      : { ...DEFAULT_PREFERENCES };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export default function App() {
  const [accounts, setAccounts] = useState<UserAccount[]>(() => loadSavedAccounts());
  const [session, setSession] = useState<ActiveSession | null>(() =>
    loadSavedSession(),
  );
  const [items, setItems] = useState<SarprasItem[]>(() =>
    loadJsonArray<SarprasItem>(STORAGE_ITEMS_KEY),
  );
  const [repairs, setRepairs] = useState<RepairRequest[]>(() =>
    loadJsonArray<RepairRequest>(STORAGE_REPAIRS_KEY),
  );
  const [deletions, setDeletions] = useState<DeletionRequest[]>(() =>
    loadJsonArray<DeletionRequest>(STORAGE_DELETIONS_KEY),
  );
  const [activities, setActivities] = useState<ActivityLogEntry[]>(() =>
    loadJsonArray<ActivityLogEntry>(STORAGE_ACTIVITIES_KEY),
  );
  const [preferences, setPreferences] = useState<AppPreferences>(() =>
    loadSavedPreferences(),
  );
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile>(() =>
    loadSavedSchool(),
  );
  const [form, setForm] = useState<SarprasFormState>(() =>
    createEmptyFormState(loadSavedSchool()),
  );

  const [activeTab, setActiveTab] = useState<ActiveTab>('beranda');
  const [showLoginPage, setShowLoginPage] = useState(false);
  const [pendingRedirectTab, setPendingRedirectTab] = useState<ActiveTab | null>(
    null,
  );
  const [pendingDeepAction, setPendingDeepAction] = useState<PendingDeepAction>({
    type: 'none',
  });
  const [loginNotice, setLoginNotice] = useState<string | null>(null);

  const [dataKondisiTrigger, setDataKondisiTrigger] = useState<{
    value: string;
    seq: number;
  } | null>(null);
  const [importTriggerSeq, setImportTriggerSeq] = useState(0);
  const [preselectedRepairTrigger, setPreselectedRepairTrigger] = useState<{
    itemId: string;
    seq: number;
  } | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [detailItem, setDetailItem] = useState<SarprasItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SarprasItem | null>(null);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [cardsModal, setCardsModal] = useState<{
    isOpen: boolean;
    room: string;
  }>({ isOpen: false, room: 'ALL' });

  // Persist states to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(items));
    } catch {
      setToast({
        type: 'error',
        message:
          'Penyimpanan browser penuh. Pertimbangkan hapus foto berukuran besar.',
      });
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SCHOOL_KEY, JSON.stringify(schoolProfile));
    } catch {
      // Ignore quota error
    }
  }, [schoolProfile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch {
      // Ignore quota error
    }
  }, [accounts]);

  useEffect(() => {
    try {
      if (session) {
        localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(STORAGE_SESSION_KEY);
      }
    } catch {
      // Ignore storage error
    }
  }, [session]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_REPAIRS_KEY, JSON.stringify(repairs));
    } catch {
      // Ignore quota error
    }
  }, [repairs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DELETIONS_KEY, JSON.stringify(deletions));
    } catch {
      // Ignore quota error
    }
  }, [deletions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVITIES_KEY, JSON.stringify(activities));
    } catch {
      // Ignore quota error
    }
  }, [activities]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore quota error
    }
  }, [preferences]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const stats = useMemo(() => computeStats(items), [items]);
  const kepsekStats = useMemo(
    () => computeKepsekStats(repairs, deletions),
    [repairs, deletions],
  );
  const approvedRepairs = useMemo(
    () => getApprovedRepairs(repairs),
    [repairs],
  );

  const showToast = (type: ToastState['type'], message: string) => {
    setToast({ type, message });
  };

  const recordActivity = (
    actor: string,
    description: string,
    type: ActivityLogEntry['type'],
  ) => {
    setActivities((prev) => appendActivityLog(prev, { actor, description, type }));
  };

  const handleLockedAction = () => {
    showToast('error', 'Hanya Kepala Sekolah / Operator yang bisa melakukan ini');
  };

  const promptLoginFor = (
    targetTab: ActiveTab,
    notice = 'Silakan login terlebih dahulu untuk membuka menu ini.',
    deepAction: PendingDeepAction = { type: 'none' },
  ) => {
    setPendingRedirectTab(targetTab);
    setPendingDeepAction(deepAction);
    setLoginNotice(notice);
    setShowLoginPage(true);
  };

  const finishAuthNavigation = (nextSession: ActiveSession) => {
    setShowLoginPage(false);
    setLoginNotice(null);

    const target = pendingRedirectTab;
    const action = pendingDeepAction;
    setPendingRedirectTab(null);
    setPendingDeepAction({ type: 'none' });

    if (action.type === 'view_damaged') {
      setDataKondisiTrigger((prev) => ({
        value: 'RUSAK_SEMUA',
        seq: (prev?.seq ?? 0) + 1,
      }));
      setActiveTab('data');
      return;
    }

    if (action.type === 'upload_excel') {
      if (nextSession.role === 'operator') {
        setImportTriggerSeq((s) => s + 1);
      }
      setActiveTab('laporan');
      return;
    }

    if (action.type === 'repair_item') {
      setPreselectedRepairTrigger((prev) => ({
        itemId: action.itemId,
        seq: (prev?.seq ?? 0) + 1,
      }));
      setActiveTab('pengajuan');
      return;
    }

    if (target === 'pengaturan' && nextSession.role === 'tamu') {
      showToast('error', 'Hanya Operator & Kepala Sekolah');
      setActiveTab('data');
      return;
    }

    if (target) {
      setActiveTab(target);
      return;
    }

    setActiveTab('beranda');
  };

  const handleLogin = (username: string, password: string): boolean => {
    const matched = authenticateUser(accounts, username, password);
    if (!matched) return false;
    setSession(matched);
    showToast('success', `Selamat datang, ${matched.name}!`);
    finishAuthNavigation(matched);
    return true;
  };

  const handleLogout = () => {
    setSession(null);
    setActiveTab('beranda');
    setShowLoginPage(false);
    setPendingRedirectTab(null);
    setPendingDeepAction({ type: 'none' });
    setLoginNotice(null);
    setEditingId(null);
    setDetailItem(null);
    setDeleteTarget(null);
    setShowChangePassword(false);
    showToast('info', 'Anda telah keluar dari SIPRAS.');
  };

  const handleNavigateTab = (tab: ActiveTab) => {
    if (tab === 'beranda') {
      setActiveTab('beranda');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!session) {
      promptLoginFor(tab);
      return;
    }
    if (tab === 'pengaturan') {
      if (session.role === 'tamu') {
        showToast('error', 'Hanya Operator & Kepala Sekolah');
        return;
      }
      setActiveTab('pengaturan');
      return;
    }
    setActiveTab(tab);
  };

  const handleOpenSettings = () => {
    handleNavigateTab('pengaturan');
  };

  const handleViewDamagedFromBeranda = () => {
    if (!session) {
      promptLoginFor(
        'data',
        'Silakan login terlebih dahulu untuk melihat daftar sarpras yang rusak.',
        { type: 'view_damaged' },
      );
      return;
    }
    setDataKondisiTrigger((prev) => ({
      value: 'RUSAK_SEMUA',
      seq: (prev?.seq ?? 0) + 1,
    }));
    setActiveTab('data');
  };

  const handleTriggerUploadExcelFromBeranda = () => {
    if (!session) {
      promptLoginFor(
        'laporan',
        'Silakan login sebagai Operator untuk mengunggah data Excel.',
        { type: 'upload_excel' },
      );
      return;
    }
    if (session.role === 'operator') {
      setImportTriggerSeq((s) => s + 1);
    } else if (session.role === 'tamu') {
      handleLockedAction();
    }
    setActiveTab('laporan');
  };

  const handleRequestRepairFromBeranda = (itemId: string) => {
    if (!session) {
      promptLoginFor(
        'pengajuan',
        'Silakan login terlebih dahulu untuk mengajukan perbaikan barang.',
        { type: 'repair_item', itemId },
      );
      return;
    }
    setPreselectedRepairTrigger((prev) => ({
      itemId,
      seq: (prev?.seq ?? 0) + 1,
    }));
    setActiveTab('pengajuan');
  };

  const handleSaveSchoolIdentity = (nextSchool: SchoolProfile) => {
    setSchoolProfile(nextSchool);
    setForm((prev) => ({
      ...prev,
      school: { ...nextSchool },
    }));
    if (session) {
      recordActivity(
        session.name,
        `Memperbarui identitas & profil ${nextSchool.namaSekolah}`,
        'settings',
      );
    }
    showToast('success', 'Identitas Sekolah Berhasil Disimpan');
  };

  const handleRestoreDefaultLogo = () => {
    const updated = {
      ...schoolProfile,
      logoDataUrl: '',
      logoDaerahDataUrl: '',
    };
    setSchoolProfile(updated);
    setForm((prev) => ({
      ...prev,
      school: { ...prev.school, logoDataUrl: '', logoDaerahDataUrl: '' },
    }));
    showToast('info', 'Logo sekolah dikembalikan ke logo default.');
  };

  const handleSelectThemeColor = (color: ThemeColorId) => {
    setPreferences((prev) => ({ ...prev, themeColor: color }));
  };

  const handleChangePasswordFromModal = (
    oldPassword: string,
    newPassword: string,
  ) => {
    if (!session || session.role === 'tamu') {
      return { ok: false, error: 'Akses ditolak.' };
    }
    const result = changeUserPassword(
      accounts,
      session.username,
      oldPassword,
      newPassword,
      session.role,
    );
    if (result.ok) {
      setAccounts(result.accounts);
      showToast('success', 'Password berhasil diperbarui.');
    }
    return { ok: result.ok, error: result.error };
  };

  const handleChangePasswordFromSettings = (
    targetUsername: string,
    oldPassword: string,
    newPassword: string,
  ) => {
    if (!session || session.role === 'tamu') {
      return { ok: false, error: 'Hanya Operator & Kepala Sekolah' };
    }
    const result = changeUserPassword(
      accounts,
      targetUsername,
      oldPassword,
      newPassword,
      session.role,
    );
    if (result.ok) {
      setAccounts(result.accounts);
      setSession(null);
      setActiveTab('beranda');
      setShowLoginPage(true);
      setLoginNotice('Password Berhasil Diubah, Silakan Login Ulang');
      setEditingId(null);
      setDetailItem(null);
      setDeleteTarget(null);
      showToast('success', 'Password Berhasil Diubah, Silakan Login Ulang');
    }
    return { ok: result.ok, error: result.error };
  };

  const handleResetOperatorPassword = () => {
    if (!session) return { ok: false, error: 'Tidak ada sesi.' };
    const result = resetOperatorPasswordToDefault(accounts, session.role);
    if (!result.ok) {
      showToast('error', result.error || 'Gagal reset password.');
      return { ok: false, error: result.error };
    }
    setAccounts(result.accounts);
    showToast('success', 'Password Operator berhasil direset ke "operator123".');
    return { ok: true };
  };

  const handleSave = (addAnother: boolean) => {
    if (!session || session.role !== 'operator') {
      if (session?.role === 'tamu') handleLockedAction();
      else showToast('error', 'Hanya Operator yang dapat menginput atau mengedit data sarpras.');
      return;
    }

    const validationError = validateSarprasForm(form);
    if (validationError) {
      setFormError(validationError);
      showToast('error', validationError);
      return;
    }

    setFormError(null);
    const now = new Date().toISOString();
    const totalHarga = calculateTotalHarga(form.jumlah, form.hargaSatuan);
    setSchoolProfile(form.school);

    if (editingId) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                ...form,
                totalHarga,
                updatedAt: now,
              }
            : item,
        ),
      );
      recordActivity(
        session.name,
        `Memperbarui data "${form.namaBarang}" (${form.ruangan})`,
        'input',
      );
      setEditingId(null);
      setForm(createEmptyFormState(form.school));
      showToast('success', 'Data Sarpras Berhasil Diperbarui');
      if (!addAnother) {
        setActiveTab('data');
      }
      return;
    }

    const newItem: SarprasItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ...form,
      totalHarga,
      createdAt: now,
      updatedAt: now,
    };

    setItems((prev) => [newItem, ...prev]);
    recordActivity(
      session.name,
      `Input ${newItem.jumlah} ${newItem.satuan} ${newItem.namaBarang} (${newItem.ruangan})`,
      'input',
    );
    setForm(createEmptyFormState(form.school));
    showToast('success', 'Data Sarpras Berhasil Disimpan');
  };

  const handleEditItem = (item: SarprasItem) => {
    if (!session || session.role !== 'operator') {
      if (session?.role === 'tamu') handleLockedAction();
      else showToast('error', 'Hanya Operator yang dapat mengedit data barang.');
      return;
    }
    setEditingId(item.id);
    setFormError(null);
    setForm({
      school: {
        ...schoolProfile,
        ...item.school,
        logoDataUrl: schoolProfile.logoDataUrl || item.school.logoDataUrl || '',
      },
      namaBarang: item.namaBarang,
      kodeBarang: item.kodeBarang,
      kategori: item.kategori,
      ruangan: item.ruangan,
      merk: item.merk,
      spesifikasi: item.spesifikasi,
      tahunPengadaan: item.tahunPengadaan,
      jumlah: item.jumlah,
      satuan: item.satuan,
      hargaSatuan: item.hargaSatuan,
      sumberDana: item.sumberDana,
      kondisi: item.kondisi,
      fotoDataUrl: item.fotoDataUrl,
      kelengkapan: { ...item.kelengkapan },
      urgensiPerbaikan: item.urgensiPerbaikan,
      penanggungJawab: item.penanggungJawab,
      keterangan: item.keterangan,
    });
    setActiveTab('input');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setFormError(null);
    setForm(createEmptyFormState(schoolProfile));
  };

  const handleResetForm = () => {
    if (session?.role === 'tamu') {
      handleLockedAction();
      return;
    }
    setEditingId(null);
    setFormError(null);
    setForm(createEmptyFormState(schoolProfile));
    if (session?.role === 'operator') {
      setActiveTab('input');
    }
    showToast('info', 'Form input berhasil direset.');
  };

  const handleFillSampleData = () => {
    if (session?.role === 'tamu') {
      handleLockedAction();
      return;
    }
    if (session?.role === 'kepsek') {
      showToast('error', 'Hanya Operator yang dapat mengisi contoh data baru.');
      return;
    }

    const schoolToUse: SchoolProfile = {
      ...DEFAULT_SCHOOL_PROFILE,
      ...schoolProfile,
      namaSekolah:
        schoolProfile.namaSekolah.trim() || DEFAULT_SCHOOL_PROFILE.namaSekolah,
      npsn: schoolProfile.npsn.trim() || DEFAULT_SCHOOL_PROFILE.npsn,
      alamatSekolah:
        schoolProfile.alamatSekolah.trim() || DEFAULT_SCHOOL_PROFILE.alamatSekolah,
      tahunPelajaran:
        schoolProfile.tahunPelajaran || DEFAULT_SCHOOL_PROFILE.tahunPelajaran,
      namaOperator:
        schoolProfile.namaOperator.trim() || DEFAULT_SCHOOL_PROFILE.namaOperator,
      namaKepalaSekolah:
        schoolProfile.namaKepalaSekolah.trim() ||
        DEFAULT_SCHOOL_PROFILE.namaKepalaSekolah,
    };

    const sampleItems = generateSampleSarprasData(schoolToUse);

    setItems((prev) => {
      const userCreated = prev.filter((item) => !item.id.startsWith('sample-'));
      return [...userCreated, ...sampleItems];
    });

    setSchoolProfile(schoolToUse);
    setForm((prev) => ({
      ...prev,
      school: schoolToUse,
    }));

    recordActivity(
      session?.name || schoolToUse.namaOperator || 'Operator',
      'Memuat 15 contoh data inventaris sarpras SMK',
      'input',
    );

    showToast(
      'success',
      '15 contoh data sarpras SMK berhasil dimuat ke sistem.',
    );
  };

  const handleApplyPreset = (preset: PresetPaket) => {
    setFormError(null);
    setForm((prev) => ({
      ...prev,
      ...preset.patch,
      school: {
        ...schoolProfile,
        ...prev.school,
        namaSekolah:
          prev.school.namaSekolah.trim() ||
          schoolProfile.namaSekolah ||
          DEFAULT_SCHOOL_PROFILE.namaSekolah,
      },
    }));
    showToast(
      'info',
      `Preset "${preset.label}" dimuat ke form. Periksa lalu klik Simpan.`,
    );
  };

  const handleDeleteClick = (id: string) => {
    if (!session) return;
    if (session.role === 'tamu') {
      handleLockedAction();
      return;
    }
    if (session.role === 'kepsek') {
      showToast(
        'info',
        'Kepala Sekolah menyetujui/menolak penghapusan barang melalui Tab Pengajuan Perbaikan.',
      );
      setActiveTab('pengajuan');
      return;
    }
    const found = items.find((i) => i.id === id);
    if (found) setDeleteTarget(found);
  };

  const handleSubmitDeleteRequest = (item: SarprasItem, alasan: string) => {
    if (!session || session.role !== 'operator') return;
    const now = new Date().toISOString();
    const req: DeletionRequest = {
      id: `del-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      itemId: item.id,
      namaBarang: item.namaBarang,
      kodeBarang: item.kodeBarang,
      ruangan: item.ruangan,
      nilaiAset: item.totalHarga,
      alasanPenghapusan: alasan,
      pengaju: session.name,
      tanggalPengajuan: now.slice(0, 10),
      status: 'Menunggu Hapus - Persetujuan Kepsek',
      catatanKepsek: '',
      createdAt: now,
      updatedAt: now,
    };
    setDeletions((prev) => [req, ...prev]);
    setDeleteTarget(null);
    recordActivity(
      session.name,
      `Mengajukan penghapusan "${item.namaBarang}" (${item.ruangan})`,
      'repair',
    );
    showToast(
      'success',
      `Pengajuan penghapusan "${item.namaBarang}" dikirim ke Kepala Sekolah.`,
    );
  };

  const handleCreateRepair = (payload: {
    item: SarprasItem;
    judulPengajuan: string;
    deskripsiKerusakan: string;
    estimasiBiaya: number;
    prioritas: RepairPriority;
    fotoKerusakanDataUrl: string;
    tanggalPengajuan: string;
  }) => {
    if (!session || session.role !== 'operator') return;
    const now = new Date().toISOString();
    const req: RepairRequest = {
      id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      itemId: payload.item.id,
      namaBarang: payload.item.namaBarang,
      kodeBarang: payload.item.kodeBarang,
      ruangan: payload.item.ruangan,
      kondisiAwal: payload.item.kondisi,
      judulPengajuan: payload.judulPengajuan,
      deskripsiKerusakan: payload.deskripsiKerusakan,
      estimasiBiaya: payload.estimasiBiaya,
      prioritas: payload.prioritas,
      fotoKerusakanDataUrl: payload.fotoKerusakanDataUrl,
      tanggalPengajuan: payload.tanggalPengajuan,
      pengaju: session.name,
      status: 'Menunggu Persetujuan Kepsek',
      catatanKepsek: '',
      createdAt: now,
      updatedAt: now,
    };
    setRepairs((prev) => [req, ...prev]);
    recordActivity(
      session.name,
      `Mengajukan perbaikan "${payload.judulPengajuan}" (${payload.item.namaBarang})`,
      'repair',
    );
    showToast('success', 'Pengajuan Perbaikan Berhasil Dikirim ke Kepala Sekolah');
  };

  const handleApproveRepair = (repairId: string, catatanKepsek: string) => {
    if (!session || session.role !== 'kepsek') return;
    const target = repairs.find((r) => r.id === repairId);
    setRepairs((prev) =>
      updateRepairStatus(
        prev,
        repairId,
        'Disetujui Kepsek - Siap Dikerjakan',
        catatanKepsek.trim() || 'Disetujui Kepala Sekolah',
      ),
    );
    recordActivity(
      session.name,
      `Menyetujui pengajuan perbaikan "${target?.judulPengajuan || repairId}"`,
      'approve',
    );
    showToast('success', 'Pengajuan Disetujui');
  };

  const handleRejectRepair = (repairId: string, catatanKepsek: string) => {
    if (!session || session.role !== 'kepsek') return;
    const target = repairs.find((r) => r.id === repairId);
    setRepairs((prev) =>
      updateRepairStatus(prev, repairId, 'Ditolak', catatanKepsek.trim()),
    );
    recordActivity(
      session.name,
      `Menolak pengajuan perbaikan "${target?.judulPengajuan || repairId}"`,
      'approve',
    );
    showToast('info', 'Pengajuan Perbaikan Ditolak.');
  };

  const handleMarkRepaired = (repairId: string) => {
    if (!session || session.role !== 'operator') return;
    const target = repairs.find((r) => r.id === repairId);
    const result = completeRepairAndUpdateItems(repairs, items, repairId);
    setRepairs(result.repairs);
    setItems(result.items);
    recordActivity(
      session.name,
      `Menandai "${target?.namaBarang || repairId}" selesai diperbaiki (Kondisi Baik)`,
      'repair',
    );
    showToast(
      'success',
      'Status menjadi Selesai Diperbaiki dan kondisi barang otomatis berubah menjadi Baik.',
    );
  };

  const handleResolveDeletion = (
    deletionId: string,
    approve: boolean,
    catatanKepsek: string,
  ) => {
    if (!session || session.role !== 'kepsek') return;
    const target = deletions.find((d) => d.id === deletionId);
    const result = resolveDeletionRequest(
      deletions,
      items,
      deletionId,
      approve,
      catatanKepsek,
    );
    setDeletions(result.deletions);
    setItems(result.items);
    recordActivity(
      session.name,
      `${approve ? 'Menyetujui' : 'Menolak'} penghapusan "${target?.namaBarang || deletionId}"`,
      'approve',
    );
    showToast(
      approve ? 'success' : 'info',
      approve
        ? 'Penghapusan disetujui dan barang dihapus dari Data Sarpras.'
        : 'Pengajuan penghapusan ditolak. Barang tetap tersimpan.',
    );
  };

  const handleSaveKepsekNoteOnItem = (itemId: string, note: string) => {
    if (!session || session.role !== 'kepsek') return;
    const now = new Date().toISOString();
    setItems((prev) =>
      prev.map((it) =>
        it.id === itemId ? { ...it, catatanKepsek: note, updatedAt: now } : it,
      ),
    );
    setDetailItem((prev) =>
      prev && prev.id === itemId ? { ...prev, catatanKepsek: note } : prev,
    );
    showToast('success', 'Catatan Kepala Sekolah berhasil disimpan.');
  };

  const handleImportItems = (imported: SarprasItem[]) => {
    setItems((prev) => [...imported, ...prev]);
    if (session) {
      recordActivity(
        session.name,
        `Mengimpor ${imported.length} barang sarpras dari file Excel`,
        'upload',
      );
    }
  };

  const handleBackupData = () => {
    const payload = buildBackupPayload({
      school: schoolProfile,
      items,
      repairs,
      deletions,
      accounts,
      preferences,
    });
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SIPRAS_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 5000);

    setPreferences((prev) => ({
      ...prev,
      lastBackupAt: new Date().toISOString(),
    }));
    showToast('success', 'Backup data SIPRAS berhasil didownload (.json).');
  };

  const handleRestoreDataFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseBackupPayload(text);
      if (!parsed) {
        showToast('error', 'File backup JSON tidak valid.');
        return;
      }
      setItems(parsed.items);
      setRepairs(parsed.repairs);
      setDeletions(parsed.deletions);
      if (parsed.school && parsed.school.namaSekolah) {
        const mergedSchool = { ...DEFAULT_SCHOOL_PROFILE, ...parsed.school };
        setSchoolProfile(mergedSchool);
        setForm(createEmptyFormState(mergedSchool));
      }
      setAccounts(parsed.accounts);
      setPreferences(parsed.preferences);
      if (session) {
        recordActivity(
          session.name,
          `Memulihkan ${parsed.items.length} data barang dari file backup`,
          'settings',
        );
      }
      showToast(
        'success',
        `Restore berhasil: ${parsed.items.length} barang & ${parsed.repairs.length} pengajuan dipulihkan.`,
      );
    } catch {
      showToast('error', 'Gagal membaca file backup JSON.');
    }
  };

  const handleWipeAllData = () => {
    setItems([]);
    setRepairs([]);
    setDeletions([]);
    setActivities([]);
    setEditingId(null);
    setForm(createEmptyFormState(schoolProfile));
    showToast('info', 'Semua data barang dan pengajuan telah dihapus.');
  };

  const toastElement = toast && (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 sm:left-6 z-50 max-w-sm w-[calc(100%-2rem)] no-print"
    >
      <div
        className={`rounded-xl border px-4 py-3 shadow-lg flex items-center justify-between gap-3 text-sm font-semibold ${
          toast.type === 'success'
            ? 'bg-emerald-600 border-emerald-700 text-white'
            : toast.type === 'error'
              ? 'bg-rose-600 border-rose-700 text-white'
              : 'bg-[#0c1e3e] border-slate-700 text-white'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {toast.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{toast.message}</span>
        </div>
        <button
          type="button"
          onClick={() => setToast(null)}
          aria-label="Tutup notifikasi"
          className="p-1 rounded hover:bg-white/15 cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  // Show Login Page when user clicked Login or tried to open a protected route while signed out
  if (!session && showLoginPage) {
    return (
      <>
        <LoginPage
          school={schoolProfile}
          themeColor={preferences.themeColor}
          noticeMessage={loginNotice}
          onBackToHome={() => {
            setShowLoginPage(false);
            setLoginNotice(null);
            setPendingRedirectTab(null);
            setPendingDeepAction({ type: 'none' });
          }}
          onLogin={handleLogin}
        />
        {toastElement}
      </>
    );
  }

  const effectiveTab: ActiveTab = session ? activeTab : 'beranda';
  const permissions = session ? getRolePermissions(session.role) : null;

  return (
    <div
      data-theme={preferences.darkMode ? 'dark' : 'light'}
      className="min-h-screen flex flex-col bg-slate-50 text-slate-900"
    >
      <HeaderNav
        activeTab={effectiveTab}
        onSelectTab={handleNavigateTab}
        totalSavedCount={items.length}
        pendingCount={kepsekStats.totalPending}
        session={session}
        school={schoolProfile}
        themeColor={preferences.themeColor}
        onFillSampleData={handleFillSampleData}
        onResetForm={handleResetForm}
        onOpenInventoryCards={() => {
          if (!session) {
            promptLoginFor('data');
            return;
          }
          setCardsModal({ isOpen: true, room: 'ALL' });
        }}
        onOpenSettings={handleOpenSettings}
        onOpenChangePassword={() => setShowChangePassword(true)}
        onOpenLogin={() => {
          setPendingRedirectTab(null);
          setPendingDeepAction({ type: 'none' });
          setLoginNotice(null);
          setShowLoginPage(true);
        }}
        onLogout={handleLogout}
      />

      {toastElement}

      {/* Main Content */}
      <main
        className={`flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 ${
          cardsModal.isOpen ? 'no-print' : ''
        }`}
      >
        {effectiveTab === 'beranda' && (
          <BerandaTab
            session={session}
            themeColor={preferences.themeColor}
            school={schoolProfile}
            items={items}
            pendingCount={kepsekStats.totalPending}
            activities={activities}
            onNavigateTab={handleNavigateTab}
            onViewDamagedItems={handleViewDamagedFromBeranda}
            onTriggerUploadExcel={handleTriggerUploadExcelFromBeranda}
            onRequestRepairForItem={handleRequestRepairFromBeranda}
            onOpenLogin={() => {
              setPendingRedirectTab(null);
              setPendingDeepAction({ type: 'none' });
              setLoginNotice(null);
              setShowLoginPage(true);
            }}
            onLogout={handleLogout}
          />
        )}

        {session && effectiveTab === 'input' && (
          <InputSarprasTab
            session={session}
            themeColor={preferences.themeColor}
            form={form}
            isEditing={editingId !== null}
            totalNilaiAsetTersimpan={stats.totalNilaiAset}
            totalBarangTersimpan={items.length}
            errorMsg={formError}
            onChangeForm={setForm}
            onSave={handleSave}
            onCancelEdit={handleCancelEdit}
            onApplyPreset={handleApplyPreset}
            onLockedAction={handleLockedAction}
            onNotifyError={(msg) => showToast('error', msg)}
          />
        )}

        {session && effectiveTab === 'data' && (
          <DataRekapTab
            session={session}
            themeColor={preferences.themeColor}
            items={items}
            kepsekStats={kepsekStats}
            notifyNewRequests={preferences.notifyNewRequests}
            showPhotosInTable={preferences.showPhotosInTable}
            onEditItem={handleEditItem}
            onDeleteItem={handleDeleteClick}
            onViewDetail={(item) => setDetailItem(item)}
            onGoToInput={() => {
              if (session.role === 'tamu') {
                handleLockedAction();
                return;
              }
              setActiveTab('input');
            }}
            onGoToPengajuan={() => setActiveTab('pengajuan')}
            onFillSampleData={handleFillSampleData}
            onLockedAction={handleLockedAction}
            externalKondisiTrigger={dataKondisiTrigger}
          />
        )}

        {session && effectiveTab === 'laporan' && (
          <LaporanTab
            session={session}
            themeColor={preferences.themeColor}
            items={items}
            approvedRepairs={approvedRepairs}
            school={schoolProfile}
            onImportItems={handleImportItems}
            onOpenInventoryCards={(room) =>
              setCardsModal({ isOpen: true, room: room || 'ALL' })
            }
            onLockedAction={handleLockedAction}
            onNotifySuccess={(msg) => showToast('success', msg)}
            onNotifyError={(msg) => showToast('error', msg)}
            autoOpenImportSeq={importTriggerSeq}
          />
        )}

        {session && permissions && effectiveTab === 'pengajuan' && (
          <PengajuanTab
            session={session}
            permissions={permissions}
            items={items}
            repairs={repairs}
            deletions={deletions}
            onCreateRepair={handleCreateRepair}
            onApproveRepair={handleApproveRepair}
            onRejectRepair={handleRejectRepair}
            onMarkRepaired={handleMarkRepaired}
            onResolveDeletion={handleResolveDeletion}
            onLockedAction={handleLockedAction}
            onNotifyError={(msg) => showToast('error', msg)}
            preselectedItemTrigger={preselectedRepairTrigger}
          />
        )}

        {session &&
          permissions &&
          effectiveTab === 'pengaturan' &&
          permissions.canAccessSettings && (
            <SettingsTab
              session={session}
              permissions={permissions}
              school={schoolProfile}
              accounts={accounts}
              preferences={preferences}
              items={items}
              repairs={repairs}
              deletions={deletions}
              onSaveSchoolIdentity={handleSaveSchoolIdentity}
              onRestoreDefaultLogo={handleRestoreDefaultLogo}
              onSelectThemeColor={handleSelectThemeColor}
              onChangePasswordAndRelogin={handleChangePasswordFromSettings}
              onResetOperatorPassword={handleResetOperatorPassword}
              onBackupData={handleBackupData}
              onRestoreDataFile={handleRestoreDataFile}
              onWipeAllData={handleWipeAllData}
              onUpdatePreferences={(patch) =>
                setPreferences((prev) => ({ ...prev, ...patch }))
              }
              onNotifyError={(msg) => showToast('error', msg)}
            />
          )}
      </main>

      {/* Quiet Footer for sub-tabs (Beranda renders its own 3-column footer) */}
      {effectiveTab !== 'beranda' && (
        <footer className="border-t border-slate-200 bg-white py-4 px-4 sm:px-6 text-center text-xs text-slate-500 no-print">
          SIPRAS v2.0 — {schoolProfile.namaSekolah} · Data tersimpan otomatis di browser Anda.
        </footer>
      )}

      {/* Authenticated Modals */}
      {session && (
        <>
          <ItemDetailModal
            session={session}
            item={detailItem}
            onClose={() => setDetailItem(null)}
            onEdit={handleEditItem}
            onSaveKepsekNote={handleSaveKepsekNoteOnItem}
            onOpenInventoryCard={(ruangan) =>
              setCardsModal({ isOpen: true, room: ruangan })
            }
            onLockedAction={handleLockedAction}
          />

          <InventoryCardsModal
            isOpen={cardsModal.isOpen}
            initialRoom={cardsModal.room}
            items={items}
            school={schoolProfile}
            onClose={() => setCardsModal({ isOpen: false, room: 'ALL' })}
          />

          <DeleteApprovalModal
            item={deleteTarget}
            onClose={() => setDeleteTarget(null)}
            onSubmitDeleteRequest={handleSubmitDeleteRequest}
          />

          <ChangePasswordModal
            isOpen={showChangePassword}
            session={session}
            onClose={() => setShowChangePassword(false)}
            onChangePassword={handleChangePasswordFromModal}
          />
        </>
      )}
    </div>
  );
}
