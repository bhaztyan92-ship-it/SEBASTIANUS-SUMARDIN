import React from 'react';
import { SchoolProfile } from '../types/sarpras';
import { resolveKopSuratLines } from '../utils/sarprasLogic';

interface KopSuratBannerProps {
  school: SchoolProfile;
  compact?: boolean;
}

export const DefaultNttEmblem: React.FC<{ sizeClass: string }> = ({ sizeClass }) => (
  <svg
    viewBox="0 0 80 88"
    className={sizeClass}
    role="img"
    aria-label="Logo Provinsi Nusa Tenggara Timur"
  >
    <path
      d="M40 4 L72 16 V46 C72 66 56 79 40 84 C24 79 8 66 8 46 V16 Z"
      fill="#0f2347"
      stroke="#d97706"
      strokeWidth="3.5"
    />
    <path
      d="M40 12 L64 21 V45 C64 60 52 70 40 75 C28 70 16 60 16 45 V21 Z"
      fill="#1e3a8a"
      stroke="#fbbf24"
      strokeWidth="1.5"
    />
    <polygon
      points="40,18 43,26 51,26 44.5,31 47,39 40,34 33,39 35.5,31 29,26 37,26"
      fill="#fbbf24"
    />
    <path
      d="M24 52 Q40 42 56 52"
      fill="none"
      stroke="#38bdf8"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path
      d="M27 58 Q40 50 53 58"
      fill="none"
      stroke="#fbbf24"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <text
      x="40"
      y="69"
      textAnchor="middle"
      fill="#ffffff"
      fontSize="9"
      fontWeight="bold"
      fontFamily="sans-serif"
    >
      NTT
    </text>
  </svg>
);

export const DefaultSchoolEmblem: React.FC<{ sizeClass: string }> = ({ sizeClass }) => (
  <svg
    viewBox="0 0 80 80"
    className={sizeClass}
    role="img"
    aria-label="Logo Sekolah"
  >
    <circle
      cx="40"
      cy="40"
      r="36"
      fill="#ffffff"
      stroke="#0f2347"
      strokeWidth="3.5"
    />
    <circle
      cx="40"
      cy="40"
      r="30"
      fill="#eff6ff"
      stroke="#2563eb"
      strokeWidth="1.5"
    />
    <path
      d="M22 30 L40 22 L58 30 L40 38 Z"
      fill="#0f2347"
    />
    <path
      d="M26 37 V50 C26 54 33 57 40 57 C47 57 54 54 54 50 V37 L40 43 Z"
      fill="#1d4ed8"
    />
    <rect x="37" y="45" width="6" height="9" rx="1" fill="#fbbf24" />
    <text
      x="40"
      y="67"
      textAnchor="middle"
      fill="#0f2347"
      fontSize="7.5"
      fontWeight="bold"
      fontFamily="sans-serif"
    >
      SMK
    </text>
  </svg>
);

export const KopSuratBanner: React.FC<KopSuratBannerProps> = ({
  school,
  compact = false,
}) => {
  const kop = resolveKopSuratLines(school);
  const logoSize = compact ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-14 h-14 sm:w-[74px] sm:h-[74px]';

  return (
    <div className="pb-3.5 border-b-4 border-double border-[#0c1e3e]">
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 sm:gap-5">
        {/* Kiri: LOGO NTT */}
        <div className="flex items-center justify-center shrink-0">
          {school.logoDaerahDataUrl ? (
            <img
              src={school.logoDaerahDataUrl}
              alt="Logo Provinsi NTT"
              referrerPolicy="no-referrer"
              className={`${logoSize} object-contain`}
            />
          ) : (
            <DefaultNttEmblem sizeClass={logoSize} />
          )}
        </div>

        {/* Tengah: Teks Kop Surat Resmi */}
        <div className="text-center leading-tight min-w-0">
          {kop.pemerintahDaerah && (
            <div className="text-[11px] sm:text-sm font-bold text-[#0c1e3e] uppercase tracking-wide">
              {kop.pemerintahDaerah}
            </div>
          )}
          {kop.dinasPendidikan && (
            <div className="text-[11px] sm:text-sm font-bold text-[#0c1e3e] uppercase tracking-wide">
              {kop.dinasPendidikan}
            </div>
          )}
          {kop.cabangDinas && (
            <div className="text-[10px] sm:text-xs font-bold text-[#0c1e3e] uppercase mt-0.5">
              {kop.cabangDinas}
            </div>
          )}
          {kop.wilayahCabang && (
            <div className="text-[9px] sm:text-[11px] font-semibold text-slate-700 uppercase">
              {kop.wilayahCabang}
            </div>
          )}
          <h3 className="text-xs sm:text-base font-extrabold text-[#0c1e3e] uppercase tracking-wide mt-1">
            {kop.namaSekolahKop}
          </h3>
          {kop.emailSekolah && (
            <div className="text-[10px] sm:text-xs text-slate-700 mt-0.5">
              Email : {kop.emailSekolah}
            </div>
          )}
          {kop.alamatLengkap && (
            <div className="text-[10px] sm:text-xs text-slate-700">
              Alamat: {kop.alamatLengkap}
            </div>
          )}
        </div>

        {/* Kanan: LOGO SEKOLAH */}
        <div className="flex items-center justify-center shrink-0">
          {school.logoDataUrl ? (
            <img
              src={school.logoDataUrl}
              alt={`Logo ${school.namaSekolah || 'Sekolah'}`}
              referrerPolicy="no-referrer"
              className={`${logoSize} rounded-full object-cover border border-slate-300`}
            />
          ) : (
            <DefaultSchoolEmblem sizeClass={logoSize} />
          )}
        </div>
      </div>

      <div className="mt-2 pt-1.5 border-t border-slate-200 flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5 text-[11px] font-semibold text-slate-600">
        <span>
          NPSN: <span className="font-mono-num">{school.npsn || '-'}</span>
        </span>
        <span>·</span>
        <span>
          Tahun Pelajaran:{' '}
          <span className="font-mono-num">{school.tahunPelajaran || '2025/2026'}</span>
        </span>
      </div>
    </div>
  );
};
