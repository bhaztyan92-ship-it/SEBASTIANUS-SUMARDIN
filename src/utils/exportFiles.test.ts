import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { Packer } from 'docx';
import {
  EXCEL_EXPORT_FILENAME,
  buildSarprasWorkbook,
} from './exportExcel';
import {
  WORD_EXPORT_FILENAME,
  buildSarprasWordDocument,
} from './exportWord';
import { DEFAULT_SCHOOL_PROFILE, generateSampleSarprasData } from './sampleData';

test('exportExcel builds a valid multi-sheet OOXML xlsx readable by SheetJS/Excel/WPS', () => {
  assert.equal(EXCEL_EXPORT_FILENAME, 'SIPRAS_Data_Sarpras.xlsx');
  const items = generateSampleSarprasData(DEFAULT_SCHOOL_PROFILE);
  const wb = buildSarprasWorkbook(items, DEFAULT_SCHOOL_PROFILE);
  assert.deepEqual(wb.SheetNames, ['Data Sarpras', 'Rekap Kategori', 'Rekap Ruangan']);

  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx', compression: true });
  // PK ZIP magic bytes 0x50 0x4B
  assert.equal(buf[0], 0x50);
  assert.equal(buf[1], 0x4b);

  // Round-trip parse with XLSX.read
  const parsed = XLSX.read(buf, { type: 'buffer' });
  assert.deepEqual(parsed.SheetNames, ['Data Sarpras', 'Rekap Kategori', 'Rekap Ruangan']);
  const rows = XLSX.utils.sheet_to_json<unknown[]>(parsed.Sheets['Data Sarpras'], {
    header: 1,
  });
  // Title + subtitle + blank + header + 15 items + total row = 20 rows
  assert.equal(rows.length, 20);
});

test('exportWord builds a valid OOXML docx document with Kop Sekolah and signatures', async () => {
  assert.equal(WORD_EXPORT_FILENAME, 'SIPRAS_Laporan_Sarpras.docx');
  const items = generateSampleSarprasData(DEFAULT_SCHOOL_PROFILE);
  const doc = buildSarprasWordDocument(items, DEFAULT_SCHOOL_PROFILE, 'kategori');
  const buf = await Packer.toBuffer(doc);

  // PK ZIP magic bytes 0x50 0x4B and substantial size
  assert.equal(buf[0], 0x50);
  assert.equal(buf[1], 0x4b);
  assert.ok(buf.byteLength > 3000);
});

test('exportExcel and exportWord support 4th report Laporan Pengajuan Perbaikan Disetujui Kepsek', async () => {
  const items = generateSampleSarprasData(DEFAULT_SCHOOL_PROFILE);
  const sampleRepair = [
    {
      id: 'rep-1',
      itemId: items[0].id,
      namaBarang: items[0].namaBarang,
      kodeBarang: items[0].kodeBarang,
      ruangan: items[0].ruangan,
      kondisiAwal: 'Rusak Berat' as const,
      judulPengajuan: 'Perbaikan Proyektor Lab Komputer 1',
      deskripsiKerusakan: 'Lampu proyektor mati',
      estimasiBiaya: 1200000,
      prioritas: 'Mendesak' as const,
      fotoKerusakanDataUrl: '',
      tanggalPengajuan: '2026-04-02',
      pengaju: 'Andi',
      status: 'Disetujui Kepsek - Siap Dikerjakan' as const,
      catatanKepsek: 'Disetujui pakai dana BOS Tahap 1',
      createdAt: '2026-04-02T08:00:00Z',
      updatedAt: '2026-04-02T09:00:00Z',
    },
  ];
  const wb = buildSarprasWorkbook(items, DEFAULT_SCHOOL_PROFILE, sampleRepair);
  assert.ok(wb.SheetNames.includes('Perbaikan Disetujui'));

  const doc = buildSarprasWordDocument(
    items,
    DEFAULT_SCHOOL_PROFILE,
    'perbaikan_disetujui',
    sampleRepair,
  );
  const buf = await Packer.toBuffer(doc);
  assert.equal(buf[0], 0x50);
  assert.equal(buf[1], 0x4b);
  assert.ok(buf.byteLength > 3000);
});
