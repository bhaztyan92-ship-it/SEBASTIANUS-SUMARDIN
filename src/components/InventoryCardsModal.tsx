import React, { useEffect, useMemo, useState } from 'react';
import { Download, Printer, QrCode, X } from 'lucide-react';
import { RUANGAN_OPTIONS, SarprasItem, SchoolProfile } from '../types/sarpras';
import { formatRupiah, resolveKopSuratLines } from '../utils/sarprasLogic';
import { generateItemQrDataUrl } from '../utils/qrHelper';
import { AssetThumb } from './AssetThumb';
import { KopSuratBanner } from './KopSuratBanner';

interface InventoryCardsModalProps {
  isOpen: boolean;
  initialRoom?: string;
  items: SarprasItem[];
  school: SchoolProfile;
  onClose: () => void;
}

export const InventoryCardsModal: React.FC<InventoryCardsModalProps> = ({
  isOpen,
  initialRoom = 'ALL',
  items,
  school,
  onClose,
}) => {
  const [selectedRoom, setSelectedRoom] = useState<string>(initialRoom);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});

  useEffect(() => {
    setSelectedRoom(initialRoom || 'ALL');
  }, [initialRoom, isOpen]);

  const filteredItems = useMemo(() => {
    if (selectedRoom === 'ALL') return items;
    return items.filter((item) => item.ruangan === selectedRoom);
  }, [items, selectedRoom]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    Promise.all(
      filteredItems.map(async (item) => {
        try {
          const url = await generateItemQrDataUrl(item);
          return [item.id, url] as const;
        } catch {
          return [item.id, ''] as const;
        }
      }),
    ).then((entries) => {
      if (!active) return;
      const next: Record<string, string> = {};
      entries.forEach(([id, url]) => {
        if (url) next[id] = url;
      });
      setQrMap(next);
    });
    return () => {
      active = false;
    };
  }, [isOpen, filteredItems]);

  if (!isOpen) return null;

  const handleDownloadPrintableHtml = () => {
    const cardsHtml = filteredItems
      .map((item) => {
        const qr = qrMap[item.id]
          ? `<img src="${qrMap[item.id]}" alt="QR" style="width:76px;height:76px;border:1px solid #cbd5e1;border-radius:6px;" />`
          : '';
        const photo = item.fotoDataUrl
          ? `<img src="${item.fotoDataUrl}" alt="${item.namaBarang}" style="width:76px;height:76px;object-fit:cover;border:1px solid #cbd5e1;border-radius:6px;" />`
          : `<div style="width:76px;height:76px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:10px;color:#475569;text-align:center;padding:4px;">${item.kategori}</div>`;

        return `
          <div style="border:2px solid #0c1e3e;border-radius:10px;padding:12px;break-inside:avoid;background:#fff;">
            <div style="background:#0c1e3e;color:#fff;padding:6px 10px;border-radius:6px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;">
              <div style="font-size:11px;font-weight:700;">KARTU INVENTARIS BARANG</div>
              <div style="font-size:10px;font-family:monospace;">${item.ruangan}</div>
            </div>
            <div style="font-size:11px;color:#475569;margin-bottom:6px;font-weight:600;">${school.namaSekolah || item.school.namaSekolah || 'Sekolah'} (NPSN: ${school.npsn || item.school.npsn || '-'})</div>
            <div style="display:flex;gap:10px;align-items:flex-start;">
              <div style="display:flex;flex-direction:column;gap:6px;">${photo}${qr}</div>
              <div style="flex:1;font-size:11px;line-height:1.45;">
                <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:4px;">${item.namaBarang}</div>
                <div><strong>Kode/NUP:</strong> <span style="font-family:monospace;">${item.kodeBarang}</span></div>
                <div><strong>Merk:</strong> ${item.merk || '-'}</div>
                <div><strong>Tahun / Sumber:</strong> ${item.tahunPengadaan} / ${item.sumberDana}</div>
                <div><strong>Jumlah:</strong> ${item.jumlah} ${item.satuan}</div>
                <div><strong>Nilai:</strong> ${formatRupiah(item.totalHarga)}</div>
                <div><strong>Kondisi:</strong> ${item.kondisi}</div>
                <div><strong>PJ:</strong> ${item.penanggungJawab}</div>
              </div>
            </div>
          </div>
        `;
      })
      .join('\n');

    const kop = resolveKopSuratLines(school);
    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Kartu Inventaris Ruangan - ${school.namaSekolah || 'SIPRAS'}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 20px; background: #f8fafc; color: #0f172a; }
    .kop { text-align: center; border-bottom: 3px double #0c1e3e; padding-bottom: 10px; margin-bottom: 14px; }
    .kop-sm { font-size: 11px; font-weight: 700; color: #0c1e3e; }
    .kop-lg { font-size: 14px; font-weight: 800; color: #0c1e3e; margin: 3px 0; }
    .kop-addr { font-size: 11px; color: #334155; }
    .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
    @media print { body { background: #fff; padding: 0; } }
  </style>
</head>
<body>
  <div class="kop">
    <div class="kop-sm">${kop.pemerintahDaerah}</div>
    <div class="kop-sm">${kop.dinasPendidikan}</div>
    <div class="kop-sm">${kop.cabangDinas} ${kop.wilayahCabang}</div>
    <div class="kop-lg">${kop.namaSekolahKop}</div>
    <div class="kop-addr">Email: ${kop.emailSekolah} | Alamat: ${kop.alamatLengkap}</div>
  </div>
  <h2 style="margin:0 0 4px 0;color:#0c1e3e;">KARTU INVENTARIS RUANGAN</h2>
  <p style="margin:0 0 16px 0;font-size:12px;color:#475569;">Ruangan: ${selectedRoom === 'ALL' ? 'Semua Ruangan' : selectedRoom} | Tahun Pelajaran: ${school.tahunPelajaran || '2025/2026'}</p>
  <div class="grid">${cardsHtml}</div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Kartu_Inventaris_${selectedRoom === 'ALL' ? 'Semua_Ruangan' : selectedRoom.replace(/\s+/g, '_')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4 print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kartu-inventaris-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-xl print-only-container print:max-h-none print:overflow-visible"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Controls (hidden on print) */}
        <div className="sticky top-0 z-10 bg-[#0c1e3e] text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-t-2xl no-print">
          <div>
            <h2 id="kartu-inventaris-title" className="text-lg font-bold">
              Cetak &amp; Download Kartu Inventaris Ruangan
            </h2>
            <p className="text-xs text-blue-200">
              Kartu inventaris siap tempel dinding dilengkapi QR Code dan foto barang.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Pilih Ruangan Kartu Inventaris"
              value={selectedRoom}
              onChange={(e) => setSelectedRoom(e.target.value)}
              className="rounded-lg border border-blue-400/40 bg-[#142d5a] px-3 py-2 text-xs sm:text-sm font-semibold text-white focus:outline-none"
            >
              <option value="ALL">Semua Ruangan ({items.length})</option>
              {RUANGAN_OPTIONS.map((room) => (
                <option key={room} value={room}>
                  {room}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => window.print()}
              disabled={filteredItems.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Cetak / PDF</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPrintableHtml}
              disabled={filteredItems.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download Kartu</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup jendela kartu inventaris"
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Printable Sheet Content */}
        <div className="p-5 sm:p-6">
          <div className="mb-4 space-y-2.5">
            <KopSuratBanner school={school} compact />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <div className="font-bold text-[#0c1e3e] uppercase">
                Kartu Inventaris Ruangan — {selectedRoom === 'ALL' ? 'Semua Ruangan' : selectedRoom}
              </div>
              <div className="font-mono-num">
                Total Kartu: <strong>{filteredItems.length}</strong>
              </div>
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded-xl">
              Belum ada barang terdaftar pada ruangan{' '}
              <strong>{selectedRoom === 'ALL' ? 'ini' : selectedRoom}</strong>.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredItems.map((item) => (
                <article
                  key={item.id}
                  className="border-2 border-[#0c1e3e] rounded-xl p-3.5 bg-white print-card-break"
                >
                  <div className="bg-[#0c1e3e] text-white px-3 py-1.5 rounded-md flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-bold tracking-wide">
                      KARTU INVENTARIS BARANG
                    </span>
                    <span className="text-[11px] font-mono-num text-blue-200">
                      {item.ruangan}
                    </span>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="flex flex-col gap-2 shrink-0">
                      <AssetThumb
                        fotoDataUrl={item.fotoDataUrl}
                        namaBarang={item.namaBarang}
                        kategori={item.kategori}
                        size="md"
                      />
                      {qrMap[item.id] ? (
                        <img
                          src={qrMap[item.id]}
                          alt={`QR ${item.kodeBarang}`}
                          className="w-20 h-20 rounded-lg border border-slate-200 p-0.5 bg-white"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-lg border border-slate-200 flex items-center justify-center bg-slate-50">
                          <QrCode className="w-6 h-6 text-slate-400" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 text-xs space-y-1">
                      <div className="text-sm font-extrabold text-[#0c1e3e] leading-snug">
                        {item.namaBarang}
                      </div>
                      <div className="text-slate-600 font-mono-num">
                        Kode/NUP: <strong className="text-slate-900">{item.kodeBarang}</strong>
                      </div>
                      <div className="text-slate-600">
                        Kategori: <span className="text-slate-900 font-medium">{item.kategori}</span>
                      </div>
                      <div className="text-slate-600">
                        Merk: <span className="text-slate-900 font-medium">{item.merk || '-'}</span>
                      </div>
                      <div className="text-slate-600 font-mono-num">
                        Jumlah: <strong className="text-slate-900">{item.jumlah} {item.satuan}</strong> · Thn {item.tahunPengadaan}
                      </div>
                      <div className="text-slate-600">
                        Sumber Dana: <span className="text-slate-900 font-medium">{item.sumberDana}</span>
                      </div>
                      <div className="text-slate-600">
                        Kondisi:{' '}
                        <strong
                          className={
                            item.kondisi === 'Baik'
                              ? 'text-emerald-700'
                              : item.kondisi === 'Rusak Ringan'
                                ? 'text-amber-700'
                                : 'text-rose-700'
                          }
                        >
                          {item.kondisi}
                        </strong>
                      </div>
                      <div className="text-slate-600">
                        PJ: <span className="text-slate-900 font-medium">{item.penanggungJawab}</span>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
