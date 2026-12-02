import React, { useRef } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ImagePlus,
  Lock,
  Minus,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  ActiveSession,
  KATEGORI_OPTIONS,
  KONDISI_OPTIONS,
  KategoriSarpras,
  KondisiSarpras,
  PENANGGUNG_JAWAB_OPTIONS,
  PenanggungJawabSarpras,
  RUANGAN_OPTIONS,
  RuanganSarpras,
  SATUAN_OPTIONS,
  SUMBER_DANA_OPTIONS,
  SatuanSarpras,
  SarprasFormState,
  SumberDanaSarpras,
  TAHUN_PELAJARAN_OPTIONS,
  ThemeColorId,
} from '../types/sarpras';
import { THEME_PRESETS } from '../utils/authAndWorkflowLogic';
import {
  calculateTotalHarga,
  countCompletedDocs,
  formatRupiah,
  getDefaultUrgencyForCondition,
  isAuditReady,
} from '../utils/sarprasLogic';
import { compressImageFile } from '../utils/qrHelper';
import { PRESET_PAKETS, PresetPaket } from '../utils/sampleData';

interface InputSarprasTabProps {
  session: ActiveSession;
  themeColor: ThemeColorId;
  form: SarprasFormState;
  isEditing: boolean;
  totalNilaiAsetTersimpan: number;
  totalBarangTersimpan: number;
  errorMsg: string | null;
  onChangeForm: (updater: (prev: SarprasFormState) => SarprasFormState) => void;
  onSave: (addAnother: boolean) => void;
  onCancelEdit: () => void;
  onApplyPreset: (preset: PresetPaket) => void;
  onLockedAction: () => void;
  onNotifyError: (msg: string) => void;
}

export const InputSarprasTab: React.FC<InputSarprasTabProps> = ({
  session,
  themeColor,
  form,
  isEditing,
  totalNilaiAsetTersimpan,
  totalBarangTersimpan,
  errorMsg,
  onChangeForm,
  onSave,
  onCancelEdit,
  onApplyPreset,
  onLockedAction,
  onNotifyError,
}) => {
  const theme = THEME_PRESETS[themeColor] ?? THEME_PRESETS.navy;
  const isLockedRole = session.role !== 'operator';
  const namaBarangInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const totalHargaItem = calculateTotalHarga(form.jumlah, form.hargaSatuan);
  const docsCompletedCount = countCompletedDocs(form.kelengkapan);
  const auditReady = isAuditReady(form.kelengkapan);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      onChangeForm((prev) => ({
        ...prev,
        fotoDataUrl: dataUrl,
        kelengkapan: {
          ...prev.kelengkapan,
          adaFoto: true,
        },
      }));
    } catch {
      onNotifyError('Gagal memproses foto. Pastikan file adalah gambar (JPG/PNG).');
    } finally {
      e.target.value = '';
    }
  };

  const handleConditionSelect = (kondisi: KondisiSarpras) => {
    onChangeForm((prev) => ({
      ...prev,
      kondisi,
      urgensiPerbaikan: getDefaultUrgencyForCondition(kondisi),
    }));
  };

  const handleSaveClick = (addAnother: boolean) => {
    if (session.role === 'tamu') {
      onLockedAction();
      return;
    }
    if (session.role === 'kepsek') {
      onNotifyError(
        'Kepala Sekolah hanya dapat melihat data, memberi catatan, dan menyetujui pengajuan.',
      );
      return;
    }
    onSave(addAnother);
    if (addAnother) {
      setTimeout(() => {
        namaBarangInputRef.current?.focus();
      }, 60);
    }
  };

  return (
    <div className="space-y-4">
      {session.role === 'kepsek' && (
        <div className="rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-900 flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-violet-700 shrink-0" aria-hidden="true" />
          <span>
            <strong>Mode Kepala Sekolah:</strong> Anda tidak dapat menginput atau mengedit data barang langsung. Gunakan Tab <strong>Data Sarpras &amp; Rekap</strong> untuk memberi catatan atau Tab <strong>Pengajuan Perbaikan</strong> untuk persetujuan.
          </span>
        </div>
      )}
      {session.role === 'tamu' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex items-center gap-2.5">
          <Lock className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
          <span>
            <strong>Mode Tamu (Lihat Saja):</strong> Form input dikunci. Hanya Kepala Sekolah / Operator yang dapat mengubah data.
          </span>
        </div>
      )}
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: Identitas Barang & Lokasi */}
      <section
        aria-labelledby="heading-identitas-barang"
        className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2
              id="heading-identitas-barang"
              className="text-lg font-bold text-[#0c1e3e]"
            >
              Identitas Barang &amp; Lokasi
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Lengkapi identitas sekolah, spesifikasi aset, pengadaan, dan foto fisik barang.
            </p>
          </div>
          {isEditing && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 transition-colors cursor-pointer"
            >
              Batal Edit
            </button>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 flex items-center gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Group 1: Identitas Sekolah & Petugas */}
        <div className="mt-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-800">
            1. Identitas Sekolah &amp; Petugas
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="input-nama-sekolah"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Nama Sekolah <span className="text-rose-600">*</span>
              </label>
              <input
                id="input-nama-sekolah"
                type="text"
                value={form.school.namaSekolah}
                onChange={(e) =>
                  onChangeForm((prev) => ({
                    ...prev,
                    school: { ...prev.school, namaSekolah: e.target.value },
                  }))
                }
                placeholder="Contoh: SMKN 1 Lembor Selatan"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="input-npsn"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                NPSN
              </label>
              <input
                id="input-npsn"
                type="text"
                value={form.school.npsn}
                onChange={(e) =>
                  onChangeForm((prev) => ({
                    ...prev,
                    school: { ...prev.school, npsn: e.target.value },
                  }))
                }
                placeholder="Contoh: 12345678"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-num text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="select-tahun-pelajaran"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Tahun Pelajaran
              </label>
              <select
                id="select-tahun-pelajaran"
                value={form.school.tahunPelajaran}
                onChange={(e) =>
                  onChangeForm((prev) => ({
                    ...prev,
                    school: { ...prev.school, tahunPelajaran: e.target.value },
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                {TAHUN_PELAJARAN_OPTIONS.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="input-nama-operator"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Nama Operator
              </label>
              <input
                id="input-nama-operator"
                type="text"
                value={form.school.namaOperator}
                onChange={(e) =>
                  onChangeForm((prev) => ({
                    ...prev,
                    school: { ...prev.school, namaOperator: e.target.value },
                  }))
                }
                placeholder="Contoh: Andi, S.Pd"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="input-kepala-sekolah"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Nama Kepala Sekolah
              </label>
              <input
                id="input-kepala-sekolah"
                type="text"
                value={form.school.namaKepalaSekolah}
                onChange={(e) =>
                  onChangeForm((prev) => ({
                    ...prev,
                    school: { ...prev.school, namaKepalaSekolah: e.target.value },
                  }))
                }
                placeholder="Contoh: Drs. Yoseph Manggarai, M.Pd"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="input-alamat-sekolah"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Alamat Sekolah (untuk Kop Laporan)
              </label>
              <input
                id="input-alamat-sekolah"
                type="text"
                value={form.school.alamatSekolah}
                onChange={(e) =>
                  onChangeForm((prev) => ({
                    ...prev,
                    school: { ...prev.school, alamatSekolah: e.target.value },
                  }))
                }
                placeholder="Contoh: Jl. Pendidikan No. 1, Lembor Selatan"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>
        </div>

        {/* Group 2: Identitas Barang */}
        <div className="mt-6 pt-5 border-t border-slate-100 space-y-4">
          <h3 className="text-sm font-bold text-slate-800">
            2. Data Barang, Kategori &amp; Lokasi
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="input-nama-barang"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Nama Barang <span className="text-rose-600">*</span>
              </label>
              <input
                ref={namaBarangInputRef}
                id="input-nama-barang"
                type="text"
                value={form.namaBarang}
                onChange={(e) =>
                  onChangeForm((prev) => ({ ...prev, namaBarang: e.target.value }))
                }
                placeholder="Contoh: Komputer PC, Meja Siswa, Printer Epson L3210"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="input-kode-barang"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Kode Barang / NUP <span className="text-rose-600">*</span>
              </label>
              <input
                id="input-kode-barang"
                type="text"
                value={form.kodeBarang}
                onChange={(e) =>
                  onChangeForm((prev) => ({ ...prev, kodeBarang: e.target.value }))
                }
                placeholder="Contoh: 02.06.01.01.001"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-num text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="select-kategori"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Kategori
              </label>
              <select
                id="select-kategori"
                value={form.kategori}
                onChange={(e) =>
                  onChangeForm((prev) => ({
                    ...prev,
                    kategori: e.target.value as KategoriSarpras,
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                {KATEGORI_OPTIONS.map((kat) => (
                  <option key={kat} value={kat}>
                    {kat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="select-ruangan"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Ruangan / Lokasi
              </label>
              <select
                id="select-ruangan"
                value={form.ruangan}
                onChange={(e) =>
                  onChangeForm((prev) => ({
                    ...prev,
                    ruangan: e.target.value as RuanganSarpras,
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                {RUANGAN_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="input-merk"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Merk / Brand
              </label>
              <input
                id="input-merk"
                type="text"
                value={form.merk}
                onChange={(e) =>
                  onChangeForm((prev) => ({ ...prev, merk: e.target.value }))
                }
                placeholder="Contoh: Acer, Epson, Lenovo"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="input-tahun-pengadaan"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Tahun Pengadaan
              </label>
              <input
                id="input-tahun-pengadaan"
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={form.tahunPengadaan}
                onChange={(e) =>
                  onChangeForm((prev) => ({
                    ...prev,
                    tahunPengadaan: e.target.value.replace(/[^0-9]/g, ''),
                  }))
                }
                placeholder="Contoh: 2024"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-num text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="input-spesifikasi"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Spesifikasi Singkat
              </label>
              <textarea
                id="input-spesifikasi"
                rows={2}
                value={form.spesifikasi}
                onChange={(e) =>
                  onChangeForm((prev) => ({ ...prev, spesifikasi: e.target.value }))
                }
                placeholder="Contoh: Intel Core i5, RAM 8GB, SSD 256GB"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>
        </div>

        {/* Group 3: Kuantitas, Harga, Sumber Dana & Kondisi */}
        <div className="mt-6 pt-5 border-t border-slate-100 space-y-4">
          <h3 className="text-sm font-bold text-slate-800">
            3. Kuantitas, Nilai Perolehan &amp; Kondisi
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="input-jumlah"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Jumlah
              </label>
              <div className="flex items-center">
                <button
                  type="button"
                  aria-label="Kurangi jumlah barang"
                  onClick={() =>
                    onChangeForm((prev) => ({
                      ...prev,
                      jumlah: Math.max(1, prev.jumlah - 1),
                    }))
                  }
                  className="w-10 h-[42px] flex items-center justify-center rounded-l-lg border border-r-0 border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <input
                  id="input-jumlah"
                  type="number"
                  min={1}
                  value={form.jumlah}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    onChangeForm((prev) => ({
                      ...prev,
                      jumlah: Number.isNaN(val) ? 1 : Math.max(1, val),
                    }));
                  }}
                  className="w-full h-[42px] border border-slate-300 px-2 text-center text-sm font-semibold font-mono-num text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Tambah jumlah barang"
                  onClick={() =>
                    onChangeForm((prev) => ({
                      ...prev,
                      jumlah: prev.jumlah + 1,
                    }))
                  }
                  className="w-10 h-[42px] flex items-center justify-center rounded-r-lg border border-l-0 border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="select-satuan"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Satuan
              </label>
              <select
                id="select-satuan"
                value={form.satuan}
                onChange={(e) =>
                  onChangeForm((prev) => ({
                    ...prev,
                    satuan: e.target.value as SatuanSarpras,
                  }))
                }
                className="w-full h-[42px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                {SATUAN_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="select-sumber-dana"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Sumber Dana
              </label>
              <select
                id="select-sumber-dana"
                value={form.sumberDana}
                onChange={(e) =>
                  onChangeForm((prev) => ({
                    ...prev,
                    sumberDana: e.target.value as SumberDanaSarpras,
                  }))
                }
                className="w-full h-[42px] rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                {SUMBER_DANA_OPTIONS.map((sd) => (
                  <option key={sd} value={sd}>
                    {sd}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="input-harga-satuan"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Harga Satuan (Rp)
              </label>
              <input
                id="input-harga-satuan"
                type="number"
                min={0}
                step={1000}
                value={form.hargaSatuan}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  onChangeForm((prev) => ({
                    ...prev,
                    hargaSatuan: Number.isNaN(val) ? 0 : Math.max(0, val),
                  }));
                }}
                placeholder="0"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono-num text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div className="rounded-lg bg-blue-50/70 border border-blue-200 px-4 py-2.5 flex flex-col justify-center">
              <span className="text-xs font-medium text-blue-800">
                Total Harga (Jumlah × Harga Satuan)
              </span>
              <span
                data-testid="form-total-harga"
                className="text-base sm:text-lg font-bold text-[#0c1e3e] font-mono-num mt-0.5"
              >
                {formatRupiah(totalHargaItem)}
              </span>
            </div>
          </div>

          {/* Kondisi Cards */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Kondisi Fisik Barang
            </span>
            <div className="grid grid-cols-3 gap-3">
              {KONDISI_OPTIONS.map((kondisi) => {
                const selected = form.kondisi === kondisi;
                const styles =
                  kondisi === 'Baik'
                    ? selected
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                    : kondisi === 'Rusak Ringan'
                      ? selected
                        ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                        : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                      : selected
                        ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                        : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100';

                return (
                  <button
                    key={kondisi}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleConditionSelect(kondisi)}
                    className={`min-h-[46px] px-3 py-2.5 rounded-lg border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${styles}`}
                  >
                    {kondisi}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Group 4: Upload Foto Barang */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <span className="block text-sm font-bold text-slate-800 mb-2">
            4. Foto Barang (Opsional - Kamera HP / Galeri)
          </span>

          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handlePhotoUpload}
            className="hidden"
          />

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (isLockedRole) {
                    if (session.role === 'tamu') onLockedAction();
                    else onNotifyError('Hanya Operator yang dapat mengupload foto barang baru.');
                    return;
                  }
                  galleryInputRef.current?.click();
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <ImagePlus className="w-4 h-4 text-blue-600" aria-hidden="true" />
                <span>Pilih dari Galeri</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isLockedRole) {
                    if (session.role === 'tamu') onLockedAction();
                    else onNotifyError('Hanya Operator yang dapat mengupload foto barang baru.');
                    return;
                  }
                  cameraInputRef.current?.click();
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4 text-violet-600" aria-hidden="true" />
                <span>Ambil Foto Kamera</span>
              </button>
            </div>

            {form.fotoDataUrl && (
              <div className="flex items-center gap-3">
                <img
                  src={form.fotoDataUrl}
                  alt="Preview foto barang"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-lg object-cover border border-slate-300"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChangeForm((prev) => ({
                      ...prev,
                      fotoDataUrl: '',
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hapus Foto</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* RIGHT COLUMN: Parameter & Kelengkapan Data */}
      <section
        aria-labelledby="heading-parameter-kelengkapan"
        className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="pb-3 border-b border-slate-100">
          <h2
            id="heading-parameter-kelengkapan"
            className="text-lg font-bold text-[#0c1e3e]"
          >
            Parameter &amp; Kelengkapan Data
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verifikasi dokumen audit BOS/DAK, urgensi perbaikan, dan preset pengisian cepat.
          </p>
        </div>

        {/* Kelengkapan Dokumen & Status */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-800">
              Kelengkapan Dokumen &amp; Status
            </h3>
            <span
              data-testid="audit-status-badge"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold ${
                auditReady
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'bg-amber-100 text-amber-800 border border-amber-300'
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
                  <span>Data Belum Lengkap ({docsCompletedCount}/4)</span>
                </>
              )}
            </span>
          </div>

          <div className="space-y-2.5 bg-slate-50 rounded-lg p-3.5 border border-slate-200">
            {[
              { key: 'adaFaktur' as const, label: 'Ada Faktur / Kwitansi' },
              { key: 'adaFoto' as const, label: 'Ada Foto Barang' },
              {
                key: 'adaBeritaAcara' as const,
                label: 'Ada Berita Acara Serah Terima',
              },
              {
                key: 'adaLabelKode' as const,
                label: 'Sudah Ditempel Label Kode Barang',
              },
            ].map((docItem) => (
              <label
                key={docItem.key}
                className="flex items-center gap-3 text-sm text-slate-800 cursor-pointer select-none py-0.5"
              >
                <input
                  type="checkbox"
                  checked={form.kelengkapan[docItem.key]}
                  onChange={(e) =>
                    onChangeForm((prev) => ({
                      ...prev,
                      kelengkapan: {
                        ...prev.kelengkapan,
                        [docItem.key]: e.target.checked,
                      },
                    }))
                  }
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>{docItem.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Slider Tingkat Urgensi Perbaikan */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="slider-urgensi"
              className="text-sm font-bold text-slate-800"
            >
              Tingkat Urgensi Perbaikan
            </label>
            <span
              data-testid="urgency-value"
              className={`text-sm font-bold font-mono-num ${
                form.urgensiPerbaikan >= 70
                  ? 'text-rose-600'
                  : form.urgensiPerbaikan >= 30
                    ? 'text-amber-600'
                    : 'text-emerald-600'
              }`}
            >
              {form.urgensiPerbaikan}%
            </span>
          </div>
          <input
            id="slider-urgensi"
            type="range"
            min={0}
            max={100}
            step={5}
            value={form.urgensiPerbaikan}
            onChange={(e) =>
              onChangeForm((prev) => ({
                ...prev,
                urgensiPerbaikan: Number(e.target.value),
              }))
            }
            className="w-full accent-blue-600 cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-slate-500">
            <span>0% (Kondisi Baik)</span>
            <span>50% (Perlu Servis)</span>
            <span>100% (Kritis)</span>
          </div>
        </div>

        {/* Penanggung Jawab Barang */}
        <div>
          <label
            htmlFor="select-penanggung-jawab"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Penanggung Jawab Barang
          </label>
          <select
            id="select-penanggung-jawab"
            value={form.penanggungJawab}
            onChange={(e) =>
              onChangeForm((prev) => ({
                ...prev,
                penanggungJawab: e.target.value as PenanggungJawabSarpras,
              }))
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          >
            {PENANGGUNG_JAWAB_OPTIONS.map((pj) => (
              <option key={pj} value={pj}>
                {pj}
              </option>
            ))}
          </select>
        </div>

        {/* Keterangan / Riwayat Perbaikan */}
        <div>
          <label
            htmlFor="input-keterangan"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Keterangan / Riwayat Perbaikan
          </label>
          <textarea
            id="input-keterangan"
            rows={2}
            value={form.keterangan}
            onChange={(e) =>
              onChangeForm((prev) => ({ ...prev, keterangan: e.target.value }))
            }
            placeholder="Contoh: Pernah ganti tinta 2x, AC pernah service bulan Maret"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        {/* Preset Cepat */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-violet-600" aria-hidden="true" />
            <span className="text-sm font-bold text-slate-800">Preset Cepat</span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {PRESET_PAKETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  if (session.role === 'tamu') {
                    onLockedAction();
                    return;
                  }
                  if (session.role === 'kepsek') {
                    onNotifyError('Hanya Operator yang dapat menggunakan preset input barang.');
                    return;
                  }
                  onApplyPreset(preset);
                }}
                className="w-full text-left px-3.5 py-2.5 rounded-lg border border-violet-200 bg-violet-50/70 hover:bg-violet-100 text-violet-900 transition-colors cursor-pointer"
              >
                <div className="text-xs font-bold">{preset.label}</div>
                <div className="text-[11px] text-violet-700 mt-0.5">
                  {preset.description}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Total Nilai Aset - Akumulasi Otomatis */}
        <div
          style={{ backgroundColor: theme.headerBg }}
          className="rounded-xl text-white p-4"
        >
          <div className="text-xs font-medium text-blue-200">
            Total Nilai Aset - Akumulasi Otomatis ({totalBarangTersimpan} jenis barang)
          </div>
          <div
            data-testid="accumulated-asset-value"
            className="text-xl sm:text-2xl font-extrabold font-mono-num mt-1"
          >
            {formatRupiah(totalNilaiAsetTersimpan)}
          </div>
          {totalHargaItem > 0 && (
            <div className="text-xs text-emerald-300 font-mono-num mt-1">
              + {formatRupiah(totalHargaItem)} dari input saat ini
            </div>
          )}
        </div>

        {/* Submit Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => handleSaveClick(false)}
            style={{ backgroundColor: isLockedRole ? '#64748b' : theme.primaryBg }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3.5 min-h-[48px] rounded-xl hover:opacity-95 text-white text-sm font-bold transition-opacity cursor-pointer shadow-xs"
          >
            {isLockedRole ? (
              <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{isEditing ? 'PERBARUI DATA' : 'SIMPAN DATA SARPRAS'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSaveClick(true)}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3.5 min-h-[48px] rounded-xl text-white text-sm font-bold transition-colors cursor-pointer shadow-xs ${
              isLockedRole
                ? 'bg-slate-500 hover:bg-slate-600'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Simpan &amp; Tambah Lagi</span>
          </button>
        </div>
      </section>
    </div>
    </div>
  );
};
