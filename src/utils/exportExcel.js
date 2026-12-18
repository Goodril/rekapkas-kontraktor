import ExcelJS from 'exceljs';

const RUPIAH_FMT = '"Rp" #,##0';
const NAVY_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
const SUB_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
const DO_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
const THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

function styleHeaderRow(row) {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
  row.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  row.height = 24;
  row.eachCell((cell) => {
    cell.fill = NAVY_FILL;
    cell.border = THIN_BORDER;
  });
}

function applyBorders(row, isTotal = false) {
  row.eachCell((cell) => {
    cell.border = THIN_BORDER;
    if (isTotal) {
      cell.fill = SUB_FILL;
      cell.font = { bold: true, size: 10 };
    }
  });
}

function autoFitColumns(sheet, minW = 12, maxW = 36) {
  sheet.columns.forEach((col) => {
    let maxLen = minW;
    col.eachCell({ includeEmpty: false }, (cell) => {
      const val = cell.value && typeof cell.value === 'object' && cell.value.formula
        ? 'Rp 999.999.999'
        : String(cell.value ?? '');
      maxLen = Math.max(maxLen, Math.min(maxW, val.length + 3));
    });
    col.width = maxLen;
  });
}

export async function exportRekapExcel({ project, entries }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'RekapKas Kontraktor';
  wb.created = new Date();

  const sorted = [...entries].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const weeks = [...new Set(sorted.map((e) => e.week || 1))].sort((a, b) => a - b);

  // 1. RINGKASAN_ARUS_KAS
  const wsCash = wb.addWorksheet('RINGKASAN_ARUS_KAS', { views: [{ state: 'frozen', ySplit: 11 }] });
  wsCash.mergeCells('A1:G1');
  wsCash.getCell('A1').value = `LAPORAN ARUS KAS — ${project.namaProyek.toUpperCase()}`;
  wsCash.getCell('A1').font = { bold: true, size: 14, color: { argb: 'FF0F172A' } };
  wsCash.getCell('A2').value = `Lokasi: ${project.lokasi} | Periode: ${project.periode} | Cetak: ${new Date().toLocaleDateString('id-ID')}`;

  const cashHeaders = ['Tanggal', 'Uraian', 'Kategori', 'Supplier', 'Kas Masuk', 'Kas Keluar', 'Saldo Berjalan'];
  const cashHeaderRow = wsCash.getRow(10);
  cashHeaders.forEach((h, i) => (cashHeaderRow.getCell(i + 1).value = h));
  styleHeaderRow(cashHeaderRow);

  let rowIdx = 11;
  sorted.forEach((e, idx) => {
    const isDeposit = e.type === 'deposit';
    const isEffectiveExpense = !isDeposit && !e.titipanDo;
    const kasMasuk = isDeposit ? Number(e.total || 0) : 0;
    const kasKeluar = isEffectiveExpense ? Number(e.total || 0) : 0;

    const r = wsCash.getRow(rowIdx);
    r.getCell(1).value = e.tanggal;
    r.getCell(2).value = e.titipanDo ? `${e.nama} [TITIPAN DO]` : e.nama;
    r.getCell(3).value = e.kategori;
    r.getCell(4).value = e.supplier;
    r.getCell(5).value = kasMasuk;
    r.getCell(6).value = kasKeluar;
    r.getCell(7).value = idx === 0
      ? { formula: `E${rowIdx}-F${rowIdx}` }
      : { formula: `G${rowIdx - 1}+E${rowIdx}-F${rowIdx}` };

    r.getCell(5).numFmt = RUPIAH_FMT;
    r.getCell(6).numFmt = RUPIAH_FMT;
    r.getCell(7).numFmt = RUPIAH_FMT;
    applyBorders(r);
    if (e.titipanDo) r.eachCell((c) => (c.fill = DO_FILL));
    rowIdx++;
  });

  const lastCashRow = Math.max(11, rowIdx - 1);
  const totalCashRow = wsCash.getRow(rowIdx);
  totalCashRow.getCell(2).value = 'TOTAL ARUS KAS EFEKTIF';
  totalCashRow.getCell(5).value = { formula: `SUM(E11:E${lastCashRow})` };
  totalCashRow.getCell(6).value = { formula: `SUM(F11:F${lastCashRow})` };
  totalCashRow.getCell(7).value = { formula: `E${rowIdx}-F${rowIdx}` };
  totalCashRow.getCell(5).numFmt = RUPIAH_FMT;
  totalCashRow.getCell(6).numFmt = RUPIAH_FMT;
  totalCashRow.getCell(7).numFmt = RUPIAH_FMT;
  applyBorders(totalCashRow, true);

  // KPI di baris 4-7
  wsCash.getCell('A4').value = 'Total Deposit';
  wsCash.getCell('B4').value = { formula: `E${rowIdx}` };
  wsCash.getCell('B4').numFmt = RUPIAH_FMT;
  wsCash.getCell('A5').value = 'Total Pengeluaran Efektif';
  wsCash.getCell('B5').value = { formula: `F${rowIdx}` };
  wsCash.getCell('B5').numFmt = RUPIAH_FMT;
  wsCash.getCell('A6').value = 'Saldo Akhir';
  wsCash.getCell('B6').value = { formula: `G${rowIdx}` };
  wsCash.getCell('B6').numFmt = RUPIAH_FMT;
  const doTotal = sorted.filter((e) => e.titipanDo).reduce((s, e) => s + Number(e.total || 0), 0);
  wsCash.getCell('A7').value = 'Total Titipan DO (Dikecualikan)';
  wsCash.getCell('B7').value = doTotal;
  wsCash.getCell('B7').numFmt = RUPIAH_FMT;
  autoFitColumns(wsCash);

  // 2. REKAP_PENGELUARAN
  const wsRekap = wb.addWorksheet('REKAP_PENGELUARAN', { views: [{ state: 'frozen', ySplit: 2 }] });
  const rekapHeaders = ['Minggu', 'Material & Operasional', 'Upah', 'Total Pengeluaran Efektif', 'Titipan DO (Info)'];
  const rHdr = wsRekap.getRow(1);
  rekapHeaders.forEach((h, i) => (rHdr.getCell(i + 1).value = h));
  styleHeaderRow(rHdr);

  weeks.forEach((w, idx) => {
    const rowNum = idx + 2;
    const wEntries = sorted.filter((e) => (e.week || 1) === w && e.type !== 'deposit');
    const matOps = wEntries.filter((e) => !e.titipanDo && e.type !== 'wage').reduce((s, e) => s + Number(e.total || 0), 0);
    const wage = wEntries.filter((e) => !e.titipanDo && e.type === 'wage').reduce((s, e) => s + Number(e.total || 0), 0);
    const doInfo = wEntries.filter((e) => e.titipanDo).reduce((s, e) => s + Number(e.total || 0), 0);

    const row = wsRekap.getRow(rowNum);
    row.getCell(1).value = `Minggu ${w}`;
    row.getCell(2).value = matOps;
    row.getCell(3).value = wage;
    row.getCell(4).value = { formula: `B${rowNum}+C${rowNum}` };
    row.getCell(5).value = doInfo;
    [2, 3, 4, 5].forEach((c) => (row.getCell(c).numFmt = RUPIAH_FMT));
    applyBorders(row);
  });

  const rekapLast = Math.max(2, weeks.length + 1);
  const rekapTotal = wsRekap.getRow(rekapLast + 1);
  rekapTotal.getCell(1).value = 'GRAND TOTAL';
  rekapTotal.getCell(2).value = { formula: `SUM(B2:B${rekapLast})` };
  rekapTotal.getCell(3).value = { formula: `SUM(C2:C${rekapLast})` };
  rekapTotal.getCell(4).value = { formula: `SUM(D2:D${rekapLast})` };
  rekapTotal.getCell(5).value = { formula: `SUM(E2:E${rekapLast})` };
  [2, 3, 4, 5].forEach((c) => (rekapTotal.getCell(c).numFmt = RUPIAH_FMT));
  applyBorders(rekapTotal, true);
  autoFitColumns(wsRekap);

  // 3. MINGGU_1..N
  weeks.forEach((w) => {
    const wsW = wb.addWorksheet(`MINGGU_${w}`, { views: [{ state: 'frozen', ySplit: 2 }] });
    const headers = ['No', 'Tanggal', 'Ref', 'Supplier', 'Uraian', 'Kategori', 'Qty', 'Satuan', 'Harga Satuan', 'Total', 'Status', 'Keterangan'];
    const hRow = wsW.getRow(1);
    headers.forEach((h, i) => (hRow.getCell(i + 1).value = h));
    styleHeaderRow(hRow);

    const wItems = sorted.filter((e) => (e.week || 1) === w);
    let rNum = 2;
    wItems.forEach((item, i) => {
      const row = wsW.getRow(rNum);
      row.getCell(1).value = i + 1;
      row.getCell(2).value = item.tanggal;
      row.getCell(3).value = item.refNo || '-';
      row.getCell(4).value = item.supplier;
      row.getCell(5).value = item.nama;
      row.getCell(6).value = item.kategori;
      row.getCell(7).value = Number(item.qty || 1);
      row.getCell(8).value = item.satuan || 'pcs';
      row.getCell(9).value = Number(item.hargaSatuan || 0);
      row.getCell(10).value = item.type === 'deposit' ? 0 : Number(item.total || 0);
      row.getCell(11).value = item.type === 'deposit' ? 'Deposit' : item.titipanDo ? 'Titipan DO' : 'Pengeluaran';
      row.getCell(12).value = item.keterangan || '';
      row.getCell(9).numFmt = RUPIAH_FMT;
      row.getCell(10).numFmt = RUPIAH_FMT;
      applyBorders(row);
      if (item.titipanDo) row.eachCell((c) => (c.fill = DO_FILL));
      rNum++;
    });

    const endRow = Math.max(2, rNum - 1);
    const subRow = wsW.getRow(rNum);
    subRow.getCell(5).value = 'SUBTOTAL PENGELUARAN EFEKTIF (TANPA TITIPAN DO)';
    subRow.getCell(10).value = { formula: `SUMIF(K2:K${endRow},"Pengeluaran",J2:J${endRow})` };
    subRow.getCell(10).numFmt = RUPIAH_FMT;
    applyBorders(subRow, true);
    autoFitColumns(wsW);
  });

  // 4. DATA_SUPPLIER
  const wsSup = wb.addWorksheet('DATA_SUPPLIER', { views: [{ state: 'frozen', ySplit: 2 }] });
  const supHeaders = ['Supplier', 'Jumlah Transaksi', 'Total Pengeluaran Efektif', 'Total Titipan DO'];
  const sHdr = wsSup.getRow(1);
  supHeaders.forEach((h, i) => (sHdr.getCell(i + 1).value = h));
  styleHeaderRow(sHdr);

  const suppliers = [...new Set(sorted.filter((e) => e.type !== 'deposit').map((e) => e.supplier))];
  suppliers.forEach((sup, idx) => {
    const rNum = idx + 2;
    const items = sorted.filter((e) => e.type !== 'deposit' && e.supplier === sup);
    const eff = items.filter((e) => !e.titipanDo).reduce((s, e) => s + Number(e.total || 0), 0);
    const doVal = items.filter((e) => e.titipanDo).reduce((s, e) => s + Number(e.total || 0), 0);
    const row = wsSup.getRow(rNum);
    row.getCell(1).value = sup;
    row.getCell(2).value = items.length;
    row.getCell(3).value = eff;
    row.getCell(4).value = doVal;
    row.getCell(3).numFmt = RUPIAH_FMT;
    row.getCell(4).numFmt = RUPIAH_FMT;
    applyBorders(row);
  });
  autoFitColumns(wsSup);

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `RekapKas_${project.namaProyek.replace(/\s+/g, '_')}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
