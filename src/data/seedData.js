import { getTodayISO, normalizeDateISO, parseIndoNumber } from '../utils/formatters';

export const STORAGE_KEY = 'rekapkas_kontraktor_v1';
export const THEME_KEY = 'rekapkas_theme_v1';

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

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
  startDate: getTodayISO(),
  geminiApiKey: '',
  geminiModel: DEFAULT_GEMINI_MODEL,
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

export function normalizeEntry(raw, startDate) {
  const type = ['deposit', 'wage', 'expense'].includes(raw?.type) ? raw.type : 'expense';
  const tanggal = normalizeDateISO(raw?.tanggal, startDate || getTodayISO());
  const qty = Math.max(0, parseIndoNumber(raw?.qty, 1)) || 1;
  const hargaSatuan = Math.max(0, parseIndoNumber(raw?.hargaSatuan, 0));
  const rawTotal = Math.max(0, parseIndoNumber(raw?.total, 0));
  const titipanDo = type !== 'deposit' ? Boolean(raw?.titipanDo) : false;

  // Fix legacy v1 bug where titipanDo entries forced total = 0 while hargaSatuan > 0
  let total = rawTotal;
  if (total === 0 && hargaSatuan > 0 && qty > 0) {
    total = Math.round(qty * hargaSatuan);
  }
  const effectiveHarga = hargaSatuan > 0 ? hargaSatuan : (qty > 0 ? Math.round(total / qty) : total);
  const weekNum = Math.max(1, parseInt(raw?.week, 10) || computeWeekFromDate(tanggal, startDate));
  const kategori = CATEGORIES.includes(raw?.kategori)
    ? raw.kategori
    : type === 'wage'
      ? 'Upah'
      : 'Lainnya';

  return {
    id: raw?.id || crypto.randomUUID(),
    type,
    tanggal,
    week: weekNum,
    refNo: String(raw?.refNo || '').trim(),
    supplier: String(raw?.supplier || (type === 'deposit' ? 'Kas Proyek' : 'Umum')).trim(),
    nama: String(raw?.nama || (type === 'deposit' ? 'Deposit Kas' : 'Transaksi')).trim(),
    kategori,
    qty,
    satuan: String(raw?.satuan || (type === 'expense' ? 'pcs' : 'paket')).trim(),
    hargaSatuan: effectiveHarga,
    total,
    titipanDo,
    keterangan: String(raw?.keterangan || '').trim(),
  };
}

export function loadLocalWorkspace() {
  const today = getTodayISO();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        project: { ...INITIAL_PROJECT, startDate: today },
        suppliers: DEFAULT_SUPPLIERS,
        entries: INITIAL_ENTRIES,
      };
    }
    const parsed = JSON.parse(raw);
    const project = {
      ...INITIAL_PROJECT,
      ...(parsed?.project || {}),
      namaProyek: String(parsed?.project?.namaProyek || 'Proyek Baru'),
      lokasi: String(parsed?.project?.lokasi || ''),
      periode: String(parsed?.project?.periode || ''),
      startDate: normalizeDateISO(parsed?.project?.startDate, today),
      geminiApiKey: String(parsed?.project?.geminiApiKey || ''),
      geminiModel: String(parsed?.project?.geminiModel || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL,
    };
    const suppliers = Array.isArray(parsed?.suppliers)
      ? [...new Set(parsed.suppliers.map((s) => String(s || '').trim()).filter(Boolean))]
      : DEFAULT_SUPPLIERS;
    const entries = Array.isArray(parsed?.entries)
      ? parsed.entries.map((e) => normalizeEntry(e, project.startDate))
      : INITIAL_ENTRIES;
    return { project, suppliers, entries };
  } catch {
    return {
      project: { ...INITIAL_PROJECT, startDate: today },
      suppliers: DEFAULT_SUPPLIERS,
      entries: INITIAL_ENTRIES,
    };
  }
}

export function createEmptyDraftItem() {
  return {
    id: crypto.randomUUID(),
    nama: '',
    kategori: 'Material',
    qty: 1,
    satuan: 'zak',
    hargaSatuan: '',
    titipanDo: false,
  };
}
