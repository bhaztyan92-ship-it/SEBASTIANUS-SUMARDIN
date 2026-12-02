import React from 'react';
import {
  ClipboardList,
  Database,
  FileSpreadsheet,
  Home,
  KeyRound,
  LogIn,
  LogOut,
  PlusCircle,
  Printer,
  RotateCcw,
  Settings,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  ActiveSession,
  ActiveTab,
  SchoolProfile,
  ThemeColorId,
} from '../types/sarpras';
import { THEME_PRESETS, formatRoleGreeting } from '../utils/authAndWorkflowLogic';
import { resolveKopSuratLines } from '../utils/sarprasLogic';
import { DefaultNttEmblem, DefaultSchoolEmblem } from './KopSuratBanner';

interface HeaderNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  totalSavedCount: number;
  pendingCount: number;
  session: ActiveSession | null;
  school: SchoolProfile;
  themeColor: ThemeColorId;
  onFillSampleData: () => void;
  onResetForm: () => void;
  onOpenInventoryCards: () => void;
  onOpenSettings: () => void;
  onOpenChangePassword: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({
  activeTab,
  onSelectTab,
  totalSavedCount,
  pendingCount,
  session,
  school,
  themeColor,
  onFillSampleData,
  onResetForm,
  onOpenInventoryCards,
  onOpenSettings,
  onOpenChangePassword,
  onOpenLogin,
  onLogout,
}) => {
  const theme = THEME_PRESETS[themeColor] ?? THEME_PRESETS.navy;
  const kop = resolveKopSuratLines(school);
  const schoolDisplayName = school.namaSekolah?.trim() || 'SMKN 1 Lembor Selatan';

  const navItems: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'beranda', label: 'Beranda', icon: Home },
    { id: 'input', label: 'Input Sarpras', icon: PlusCircle },
    { id: 'data', label: 'Data Sarpras', icon: ClipboardList },
    { id: 'laporan', label: 'Laporan', icon: FileSpreadsheet },
    { id: 'pengajuan', label: 'Pengajuan', icon: Wrench, badge: pendingCount },
    { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
  ];

  return (
    <div className="no-print">
      <header
        style={{
          backgroundColor: theme.headerBg,
          borderColor: theme.headerBorder,
        }}
        className="text-white border-b transition-colors"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 space-y-2.5">
          {/* Row 1: Logo NTT + Full School Name + Logo Sekolah + Auth Button */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-white/95 p-0.5 flex items-center justify-center shrink-0 shadow-xs">
                {school.logoDaerahDataUrl ? (
                  <img
                    src={school.logoDaerahDataUrl}
                    alt="Logo Provinsi NTT"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <DefaultNttEmblem sizeClass="w-8 h-8" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-extrabold tracking-wider px-2 py-0.5 rounded bg-white/15 text-amber-300 shrink-0">
                    SIPRAS
                  </span>
                  <h1
                    data-testid="header-school-name"
                    className="text-xs sm:text-sm md:text-base font-extrabold tracking-tight text-white leading-snug"
                  >
                    {kop.namaSekolahKop}
                  </h1>
                </div>
                <p className="text-[11px] text-blue-100/90 mt-0.5 truncate">
                  {schoolDisplayName} · {kop.cabangDinas}
                </p>
              </div>

              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/95 border border-white/40 p-0.5 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                {school.logoDataUrl ? (
                  <img
                    src={school.logoDataUrl}
                    alt={`Logo ${schoolDisplayName}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <DefaultSchoolEmblem sizeClass="w-8 h-8" />
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {session ? (
                <>
                  <span
                    data-testid="header-user-greeting"
                    className="hidden sm:inline-flex items-center px-2.5 py-1.5 rounded-lg bg-white/15 border border-white/20 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    {formatRoleGreeting(session)}
                  </span>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Login</span>
                </button>
              )}
            </div>
          </div>

          {/* Row 2: 6 Main Navigation Buttons in One Clean Line on Desktop */}
          <div className="pt-2 border-t border-white/15 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'pengaturan') {
                        onOpenSettings();
                        return;
                      }
                      onSelectTab(item.id);
                    }}
                    style={
                      isActive
                        ? { backgroundColor: theme.primaryBg }
                        : undefined
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isActive
                        ? 'text-white ring-1 ring-white/40 shadow-xs'
                        : 'bg-white/10 hover:bg-white/20 text-blue-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span
                        data-testid="pending-badge-count"
                        className="ml-0.5 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold font-mono-num leading-none"
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <span className="hidden lg:inline text-[11px] text-blue-100/80">
              {school.tahunPelajaran || '2025/2026'} · Semester {school.semester || 'Ganjil'}
            </span>
          </div>
        </div>
      </header>

      {/* Operational Action Toolbar (Shown on operational tabs when signed in) */}
      {session && activeTab !== 'beranda' && (
        <nav
          aria-label="Alat Operasional SIPRAS"
          className="bg-slate-100 border-b border-slate-200"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectTab('data')}
                className="inline-flex items-center gap-2 px-3 py-2 min-h-[38px] rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">
                  Data Tersimpan: {totalSavedCount} Barang
                </span>
              </button>

              <button
                type="button"
                onClick={onFillSampleData}
                className="inline-flex items-center gap-2 px-3 py-2 min-h-[38px] rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Isi Contoh Data</span>
              </button>

              <button
                type="button"
                onClick={onResetForm}
                className="inline-flex items-center gap-2 px-3 py-2 min-h-[38px] rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Reset Form</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {session.role !== 'tamu' && (
                <button
                  type="button"
                  onClick={onOpenChangePassword}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                  <span>Ganti Password</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenInventoryCards}
                style={{ backgroundColor: theme.headerBg }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[38px] rounded-lg text-white text-xs sm:text-sm font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Cetak Kartu Inventaris</span>
              </button>
            </div>
          </div>
        </nav>
      )}
    </div>
  );
};
