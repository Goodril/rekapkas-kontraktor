import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const commaIdx = res.indexOf(',');
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Gagal membaca data file.'));
    reader.readAsDataURL(blob);
  });
}

export async function saveDeviceFile(blob, rawFileName, options = {}) {
  const fileName = String(rawFileName || 'file')
    .replace(/[<>:"/\\|?*]+/g, '_')
    .trim();

  if (Capacitor.isNativePlatform()) {
    const base64 = await blobToBase64(blob);
    const saved = await Filesystem.writeFile({
      path: fileName,
      data: base64,
      directory: Directory.Cache,
      recursive: true,
    });

    await Share.share({
      title: options.title || fileName,
      text: options.text || `File: ${fileName}`,
      url: saved.uri,
      dialogTitle: options.dialogTitle || 'Simpan atau Bagikan File',
    });
    return { mode: 'native', fileName };
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return { mode: 'web', fileName };
}
