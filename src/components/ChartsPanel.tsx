import React, { useMemo, useState } from 'react';
import { RekapGroupRow, SarprasStats } from '../types/sarpras';
import { formatRupiah } from '../utils/sarprasLogic';

interface ChartsPanelProps {
  categoryGroups: RekapGroupRow[];
  stats: SarprasStats;
}

export const ChartsPanel: React.FC<ChartsPanelProps> = ({
  categoryGroups,
  stats,
}) => {
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);

  const sortedCategories = useMemo(
    () => [...categoryGroups].sort((a, b) => b.totalUnit - a.totalUnit).slice(0, 8),
    [categoryGroups],
  );
  const maxUnits = useMemo(
    () => Math.max(1, ...sortedCategories.map((c) => c.totalUnit)),
    [sortedCategories],
  );

  // Donut calculations based on totalUnit (or totalJenis if 0 units)
  const totalConditionUnits =
    stats.kondisiBaikUnit + stats.rusakRinganUnit + stats.rusakBeratUnit;

  const slices = useMemo(() => {
    const raw = [
      {
        label: 'Baik',
        value: stats.kondisiBaikUnit,
        items: stats.kondisiBaikCount,
        color: '#10b981',
        textColor: 'text-emerald-700',
        bgClass: 'bg-emerald-500',
      },
      {
        label: 'Rusak Ringan',
        value: stats.rusakRinganUnit,
        items: stats.rusakRinganCount,
        color: '#f59e0b',
        textColor: 'text-amber-700',
        bgClass: 'bg-amber-500',
      },
      {
        label: 'Rusak Berat',
        value: stats.rusakBeratUnit,
        items: stats.rusakBeratCount,
        color: '#e11d48',
        textColor: 'text-rose-700',
        bgClass: 'bg-rose-600',
      },
    ];

    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let cumulativePercent = 0;

    return raw.map((slice) => {
      const percent =
        totalConditionUnits > 0 ? slice.value / totalConditionUnits : 0;
      const strokeDasharray = `${percent * circumference} ${circumference}`;
      const strokeDashoffset = -cumulativePercent * circumference;
      cumulativePercent += percent;
      return {
        ...slice,
        percent: Math.round(percent * 100),
        strokeDasharray,
        strokeDashoffset,
      };
    });
  }, [stats, totalConditionUnits]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Bar Chart: Jumlah Barang per Kategori */}
      <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-bold text-[#0c1e3e]">
              Grafik Jumlah Barang per Kategori
            </h3>
            <p className="text-xs text-slate-500">
              Distribusi kuantitas unit/buah pada setiap kategori sarpras
            </p>
          </div>
          {hoveredCat && (
            <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md">
              {hoveredCat}
            </span>
          )}
        </div>

        {sortedCategories.length === 0 ? (
          <div className="h-52 flex items-center justify-center text-sm text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
            Belum ada data kategori untuk ditampilkan.
          </div>
        ) : (
          <div className="space-y-3" data-testid="category-bar-chart">
            {sortedCategories.map((cat) => {
              const widthPct = Math.max(4, Math.round((cat.totalUnit / maxUnits) * 100));
              const isHovered = hoveredCat === cat.namaGrup;
              return (
                <div
                  key={cat.namaGrup}
                  onMouseEnter={() => setHoveredCat(cat.namaGrup)}
                  onMouseLeave={() => setHoveredCat(null)}
                  className="group"
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700 truncate pr-2">
                      {cat.namaGrup}
                    </span>
                    <span className="font-mono-num text-slate-600 shrink-0">
                      <strong className="text-slate-900">{cat.totalUnit}</strong> unit
                      <span className="text-slate-400 mx-1">·</span>
                      {formatRupiah(cat.totalNilai)}
                    </span>
                  </div>
                  <div className="w-full h-3.5 bg-slate-100 rounded-md overflow-hidden">
                    <div
                      style={{ width: `${widthPct}%` }}
                      className={`h-full rounded-md transition-colors ${
                        isHovered ? 'bg-violet-600' : 'bg-blue-600'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Donut Chart: Kondisi Barang */}
      <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
        <div>
          <h3 className="text-base font-bold text-[#0c1e3e]">
            Grafik Kondisi Barang
          </h3>
          <p className="text-xs text-slate-500">
            Proporsi unit berdasarkan kondisi fisik terkini
          </p>
        </div>

        <div
          data-testid="condition-donut-chart"
          className="my-4 flex flex-col sm:flex-row items-center justify-center gap-6"
        >
          <div className="relative w-40 h-40 shrink-0">
            <svg
              viewBox="0 0 140 140"
              className="w-full h-full -rotate-90"
              role="img"
              aria-label="Grafik donat kondisi barang"
            >
              <circle
                cx="70"
                cy="70"
                r="56"
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="18"
              />
              {totalConditionUnits > 0 &&
                slices.map((slice) => (
                  <circle
                    key={slice.label}
                    cx="70"
                    cy="70"
                    r="56"
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={hoveredSlice === slice.label ? '21' : '18'}
                    strokeDasharray={slice.strokeDasharray}
                    strokeDashoffset={slice.strokeDashoffset}
                    className="transition-all cursor-pointer"
                    onMouseEnter={() => setHoveredSlice(slice.label)}
                    onMouseLeave={() => setHoveredSlice(null)}
                  />
                ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-2xl font-extrabold text-[#0c1e3e] font-mono-num">
                {totalConditionUnits}
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Total Unit
              </span>
            </div>
          </div>

          <div className="w-full space-y-3">
            {slices.map((slice) => (
              <div
                key={slice.label}
                onMouseEnter={() => setHoveredSlice(slice.label)}
                onMouseLeave={() => setHoveredSlice(null)}
                className={`flex items-center justify-between p-2 rounded-lg border transition-colors ${
                  hoveredSlice === slice.label
                    ? 'bg-slate-50 border-slate-300'
                    : 'border-slate-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-3 h-3 rounded-sm shrink-0 ${slice.bgClass}`}
                    aria-hidden="true"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      {slice.label}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono-num">
                      {slice.items} jenis barang
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono-num">
                  <div className={`text-sm font-bold ${slice.textColor}`}>
                    {slice.value} unit
                  </div>
                  <div className="text-[11px] text-slate-500">{slice.percent}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
