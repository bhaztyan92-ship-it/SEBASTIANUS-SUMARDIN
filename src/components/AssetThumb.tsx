import React, { useState } from 'react';
import {
  Armchair,
  BookOpen,
  Car,
  Cpu,
  Droplets,
  FlaskConical,
  HeartPulse,
  Monitor,
  Package,
  School,
  Trophy,
  Utensils,
} from 'lucide-react';
import { KategoriSarpras } from '../types/sarpras';

interface AssetThumbProps {
  fotoDataUrl?: string;
  namaBarang: string;
  kategori: KategoriSarpras;
  size?: 'sm' | 'md' | 'lg';
}

function getCategoryIcon(kategori: KategoriSarpras) {
  switch (kategori) {
    case 'Ruang Kelas':
      return School;
    case 'Laboratorium':
      return FlaskConical;
    case 'Perpustakaan':
      return BookOpen;
    case 'UKS':
      return HeartPulse;
    case 'Toilet':
      return Droplets;
    case 'Kantin':
      return Utensils;
    case 'Lapangan':
      return Trophy;
    case 'Meubelair':
      return Armchair;
    case 'Elektronik':
      return Monitor;
    case 'Alat Praktik Kejuruan':
      return Cpu;
    case 'Kendaraan':
      return Car;
    default:
      return Package;
  }
}

function getCategoryColorClasses(kategori: KategoriSarpras): string {
  switch (kategori) {
    case 'Elektronik':
    case 'Alat Praktik Kejuruan':
    case 'Laboratorium':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'Meubelair':
    case 'Ruang Kelas':
      return 'bg-violet-50 text-violet-700 border-violet-200';
    case 'UKS':
    case 'Perpustakaan':
    case 'Lapangan':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export const AssetThumb: React.FC<AssetThumbProps> = ({
  fotoDataUrl,
  namaBarang,
  kategori,
  size = 'sm',
}) => {
  const [imgError, setImgError] = useState(false);

  const sizeClass =
    size === 'sm'
      ? 'w-11 h-11 rounded-lg'
      : size === 'md'
        ? 'w-20 h-20 rounded-xl'
        : 'w-full h-56 rounded-xl';

  const iconClass =
    size === 'sm' ? 'w-5 h-5' : size === 'md' ? 'w-8 h-8' : 'w-14 h-14';

  if (fotoDataUrl && !imgError) {
    return (
      <img
        src={fotoDataUrl}
        alt={`Foto ${namaBarang}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} object-cover border border-slate-200 bg-slate-100 shrink-0`}
      />
    );
  }

  const Icon = getCategoryIcon(kategori);
  const colorClasses = getCategoryColorClasses(kategori);

  return (
    <div
      className={`${sizeClass} ${colorClasses} border flex flex-col items-center justify-center shrink-0 select-none`}
      aria-label={`Ikon kategori ${kategori}`}
    >
      <Icon className={iconClass} aria-hidden="true" />
      {size === 'lg' && (
        <span className="mt-2 text-xs font-medium text-slate-600 px-3 text-center">
          Belum ada foto barang
        </span>
      )}
    </div>
  );
};
