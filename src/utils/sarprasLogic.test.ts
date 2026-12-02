import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTotalHarga,
  computeStats,
  createEmptyFormState,
  filterSarprasItems,
  getDamagedItems,
  getDefaultUrgencyForCondition,
  groupSarprasByField,
  isAuditReady,
  parseImportedRows,
  resolveKopSuratLines,
  validateSarprasForm,
} from './sarprasLogic';
import { DEFAULT_SCHOOL_PROFILE, generateSampleSarprasData } from './sampleData';

test('calculateTotalHarga multiplies jumlah and hargaSatuan accurately', () => {
  assert.equal(calculateTotalHarga(10, 7800000), 78000000);
  assert.equal(calculateTotalHarga(0, 500000), 0);
  assert.equal(calculateTotalHarga(-2, 1000), 0);
});

test('getDefaultUrgencyForCondition sets 0 for Baik and 80 for Rusak Berat', () => {
  assert.equal(getDefaultUrgencyForCondition('Baik'), 0);
  assert.equal(getDefaultUrgencyForCondition('Rusak Ringan'), 40);
  assert.equal(getDefaultUrgencyForCondition('Rusak Berat'), 80);
});

test('isAuditReady returns true only when all 4 documents are checked', () => {
  assert.equal(
    isAuditReady({
      adaFaktur: true,
      adaFoto: true,
      adaBeritaAcara: true,
      adaLabelKode: true,
    }),
    true,
  );
  assert.equal(
    isAuditReady({
      adaFaktur: true,
      adaFoto: false,
      adaBeritaAcara: true,
      adaLabelKode: true,
    }),
    false,
  );
});

test('sample dataset contains 15 realistic SMK items and computes stats properly', () => {
  const items = generateSampleSarprasData();
  assert.equal(items.length, 15);
  const stats = computeStats(items);
  assert.equal(stats.totalJenis, 15);
  assert.equal(
    stats.kondisiBaikCount + stats.rusakRinganCount + stats.rusakBeratCount,
    15,
  );
  assert.ok(stats.totalNilaiAset > 200000000);
});

test('filterSarprasItems filters by search text, kategori, and kondisi', () => {
  const items = generateSampleSarprasData();
  const epsonItems = filterSarprasItems(items, { search: 'Epson' });
  assert.equal(epsonItems.length, 2);
  assert.ok(epsonItems.some((i) => i.namaBarang === 'Printer Epson L3210'));

  const rusakBerat = filterSarprasItems(items, { kondisi: 'Rusak Berat' });
  assert.equal(rusakBerat.length, 2);

  const rusakSemua = filterSarprasItems(items, { kondisi: 'RUSAK_SEMUA' });
  assert.equal(rusakSemua.length, 5);

  const damaged = getDamagedItems(items);
  assert.equal(damaged.length, 5);
  assert.ok(damaged[0].urgensiPerbaikan >= damaged[damaged.length - 1].urgensiPerbaikan);
});

test('groupSarprasByField aggregates by kategori and ruangan', () => {
  const items = generateSampleSarprasData();
  const byCat = groupSarprasByField(items, 'kategori');
  const byRoom = groupSarprasByField(items, 'ruangan');
  const totalUnitCat = byCat.reduce((sum, r) => sum + r.totalUnit, 0);
  const totalUnitRoom = byRoom.reduce((sum, r) => sum + r.totalUnit, 0);
  assert.equal(totalUnitCat, totalUnitRoom);
});

test('validateSarprasForm rejects missing required fields and accepts valid input', () => {
  const empty = createEmptyFormState();
  assert.ok(validateSarprasForm(empty) !== null);

  const valid = createEmptyFormState(DEFAULT_SCHOOL_PROFILE);
  valid.namaBarang = 'Komputer PC';
  valid.kodeBarang = '02.06.01.01.001';
  valid.jumlah = 2;
  valid.hargaSatuan = 7500000;
  assert.equal(validateSarprasForm(valid), null);
});

test('parseImportedRows normalizes spreadsheet rows into SarprasItem objects', () => {
  const imported = parseImportedRows(
    [
      {
        'Nama Barang': 'Scanner Dokumen',
        'Kode Barang': '02.06.03.09.001',
        Kategori: 'Elektronik',
        Ruangan: 'Ruang TU',
        Merk: 'Canon',
        Tahun: '2025',
        Jumlah: 2,
        Satuan: 'Unit',
        'Harga Satuan': 'Rp 3.500.000',
        'Sumber Dana': 'BOS Reguler',
        Kondisi: 'Baik',
      },
    ],
    DEFAULT_SCHOOL_PROFILE,
  );
  assert.equal(imported.length, 1);
  assert.equal(imported[0].namaBarang, 'Scanner Dokumen');
  assert.equal(imported[0].totalHarga, 7000000);
});

test('resolveKopSuratLines produces official SMKN 1 Lembor Selatan Kop Surat and tracks school rename', () => {
  const kopDefault = resolveKopSuratLines(DEFAULT_SCHOOL_PROFILE);
  assert.equal(kopDefault.pemerintahDaerah, 'PEMERINTAH PROVINSI NUSA TENGGARA TIMUR');
  assert.equal(kopDefault.dinasPendidikan, 'DINAS PENDIDIKAN DAN KEBUDAYAAN');
  assert.equal(kopDefault.cabangDinas, 'CABANG DINAS PENDIDIKAN WILAYAH VI');
  assert.equal(
    kopDefault.wilayahCabang,
    '(KAB. MANGGARAI BARAT, KAB. MANGGARAI DAN KAB. MANGGARAI TIMUR)',
  );
  assert.equal(
    kopDefault.namaSekolahKop,
    'SEKOLAH MENENGAH KEJURUAN NEGERI 1 LEMBOR SELATAN',
  );
  assert.equal(kopDefault.emailSekolah, 'smknlemborselatan966@gmail.com');
  assert.equal(
    kopDefault.alamatLengkap,
    'Wae Mege-Desa Watu Tiri-Kec. Lembor Selatan-Kab. Manggarai Barat-Prov.NTT',
  );

  const renamed = resolveKopSuratLines({
    ...DEFAULT_SCHOOL_PROFILE,
    namaSekolah: 'SMKN 2 Labuan Bajo',
  });
  assert.equal(renamed.namaSekolahKop, 'SMKN 2 LABUAN BAJO');
});
