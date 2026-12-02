import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
} from 'docx';
import {
  JenisLaporan,
  RepairRequest,
  SarprasItem,
  SchoolProfile,
} from '../types/sarpras';
import {
  computeStats,
  formatRupiah,
  getDamagedItems,
  groupSarprasByField,
  resolveKopSuratLines,
} from './sarprasLogic';

export const WORD_EXPORT_FILENAME = 'SIPRAS_Laporan_Sarpras.docx';

const CELL_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
};

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

function makeHeaderCell(
  text: string,
  align: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.LEFT,
): TableCell {
  return new TableCell({
    borders: CELL_BORDERS,
    shading: { fill: '0F2347', type: ShadingType.CLEAR },
    children: [
      new Paragraph({
        alignment: align,
        spacing: { before: 80, after: 80 },
        children: [
          new TextRun({
            text,
            bold: true,
            color: 'FFFFFF',
            size: 18,
            font: 'Calibri',
          }),
        ],
      }),
    ],
  });
}

function makeBodyCell(
  text: string,
  align: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.LEFT,
  bold = false,
  fill?: string,
): TableCell {
  return new TableCell({
    borders: CELL_BORDERS,
    shading: fill ? { fill, type: ShadingType.CLEAR } : undefined,
    children: [
      new Paragraph({
        alignment: align,
        spacing: { before: 60, after: 60 },
        children: [
          new TextRun({
            text,
            bold,
            size: 18,
            color: '1E293B',
            font: 'Calibri',
          }),
        ],
      }),
    ],
  });
}

function dataUrlToUint8Array(dataUrl?: string): {
  bytes: Uint8Array;
  type: 'png' | 'jpg';
} | null {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return null;
  try {
    const match = /^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i.exec(dataUrl);
    if (!match) return null;
    const rawType = match[1].toLowerCase();
    const type: 'png' | 'jpg' = rawType === 'png' ? 'png' : 'jpg';
    const b64 = match[2];
    const binary =
      typeof atob === 'function'
        ? atob(b64)
        : Buffer.from(b64, 'base64').toString('binary');
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return { bytes, type };
  } catch {
    return null;
  }
}

export function buildKopElements(school: SchoolProfile): Array<Table | Paragraph> {
  const kop = resolveKopSuratLines(school);
  const logoDaerah = dataUrlToUint8Array(school.logoDaerahDataUrl);
  const logoSekolah = dataUrlToUint8Array(school.logoDataUrl);

  const kopBorders = {
    top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    bottom: { style: BorderStyle.DOUBLE, size: 12, color: '0F2347' },
  };

  const leftCellChildren: Paragraph[] = logoDaerah
    ? [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new ImageRun({
              data: logoDaerah.bytes,
              transformation: { width: 58, height: 64 },
              type: logoDaerah.type,
            }),
          ],
        }),
      ]
    : [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: 'PEMPROV\nNTT',
              bold: true,
              size: 16,
              color: '0F2347',
              font: 'Calibri',
            }),
          ],
        }),
      ];

  const rightCellChildren: Paragraph[] = logoSekolah
    ? [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new ImageRun({
              data: logoSekolah.bytes,
              transformation: { width: 60, height: 60 },
              type: logoSekolah.type,
            }),
          ],
        }),
      ]
    : [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              text: 'LOGO\nSEKOLAH',
              bold: true,
              size: 16,
              color: '0F2347',
              font: 'Calibri',
            }),
          ],
        }),
      ];

  const centerChildren: Paragraph[] = [
    ...(kop.pemerintahDaerah
      ? [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 20 },
            children: [
              new TextRun({
                text: kop.pemerintahDaerah,
                bold: true,
                size: 20,
                color: '0F2347',
                font: 'Calibri',
              }),
            ],
          }),
        ]
      : []),
    ...(kop.dinasPendidikan
      ? [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 20 },
            children: [
              new TextRun({
                text: kop.dinasPendidikan,
                bold: true,
                size: 20,
                color: '0F2347',
                font: 'Calibri',
              }),
            ],
          }),
        ]
      : []),
    ...(kop.cabangDinas
      ? [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 20 },
            children: [
              new TextRun({
                text: kop.cabangDinas,
                bold: true,
                size: 18,
                color: '0F2347',
                font: 'Calibri',
              }),
            ],
          }),
        ]
      : []),
    ...(kop.wilayahCabang
      ? [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 30 },
            children: [
              new TextRun({
                text: kop.wilayahCabang,
                bold: true,
                size: 16,
                color: '334155',
                font: 'Calibri',
              }),
            ],
          }),
        ]
      : []),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 30 },
      children: [
        new TextRun({
          text: kop.namaSekolahKop,
          bold: true,
          size: 24,
          color: '0F2347',
          font: 'Calibri',
        }),
      ],
    }),
    ...(kop.emailSekolah
      ? [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 20 },
            children: [
              new TextRun({
                text: `Email : ${kop.emailSekolah}`,
                size: 17,
                color: '334155',
                font: 'Calibri',
              }),
            ],
          }),
        ]
      : []),
    ...(kop.alamatLengkap
      ? [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `Alamat: ${kop.alamatLengkap}`,
                size: 17,
                color: '334155',
                font: 'Calibri',
              }),
            ],
          }),
        ]
      : []),
  ];

  return [
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      columnWidths: [1400, 6800, 1400],
      rows: [
        new TableRow({
          children: [
            new TableCell({
              borders: kopBorders,
              width: { size: 15, type: WidthType.PERCENTAGE },
              children: leftCellChildren,
            }),
            new TableCell({
              borders: kopBorders,
              width: { size: 70, type: WidthType.PERCENTAGE },
              children: centerChildren,
            }),
            new TableCell({
              borders: kopBorders,
              width: { size: 15, type: WidthType.PERCENTAGE },
              children: rightCellChildren,
            }),
          ],
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80, after: 120 },
      children: [
        new TextRun({
          text: `NPSN: ${school.npsn || '-'}  |  Tahun Pelajaran: ${school.tahunPelajaran || '2025/2026'}`,
          bold: true,
          size: 18,
          color: '475569',
          font: 'Calibri',
        }),
      ],
    }),
  ];
}

export function buildSarprasWordDocument(
  items: SarprasItem[],
  school: SchoolProfile,
  jenisLaporan: JenisLaporan,
  approvedRepairs: RepairRequest[] = [],
): Document {
  const stats = computeStats(items);
  const tanggalCetak = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const judulLaporan =
    jenisLaporan === 'kategori'
      ? 'LAPORAN REKAPITULASI SARANA DAN PRASARANA PER KATEGORI'
      : jenisLaporan === 'ruangan'
        ? 'LAPORAN REKAPITULASI SARANA DAN PRASARANA PER RUANGAN / LOKASI'
        : jenisLaporan === 'rusak'
          ? 'LAPORAN BARANG RUSAK & PRIORITAS PERBAIKAN SARANA PRASARANA'
          : 'LAPORAN PENGAJUAN PERBAIKAN SARANA PRASARANA YANG DISETUJUI KEPALA SEKOLAH';

  let tableRows: TableRow[] = [];
  let columnWidths: number[] = [];

  if (jenisLaporan === 'kategori' || jenisLaporan === 'ruangan') {
    columnWidths = [600, 2600, 950, 950, 850, 1050, 1050, 1750];
    const grouped = groupSarprasByField(
      items,
      jenisLaporan === 'kategori' ? 'kategori' : 'ruangan',
    );
    tableRows = [
      new TableRow({
        tableHeader: true,
        children: [
          makeHeaderCell('No', AlignmentType.CENTER),
          makeHeaderCell(
            jenisLaporan === 'kategori' ? 'Kategori Barang' : 'Ruangan / Lokasi',
          ),
          makeHeaderCell('Jml Jenis', AlignmentType.RIGHT),
          makeHeaderCell('Total Unit', AlignmentType.RIGHT),
          makeHeaderCell('Baik', AlignmentType.RIGHT),
          makeHeaderCell('Rusak Ringan', AlignmentType.RIGHT),
          makeHeaderCell('Rusak Berat', AlignmentType.RIGHT),
          makeHeaderCell('Total Nilai Aset', AlignmentType.RIGHT),
        ],
      }),
      ...grouped.map(
        (row, idx) =>
          new TableRow({
            children: [
              makeBodyCell(String(idx + 1), AlignmentType.CENTER),
              makeBodyCell(row.namaGrup, AlignmentType.LEFT, true),
              makeBodyCell(String(row.jumlahJenis), AlignmentType.RIGHT),
              makeBodyCell(String(row.totalUnit), AlignmentType.RIGHT),
              makeBodyCell(String(row.baik), AlignmentType.RIGHT),
              makeBodyCell(String(row.rusakRingan), AlignmentType.RIGHT),
              makeBodyCell(String(row.rusakBerat), AlignmentType.RIGHT),
              makeBodyCell(formatRupiah(row.totalNilai), AlignmentType.RIGHT),
            ],
          }),
      ),
      new TableRow({
        children: [
          makeBodyCell('', AlignmentType.CENTER, true, 'F1F5F9'),
          makeBodyCell('TOTAL KESELURUHAN', AlignmentType.LEFT, true, 'F1F5F9'),
          makeBodyCell(
            String(stats.totalJenis),
            AlignmentType.RIGHT,
            true,
            'F1F5F9',
          ),
          makeBodyCell(
            String(stats.totalUnit),
            AlignmentType.RIGHT,
            true,
            'F1F5F9',
          ),
          makeBodyCell(
            String(stats.kondisiBaikUnit),
            AlignmentType.RIGHT,
            true,
            'F1F5F9',
          ),
          makeBodyCell(
            String(stats.rusakRinganUnit),
            AlignmentType.RIGHT,
            true,
            'F1F5F9',
          ),
          makeBodyCell(
            String(stats.rusakBeratUnit),
            AlignmentType.RIGHT,
            true,
            'F1F5F9',
          ),
          makeBodyCell(
            formatRupiah(stats.totalNilaiAset),
            AlignmentType.RIGHT,
            true,
            'F1F5F9',
          ),
        ],
      }),
    ];
  } else if (jenisLaporan === 'rusak') {
    columnWidths = [550, 1250, 1600, 1150, 800, 1050, 750, 1450, 1200];
    const damaged = getDamagedItems(items);
    const bodyRows =
      damaged.length === 0
        ? [
            new TableRow({
              children: [
                makeBodyCell('-', AlignmentType.CENTER),
                makeBodyCell('-'),
                makeBodyCell('Seluruh barang dalam kondisi Baik'),
                makeBodyCell('-'),
                makeBodyCell('0', AlignmentType.RIGHT),
                makeBodyCell('Baik'),
                makeBodyCell('0%', AlignmentType.RIGHT),
                makeBodyCell('Tidak ada kerusakan tercatat'),
                makeBodyCell(formatRupiah(0), AlignmentType.RIGHT),
              ],
            }),
          ]
        : damaged.map(
            (item, idx) =>
              new TableRow({
                children: [
                  makeBodyCell(String(idx + 1), AlignmentType.CENTER),
                  makeBodyCell(item.kodeBarang),
                  makeBodyCell(item.namaBarang, AlignmentType.LEFT, true),
                  makeBodyCell(item.ruangan),
                  makeBodyCell(`${item.jumlah} ${item.satuan}`, AlignmentType.RIGHT),
                  makeBodyCell(item.kondisi),
                  makeBodyCell(`${item.urgensiPerbaikan}%`, AlignmentType.RIGHT),
                  makeBodyCell(item.keterangan || '-'),
                  makeBodyCell(formatRupiah(item.totalHarga), AlignmentType.RIGHT),
                ],
              }),
          );

    tableRows = [
      new TableRow({
        tableHeader: true,
        children: [
          makeHeaderCell('No', AlignmentType.CENTER),
          makeHeaderCell('Kode / NUP'),
          makeHeaderCell('Nama Barang'),
          makeHeaderCell('Ruangan'),
          makeHeaderCell('Jml', AlignmentType.RIGHT),
          makeHeaderCell('Kondisi'),
          makeHeaderCell('Urgensi', AlignmentType.RIGHT),
          makeHeaderCell('Riwayat / Keterangan'),
          makeHeaderCell('Nilai Aset', AlignmentType.RIGHT),
        ],
      }),
      ...bodyRows,
    ];
  } else {
    columnWidths = [550, 1050, 1450, 1100, 1750, 850, 1200, 1650];
    const totalBiaya = approvedRepairs.reduce((s, r) => s + r.estimasiBiaya, 0);
    const bodyRows =
      approvedRepairs.length === 0
        ? [
            new TableRow({
              children: [
                makeBodyCell('-', AlignmentType.CENTER),
                makeBodyCell('-'),
                makeBodyCell('Belum ada pengajuan perbaikan yang disetujui Kepsek'),
                makeBodyCell('-'),
                makeBodyCell('-'),
                makeBodyCell('-'),
                makeBodyCell(formatRupiah(0), AlignmentType.RIGHT),
                makeBodyCell('-'),
              ],
            }),
          ]
        : approvedRepairs.map(
            (r, idx) =>
              new TableRow({
                children: [
                  makeBodyCell(String(idx + 1), AlignmentType.CENTER),
                  makeBodyCell(r.tanggalPengajuan),
                  makeBodyCell(r.namaBarang, AlignmentType.LEFT, true),
                  makeBodyCell(r.ruangan),
                  makeBodyCell(`${r.judulPengajuan} (${r.deskripsiKerusakan})`),
                  makeBodyCell(r.prioritas),
                  makeBodyCell(formatRupiah(r.estimasiBiaya), AlignmentType.RIGHT),
                  makeBodyCell(r.catatanKepsek || r.status),
                ],
              }),
          );

    tableRows = [
      new TableRow({
        tableHeader: true,
        children: [
          makeHeaderCell('No', AlignmentType.CENTER),
          makeHeaderCell('Tanggal'),
          makeHeaderCell('Nama Barang'),
          makeHeaderCell('Ruangan'),
          makeHeaderCell('Uraian Perbaikan'),
          makeHeaderCell('Prioritas'),
          makeHeaderCell('Estimasi Biaya', AlignmentType.RIGHT),
          makeHeaderCell('Catatan Kepsek / Status'),
        ],
      }),
      ...bodyRows,
      new TableRow({
        children: [
          makeBodyCell('', AlignmentType.CENTER, true, 'F1F5F9'),
          makeBodyCell('', AlignmentType.LEFT, true, 'F1F5F9'),
          makeBodyCell('TOTAL ESTIMASI BIAYA', AlignmentType.LEFT, true, 'F1F5F9'),
          makeBodyCell('', AlignmentType.LEFT, true, 'F1F5F9'),
          makeBodyCell('', AlignmentType.LEFT, true, 'F1F5F9'),
          makeBodyCell('', AlignmentType.LEFT, true, 'F1F5F9'),
          makeBodyCell(formatRupiah(totalBiaya), AlignmentType.RIGHT, true, 'F1F5F9'),
          makeBodyCell(`${approvedRepairs.length} pengajuan disetujui`, AlignmentType.LEFT, true, 'F1F5F9'),
        ],
      }),
    ];
  }

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 900, right: 900, bottom: 900, left: 900 },
          },
        },
        children: [
          ...buildKopElements(school),

          // Judul Laporan
          new Paragraph({
            alignment: AlignmentType.CENTER,
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 200 },
            children: [
              new TextRun({
                text: judulLaporan,
                bold: true,
                size: 24,
                color: '0F2347',
                font: 'Calibri',
              }),
            ],
          }),

          // Pendahuluan
          new Paragraph({
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: 'I. PENDAHULUAN',
                bold: true,
                size: 21,
                color: '0F2347',
                font: 'Calibri',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 200 },
            children: [
              new TextRun({
                text:
                  jenisLaporan === 'perbaikan_disetujui'
                    ? `Laporan pengajuan perbaikan sarana prasarana ${school.namaSekolah || 'Sekolah'} Tahun Pelajaran ${school.tahunPelajaran || '2025/2026'} ini memuat daftar usulan perbaikan aset sekolah yang telah diverifikasi dan disetujui oleh Kepala Sekolah. Tercatat sebanyak ${approvedRepairs.length} pengajuan perbaikan disetujui dengan total estimasi biaya sebesar ${formatRupiah(approvedRepairs.reduce((s, r) => s + r.estimasiBiaya, 0))}.`
                    : `Laporan inventarisasi dan pendataan sarana prasarana ${school.namaSekolah || 'Sekolah'} Tahun Pelajaran ${school.tahunPelajaran || '2025/2026'} ini disusun sebagai bahan pertanggungjawaban aset sekolah serta kelengkapan administrasi audit dana BOS dan DAK. Berdasarkan hasil pendataan pada sistem SIPRAS, tercatat sebanyak ${stats.totalJenis} jenis barang (${stats.totalUnit} unit/buah) dengan rincian ${stats.kondisiBaikUnit} unit dalam kondisi Baik, ${stats.rusakRinganUnit} unit kondisi Rusak Ringan, dan ${stats.rusakBeratUnit} unit kondisi Rusak Berat, serta total nilai aset keseluruhan sebesar ${formatRupiah(stats.totalNilaiAset)}.`,
                size: 20,
                color: '1E293B',
                font: 'Calibri',
              }),
            ],
          }),

          // Tabel Rekap
          new Paragraph({
            spacing: { after: 120 },
            children: [
              new TextRun({
                text:
                  jenisLaporan === 'perbaikan_disetujui'
                    ? 'II. DAFTAR PENGAJUAN PERBAIKAN DISETUJUI KEPALA SEKOLAH'
                    : 'II. DATA REKAPITULASI SARANA & PRASARANA',
                bold: true,
                size: 21,
                color: '0F2347',
                font: 'Calibri',
              }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            columnWidths,
            rows: tableRows,
          }),

          // Penutup
          new Paragraph({
            spacing: { before: 240, after: 120 },
            children: [
              new TextRun({
                text: 'III. PENUTUP',
                bold: true,
                size: 21,
                color: '0F2347',
                font: 'Calibri',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 360 },
            children: [
              new TextRun({
                text:
                  jenisLaporan === 'perbaikan_disetujui'
                    ? `Demikian berita acara dan laporan pengajuan perbaikan sarana prasarana yang telah disetujui Kepala Sekolah ini disusun untuk dilaksanakan sesuai prioritas serta dipertanggungjawabkan dalam pengelolaan anggaran BOS dan DAK sekolah.`
                    : `Demikian laporan pendataan sarana dan prasarana sekolah ini dibuat dengan sebenar-benarnya sesuai kondisi fisik di lapangan untuk dipergunakan sebagaimana mestinya dalam perencanaan pemeliharaan, pengadaan, serta keperluan audit BOS dan DAK. Sebanyak ${stats.siapAuditCount} dari ${stats.totalJenis} item telah memiliki kelengkapan dokumen audit yang terverifikasi.`,
                size: 20,
                color: '1E293B',
                font: 'Calibri',
              }),
            ],
          }),

          // Tanda Tangan
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            columnWidths: [4800, 4800],
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    borders: NO_BORDERS,
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          new TextRun({
                            text: 'Mengetahui,',
                            size: 20,
                            font: 'Calibri',
                          }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 700 },
                        children: [
                          new TextRun({
                            text: 'Kepala Sekolah',
                            bold: true,
                            size: 20,
                            font: 'Calibri',
                          }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          new TextRun({
                            text:
                              school.namaKepalaSekolah ||
                              '__________________________',
                            bold: true,
                            underline: { type: UnderlineType.SINGLE },
                            size: 20,
                            font: 'Calibri',
                          }),
                        ],
                      }),
                      ...(school.nipKepalaSekolah
                        ? [
                            new Paragraph({
                              alignment: AlignmentType.CENTER,
                              children: [
                                new TextRun({
                                  text: `NIP. ${school.nipKepalaSekolah}`,
                                  size: 18,
                                  color: '475569',
                                  font: 'Calibri',
                                }),
                              ],
                            }),
                          ]
                        : []),
                    ],
                  }),
                  new TableCell({
                    borders: NO_BORDERS,
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          new TextRun({
                            text: `${tanggalCetak}`,
                            size: 20,
                            font: 'Calibri',
                          }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 700 },
                        children: [
                          new TextRun({
                            text: 'Operator Sarpras Sekolah',
                            bold: true,
                            size: 20,
                            font: 'Calibri',
                          }),
                        ],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          new TextRun({
                            text:
                              school.namaOperator || '__________________________',
                            bold: true,
                            underline: { type: UnderlineType.SINGLE },
                            size: 20,
                            font: 'Calibri',
                          }),
                        ],
                      }),
                      ...(school.nipOperator
                        ? [
                            new Paragraph({
                              alignment: AlignmentType.CENTER,
                              children: [
                                new TextRun({
                                  text: `NIP. ${school.nipOperator}`,
                                  size: 18,
                                  color: '475569',
                                  font: 'Calibri',
                                }),
                              ],
                            }),
                          ]
                        : []),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });
}

export async function exportSarprasToWord(
  items: SarprasItem[],
  school: SchoolProfile,
  jenisLaporan: JenisLaporan,
  approvedRepairs: RepairRequest[] = [],
): Promise<void> {
  const doc = buildSarprasWordDocument(
    items,
    school,
    jenisLaporan,
    approvedRepairs,
  );
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = WORD_EXPORT_FILENAME;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
