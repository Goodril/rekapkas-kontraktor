export const DEFAULT_SUPPLIERS = [];

export const CATEGORIES = [
  'Material',
  'Alat/Sewa',
  'BBM/Operasional',
  'Listrik/Utilitas',
  'Upah',
  'Lainnya',
];

export const INITIAL_PROJECT = {
  namaProyek: 'Proyek Baru',
  lokasi: '',
  periode: '',
  startDate: new Date().toISOString().slice(0, 10),
  geminiApiKey: '',
};

export const INITIAL_ENTRIES = [];

export function computeWeekFromDate(dateStr, startDateStr) {
  const base = startDateStr || dateStr;
  const start = new Date(`${base}T00:00:00`);
  const cur = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(cur.getTime())) return 1;
  const diffDays = Math.floor((cur - start) / (1000 * 60 * 60 * 24));
  return Math.max(1, Math.floor(diffDays / 7) + 1);
}
