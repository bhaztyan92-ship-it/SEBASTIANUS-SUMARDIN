import {
  ActiveSession,
  ActivityLogEntry,
  AppPreferences,
  DeletionRequest,
  RepairPriority,
  RepairRequest,
  RepairStatus,
  SarprasItem,
  SchoolProfile,
  ThemeColorId,
  UserAccount,
  UserRole,
} from '../types/sarpras';

export const DEFAULT_ACCOUNTS: UserAccount[] = [
  {
    username: 'operator',
    password: 'operator123',
    name: 'Andi',
    role: 'operator',
  },
  {
    username: 'kepsek',
    password: 'kepsek123',
    name: 'Bapak Kepsek',
    role: 'kepsek',
  },
];

export const GUEST_SESSION: ActiveSession = {
  username: 'tamu',
  name: 'Tamu',
  role: 'tamu',
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  themeColor: 'navy',
  notifyNewRequests: true,
  darkMode: false,
  showPhotosInTable: true,
  lastBackupAt: '',
};

export interface ThemePreset {
  id: ThemeColorId;
  label: string;
  headerBg: string;
  headerBorder: string;
  primaryBg: string;
  primaryHover: string;
  swatchHex: string;
}

export const THEME_PRESETS: Record<ThemeColorId, ThemePreset> = {
  navy: {
    id: 'navy',
    label: 'Biru Tua',
    headerBg: '#0c1e3e',
    headerBorder: '#1b3563',
    primaryBg: '#2563eb',
    primaryHover: '#1d4ed8',
    swatchHex: '#0c1e3e',
  },
  green: {
    id: 'green',
    label: 'Hijau Tua',
    headerBg: '#0f3d2e',
    headerBorder: '#1a5a45',
    primaryBg: '#059669',
    primaryHover: '#047857',
    swatchHex: '#0f3d2e',
  },
  maroon: {
    id: 'maroon',
    label: 'Merah Maroon',
    headerBg: '#5c1125',
    headerBorder: '#7d1b35',
    primaryBg: '#be123c',
    primaryHover: '#9f1239',
    swatchHex: '#5c1125',
  },
  purple: {
    id: 'purple',
    label: 'Ungu',
    headerBg: '#3b1d6c',
    headerBorder: '#532a96',
    primaryBg: '#7c3aed',
    primaryHover: '#6d28d9',
    swatchHex: '#3b1d6c',
  },
};

export interface RolePermissions {
  canInputEdit: boolean;
  canCreateRepairRequest: boolean;
  canRequestDelete: boolean;
  canApproveReject: boolean;
  canMarkRepaired: boolean;
  canDownloadReports: boolean;
  canChangePassword: boolean;
  canAccessSettings: boolean;
  canChangeKepsekPassword: boolean;
  canResetOperatorPassword: boolean;
}

export function getRolePermissions(role: UserRole): RolePermissions {
  if (role === 'operator') {
    return {
      canInputEdit: true,
      canCreateRepairRequest: true,
      canRequestDelete: true,
      canApproveReject: false,
      canMarkRepaired: true,
      canDownloadReports: true,
      canChangePassword: true,
      canAccessSettings: true,
      canChangeKepsekPassword: false,
      canResetOperatorPassword: false,
    };
  }
  if (role === 'kepsek') {
    return {
      canInputEdit: false,
      canCreateRepairRequest: false,
      canRequestDelete: false,
      canApproveReject: true,
      canMarkRepaired: false,
      canDownloadReports: true,
      canChangePassword: true,
      canAccessSettings: true,
      canChangeKepsekPassword: true,
      canResetOperatorPassword: true,
    };
  }
  return {
    canInputEdit: false,
    canCreateRepairRequest: false,
    canRequestDelete: false,
    canApproveReject: false,
    canMarkRepaired: false,
    canDownloadReports: false,
    canChangePassword: false,
    canAccessSettings: false,
    canChangeKepsekPassword: false,
    canResetOperatorPassword: false,
  };
}

export function formatRoleGreeting(session: ActiveSession): string {
  if (session.role === 'operator') return `Halo, ${session.name} (Operator)`;
  if (session.role === 'kepsek') return `Halo, ${session.name} (Kepala Sekolah)`;
  return 'Halo, Tamu (Lihat Saja)';
}

export function authenticateUser(
  accounts: UserAccount[],
  username: string,
  password: string,
): ActiveSession | null {
  const cleanUser = username.trim().toLowerCase();
  const match = accounts.find(
    (acc) => acc.username.toLowerCase() === cleanUser && acc.password === password,
  );
  if (!match) return null;
  return {
    username: match.username,
    name: match.name,
    role: match.role,
  };
}

export interface PasswordStrengthResult {
  label: 'Lemah' | 'Sedang' | 'Kuat';
  color: 'red' | 'yellow' | 'green';
  percent: number;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  if (password.length < 6) {
    return { label: 'Lemah', color: 'red', percent: 33 };
  }
  if (password.length > 8 && /\d/.test(password)) {
    return { label: 'Kuat', color: 'green', percent: 100 };
  }
  return { label: 'Sedang', color: 'yellow', percent: 66 };
}

export function changeUserPassword(
  accounts: UserAccount[],
  targetUsername: string,
  oldPassword: string,
  newPassword: string,
  actorRole?: UserRole,
): { ok: boolean; error?: string; accounts: UserAccount[] } {
  const target = accounts.find((a) => a.username === targetUsername);
  if (!target) {
    return { ok: false, error: 'Akun tidak ditemukan.', accounts };
  }
  if (actorRole === 'operator' && target.role === 'kepsek') {
    return {
      ok: false,
      error: 'Operator tidak diizinkan mengubah password Kepala Sekolah.',
      accounts,
    };
  }
  if (target.password !== oldPassword) {
    return { ok: false, error: 'Password Lama Salah!', accounts };
  }
  if (newPassword.trim().length < 6) {
    return { ok: false, error: 'Password baru minimal 6 karakter.', accounts };
  }
  return {
    ok: true,
    accounts: accounts.map((a) =>
      a.username === targetUsername ? { ...a, password: newPassword } : a,
    ),
  };
}

export function resetOperatorPasswordToDefault(
  accounts: UserAccount[],
  actorRole: UserRole,
): { ok: boolean; error?: string; accounts: UserAccount[] } {
  if (actorRole !== 'kepsek') {
    return {
      ok: false,
      error: 'Hanya Kepala Sekolah yang bisa mereset password Operator.',
      accounts,
    };
  }
  return {
    ok: true,
    accounts: accounts.map((a) =>
      a.role === 'operator' ? { ...a, password: 'operator123' } : a,
    ),
  };
}

export interface SiprasBackupPayload {
  version: string;
  exportedAt: string;
  school: SchoolProfile;
  items: SarprasItem[];
  repairs: RepairRequest[];
  deletions: DeletionRequest[];
  accounts: UserAccount[];
  preferences: AppPreferences;
}

export function buildBackupPayload(data: {
  school: SchoolProfile;
  items: SarprasItem[];
  repairs: RepairRequest[];
  deletions: DeletionRequest[];
  accounts: UserAccount[];
  preferences: AppPreferences;
}): SiprasBackupPayload {
  return {
    version: 'SIPRAS v2.0',
    exportedAt: new Date().toISOString(),
    ...data,
  };
}

export function parseBackupPayload(rawJson: string): SiprasBackupPayload | null {
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') return null;
    if (!Array.isArray(parsed.items)) return null;
    return {
      version: typeof parsed.version === 'string' ? parsed.version : 'SIPRAS v2.0',
      exportedAt:
        typeof parsed.exportedAt === 'string'
          ? parsed.exportedAt
          : new Date().toISOString(),
      school: parsed.school && typeof parsed.school === 'object' ? parsed.school : ({} as SchoolProfile),
      items: parsed.items,
      repairs: Array.isArray(parsed.repairs) ? parsed.repairs : [],
      deletions: Array.isArray(parsed.deletions) ? parsed.deletions : [],
      accounts:
        Array.isArray(parsed.accounts) && parsed.accounts.length > 0
          ? parsed.accounts
          : DEFAULT_ACCOUNTS,
      preferences:
        parsed.preferences && typeof parsed.preferences === 'object'
          ? { ...DEFAULT_PREFERENCES, ...parsed.preferences }
          : DEFAULT_PREFERENCES,
    };
  } catch {
    return null;
  }
}

export interface KepsekDashboardStats {
  pendingRepairs: number;
  pendingDeletions: number;
  totalPending: number;
  totalEstimatedRepairCost: number;
  completedThisMonth: number;
}

export function computeKepsekStats(
  repairs: RepairRequest[],
  deletions: DeletionRequest[],
  currentYearMonth = new Date().toISOString().slice(0, 7),
): KepsekDashboardStats {
  const pendingRepairs = repairs.filter(
    (r) => r.status === 'Menunggu Persetujuan Kepsek',
  ).length;
  const pendingDeletions = deletions.filter(
    (d) => d.status === 'Menunggu Hapus - Persetujuan Kepsek',
  ).length;
  const totalEstimatedRepairCost = repairs
    .filter((r) => r.status !== 'Ditolak')
    .reduce((sum, r) => sum + (Number.isFinite(r.estimasiBiaya) ? r.estimasiBiaya : 0), 0);
  const completedThisMonth = repairs.filter(
    (r) =>
      r.status === 'Selesai Diperbaiki' &&
      (r.updatedAt.startsWith(currentYearMonth) ||
        r.tanggalPengajuan.startsWith(currentYearMonth)),
  ).length;

  return {
    pendingRepairs,
    pendingDeletions,
    totalPending: pendingRepairs + pendingDeletions,
    totalEstimatedRepairCost,
    completedThisMonth,
  };
}

export function filterRepairRequests(
  repairs: RepairRequest[],
  statusFilter: string,
  priorityFilter: string,
): RepairRequest[] {
  return repairs.filter((r) => {
    if (statusFilter && statusFilter !== 'ALL') {
      if (statusFilter === 'Menunggu' && r.status !== 'Menunggu Persetujuan Kepsek') {
        return false;
      }
      if (
        statusFilter === 'Disetujui' &&
        r.status !== 'Disetujui Kepsek - Siap Dikerjakan'
      ) {
        return false;
      }
      if (statusFilter === 'Ditolak' && r.status !== 'Ditolak') {
        return false;
      }
      if (statusFilter === 'Selesai' && r.status !== 'Selesai Diperbaiki') {
        return false;
      }
    }
    if (
      priorityFilter &&
      priorityFilter !== 'ALL' &&
      r.prioritas !== (priorityFilter as RepairPriority)
    ) {
      return false;
    }
    return true;
  });
}

export function updateRepairStatus(
  repairs: RepairRequest[],
  id: string,
  status: RepairStatus,
  catatanKepsek?: string,
): RepairRequest[] {
  const now = new Date().toISOString();
  return repairs.map((r) =>
    r.id === id
      ? {
          ...r,
          status,
          catatanKepsek:
            catatanKepsek !== undefined ? catatanKepsek : r.catatanKepsek,
          updatedAt: now,
        }
      : r,
  );
}

export function completeRepairAndUpdateItems(
  repairs: RepairRequest[],
  items: SarprasItem[],
  repairId: string,
): { repairs: RepairRequest[]; items: SarprasItem[] } {
  const target = repairs.find((r) => r.id === repairId);
  const now = new Date().toISOString();
  const nextRepairs = updateRepairStatus(repairs, repairId, 'Selesai Diperbaiki');
  if (!target) {
    return { repairs: nextRepairs, items };
  }
  const nextItems = items.map((item) =>
    item.id === target.itemId
      ? {
          ...item,
          kondisi: 'Baik' as const,
          urgensiPerbaikan: 0,
          keterangan: item.keterangan
            ? `${item.keterangan} | Diperbaiki (${target.judulPengajuan})`
            : `Sudah diperbaiki (${target.judulPengajuan})`,
          updatedAt: now,
        }
      : item,
  );
  return { repairs: nextRepairs, items: nextItems };
}

export function resolveDeletionRequest(
  deletions: DeletionRequest[],
  items: SarprasItem[],
  deletionId: string,
  approve: boolean,
  catatanKepsek: string,
): { deletions: DeletionRequest[]; items: SarprasItem[] } {
  const target = deletions.find((d) => d.id === deletionId);
  const now = new Date().toISOString();
  const nextDeletions = deletions.map((d) =>
    d.id === deletionId
      ? {
          ...d,
          status: approve ? ('Disetujui Hapus' as const) : ('Ditolak Hapus' as const),
          catatanKepsek:
            catatanKepsek.trim() ||
            (approve ? 'Disetujui untuk dihapus' : 'Penghapusan ditolak'),
          updatedAt: now,
        }
      : d,
  );

  const nextItems =
    approve && target
      ? items.filter((item) => item.id !== target.itemId)
      : items;

  return { deletions: nextDeletions, items: nextItems };
}

export function getApprovedRepairs(repairs: RepairRequest[]): RepairRequest[] {
  return repairs.filter(
    (r) =>
      r.status === 'Disetujui Kepsek - Siap Dikerjakan' ||
      r.status === 'Selesai Diperbaiki',
  );
}

export function getTopUrgentDamagedItems(
  items: SarprasItem[],
  limit = 5,
): SarprasItem[] {
  return items
    .filter((item) => item.kondisi === 'Rusak Berat')
    .sort((a, b) => {
      const timeB = Date.parse(b.updatedAt || b.createdAt || '') || 0;
      const timeA = Date.parse(a.updatedAt || a.createdAt || '') || 0;
      if (timeB !== timeA) return timeB - timeA;
      return b.urgensiPerbaikan - a.urgensiPerbaikan;
    })
    .slice(0, limit);
}

export function appendActivityLog(
  logs: ActivityLogEntry[],
  entry: Omit<ActivityLogEntry, 'id' | 'createdAt'> & { createdAt?: string },
  maxItems = 20,
): ActivityLogEntry[] {
  const next: ActivityLogEntry = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actor: entry.actor,
    description: entry.description,
    type: entry.type,
    createdAt: entry.createdAt || new Date().toISOString(),
  };
  return [next, ...logs].slice(0, maxItems);
}

export function formatRelativeActivityTime(
  isoString: string,
  nowMs = Date.now(),
): string {
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return '-';
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return 'Baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay === 1) return 'Kemarin';
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return new Date(ts).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const MAX_LOGIN_ATTEMPTS = 3;
export const LOGIN_LOCKOUT_MS = 30_000;

export interface LoginSecurityState {
  failedAttempts: number;
  lockedUntil: number | null;
}

export function getRemainingLockSeconds(
  lockedUntil: number | null,
  nowMs = Date.now(),
): number {
  if (!lockedUntil || lockedUntil <= nowMs) return 0;
  return Math.ceil((lockedUntil - nowMs) / 1000);
}

export function registerFailedLoginAttempt(
  state: LoginSecurityState,
  nowMs = Date.now(),
): LoginSecurityState {
  const baseAttempts =
    state.lockedUntil && state.lockedUntil <= nowMs ? 0 : state.failedAttempts;
  const nextFailed = baseAttempts + 1;
  if (nextFailed >= MAX_LOGIN_ATTEMPTS) {
    return {
      failedAttempts: nextFailed,
      lockedUntil: nowMs + LOGIN_LOCKOUT_MS,
    };
  }
  return {
    failedAttempts: nextFailed,
    lockedUntil: null,
  };
}

