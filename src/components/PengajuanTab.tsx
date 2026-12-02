import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ImagePlus,
  Lock,
  Send,
  ShieldCheck,
  Trash2,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import {
  ActiveSession,
  DeletionRequest,
  REPAIR_PRIORITY_OPTIONS,
  RepairPriority,
  RepairRequest,
  SarprasItem,
} from '../types/sarpras';
import { RolePermissions, filterRepairRequests } from '../utils/authAndWorkflowLogic';
import { compressImageFile } from '../utils/qrHelper';
import { formatRupiah } from '../utils/sarprasLogic';

interface PengajuanTabProps {
  session: ActiveSession;
  permissions: RolePermissions;
  items: SarprasItem[];
  repairs: RepairRequest[];
  deletions: DeletionRequest[];
  onCreateRepair: (payload: {
    item: SarprasItem;
    judulPengajuan: string;
    deskripsiKerusakan: string;
    estimasiBiaya: number;
    prioritas: RepairPriority;
    fotoKerusakanDataUrl: string;
    tanggalPengajuan: string;
  }) => void;
  onApproveRepair: (repairId: string, catatanKepsek: string) => void;
  onRejectRepair: (repairId: string, catatanKepsek: string) => void;
  onMarkRepaired: (repairId: string) => void;
  onResolveDeletion: (
    deletionId: string,
    approve: boolean,
    catatanKepsek: string,
  ) => void;
  onLockedAction: () => void;
  onNotifyError: (msg: string) => void;
  preselectedItemTrigger?: { itemId: string; seq: number } | null;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const PengajuanTab: React.FC<PengajuanTabProps> = ({
  session,
  permissions,
  items,
  repairs,
  deletions,
  onCreateRepair,
  onApproveRepair,
  onRejectRepair,
  onMarkRepaired,
  onResolveDeletion,
  onLockedAction,
  onNotifyError,
  preselectedItemTrigger,
}) => {
  const damagedAndAllItems = useMemo(() => {
    const damaged = items.filter((i) => i.kondisi !== 'Baik');
    const rest = items.filter((i) => i.kondisi === 'Baik');
    return [...damaged, ...rest];
  }, [items]);

  const [selectedItemId, setSelectedItemId] = useState<string>('');

  useEffect(() => {
    if (preselectedItemTrigger && preselectedItemTrigger.seq > 0) {
      setSelectedItemId(preselectedItemTrigger.itemId);
    }
  }, [preselectedItemTrigger]);
  const [judulPengajuan, setJudulPengajuan] = useState('');
  const [deskripsiKerusakan, setDeskripsiKerusakan] = useState('');
  const [estimasiBiaya, setEstimasiBiaya] = useState<number>(0);
  const [prioritas, setPrioritas] = useState<RepairPriority>('Sedang');
  const [fotoKerusakanDataUrl, setFotoKerusakanDataUrl] = useState('');
  const [tanggalPengajuan, setTanggalPengajuan] = useState(getTodayIso);
  const [formError, setFormError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [kepsekNotes, setKepsekNotes] = useState<Record<string, string>>({});
  const [deletionNotes, setDeletionNotes] = useState<Record<string, string>>({});
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const activeItemId = selectedItemId || damagedAndAllItems[0]?.id || '';
  const selectedItem = useMemo(
    () => items.find((i) => i.id === activeItemId) ?? null,
    [items, activeItemId],
  );

  const filteredRepairs = useMemo(
    () => filterRepairRequests(repairs, statusFilter, priorityFilter),
    [repairs, statusFilter, priorityFilter],
  );

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setFotoKerusakanDataUrl(dataUrl);
    } catch {
      onNotifyError('Gagal memproses foto kerusakan.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmitRepair = (e: React.FormEvent) => {
    e.preventDefault();
    if (session.role === 'tamu') {
      onLockedAction();
      return;
    }
    if (!permissions.canCreateRepairRequest) {
      onNotifyError('Hanya Operator yang dapat membuat pengajuan perbaikan baru.');
      return;
    }
    if (!selectedItem) {
      setFormError('Belum ada barang di Data Sarpras. Input barang atau isi contoh data dahulu.');
      return;
    }
    if (!judulPengajuan.trim()) {
      setFormError('Judul Pengajuan wajib diisi.');
      return;
    }
    if (!deskripsiKerusakan.trim()) {
      setFormError('Deskripsi Kerusakan wajib diisi.');
      return;
    }
    if (estimasiBiaya < 0 || Number.isNaN(estimasiBiaya)) {
      setFormError('Estimasi biaya tidak valid.');
      return;
    }

    setFormError(null);
    onCreateRepair({
      item: selectedItem,
      judulPengajuan: judulPengajuan.trim(),
      deskripsiKerusakan: deskripsiKerusakan.trim(),
      estimasiBiaya,
      prioritas,
      fotoKerusakanDataUrl,
      tanggalPengajuan: tanggalPengajuan || getTodayIso(),
    });
    setJudulPengajuan('');
    setDeskripsiKerusakan('');
    setEstimasiBiaya(0);
    setPrioritas('Sedang');
    setFotoKerusakanDataUrl('');
  };

  const handleRejectClick = (repairId: string) => {
    const note = (kepsekNotes[repairId] || '').trim();
    if (!note) {
      onNotifyError('Wajib mengisi Catatan / Alasan Penolakan sebelum menolak pengajuan.');
      return;
    }
    onRejectRepair(repairId, note);
  };

  const priorityBadge = (p: RepairPriority) => {
    if (p === 'Rendah') return 'bg-amber-100 text-amber-800 border-amber-300';
    if (p === 'Sedang') return 'bg-orange-100 text-orange-800 border-orange-300';
    return 'bg-rose-100 text-rose-800 border-rose-300';
  };

  const statusBadge = (status: RepairRequest['status']) => {
    if (status === 'Menunggu Persetujuan Kepsek') {
      return 'bg-amber-100 text-amber-900 border-amber-300';
    }
    if (status === 'Disetujui Kepsek - Siap Dikerjakan') {
      return 'bg-emerald-100 text-emerald-900 border-emerald-300';
    }
    if (status === 'Ditolak') {
      return 'bg-rose-100 text-rose-900 border-rose-300';
    }
    return 'bg-blue-100 text-blue-900 border-blue-300';
  };

  return (
    <div className="space-y-6">
      {/* Top Section: Form Pengajuan Perbaikan (Operator) atau Info Role */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0">
              <Wrench className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0c1e3e]">
                Pengajuan Perbaikan Barang Sekolah
              </h2>
              <p className="text-xs text-slate-500">
                Operator mengajukan perbaikan barang rusak; Kepala Sekolah menyetujui atau menolak beserta catatan anggaran.
              </p>
            </div>
          </div>
        </div>

        {session.role === 'kepsek' ? (
          <div className="mt-4 rounded-xl bg-violet-50 border border-violet-200 p-4 flex items-start gap-3 text-sm text-violet-900">
            <ShieldCheck className="w-5 h-5 text-violet-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="font-bold">Mode Kepala Sekolah (Persetujuan &amp; Catatan)</div>
              <p className="text-xs text-violet-800 mt-1">
                Silakan tinjau tabel pengajuan di bawah. Isi kolom <strong>Catatan Kepsek</strong> (misalnya: <em>Disetujui, pakai dana BOS Tahap 1</em>) lalu klik <strong>SETUJUI</strong> atau <strong>TOLAK</strong>.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitRepair} className="mt-5 space-y-4">
            {session.role === 'tamu' && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs font-semibold text-amber-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                <span>Mode Tamu (Lihat Saja): Pengajuan perbaikan hanya dapat dibuat oleh Operator Sekolah.</span>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="repair-select-item"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Pilih Barang yang Rusak <span className="text-rose-600">*</span>
                </label>
                <select
                  id="repair-select-item"
                  value={activeItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                  disabled={session.role === 'tamu' || items.length === 0}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none disabled:bg-slate-100"
                >
                  {damagedAndAllItems.length === 0 ? (
                    <option value="">Belum ada barang tersimpan</option>
                  ) : (
                    damagedAndAllItems.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.namaBarang} ({it.ruangan}) — Kondisi: {it.kondisi}
                      </option>
                    ))
                  )}
                </select>
                {selectedItem && (
                  <div
                    data-testid="selected-repair-item-condition"
                    className={`mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-md text-xs font-bold border ${
                      selectedItem.kondisi === 'Rusak Berat'
                        ? 'bg-rose-50 text-rose-800 border-rose-200'
                        : selectedItem.kondisi === 'Rusak Ringan'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}
                  >
                    <span>
                      Kondisi: {selectedItem.kondisi} · Kode: {selectedItem.kodeBarang} · Lokasi: {selectedItem.ruangan}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="repair-judul"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Judul Pengajuan <span className="text-rose-600">*</span>
                </label>
                <input
                  id="repair-judul"
                  type="text"
                  value={judulPengajuan}
                  onChange={(e) => setJudulPengajuan(e.target.value)}
                  readOnly={session.role === 'tamu'}
                  placeholder="Contoh: Perbaikan Proyektor Lab Komputer 1"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="repair-deskripsi"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Deskripsi Kerusakan <span className="text-rose-600">*</span>
                </label>
                <textarea
                  id="repair-deskripsi"
                  rows={2}
                  value={deskripsiKerusakan}
                  onChange={(e) => setDeskripsiKerusakan(e.target.value)}
                  readOnly={session.role === 'tamu'}
                  placeholder="Jelaskan detail kerusakan dan suku cadang yang perlu diganti..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="repair-biaya"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Estimasi Biaya Perbaikan (Rp)
                </label>
                <input
                  id="repair-biaya"
                  type="number"
                  min={0}
                  step={5000}
                  value={estimasiBiaya}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setEstimasiBiaya(Number.isNaN(v) ? 0 : Math.max(0, v));
                  }}
                  readOnly={session.role === 'tamu'}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-num text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="repair-tanggal"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    Tanggal Pengajuan
                  </label>
                  <input
                    id="repair-tanggal"
                    type="date"
                    value={tanggalPengajuan}
                    onChange={(e) => setTanggalPengajuan(e.target.value)}
                    readOnly={session.role === 'tamu'}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono-num text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block text-xs font-bold text-slate-700 mb-1.5">
                    Prioritas
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {REPAIR_PRIORITY_OPTIONS.map((p) => {
                      const active = prioritas === p;
                      const color =
                        p === 'Rendah'
                          ? active
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                          : p === 'Sedang'
                            ? active
                              ? 'bg-orange-500 text-white border-orange-500'
                              : 'bg-orange-50 text-orange-800 border-orange-200'
                            : active
                              ? 'bg-rose-600 text-white border-rose-600'
                              : 'bg-rose-50 text-rose-800 border-rose-200';
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            if (session.role === 'tamu') {
                              onLockedAction();
                              return;
                            }
                            setPrioritas(p);
                          }}
                          className={`py-2 px-2 rounded-lg border text-xs font-bold cursor-pointer ${color}`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Foto Kerusakan + Submit */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  ref={galleryRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <input
                  ref={cameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (session.role === 'tamu') {
                      onLockedAction();
                      return;
                    }
                    galleryRef.current?.click();
                  }}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4 text-blue-600" aria-hidden="true" />
                  <span>Upload Foto Kerusakan</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (session.role === 'tamu') {
                      onLockedAction();
                      return;
                    }
                    cameraRef.current?.click();
                  }}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-violet-600" aria-hidden="true" />
                  <span>Kamera</span>
                </button>
                {fotoKerusakanDataUrl && (
                  <div className="flex items-center gap-2">
                    <img
                      src={fotoKerusakanDataUrl}
                      alt="Preview kerusakan"
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-lg object-cover border border-slate-300"
                    />
                    <button
                      type="button"
                      onClick={() => setFotoKerusakanDataUrl('')}
                      className="text-xs text-rose-600 font-semibold hover:underline cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold cursor-pointer shadow-xs"
              >
                {session.role === 'tamu' ? (
                  <Lock className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Send className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Ajukan Perbaikan ke Kepala Sekolah</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Middle Section: Tabel Pengajuan Perbaikan */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#0c1e3e]">
              Daftar Pengajuan Perbaikan ({filteredRepairs.length})
            </h3>
            <p className="text-xs text-slate-500">
              Pantau persetujuan Kepala Sekolah, catatan anggaran, dan tandai selesai setelah perbaikan tuntas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter Status Pengajuan"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">Status: Semua</option>
              <option value="Menunggu">Menunggu</option>
              <option value="Disetujui">Disetujui</option>
              <option value="Ditolak">Ditolak</option>
              <option value="Selesai">Selesai</option>
            </select>

            <select
              aria-label="Filter Prioritas Pengajuan"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">Prioritas: Semua</option>
              {REPAIR_PRIORITY_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredRepairs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Belum ada pengajuan perbaikan yang sesuai dengan filter ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1120px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3 px-3 text-center w-10">No</th>
                  <th className="py-3 px-3">Tanggal</th>
                  <th className="py-3 px-3">Nama Barang</th>
                  <th className="py-3 px-3">Ruangan</th>
                  <th className="py-3 px-3">Kerusakan</th>
                  <th className="py-3 px-3 text-right">Estimasi Biaya</th>
                  <th className="py-3 px-3 text-center">Prioritas</th>
                  <th className="py-3 px-3">Pengaju</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 min-w-[260px]">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRepairs.map((req, idx) => (
                  <tr key={req.id} className="align-top hover:bg-slate-50/70">
                    <td className="py-3 px-3 text-center font-mono-num text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-3 font-mono-num text-xs text-slate-700 whitespace-nowrap">
                      {req.tanggalPengajuan}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{req.namaBarang}</div>
                      <div className="text-xs text-slate-500 font-mono-num">
                        {req.kodeBarang} · Awal: {req.kondisiAwal}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                      {req.ruangan}
                    </td>
                    <td className="py-3 px-3 max-w-[240px]">
                      <div className="font-semibold text-slate-900">
                        {req.judulPengajuan}
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {req.deskripsiKerusakan}
                      </p>
                      {req.fotoKerusakanDataUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewPhoto(req.fotoKerusakanDataUrl)}
                          className="mt-1.5 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                        >
                          Lihat Foto Kerusakan
                        </button>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num font-bold text-[#0c1e3e] whitespace-nowrap">
                      {formatRupiah(req.estimasiBiaya)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-md border text-xs font-bold ${priorityBadge(
                          req.prioritas,
                        )}`}
                      >
                        {req.prioritas}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                      {req.pengaju}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-md border text-xs font-bold ${statusBadge(
                          req.status,
                        )}`}
                      >
                        {req.status}
                      </span>
                      {req.catatanKepsek && (
                        <div className="mt-1.5 text-xs text-slate-700 bg-slate-100 rounded-md px-2.5 py-1.5 border border-slate-200">
                          <span className="font-semibold text-slate-900">Catatan Kepsek:</span>{' '}
                          {req.catatanKepsek}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {session.role === 'kepsek' &&
                      req.status === 'Menunggu Persetujuan Kepsek' ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            aria-label={`Catatan Kepsek untuk ${req.judulPengajuan}`}
                            value={kepsekNotes[req.id] || ''}
                            onChange={(e) =>
                              setKepsekNotes((prev) => ({
                                ...prev,
                                [req.id]: e.target.value,
                              }))
                            }
                            placeholder="Catatan Kepsek (wajib jika tolak)..."
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onApproveRepair(req.id, kepsekNotes[req.id] || '')
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>SETUJUI</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRejectClick(req.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>TOLAK</span>
                            </button>
                          </div>
                        </div>
                      ) : session.role === 'operator' ? (
                        <div className="space-y-1.5">
                          {req.status === 'Menunggu Persetujuan Kepsek' && (
                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Menunggu Persetujuan Kepsek</span>
                            </div>
                          )}
                          {req.status === 'Disetujui Kepsek - Siap Dikerjakan' && (
                            <button
                              type="button"
                              onClick={() => onMarkRepaired(req.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Tandai Sudah Diperbaiki</span>
                            </button>
                          )}
                          {req.status === 'Selesai Diperbaiki' && (
                            <span className="text-xs font-semibold text-blue-700">
                              Perbaikan selesai (Kondisi Baik)
                            </span>
                          )}
                          {req.status === 'Ditolak' && (
                            <span className="text-xs font-semibold text-rose-700">
                              Pengajuan ditolak Kepsek
                            </span>
                          )}
                        </div>
                      ) : session.role === 'tamu' ? (
                        <button
                          type="button"
                          onClick={onLockedAction}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-100 text-slate-600 text-xs font-semibold cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Aksi Terkunci</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500">
                          {req.status === 'Selesai Diperbaiki'
                            ? 'Sudah diselesaikan Operator'
                            : 'Sudah diproses'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Bottom Section: Pengajuan Penghapusan Barang */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Trash2 className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="text-base font-bold text-[#0c1e3e]">
                Daftar Pengajuan Penghapusan Barang ({deletions.length})
              </h3>
              <p className="text-xs text-slate-500">
                Barang tetap ada di Data Sarpras sampai Kepala Sekolah menyetujui penghapusan permanen.
              </p>
            </div>
          </div>
        </div>

        {deletions.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Belum ada pengajuan penghapusan barang.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[980px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3 px-3 text-center w-10">No</th>
                  <th className="py-3 px-3">Tanggal</th>
                  <th className="py-3 px-3">Nama Barang</th>
                  <th className="py-3 px-3">Ruangan</th>
                  <th className="py-3 px-3 text-right">Nilai Aset</th>
                  <th className="py-3 px-3">Alasan Penghapusan</th>
                  <th className="py-3 px-3">Pengaju</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 min-w-[250px]">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {deletions.map((del, idx) => (
                  <tr key={del.id} className="align-top hover:bg-slate-50/70">
                    <td className="py-3 px-3 text-center font-mono-num text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-3 font-mono-num text-xs text-slate-700 whitespace-nowrap">
                      {del.tanggalPengajuan}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{del.namaBarang}</div>
                      <div className="text-xs text-slate-500 font-mono-num">
                        {del.kodeBarang}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                      {del.ruangan}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num font-bold text-[#0c1e3e] whitespace-nowrap">
                      {formatRupiah(del.nilaiAset)}
                    </td>
                    <td className="py-3 px-3 max-w-[220px] text-slate-700">
                      {del.alasanPenghapusan}
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                      {del.pengaju}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-md border text-xs font-bold ${
                          del.status === 'Menunggu Hapus - Persetujuan Kepsek'
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : del.status === 'Disetujui Hapus'
                              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                              : 'bg-rose-100 text-rose-900 border-rose-300'
                        }`}
                      >
                        {del.status}
                      </span>
                      {del.catatanKepsek && (
                        <div className="mt-1 text-xs text-slate-600">
                          Catatan: {del.catatanKepsek}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {session.role === 'kepsek' &&
                      del.status === 'Menunggu Hapus - Persetujuan Kepsek' ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            aria-label={`Catatan Kepsek hapus ${del.namaBarang}`}
                            value={deletionNotes[del.id] || ''}
                            onChange={(e) =>
                              setDeletionNotes((prev) => ({
                                ...prev,
                                [del.id]: e.target.value,
                              }))
                            }
                            placeholder="Catatan Kepsek (opsional/alasan)..."
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onResolveDeletion(
                                  del.id,
                                  true,
                                  deletionNotes[del.id] || '',
                                )
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Setujui Hapus</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onResolveDeletion(
                                  del.id,
                                  false,
                                  deletionNotes[del.id] || '',
                                )
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Tolak Hapus</span>
                            </button>
                          </div>
                        </div>
                      ) : session.role === 'tamu' ? (
                        <button
                          type="button"
                          onClick={onLockedAction}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-100 text-slate-600 text-xs font-semibold cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Aksi Terkunci</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500">
                          {del.status === 'Menunggu Hapus - Persetujuan Kepsek'
                            ? 'Menunggu keputusan Kepala Sekolah'
                            : 'Selesai diproses'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Photo Preview Modal */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#0c1e3e]">
                Foto Bukti Kerusakan Barang
              </span>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <img
              src={previewPhoto}
              alt="Foto kerusakan barang"
              referrerPolicy="no-referrer"
              className="w-full max-h-[65vh] object-contain rounded-xl border border-slate-200"
            />
          </div>
        </div>
      )}
    </div>
  );
};
