import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ACCOUNTS,
  DEFAULT_PREFERENCES,
  appendActivityLog,
  authenticateUser,
  buildBackupPayload,
  changeUserPassword,
  completeRepairAndUpdateItems,
  computeKepsekStats,
  evaluatePasswordStrength,
  filterRepairRequests,
  formatRelativeActivityTime,
  getRemainingLockSeconds,
  getRolePermissions,
  getTopUrgentDamagedItems,
  parseBackupPayload,
  registerFailedLoginAttempt,
  resetOperatorPasswordToDefault,
  resolveDeletionRequest,
  updateRepairStatus,
} from './authAndWorkflowLogic';
import { DEFAULT_SCHOOL_PROFILE, generateSampleSarprasData } from './sampleData';
import { DeletionRequest, RepairRequest } from '../types/sarpras';

test('authenticateUser verifies Operator, Kepala Sekolah, and rejects wrong credentials', () => {
  const op = authenticateUser(DEFAULT_ACCOUNTS, 'operator', 'operator123');
  assert.equal(op?.role, 'operator');
  assert.equal(op?.name, 'Andi');

  const ks = authenticateUser(DEFAULT_ACCOUNTS, 'kepsek', 'kepsek123');
  assert.equal(ks?.role, 'kepsek');

  const bad = authenticateUser(DEFAULT_ACCOUNTS, 'operator', 'salah');
  assert.equal(bad, null);
});

test('changeUserPassword enforces min 6 chars, old password check, and operator restriction', () => {
  const wrongOld = changeUserPassword(DEFAULT_ACCOUNTS, 'operator', 'wrong', 'baru1234', 'operator');
  assert.equal(wrongOld.ok, false);
  assert.equal(wrongOld.error, 'Password Lama Salah!');

  const shortPwd = changeUserPassword(DEFAULT_ACCOUNTS, 'operator', 'operator123', '12345', 'operator');
  assert.equal(shortPwd.ok, false);

  const blockedOp = changeUserPassword(DEFAULT_ACCOUNTS, 'kepsek', 'kepsek123', 'rahasia123', 'operator');
  assert.equal(blockedOp.ok, false);

  const ok = changeUserPassword(DEFAULT_ACCOUNTS, 'operator', 'operator123', 'baru12345', 'operator');
  assert.equal(ok.ok, true);
  assert.ok(authenticateUser(ok.accounts, 'operator', 'baru12345'));
  assert.equal(authenticateUser(ok.accounts, 'operator', 'operator123'), null);
});

test('evaluatePasswordStrength and resetOperatorPasswordToDefault follow exact rules', () => {
  assert.equal(evaluatePasswordStrength('12345').label, 'Lemah');
  assert.equal(evaluatePasswordStrength('abcdef').label, 'Sedang');
  assert.equal(evaluatePasswordStrength('abcdefghi').label, 'Sedang');
  assert.equal(evaluatePasswordStrength('sekolah123').label, 'Kuat');

  const changed = changeUserPassword(DEFAULT_ACCOUNTS, 'operator', 'operator123', 'sandibaru1', 'operator');
  assert.equal(resetOperatorPasswordToDefault(changed.accounts, 'operator').ok, false);

  const resetOk = resetOperatorPasswordToDefault(changed.accounts, 'kepsek');
  assert.equal(resetOk.ok, true);
  assert.ok(authenticateUser(resetOk.accounts, 'operator', 'operator123'));
});

test('backup and restore JSON round-trips cleanly', () => {
  const items = generateSampleSarprasData(DEFAULT_SCHOOL_PROFILE);
  const payload = buildBackupPayload({
    school: DEFAULT_SCHOOL_PROFILE,
    items,
    repairs: [],
    deletions: [],
    accounts: DEFAULT_ACCOUNTS,
    preferences: DEFAULT_PREFERENCES,
  });
  const parsed = parseBackupPayload(JSON.stringify(payload));
  assert.ok(parsed);
  assert.equal(parsed?.version, 'SIPRAS v2.0');
  assert.equal(parsed?.items.length, items.length);
  assert.equal(parseBackupPayload('{invalid json'), null);
});

test('getRolePermissions enforces Operator, Kepsek, and Tamu boundaries', () => {
  const op = getRolePermissions('operator');
  assert.equal(op.canInputEdit, true);
  assert.equal(op.canApproveReject, false);
  assert.equal(op.canAccessSettings, true);
  assert.equal(op.canChangeKepsekPassword, false);

  const ks = getRolePermissions('kepsek');
  assert.equal(ks.canInputEdit, false);
  assert.equal(ks.canApproveReject, true);
  assert.equal(ks.canAccessSettings, true);
  assert.equal(ks.canResetOperatorPassword, true);

  const tamu = getRolePermissions('tamu');
  assert.equal(tamu.canInputEdit, false);
  assert.equal(tamu.canApproveReject, false);
  assert.equal(tamu.canDownloadReports, false);
  assert.equal(tamu.canAccessSettings, false);
});

test('completeRepairAndUpdateItems marks repair Selesai and changes item condition to Baik', () => {
  const items = generateSampleSarprasData(DEFAULT_SCHOOL_PROFILE);
  const damagedItem = items.find((i) => i.kondisi === 'Rusak Berat')!;
  const initialRepairs: RepairRequest[] = [
    {
      id: 'rep-100',
      itemId: damagedItem.id,
      namaBarang: damagedItem.namaBarang,
      kodeBarang: damagedItem.kodeBarang,
      ruangan: damagedItem.ruangan,
      kondisiAwal: damagedItem.kondisi,
      judulPengajuan: 'Perbaikan Mendesak',
      deskripsiKerusakan: 'Rusak parah',
      estimasiBiaya: 500000,
      prioritas: 'Mendesak',
      fotoKerusakanDataUrl: '',
      tanggalPengajuan: '2026-04-02',
      pengaju: 'Andi',
      status: 'Menunggu Persetujuan Kepsek',
      catatanKepsek: '',
      createdAt: '2026-04-02T08:00:00Z',
      updatedAt: '2026-04-02T08:00:00Z',
    },
  ];

  const approved = updateRepairStatus(
    initialRepairs,
    'rep-100',
    'Disetujui Kepsek - Siap Dikerjakan',
    'Disetujui, pakai dana BOS Tahap 1',
  );
  assert.equal(approved[0].status, 'Disetujui Kepsek - Siap Dikerjakan');

  const completed = completeRepairAndUpdateItems(approved, items, 'rep-100');
  assert.equal(completed.repairs[0].status, 'Selesai Diperbaiki');
  const updatedItem = completed.items.find((i) => i.id === damagedItem.id)!;
  assert.equal(updatedItem.kondisi, 'Baik');
  assert.equal(updatedItem.urgensiPerbaikan, 0);
});

test('resolveDeletionRequest removes item only when approved by Kepsek', () => {
  const items = generateSampleSarprasData(DEFAULT_SCHOOL_PROFILE);
  const target = items[0];
  const deletions: DeletionRequest[] = [
    {
      id: 'del-1',
      itemId: target.id,
      namaBarang: target.namaBarang,
      kodeBarang: target.kodeBarang,
      ruangan: target.ruangan,
      nilaiAset: target.totalHarga,
      alasanPenghapusan: 'Rusak permanen dan tidak terpakai',
      pengaju: 'Andi',
      tanggalPengajuan: '2026-04-02',
      status: 'Menunggu Hapus - Persetujuan Kepsek',
      catatanKepsek: '',
      createdAt: '2026-04-02T08:00:00Z',
      updatedAt: '2026-04-02T08:00:00Z',
    },
  ];

  const rejected = resolveDeletionRequest(deletions, items, 'del-1', false, 'Masih bisa dipakai');
  assert.equal(rejected.items.length, items.length);
  assert.equal(rejected.deletions[0].status, 'Ditolak Hapus');

  const approved = resolveDeletionRequest(deletions, items, 'del-1', true, 'Setuju hapus buku');
  assert.equal(approved.items.length, items.length - 1);
  assert.equal(approved.items.some((i) => i.id === target.id), false);
});

test('filterRepairRequests and computeKepsekStats compute dashboard counts accurately', () => {
  const repairs: RepairRequest[] = [
    {
      id: 'r1',
      itemId: 'i1',
      namaBarang: 'Proyektor',
      kodeBarang: '01',
      ruangan: 'Lab Komputer 1',
      kondisiAwal: 'Rusak Ringan',
      judulPengajuan: 'Ganti lampu',
      deskripsiKerusakan: 'Redup',
      estimasiBiaya: 750000,
      prioritas: 'Mendesak',
      fotoKerusakanDataUrl: '',
      tanggalPengajuan: '2026-04-01',
      pengaju: 'Andi',
      status: 'Menunggu Persetujuan Kepsek',
      catatanKepsek: '',
      createdAt: '2026-04-01T08:00:00Z',
      updatedAt: '2026-04-01T08:00:00Z',
    },
    {
      id: 'r2',
      itemId: 'i2',
      namaBarang: 'Printer',
      kodeBarang: '02',
      ruangan: 'Ruang TU',
      kondisiAwal: 'Rusak Ringan',
      judulPengajuan: 'Servis head',
      deskripsiKerusakan: 'Macet',
      estimasiBiaya: 350000,
      prioritas: 'Rendah',
      fotoKerusakanDataUrl: '',
      tanggalPengajuan: '2026-04-02',
      pengaju: 'Andi',
      status: 'Selesai Diperbaiki',
      catatanKepsek: 'OK',
      createdAt: '2026-04-02T08:00:00Z',
      updatedAt: '2026-04-03T08:00:00Z',
    },
  ];

  assert.equal(filterRepairRequests(repairs, 'Menunggu', 'ALL').length, 1);
  assert.equal(filterRepairRequests(repairs, 'ALL', 'Rendah').length, 1);

  const stats = computeKepsekStats(repairs, [], '2026-04');
  assert.equal(stats.pendingRepairs, 1);
  assert.equal(stats.totalEstimatedRepairCost, 1100000);
  assert.equal(stats.completedThisMonth, 1);
});

test('getTopUrgentDamagedItems returns max 5 Rusak Berat items sorted newest first', () => {
  const items = generateSampleSarprasData(DEFAULT_SCHOOL_PROFILE);
  const urgent = getTopUrgentDamagedItems(items, 5);
  assert.equal(urgent.length, 2);
  assert.ok(urgent.every((i) => i.kondisi === 'Rusak Berat'));

  const allGood = items.map((i) => ({ ...i, kondisi: 'Baik' as const }));
  assert.equal(getTopUrgentDamagedItems(allGood, 5).length, 0);
});

test('appendActivityLog prepends capped entries and formatRelativeActivityTime formats deltas', () => {
  let logs = appendActivityLog([], {
    actor: 'Andi',
    description: 'Input 20 Kursi Siswa',
    type: 'input',
    createdAt: '2026-12-01T10:00:00Z',
  });
  logs = appendActivityLog(
    logs,
    {
      actor: 'Kepala Sekolah',
      description: 'Menyetujui Perbaikan',
      type: 'approve',
      createdAt: '2026-12-01T11:55:00Z',
    },
    20,
  );
  assert.equal(logs.length, 2);
  assert.equal(logs[0].actor, 'Kepala Sekolah');

  const nowMs = Date.parse('2026-12-01T12:00:00Z');
  assert.equal(formatRelativeActivityTime('2026-12-01T11:59:30Z', nowMs), 'Baru saja');
  assert.equal(formatRelativeActivityTime('2026-12-01T11:55:00Z', nowMs), '5 menit lalu');
  assert.equal(formatRelativeActivityTime('2026-12-01T10:00:00Z', nowMs), '2 jam lalu');
});

test('registerFailedLoginAttempt locks login for 30 seconds after 3 failed attempts', () => {
  const t0 = 1_700_000_000_000;
  const s1 = registerFailedLoginAttempt({ failedAttempts: 0, lockedUntil: null }, t0);
  assert.equal(s1.failedAttempts, 1);
  assert.equal(s1.lockedUntil, null);

  const s2 = registerFailedLoginAttempt(s1, t0 + 1000);
  assert.equal(s2.failedAttempts, 2);
  assert.equal(s2.lockedUntil, null);

  const s3 = registerFailedLoginAttempt(s2, t0 + 2000);
  assert.equal(s3.failedAttempts, 3);
  assert.equal(s3.lockedUntil, t0 + 2000 + 30_000);
  assert.equal(getRemainingLockSeconds(s3.lockedUntil, t0 + 2000), 30);
  assert.equal(getRemainingLockSeconds(s3.lockedUntil, t0 + 17_000), 15);
  assert.equal(getRemainingLockSeconds(s3.lockedUntil, t0 + 32_000), 0);

  // After lock expires, next failure starts fresh at attempt 1
  const sAfter = registerFailedLoginAttempt(s3, t0 + 33_000);
  assert.equal(sAfter.failedAttempts, 1);
  assert.equal(sAfter.lockedUntil, null);
});
