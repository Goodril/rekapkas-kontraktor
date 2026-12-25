import ExcelJS from 'exceljs';
import { CATEGORIES } from '../data/seedData';
import { getTodayISO, safeFileSlug } from './formatters';
import { saveExcelFile } from './saveExcelFile';

const RUPIAH_FMT = '"Rp" #,##0';
const PCT_FMT = '0.0%';
const SLATE_HDR = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
const EMERALD_BANNER = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF059669' } };
const SUB_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
const ZEBRA_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
const DO_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
const KPI_BG = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
const DEP_BG = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };

const THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

function styleHeaderRow(row) {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10, name: 'Calibri' };
  row.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  row.height = 26;
  row.eachCell((cell) => {
    cell.fill = SLATE_HDR;
    cell.border = THIN_BORDER;
  });
}

function applyRowBorder(row, { total = false, zebra = false, titipanDo = false, deposit = false } = {}) {
  row.eachCell({ includeEmpty: false }, (cell) => {
    cell.border = THIN_BORDER;
    if (total) {
      cell.fill = SUB_FILL;
      cell.font = { bold: true, size: 10, color: { argb: 'FF0F172A' }, name: 'Calibri' };
    } else if (titipanDo) {
      cell.fill = DO_FILL;
      cell.font = { size: 10, color: { argb: 'FF78350F' }, name: 'Calibri' };
    } else if (deposit) {
      cell.fill = DEP_BG;
      cell.font = { size: 10, color: { argb: 'FF065F46' }, name: 'Calibri' };
    } else if (zebra) {
      cell.fill = ZEBRA_FILL;
      cell.font = { size: 10, color: { argb: 'FF1E293B' }, name: 'Calibri' };
    } else {
      cell.font = { size: 10, color: { argb: 'FF1E293B' }, name: 'Calibri' };
    }
  });
}

function autoFitColumns(sheet, minW = 12, maxW = 38) {
  sheet.columns.forEach((col) => {
    let maxLen = minW;
    col.eachCell({ includeEmpty: false }, (cell) => {
      let text = '';
      if (cell.value && typeof cell.value === 'object') {
        if (cell.value.formula) {
          text = cell.numFmt === PCT_FMT ? '100.0%' : 'Rp 999.999.999';
        } else if (cell.value.richText) {
          text = cell.value.richText.map((t) => t.text).join('');
        }
      } else {
        text = String(cell.value ?? '');
      }
      maxLen = Math.max(maxLen, Math.min(maxW, text.length + 4));
    });
    col.width = maxLen;
  });
}

function realNominal(e) {
  const raw = Number(e?.total || 0);
  if (raw > 0) return raw;
  const qty = Number(e?.qty || 1);
  const hrg = Number(e?.hargaSatuan || 0);
  return hrg > 0 ? Math.round(qty * hrg) : 0;
}

export async function exportRekapExcel({ project = {}, entries = [] }) {
  const projectName = String(project?.namaProyek || 'Proyek Baru').trim() || 'Proyek Baru';
  const lokasi = String(project?.lokasi || '-').trim() || '-';
  const periode = String(project?.periode || '-').trim() || '-';

  const wb = new ExcelJS.Workbook();
  wb.creator = 'RekapKas Kontraktor v2';
  wb.created = new Date();

  const sorted = [...entries].sort((a, b) => {
    const cmp = String(a.tanggal || '').localeCompare(String(b.tanggal || ''));
    if (cmp !== 0) return cmp;
    return Number(a.week || 1) - Number(b.week || 1);
  });
  const weeks = [...new Set(sorted.map((e) => Number(e.week || 1)))].sort((a, b) => a - b);

  // ── 1. RINGKASAN_ARUS_KAS ──
  const wsCash = wb.addWorksheet('RINGKASAN_ARUS_KAS', {
    views: [{ state: 'frozen', ySplit: 10 }],
  });
  wsCash.mergeCells('A1:H1');
  const titleCell = wsCash.getCell('A1');
  titleCell.value = `LAPORAN ARUS KAS — ${projectName.toUpperCase()}`;
  titleCell.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' }, name: 'Calibri' };
  titleCell.fill = EMERALD_BANNER;
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  wsCash.getRow(1).height = 30;

  wsCash.mergeCells('A2:H2');
  const subCell = wsCash.getCell('A2');
  subCell.value = `Lokasi: ${lokasi}   |   Periode: ${periode}   |   Dicetak: ${new Date().toLocaleDateString('id-ID')}`;
  subCell.font = { italic: true, size: 10, color: { argb: 'FF475569' }, name: 'Calibri' };
  subCell.alignment = { vertical: 'middle', indent: 1 };
  wsCash.getRow(2).height = 20;

  const cashHeaders = [
    'Tanggal',
    'Uraian',
    'Kategori',
    'Supplier',
    'Kas Masuk',
    'Kas Keluar',
    'Saldo Berjalan',
    'Keterangan / Status',
  ];
  const cashHeaderRow = wsCash.getRow(10);
  cashHeaders.forEach((h, i) => (cashHeaderRow.getCell(i + 1).value = h));
  styleHeaderRow(cashHeaderRow);

  let rowIdx = 11;
  if (sorted.length === 0) {
    const emptyRow = wsCash.getRow(rowIdx);
    emptyRow.getCell(1).value = '-';
    emptyRow.getCell(2).value = 'Belum ada transaksi tercatat';
    emptyRow.getCell(5).value = 0;
    emptyRow.getCell(6).value = 0;
    emptyRow.getCell(7).value = { formula: `E${rowIdx}-F${rowIdx}` };
    [5, 6, 7].forEach((c) => (emptyRow.getCell(c).numFmt = RUPIAH_FMT));
    applyRowBorder(emptyRow);
    rowIdx++;
  } else {
    sorted.forEach((e, idx) => {
      const val = realNominal(e);
      const isDeposit = e.type === 'deposit';
      const isDo = !isDeposit && Boolean(e.titipanDo);
      const kasMasuk = isDeposit ? val : 0;
      const kasKeluar = !isDeposit && !isDo ? val : 0;

      const r = wsCash.getRow(rowIdx);
      r.getCell(1).value = e.tanggal || '-';
      r.getCell(2).value = isDo ? `${e.nama} [TITIPAN DO]` : e.nama;
      r.getCell(3).value = e.kategori || '-';
      r.getCell(4).value = e.supplier || '-';
      r.getCell(5).value = kasMasuk;
      r.getCell(6).value = kasKeluar;
      r.getCell(7).value =
        idx === 0
          ? { formula: `E${rowIdx}-F${rowIdx}` }
          : { formula: `G${rowIdx - 1}+E${rowIdx}-F${rowIdx}` };
      r.getCell(8).value = isDo
        ? `Titipan DO (Nilai Rp ${val.toLocaleString('id-ID')})${e.keterangan ? ' — ' + e.keterangan : ''}`
        : isDeposit
          ? e.keterangan || 'Deposit'
          : e.keterangan || '';

      [5, 6, 7].forEach((c) => (r.getCell(c).numFmt = RUPIAH_FMT));
      applyRowBorder(r, { titipanDo: isDo, deposit: isDeposit, zebra: idx % 2 === 1 });
      rowIdx++;
    });
  }

  const lastCashRow = Math.max(11, rowIdx - 1);
  const totalCashRow = wsCash.getRow(rowIdx);
  totalCashRow.getCell(2).value = 'TOTAL ARUS KAS EFEKTIF';
  totalCashRow.getCell(5).value = { formula: `SUM(E11:E${lastCashRow})` };
  totalCashRow.getCell(6).value = { formula: `SUM(F11:F${lastCashRow})` };
  totalCashRow.getCell(7).value = { formula: `E${rowIdx}-F${rowIdx}` };
  [5, 6, 7].forEach((c) => (totalCashRow.getCell(c).numFmt = RUPIAH_FMT));
  totalCashRow.height = 22;
  applyRowBorder(totalCashRow, { total: true });

  // KPI Card Block (rows 4-7)
  const doTotal = sorted
    .filter((e) => e.type !== 'deposit' && e.titipanDo)
    .reduce((sum, e) => sum + realNominal(e), 0);

  const kpiItems = [
    [4, 'Total Deposit (Kas Masuk)', { formula: `E${rowIdx}` }, 'FF065F46'],
    [5, 'Total Pengeluaran Efektif', { formula: `F${rowIdx}` }, 'FFBE123C'],
    [6, 'Saldo Akhir Proyek', { formula: `G${rowIdx}` }, 'FF0F172A'],
    [7, 'Total Titipan DO (Dikecualikan)', doTotal, 'FF92400E'],
  ];
  kpiItems.forEach(([rNum, label, val, colorArgb]) => {
    const lblCell = wsCash.getCell(`A${rNum}`);
    const valCell = wsCash.getCell(`B${rNum}`);
    lblCell.value = label;
    wsCash.mergeCells(`B${rNum}:C${rNum}`);
    valCell.value = val;
    valCell.numFmt = RUPIAH_FMT;
    lblCell.font = { bold: true, size: 10, color: { argb: 'FF334155' }, name: 'Calibri' };
    valCell.font = { bold: true, size: 11, color: { argb: colorArgb }, name: 'Calibri' };
    lblCell.fill = rNum === 7 ? DO_FILL : KPI_BG;
    valCell.fill = rNum === 7 ? DO_FILL : KPI_BG;
    wsCash.getCell(`C${rNum}`).fill = rNum === 7 ? DO_FILL : KPI_BG;
    lblCell.border = THIN_BORDER;
    valCell.border = THIN_BORDER;
    wsCash.getCell(`C${rNum}`).border = THIN_BORDER;
    wsCash.getRow(rNum).height = 20;
  });

  wsCash.autoFilter = { from: 'A10', to: `H${lastCashRow}` };
  autoFitColumns(wsCash, 13, 40);
  wsCash.getColumn(1).width = 16;
  wsCash.getColumn(2).width = Math.max(wsCash.getColumn(2).width || 24, 30);

  // ── 2. REKAP_PENGELUARAN ──
  const wsRekap = wb.addWorksheet('REKAP_PENGELUARAN', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  const rekapHeaders = [
    'Minggu',
    'Material & Operasional',
    'Upah',
    'Total Pengeluaran Efektif',
    'Titipan DO (Info)',
  ];
  const rHdr = wsRekap.getRow(1);
  rekapHeaders.forEach((h, i) => (rHdr.getCell(i + 1).value = h));
  styleHeaderRow(rHdr);

  if (weeks.length === 0) {
    const emptyR = wsRekap.getRow(2);
    emptyR.getCell(1).value = 'Minggu 1';
    [2, 3, 5].forEach((c) => (emptyR.getCell(c).value = 0));
    emptyR.getCell(4).value = { formula: 'B2+C2' };
    [2, 3, 4, 5].forEach((c) => (emptyR.getCell(c).numFmt = RUPIAH_FMT));
    applyRowBorder(emptyR);
  } else {
    weeks.forEach((w, idx) => {
      const rowNum = idx + 2;
      const wEntries = sorted.filter((e) => Number(e.week || 1) === w && e.type !== 'deposit');
      const matOps = wEntries
        .filter((e) => !e.titipanDo && e.type !== 'wage')
        .reduce((s, e) => s + realNominal(e), 0);
      const wage = wEntries
        .filter((e) => !e.titipanDo && e.type === 'wage')
        .reduce((s, e) => s + realNominal(e), 0);
      const doInfo = wEntries
        .filter((e) => e.titipanDo)
        .reduce((s, e) => s + realNominal(e), 0);

      const row = wsRekap.getRow(rowNum);
      row.getCell(1).value = `Minggu ${w}`;
      row.getCell(2).value = matOps;
      row.getCell(3).value = wage;
      row.getCell(4).value = { formula: `B${rowNum}+C${rowNum}` };
      row.getCell(5).value = doInfo;
      [2, 3, 4, 5].forEach((c) => (row.getCell(c).numFmt = RUPIAH_FMT));
      applyRowBorder(row, { zebra: idx % 2 === 1 });
    });
  }

  const rekapLast = Math.max(2, weeks.length + 1);
  const rekapTotal = wsRekap.getRow(rekapLast + 1);
  rekapTotal.getCell(1).value = 'GRAND TOTAL';
  rekapTotal.getCell(2).value = { formula: `SUM(B2:B${rekapLast})` };
  rekapTotal.getCell(3).value = { formula: `SUM(C2:C${rekapLast})` };
  rekapTotal.getCell(4).value = { formula: `SUM(D2:D${rekapLast})` };
  rekapTotal.getCell(5).value = { formula: `SUM(E2:E${rekapLast})` };
  [2, 3, 4, 5].forEach((c) => (rekapTotal.getCell(c).numFmt = RUPIAH_FMT));
  applyRowBorder(rekapTotal, { total: true });
  autoFitColumns(wsRekap, 14, 34);

  // ── 3. REKAP_KATEGORI ──
  const wsCat = wb.addWorksheet('REKAP_KATEGORI', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  const catHeaders = ['Kategori', 'Jml Transaksi', 'Pengeluaran Efektif', 'Porsi (%)', 'Titipan DO (Info)'];
  const cHdr = wsCat.getRow(1);
  catHeaders.forEach((h, i) => (cHdr.getCell(i + 1).value = h));
  styleHeaderRow(cHdr);

  const catTotalRowIdx = CATEGORIES.length + 2;
  CATEGORIES.forEach((cat, idx) => {
    const rNum = idx + 2;
    const catItems = sorted.filter((e) => e.type !== 'deposit' && e.kategori === cat);
    const eff = catItems.filter((e) => !e.titipanDo).reduce((s, e) => s + realNominal(e), 0);
    const doVal = catItems.filter((e) => e.titipanDo).reduce((s, e) => s + realNominal(e), 0);
    const row = wsCat.getRow(rNum);
    row.getCell(1).value = cat;
    row.getCell(2).value = catItems.length;
    row.getCell(3).value = eff;
    row.getCell(4).value = { formula: `IF($C$${catTotalRowIdx}>0,C${rNum}/$C$${catTotalRowIdx},0)` };
    row.getCell(5).value = doVal;
    row.getCell(3).numFmt = RUPIAH_FMT;
    row.getCell(4).numFmt = PCT_FMT;
    row.getCell(5).numFmt = RUPIAH_FMT;
    applyRowBorder(row, { zebra: idx % 2 === 1 });
  });
  const catGrand = wsCat.getRow(catTotalRowIdx);
  catGrand.getCell(1).value = 'GRAND TOTAL';
  catGrand.getCell(2).value = { formula: `SUM(B2:B${catTotalRowIdx - 1})` };
  catGrand.getCell(3).value = { formula: `SUM(C2:C${catTotalRowIdx - 1})` };
  catGrand.getCell(4).value = { formula: `SUM(D2:D${catTotalRowIdx - 1})` };
  catGrand.getCell(5).value = { formula: `SUM(E2:E${catTotalRowIdx - 1})` };
  catGrand.getCell(3).numFmt = RUPIAH_FMT;
  catGrand.getCell(4).numFmt = PCT_FMT;
  catGrand.getCell(5).numFmt = RUPIAH_FMT;
  applyRowBorder(catGrand, { total: true });
  autoFitColumns(wsCat, 14, 34);

  // ── 4. MINGGU_1 .. MINGGU_N ──
  weeks.forEach((w) => {
    const wsW = wb.addWorksheet(`MINGGU_${w}`, {
      views: [{ state: 'frozen', ySplit: 1 }],
    });
    const headers = [
      'No',
      'Tanggal',
      'Ref',
      'Supplier',
      'Uraian',
      'Kategori',
      'Qty',
      'Satuan',
      'Harga Satuan',
      'Total',
      'Status',
      'Keterangan',
    ];
    const hRow = wsW.getRow(1);
    headers.forEach((h, i) => (hRow.getCell(i + 1).value = h));
    styleHeaderRow(hRow);

    const wItems = sorted.filter((e) => Number(e.week || 1) === w);
    let rNum = 2;
    wItems.forEach((item, i) => {
      const val = realNominal(item);
      const isDeposit = item.type === 'deposit';
      const isDo = !isDeposit && Boolean(item.titipanDo);
      const row = wsW.getRow(rNum);
      row.getCell(1).value = i + 1;
      row.getCell(2).value = item.tanggal || '-';
      row.getCell(3).value = item.refNo || '-';
      row.getCell(4).value = item.supplier || '-';
      row.getCell(5).value = item.nama;
      row.getCell(6).value = item.kategori;
      row.getCell(7).value = Number(item.qty || 1);
      row.getCell(8).value = item.satuan || 'pcs';
      row.getCell(9).value = Number(item.hargaSatuan || 0);
      row.getCell(10).value = val;
      row.getCell(11).value = isDeposit ? 'Deposit' : isDo ? 'Titipan DO' : 'Pengeluaran';
      row.getCell(12).value = item.keterangan || '';
      row.getCell(9).numFmt = RUPIAH_FMT;
      row.getCell(10).numFmt = RUPIAH_FMT;
      applyRowBorder(row, { titipanDo: isDo, deposit: isDeposit, zebra: i % 2 === 1 });
      rNum++;
    });

    const endRow = Math.max(2, rNum - 1);
    const subRow = wsW.getRow(rNum);
    subRow.getCell(5).value = 'SUBTOTAL PENGELUARAN EFEKTIF (TANPA TITIPAN DO)';
    subRow.getCell(10).value = { formula: `SUMIF(K2:K${endRow},"Pengeluaran",J2:J${endRow})` };
    subRow.getCell(10).numFmt = RUPIAH_FMT;
    applyRowBorder(subRow, { total: true });

    const doInfoRow = wsW.getRow(rNum + 1);
    doInfoRow.getCell(5).value = 'INFO TITIPAN DO (DIKECUALIKAN DARI TOTAL)';
    doInfoRow.getCell(10).value = { formula: `SUMIF(K2:K${endRow},"Titipan DO",J2:J${endRow})` };
    doInfoRow.getCell(10).numFmt = RUPIAH_FMT;
    applyRowBorder(doInfoRow, { titipanDo: true });
    wsW.getCell(`E${rNum + 1}`).font = { bold: true, size: 10, color: { argb: 'FF92400E' } };
    wsW.getCell(`J${rNum + 1}`).font = { bold: true, size: 10, color: { argb: 'FF92400E' } };

    wsW.autoFilter = { from: 'A1', to: `L${endRow}` };
    autoFitColumns(wsW, 10, 38);
  });

  // ── 5. DATA_SUPPLIER ──
  const wsSup = wb.addWorksheet('DATA_SUPPLIER', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  const supHeaders = [
    'Supplier',
    'Jml Transaksi',
    'Pengeluaran Efektif',
    'Total Titipan DO',
    'Nilai Bruto (Efektif + DO)',
  ];
  const sHdr = wsSup.getRow(1);
  supHeaders.forEach((h, i) => (sHdr.getCell(i + 1).value = h));
  styleHeaderRow(sHdr);

  const suppliers = [
    ...new Set(sorted.filter((e) => e.type !== 'deposit').map((e) => e.supplier || 'Umum')),
  ].sort();

  if (suppliers.length === 0) {
    const emptyS = wsSup.getRow(2);
    emptyS.getCell(1).value = '-';
    emptyS.getCell(2).value = 0;
    emptyS.getCell(3).value = 0;
    emptyS.getCell(4).value = 0;
    emptyS.getCell(5).value = { formula: 'C2+D2' };
    [3, 4, 5].forEach((c) => (emptyS.getCell(c).numFmt = RUPIAH_FMT));
    applyRowBorder(emptyS);
  } else {
    suppliers.forEach((sup, idx) => {
      const rNum = idx + 2;
      const items = sorted.filter((e) => e.type !== 'deposit' && (e.supplier || 'Umum') === sup);
      const eff = items.filter((e) => !e.titipanDo).reduce((s, e) => s + realNominal(e), 0);
      const doVal = items.filter((e) => e.titipanDo).reduce((s, e) => s + realNominal(e), 0);
      const row = wsSup.getRow(rNum);
      row.getCell(1).value = sup;
      row.getCell(2).value = items.length;
      row.getCell(3).value = eff;
      row.getCell(4).value = doVal;
      row.getCell(5).value = { formula: `C${rNum}+D${rNum}` };
      [3, 4, 5].forEach((c) => (row.getCell(c).numFmt = RUPIAH_FMT));
      applyRowBorder(row, { zebra: idx % 2 === 1 });
    });
  }

  const supLast = Math.max(2, suppliers.length + 1);
  const supTotal = wsSup.getRow(supLast + 1);
  supTotal.getCell(1).value = 'GRAND TOTAL';
  supTotal.getCell(2).value = { formula: `SUM(B2:B${supLast})` };
  supTotal.getCell(3).value = { formula: `SUM(C2:C${supLast})` };
  supTotal.getCell(4).value = { formula: `SUM(D2:D${supLast})` };
  supTotal.getCell(5).value = { formula: `SUM(E2:E${supLast})` };
  [3, 4, 5].forEach((c) => (supTotal.getCell(c).numFmt = RUPIAH_FMT));
  applyRowBorder(supTotal, { total: true });
  autoFitColumns(wsSup, 14, 38);

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const slug = safeFileSlug(projectName);
  const stamp = getTodayISO();
  await saveExcelFile(blob, `RekapKas_${slug}_${stamp}.xlsx`);
}
