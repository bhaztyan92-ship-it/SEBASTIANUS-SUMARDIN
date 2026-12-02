import React, { useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { SarprasItem } from '../types/sarpras';
import { formatRupiah } from '../utils/sarprasLogic';

interface DeleteApprovalModalProps {
  item: SarprasItem | null;
  onClose: () => void;
  onSubmitDeleteRequest: (item: SarprasItem, alasan: string) => void;
}

export const DeleteApprovalModal: React.FC<DeleteApprovalModalProps> = ({
  item,
  onClose,
  onSubmitDeleteRequest,
}) => {
  const [alasan, setAlasan] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!item) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alasan.trim()) {
      setError('Alasan penghapusan barang wajib diisi.');
      return;
    }
    onSubmitDeleteRequest(item, alasan.trim());
    setAlasan('');
    setError(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-approval-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-rose-700 text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Trash2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h2 id="delete-approval-title" className="text-base font-bold">
              Pengajuan Penghapusan - Butuh Persetujuan Kepsek
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal pengajuan penghapusan"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900">
            Operator tidak dapat menghapus aset secara langsung. Barang akan tetap tersimpan di Data Sarpras sampai <strong>Kepala Sekolah menyetujui penghapusan</strong> pada Tab Pengajuan Perbaikan.
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm space-y-1">
            <div className="font-bold text-[#0c1e3e]">{item.namaBarang}</div>
            <div className="text-xs text-slate-600 font-mono-num">
              Kode/NUP: {item.kodeBarang} · Ruangan: {item.ruangan} · Nilai: {formatRupiah(item.totalHarga)}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="delete-reason"
              className="block text-xs font-bold text-slate-700 mb-1.5"
            >
              Alasan Penghapusan <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="delete-reason"
              rows={3}
              value={alasan}
              onChange={(e) => {
                setAlasan(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Contoh: Barang sudah rusak total/hilang saat pemindahan ruang dan diusulkan hapus buku inventaris"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-sm font-bold text-white cursor-pointer"
            >
              Kirim Pengajuan Hapus
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
