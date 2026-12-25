import { saveDeviceFile } from './saveDeviceFile';

export async function saveExcelFile(blob, rawFileName) {
  return saveDeviceFile(blob, rawFileName, {
    title: rawFileName,
    text: `File Rekap Excel: ${rawFileName}`,
    dialogTitle: 'Simpan atau Bagikan File Excel',
  });
}
