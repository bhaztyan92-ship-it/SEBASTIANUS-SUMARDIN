import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, Lock } from 'lucide-react';
import { SchoolProfile, ThemeColorId } from '../types/sarpras';
import {
  LoginSecurityState,
  THEME_PRESETS,
  getRemainingLockSeconds,
  registerFailedLoginAttempt,
} from '../utils/authAndWorkflowLogic';
import { resolveKopSuratLines } from '../utils/sarprasLogic';
import { DefaultSchoolEmblem } from './KopSuratBanner';

const STORAGE_LOGIN_SECURITY_KEY = 'sipras_login_security_v1';
const DEFAULT_LOGIN_BG_SRC = '/assets/aistudio/image_1e406d86.png';
const DEFAULT_SCHOOL_LOGO_SRC = '/assets/aistudio/IMG-20261126-WA6151_0201e379.jpg';

interface LoginPageProps {
  school: SchoolProfile;
  themeColor: ThemeColorId;
  noticeMessage?: string | null;
  onBackToHome?: () => void;
  onLogin: (username: string, password: string) => boolean;
}

function loadLoginSecurity(): LoginSecurityState {
  try {
    const raw = localStorage.getItem(STORAGE_LOGIN_SECURITY_KEY);
    if (!raw) return { failedAttempts: 0, lockedUntil: null };
    const parsed = JSON.parse(raw);
    const failedAttempts =
      typeof parsed?.failedAttempts === 'number' ? parsed.failedAttempts : 0;
    const lockedUntil =
      typeof parsed?.lockedUntil === 'number' ? parsed.lockedUntil : null;
    if (lockedUntil && lockedUntil <= Date.now()) {
      return { failedAttempts: 0, lockedUntil: null };
    }
    return { failedAttempts, lockedUntil };
  } catch {
    return { failedAttempts: 0, lockedUntil: null };
  }
}

export const LoginPage: React.FC<LoginPageProps> = ({
  school,
  themeColor,
  noticeMessage,
  onBackToHome,
  onLogin,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [bgImgFailed, setBgImgFailed] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  const [security, setSecurity] = useState<LoginSecurityState>(() =>
    loadLoginSecurity(),
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const remainingSeconds = getRemainingLockSeconds(security.lockedUntil, nowMs);
  const isLocked = remainingSeconds > 0;

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_LOGIN_SECURITY_KEY,
        JSON.stringify(security),
      );
    } catch {
      // Ignore storage error
    }
  }, [security]);

  useEffect(() => {
    if (!security.lockedUntil) return;
    const timer = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (security.lockedUntil && current >= security.lockedUntil) {
        setSecurity({ failedAttempts: 0, lockedUntil: null });
        setError(null);
      }
    }, 500);
    return () => clearInterval(timer);
  }, [security.lockedUntil]);

  const theme = THEME_PRESETS[themeColor] ?? THEME_PRESETS.navy;
  const kop = resolveKopSuratLines(school);
  const schoolName = school.namaSekolah?.trim() || 'SMKN 1 Lembor Selatan';
  const pemprovLabel = kop.pemerintahDaerah.includes('NUSA TENGGARA TIMUR')
    ? 'PEMERINTAH PROVINSI NTT'
    : kop.pemerintahDaerah;
  const bgImageSrc = school.loginBgDataUrl || DEFAULT_LOGIN_BG_SRC;
  const schoolLogoSrc = school.logoDataUrl || DEFAULT_SCHOOL_LOGO_SRC;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const currentNow = Date.now();
    setNowMs(currentNow);
    const activeLockSec = getRemainingLockSeconds(
      security.lockedUntil,
      currentNow,
    );
    if (activeLockSec > 0) {
      setError('Username atau Password Salah!');
      return;
    }

    if (!username.trim() || !password) {
      setError('Masukkan username dan password terlebih dahulu.');
      return;
    }

    const ok = onLogin(username, password);
    if (!ok) {
      const nextSecurity = registerFailedLoginAttempt(security, currentNow);
      setSecurity(nextSecurity);
      setNowMs(currentNow);
      setError('Username atau Password Salah!');
    } else {
      setSecurity({ failedAttempts: 0, lockedUntil: null });
      setError(null);
    }
  };

  return (
    <div
      style={{ backgroundColor: theme.headerBg }}
      className="min-h-screen w-full relative overflow-hidden flex items-center justify-center p-4 sm:p-6"
    >
      {/* Full-Screen Workshop Background Photo */}
      {!bgImgFailed && (
        <img
          src={bgImageSrc}
          alt={`Kegiatan ARKAS, RKT, RKJM dan EDS ${schoolName}`}
          referrerPolicy="no-referrer"
          onError={() => setBgImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />
      )}

      {/* Dark Blue 40% Transparent Overlay */}
      <div
        aria-hidden="true"
        style={{ backgroundColor: 'rgba(12, 30, 62, 0.40)' }}
        className="absolute inset-0 pointer-events-none"
      />

      {/* Centered Clean White Rounded Login Card */}
      <div className="relative z-10 w-full max-w-[420px] bg-white rounded-2xl shadow-2xl border border-white/80 p-6 sm:p-8">
        {onBackToHome && (
          <div className="mb-3">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#0c1e3e] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </button>
          </div>
        )}

        {/* School Logo & Identity Header */}
        <div className="text-center flex flex-col items-center">
          <div className="w-24 h-24 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shadow-xs p-1.5">
            {!logoImgFailed ? (
              <img
                src={schoolLogoSrc}
                alt={`Logo ${schoolName}`}
                referrerPolicy="no-referrer"
                onError={() => setLogoImgFailed(true)}
                className="w-full h-full object-contain"
              />
            ) : (
              <DefaultSchoolEmblem sizeClass="w-16 h-16" />
            )}
          </div>

          <h1 className="mt-3.5 text-lg sm:text-xl font-extrabold tracking-tight text-[#0c1e3e] uppercase leading-snug">
            {schoolName}
          </h1>
          <p className="mt-1 text-xs font-bold tracking-wider text-slate-600 uppercase">
            {pemprovLabel}
          </p>
        </div>

        {/* Redirect Notice (when accessing protected feature before login) */}
        {noticeMessage && !error && !isLocked && (
          <div
            role="status"
            className="mt-5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-semibold text-blue-900 text-center"
          >
            {noticeMessage}
          </div>
        )}

        {/* Error / 30s Lockout Message */}
        {(error || isLocked) && (
          <div
            role="alert"
            data-testid="login-error-alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs sm:text-sm font-bold text-rose-800 flex items-start gap-2"
          >
            {isLocked ? (
              <Lock className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div>
              <div>{error || 'Username atau Password Salah!'}</div>
              {isLocked && (
                <div
                  data-testid="login-lockout-timer"
                  className="text-xs font-semibold text-rose-700 mt-0.5 font-mono-num"
                >
                  Login dikunci selama 30 detik. Silakan tunggu {remainingSeconds} detik.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Clean Form: Username, Masked Password (No Eye Button), LOGIN Button */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="login-username"
              className="block text-xs font-bold text-slate-700 mb-1.5"
            >
              Username
            </label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              disabled={isLocked}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Masukkan username"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0c1e3e] focus:outline-none focus:ring-2 focus:ring-[#0c1e3e]/20 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-bold text-slate-700 mb-1.5"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              disabled={isLocked}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0c1e3e] focus:outline-none focus:ring-2 focus:ring-[#0c1e3e]/20 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
            />
          </div>

          <button
            type="submit"
            disabled={isLocked}
            style={{ backgroundColor: isLocked ? undefined : theme.headerBg }}
            className="w-full inline-flex items-center justify-center px-4 py-3 min-h-[46px] rounded-xl text-white text-sm font-extrabold tracking-wide uppercase hover:opacity-95 transition-opacity cursor-pointer shadow-sm disabled:bg-slate-400 disabled:cursor-not-allowed"
          >
            {isLocked ? `TERKUNCI (${remainingSeconds}D)` : 'LOGIN'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs font-medium text-slate-500">
          SIPRAS - Sistem Informasi Sarana Prasarana
        </p>
      </div>
    </div>
  );
};
