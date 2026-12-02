import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Lock,
  MessageSquare,
  Printer,
  QrCode,
  Save,
  X,
} from 'lucide-react';
import { ActiveSession, SarprasItem } from '../types/sarpras';
import { formatRupiah, isAuditReady } from '../utils/sarprasLogic';
import { generateItemQrDataUrl } from '../utils/qrHelper';
import { AssetThumb } from './AssetThumb';

interface ItemDetailModalProps {
  session: ActiveSession;
  item: SarprasItem | null;
  onClose: () => void;
  onEdit: (item: SarprasItem) => void;
  onSaveKepsekNote: (itemId: string, note: string) => void;
  onOpenInventoryCard: (ruangan: string) => void;
  onLockedAction: () => void;
}

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({
  session,
  item,
  onClose,
  onEdit,
  onSaveKepsekNote,
  onOpenInventoryCard,
  onLockedAction,
}) => {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [kepsekNoteDraft, setKepsekNoteDraft] = useState<string>('');

  useEffect(() => {
    setKepsekNoteDraft(item?.catatanKepsek || '');
  }, [item]);

  useEffect(() => {
    let active = true;
    if (!item) {
      setQrUrl('');
      return;
    }
    generateItemQrDataUrl(item)
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [item]);

  if (!item) return null;

  const auditReady = isAuditReady(item.kelengkapan);
  const kondisiStyle =
    item.kondisi === 'Baik'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
      : item.kondisi === 'Rusak Ringan'
        ? 'bg-amber-100 text-amber-800 border-amber-300'
        : 'bg-rose-100 text-rose-800 border-rose-300';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-[#0c1e3e] text-white px-6 py-4 flex items-center justify-between gap-4 rounded-t-2xl">
          <div className="min-w-0">
            <div className="text-xs text-blue-200 font-mono-num">
              Kode / NUP: {item.kodeBarang}
            </div>
            <h2
              id="detail-modal-title"
              className="text-lg font-bold truncate mt-0.5"
            >
              {item.namaBarang}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail barang"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* Photo & QR */}
            <div className="md:col-span-5 space-y-4">
              <AssetThumb
                fotoDataUrl={item.fotoDataUrl}
                namaBarang={item.namaBarang}
                kategori={item.kategori}
                size="lg"
              />

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center gap-4">
                {qrUrl ? (
                  <img
                    src={qrUrl}
                    alt={`QR Code ${item.namaBarang}`}
                    className="w-24 h-24 rounded-lg border border-slate-200 bg-white p-1 shrink-0"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0">
                    <QrCode className="w-8 h-8 text-slate-400" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#0c1e3e]">
                    QR Code Inventaris
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                    Scan kode QR ini menggunakan kamera HP untuk cek cepat kode NUP, ruangan, dan kondisi barang.
                  </p>
                </div>
              </div>
            </div>

            {/* Metadata */}
            <div className="md:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-bold ${kondisiStyle}`}
                >
                  Kondisi: {item.kondisi}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold ${
                    auditReady
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {auditReady ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Data Lengkap - Siap Audit</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Dokumen Belum Lengkap</span>
                    </>
                  )}
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm border-y border-slate-100 py-4">
                <div>
                  <dt className="text-xs text-slate-500">Kategori</dt>
                  <dd className="font-semibold text-slate-900">{item.kategori}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Ruangan / Lokasi</dt>
                  <dd className="font-semibold text-slate-900">{item.ruangan}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Merk</dt>
                  <dd className="font-semibold text-slate-900">{item.merk || '-'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Tahun Pengadaan</dt>
                  <dd className="font-semibold font-mono-num text-slate-900">
                    {item.tahunPengadaan}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Kuantitas</dt>
                  <dd className="font-semibold font-mono-num text-slate-900">
                    {item.jumlah} {item.satuan}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Sumber Dana</dt>
                  <dd className="font-semibold text-slate-900">{item.sumberDana}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Harga Satuan</dt>
                  <dd className="font-semibold font-mono-num text-slate-900">
                    {formatRupiah(item.hargaSatuan)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Total Nilai Aset</dt>
                  <dd className="font-bold font-mono-num text-blue-700">
                    {formatRupiah(item.totalHarga)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Penanggung Jawab</dt>
                  <dd className="font-semibold text-slate-900">
                    {item.penanggungJawab}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Urgensi Perbaikan</dt>
                  <dd className="font-semibold font-mono-num text-slate-900">
                    {item.urgensiPerbaikan}%
                  </dd>
                </div>
              </dl>

              <div className="space-y-2 text-sm">
                <div>
                  <div className="text-xs font-semibold text-slate-500">
                    Spesifikasi Singkat
                  </div>
                  <p className="text-slate-800 mt-0.5">
                    {item.spesifikasi || '-'}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500">
                    Keterangan / Riwayat Perbaikan
                  </div>
                  <p className="text-slate-800 mt-0.5">
                    {item.keterangan || '-'}
                  </p>
                </div>

                {(item.catatanKepsek || session.role === 'kepsek') && (
                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-violet-800">
                      <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Catatan / Komentar Kepala Sekolah</span>
                    </div>
                    {session.role === 'kepsek' ? (
                      <div className="mt-1.5 space-y-2">
                        <textarea
                          rows={2}
                          value={kepsekNoteDraft}
                          onChange={(e) => setKepsekNoteDraft(e.target.value)}
                          placeholder="Tulis catatan atau arahan Kepala Sekolah untuk barang ini..."
                          className="w-full rounded-lg border border-violet-300 px-3 py-2 text-xs text-slate-900 focus:border-violet-600 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => onSaveKepsekNote(item.id, kepsekNoteDraft.trim())}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Simpan Catatan Kepsek</span>
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-violet-900 bg-violet-50 border border-violet-200 rounded-lg px-3 py-2 mt-1">
                        {item.catatanKepsek}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenInventoryCard(item.ruangan);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Cetak Kartu Ruangan {item.ruangan}</span>
            </button>

            {session.role === 'operator' ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(item);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Edit3 className="w-4 h-4" aria-hidden="true" />
                <span>Edit Data Barang</span>
              </button>
            ) : session.role === 'tamu' ? (
              <button
                type="button"
                onClick={onLockedAction}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-200 text-slate-600 text-sm font-semibold cursor-pointer"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Edit Data Barang</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
