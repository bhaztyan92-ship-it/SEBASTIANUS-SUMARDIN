import {
  KATEGORI_OPTIONS,
  KONDISI_OPTIONS,
  KelengkapanDokumen,
  KondisiSarpras,
  PENANGGUNG_JAWAB_OPTIONS,
  RUANGAN_OPTIONS,
  RekapGroupRow,
  SATUAN_OPTIONS,
  SUMBER_DANA_OPTIONS,
  SarprasFilter,
  SarprasFormState,
  SarprasItem,
  SarprasStats,
  SchoolProfile,
} from '../types/sarpras';

export function formatRupiah(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe);
}

export function calculateTotalHarga(jumlah: number, hargaSatuan: number): number {
  const safeJumlah = Number.isFinite(jumlah) ? Math.max(0, jumlah) : 0;
  const safeHarga = Number.isFinite(hargaSatuan) ? Math.max(0, hargaSatuan) : 0;
  return Math.round(safeJumlah * safeHarga);
}

export function getDefaultUrgencyForCondition(kondisi: KondisiSarpras): number {
  switch (kondisi) {
    case 'Baik':
      return 0;
    case 'Rusak Ringan':
      return 40;
    case 'Rusak Berat':
      return 80;
  }
}

export function isAuditReady(kelengkapan: KelengkapanDokumen): boolean {
  return (
    Boolean(kelengkapan.adaFaktur) &&
    Boolean(kelengkapan.adaFoto) &&
    Boolean(kelengkapan.adaBeritaAcara) &&
    Boolean(kelengkapan.adaLabelKode)
  );
}

export function countCompletedDocs(kelengkapan: KelengkapanDokumen): number {
  let count = 0;
  if (kelengkapan.adaFaktur) count += 1;
  if (kelengkapan.adaFoto) count += 1;
  if (kelengkapan.adaBeritaAcara) count += 1;
  if (kelengkapan.adaLabelKode) count += 1;
  return count;
}

export function computeStats(items: SarprasItem[]): SarprasStats {
  return items.reduce<SarprasStats>(
    (acc, item) => {
      acc.totalJenis += 1;
      acc.totalUnit += item.jumlah;
      acc.totalNilaiAset += item.totalHarga;
      if (item.kondisi === 'Baik') {
        acc.kondisiBaikCount += 1;
        acc.kondisiBaikUnit += item.jumlah;
      } else if (item.kondisi === 'Rusak Ringan') {
        acc.rusakRinganCount += 1;
        acc.rusakRinganUnit += item.jumlah;
      } else if (item.kondisi === 'Rusak Berat') {
        acc.rusakBeratCount += 1;
        acc.rusakBeratUnit += item.jumlah;
      }
      if (isAuditReady(item.kelengkapan)) {
        acc.siapAuditCount += 1;
      }
      return acc;
    },
    {
      totalJenis: 0,
      totalUnit: 0,
      kondisiBaikCount: 0,
      kondisiBaikUnit: 0,
      rusakRinganCount: 0,
      rusakRinganUnit: 0,
      rusakBeratCount: 0,
      rusakBeratUnit: 0,
      totalNilaiAset: 0,
      siapAuditCount: 0,
    },
  );
}

export function filterSarprasItems(
  items: SarprasItem[],
  filter: Partial<SarprasFilter>,
): SarprasItem[] {
  const search = (filter.search ?? '').trim().toLowerCase();
  return items.filter((item) => {
    if (search) {
      const haystack = `${item.namaBarang} ${item.kodeBarang} ${item.ruangan} ${item.merk} ${item.kategori}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    if (filter.kategori && filter.kategori !== 'ALL' && item.kategori !== filter.kategori) {
      return false;
    }
    if (filter.kondisi && filter.kondisi !== 'ALL') {
      if (filter.kondisi === 'RUSAK_SEMUA') {
        if (item.kondisi !== 'Rusak Ringan' && item.kondisi !== 'Rusak Berat') {
          return false;
        }
      } else if (item.kondisi !== filter.kondisi) {
        return false;
      }
    }
    if (filter.ruangan && filter.ruangan !== 'ALL' && item.ruangan !== filter.ruangan) {
      return false;
    }
    if (filter.tahun && filter.tahun !== 'ALL' && item.tahunPengadaan !== filter.tahun) {
      return false;
    }
    if (
      filter.sumberDana &&
      filter.sumberDana !== 'ALL' &&
      item.sumberDana !== filter.sumberDana
    ) {
      return false;
    }
    return true;
  });
}

export function groupSarprasByField(
  items: SarprasItem[],
  field: 'kategori' | 'ruangan',
): RekapGroupRow[] {
  const map = new Map<string, RekapGroupRow>();
  for (const item of items) {
    const key = item[field] || 'Lainnya';
    const existing = map.get(key) ?? {
      namaGrup: key,
      jumlahJenis: 0,
      totalUnit: 0,
      baik: 0,
      rusakRingan: 0,
      rusakBerat: 0,
      totalNilai: 0,
    };
    existing.jumlahJenis += 1;
    existing.totalUnit += item.jumlah;
    if (item.kondisi === 'Baik') existing.baik += item.jumlah;
    if (item.kondisi === 'Rusak Ringan') existing.rusakRingan += item.jumlah;
    if (item.kondisi === 'Rusak Berat') existing.rusakBerat += item.jumlah;
    existing.totalNilai += item.totalHarga;
    map.set(key, existing);
  }
  return Array.from(map.values()).sort((a, b) => b.totalNilai - a.totalNilai);
}

export function getDamagedItems(items: SarprasItem[]): SarprasItem[] {
  return items
    .filter((item) => item.kondisi === 'Rusak Ringan' || item.kondisi === 'Rusak Berat')
    .sort((a, b) => b.urgensiPerbaikan - a.urgensiPerbaikan);
}

export interface ResolvedKopSurat {
  pemerintahDaerah: string;
  dinasPendidikan: string;
  cabangDinas: string;
  wilayahCabang: string;
  namaSekolahKop: string;
  emailSekolah: string;
  alamatLengkap: string;
}

export function resolveKopSuratLines(school: Partial<SchoolProfile>): ResolvedKopSurat {
  const shortName = (school.namaSekolah || 'SMKN 1 Lembor Selatan').trim();
  const rawKopName = (school.namaKopSekolah || '').trim();
  const defaultShort = 'SMKN 1 Lembor Selatan';
  const defaultLong = 'SEKOLAH MENENGAH KEJURUAN NEGERI 1 LEMBOR SELATAN';

  let namaSekolahKop: string;
  if (
    shortName.toLowerCase() !== defaultShort.toLowerCase() &&
    (!rawKopName || rawKopName.toUpperCase() === defaultLong)
  ) {
    namaSekolahKop = shortName.toUpperCase();
  } else if (rawKopName) {
    namaSekolahKop = rawKopName.toUpperCase();
  } else if (shortName.toLowerCase() === defaultShort.toLowerCase()) {
    namaSekolahKop = defaultLong;
  } else {
    namaSekolahKop = shortName.toUpperCase();
  }

  return {
    pemerintahDaerah: (
      school.pemerintahDaerah ?? 'PEMERINTAH PROVINSI NUSA TENGGARA TIMUR'
    ).trim(),
    dinasPendidikan: (
      school.dinasPendidikan ?? 'DINAS PENDIDIKAN DAN KEBUDAYAAN'
    ).trim(),
    cabangDinas: (
      school.cabangDinas ?? 'CABANG DINAS PENDIDIKAN WILAYAH VI'
    ).trim(),
    wilayahCabang: (
      school.wilayahCabang ??
      '(KAB. MANGGARAI BARAT, KAB. MANGGARAI DAN KAB. MANGGARAI TIMUR)'
    ).trim(),
    namaSekolahKop,
    emailSekolah: (school.emailSekolah ?? 'smknlemborselatan966@gmail.com').trim(),
    alamatLengkap: (
      school.alamatSekolah ??
      'Wae Mege-Desa Watu Tiri-Kec. Lembor Selatan-Kab. Manggarai Barat-Prov.NTT'
    ).trim(),
  };
}

export function createEmptyFormState(school?: Partial<SchoolProfile>): SarprasFormState {
  return {
    school: {
      namaSekolah: school?.namaSekolah ?? '',
      namaKopSekolah: school?.namaKopSekolah ?? '',
      pemerintahDaerah: school?.pemerintahDaerah ?? 'PEMERINTAH PROVINSI NUSA TENGGARA TIMUR',
      dinasPendidikan: school?.dinasPendidikan ?? 'DINAS PENDIDIKAN DAN KEBUDAYAAN',
      cabangDinas: school?.cabangDinas ?? 'CABANG DINAS PENDIDIKAN WILAYAH VI',
      wilayahCabang: school?.wilayahCabang ?? '(KAB. MANGGARAI BARAT, KAB. MANGGARAI DAN KAB. MANGGARAI TIMUR)',
      emailSekolah: school?.emailSekolah ?? 'smknlemborselatan966@gmail.com',
      npsn: school?.npsn ?? '',
      alamatSekolah: school?.alamatSekolah ?? '',
      kecamatan: school?.kecamatan ?? '',
      kabupaten: school?.kabupaten ?? '',
      provinsi: school?.provinsi ?? '',
      tahunPelajaran: school?.tahunPelajaran ?? '2025/2026',
      semester: school?.semester ?? 'Ganjil',
      namaOperator: school?.namaOperator ?? '',
      nipOperator: school?.nipOperator ?? '',
      namaKepalaSekolah: school?.namaKepalaSekolah ?? '',
      nipKepalaSekolah: school?.nipKepalaSekolah ?? '',
      jumlahGuru: school?.jumlahGuru ?? 42,
      jumlahSiswa: school?.jumlahSiswa ?? 540,
      jumlahRombel: school?.jumlahRombel ?? 18,
      logoDataUrl: school?.logoDataUrl ?? '',
      logoDaerahDataUrl: school?.logoDaerahDataUrl ?? '',
      fotoSekolahDataUrl: school?.fotoSekolahDataUrl ?? '',
      loginBgDataUrl: school?.loginBgDataUrl ?? '',
    },
    namaBarang: '',
    kodeBarang: '',
    kategori: 'Meubelair',
    ruangan: 'Kelas X',
    merk: '',
    spesifikasi: '',
    tahunPengadaan: '2025',
    jumlah: 1,
    satuan: 'Unit',
    hargaSatuan: 0,
    sumberDana: 'BOS Reguler',
    kondisi: 'Baik',
    fotoDataUrl: '',
    kelengkapan: {
      adaFaktur: false,
      adaFoto: false,
      adaBeritaAcara: false,
      adaLabelKode: false,
    },
    urgensiPerbaikan: 0,
    penanggungJawab: 'Operator',
    keterangan: '',
  };
}

export function validateSarprasForm(form: SarprasFormState): string | null {
  if (!form.school.namaSekolah.trim()) {
    return 'Nama Sekolah wajib diisi.';
  }
  if (!form.namaBarang.trim()) {
    return 'Nama Barang wajib diisi.';
  }
  if (!form.kodeBarang.trim()) {
    return 'Kode Barang / NUP wajib diisi.';
  }
  if (!Number.isFinite(form.jumlah) || form.jumlah < 1) {
    return 'Jumlah barang minimal 1.';
  }
  if (!Number.isFinite(form.hargaSatuan) || form.hargaSatuan < 0) {
    return 'Harga satuan tidak valid.';
  }
  return null;
}

export function parseImportedRows(
  rawRows: Record<string, unknown>[],
  defaultSchool: SchoolProfile,
): SarprasItem[] {
  const now = new Date().toISOString();
  const pick = (row: Record<string, unknown>, keys: string[]): string => {
    for (const k of Object.keys(row)) {
      const normalizedKey = k.trim().toLowerCase();
      if (keys.some((candidate) => normalizedKey.includes(candidate))) {
        const val = row[k];
        if (val !== undefined && val !== null) return String(val).trim();
      }
    }
    return '';
  };

  const parseNum = (val: string, fallback: number): number => {
    if (!val) return fallback;
    let s = val.trim().replace(/^rp\.?\s*/i, '');
    // Strip trailing ,00 or .00 decimal cents if present
    s = s.replace(/[,.]00$/, '');
    // If string has dots as thousand separators (e.g. 3.500.000), remove all dots
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');
    } else if (/^\d{1,3}(,\d{3})+$/.test(s)) {
      s = s.replace(/,/g, '');
    }
    const cleaned = s.replace(/[^0-9.-]/g, '');
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : fallback;
  };

  const matchOption = <T extends string>(val: string, options: T[], fallback: T): T => {
    const lower = val.toLowerCase();
    const exact = options.find((opt) => opt.toLowerCase() === lower);
    if (exact) return exact;
    const partial = options.find((opt) => lower.includes(opt.toLowerCase()));
    return partial ?? fallback;
  };

  const items: SarprasItem[] = [];

  rawRows.forEach((row, idx) => {
    const namaBarang = pick(row, ['nama barang', 'barang', 'uraian', 'nama']);
    if (!namaBarang || namaBarang.toLowerCase() === 'total') return;

    const kodeBarang =
      pick(row, ['kode barang', 'kode', 'nup']) ||
      `02.06.01.${String(idx + 1).padStart(2, '0')}.001`;
    const kategori = matchOption(
      pick(row, ['kategori', 'jenis']),
      KATEGORI_OPTIONS,
      'Lainnya',
    );
    const ruangan = matchOption(
      pick(row, ['ruangan', 'lokasi', 'ruang']),
      RUANGAN_OPTIONS,
      'Lainnya',
    );
    const merk = pick(row, ['merk', 'merek', 'brand']) || '-';
    const spesifikasi = pick(row, ['spesifikasi', 'spek']) || '-';
    const tahunPengadaan = pick(row, ['tahun', 'pengadaan']) || '2025';
    const jumlah = Math.max(1, Math.round(parseNum(pick(row, ['jumlah', 'qty', 'volume']), 1)));
    const satuan = matchOption(pick(row, ['satuan', 'unit']), SATUAN_OPTIONS, 'Unit');
    const hargaSatuan = Math.max(
      0,
      Math.round(parseNum(pick(row, ['harga satuan', 'harga']), 0)),
    );
    const totalFromSheet = Math.round(parseNum(pick(row, ['total harga', 'total']), 0));
    const computedHargaSatuan =
      hargaSatuan > 0 ? hargaSatuan : jumlah > 0 ? Math.round(totalFromSheet / jumlah) : 0;
    const totalHarga = calculateTotalHarga(jumlah, computedHargaSatuan);
    const sumberDana = matchOption(
      pick(row, ['sumber dana', 'sumber', 'dana']),
      SUMBER_DANA_OPTIONS,
      'BOS Reguler',
    );
    const kondisi = matchOption(pick(row, ['kondisi', 'keadaan']), KONDISI_OPTIONS, 'Baik');
    const penanggungJawab = matchOption(
      pick(row, ['penanggung jawab', 'pj']),
      PENANGGUNG_JAWAB_OPTIONS,
      'Operator',
    );
    const keterangan = pick(row, ['keterangan', 'riwayat', 'catatan']) || '';

    items.push({
      id: `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      school: {
        namaSekolah: pick(row, ['nama sekolah', 'sekolah']) || defaultSchool.namaSekolah || 'SMKN 1 Lembor Selatan',
        npsn: pick(row, ['npsn']) || defaultSchool.npsn || '12345678',
        alamatSekolah: defaultSchool.alamatSekolah || 'Jl. Pendidikan No. 1, Lembor Selatan',
        tahunPelajaran: defaultSchool.tahunPelajaran || '2025/2026',
        namaOperator: defaultSchool.namaOperator || 'Andi, S.Pd',
        namaKepalaSekolah: defaultSchool.namaKepalaSekolah || 'Drs. Yoseph Manggarai, M.Pd',
      },
      namaBarang,
      kodeBarang,
      kategori,
      ruangan,
      merk,
      spesifikasi,
      tahunPengadaan,
      jumlah,
      satuan,
      hargaSatuan: computedHargaSatuan,
      totalHarga,
      sumberDana,
      kondisi,
      fotoDataUrl: '',
      kelengkapan: {
        adaFaktur: true,
        adaFoto: false,
        adaBeritaAcara: true,
        adaLabelKode: true,
      },
      urgensiPerbaikan: getDefaultUrgencyForCondition(kondisi),
      penanggungJawab,
      keterangan,
      createdAt: now,
      updatedAt: now,
    });
  });

  return items;
}
