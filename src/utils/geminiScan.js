import { CATEGORIES, DEFAULT_GEMINI_MODEL } from '../data/seedData';
import { getTodayISO, normalizeDateISO, parseIndoNumber } from './formatters';

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Gagal membaca foto ${file.name || ''}`.trim()));
    reader.readAsDataURL(file);
  });
}

export async function compressImageForScan(file, maxEdge = 1600, quality = 0.82) {
  const dataUrl = await readFileAsDataUrl(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gambar tidak valid'));
      el.src = dataUrl;
    });

    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const scale = Math.min(1, maxEdge / Math.max(w, h, 1));
    const tw = Math.max(1, Math.round(w * scale));
    const th = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement('canvas');
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas tidak tersedia');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, tw, th);
    ctx.drawImage(img, 0, 0, tw, th);

    const jpegUrl = canvas.toDataURL('image/jpeg', quality);
    const base64 = jpegUrl.split(',')[1];
    return { mimeType: 'image/jpeg', base64 };
  } catch {
    const commaIdx = dataUrl.indexOf(',');
    return {
      mimeType: file.type || 'image/jpeg',
      base64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl,
    };
  }
}

function extractJsonObject(rawText) {
  if (!rawText) return null;
  let cleaned = String(rawText).trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const first = cleaned.indexOf('{');
    const last = cleaned.lastIndexOf('}');
    if (first >= 0 && last > first) {
      return JSON.parse(cleaned.slice(first, last + 1));
    }
    throw new Error('Format JSON dari AI tidak terbaca.');
  }
}

export async function scanNotaWithGemini({
  files,
  apiKey,
  modelName = DEFAULT_GEMINI_MODEL,
  suppliers = [],
  userInstruction = '',
  fallbackDate,
}) {
  if (!files || !files.length) throw new Error('Pilih minimal 1 foto nota.');
  const trimmedKey = String(apiKey || '').trim();
  if (!trimmedKey) throw new Error('Gemini API Key belum diisi. Atur di menu Pengaturan.');

  const model = String(modelName || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL;
  const compressedImages = await Promise.all(files.map((f) => compressImageForScan(f)));

  const supplierHint = suppliers.length
    ? `Daftar supplier yang sudah ada (cocokkan jika mirip): ${suppliers.join(', ')}.`
    : 'Jika nama toko/supplier terlihat di nota, tuliskan dengan rapi.';

  const customNote = String(userInstruction || '').trim()
    ? `\nInstruksi khusus pengguna (prioritaskan ini): ${userInstruction.trim()}`
    : '';

  const promptText = [
    'Kamu adalah asisten akuntansi proyek konstruksi di Indonesia.',
    `Analisis ${compressedImages.length} foto nota belanja material berikut (bisa berupa nota tulis tangan atau cetak, atau lanjutan halaman nota).`,
    'Gabungkan seluruh item barang dari semua foto menjadi SATU JSON valid dengan skema persis berikut:',
    '{"tanggal":"YYYY-MM-DD","ref_no":"","supplier":"","catatan":"","items":[{"nama":"","qty":1,"satuan":"pcs","harga_satuan":0,"kategori":"Material","titipan_do":false}]}',
    'Aturan:',
    '- Gunakan angka murni tanpa "Rp" atau titik ribuan untuk qty dan harga_satuan.',
    '- Jika hanya tertulis total baris untuk qty > 1, hitung harga_satuan = total / qty.',
    `- Kategori HANYA boleh dipilih dari: ${CATEGORIES.join(', ')}.`,
    '- Jika nota tampak berupa titipan DO / pre-paid / sudah dibayar di luar kas, set titipan_do=true.',
    '- Abaikan baris yang dicoret atau total/subtotal/kembalian.',
    `- Jika tahun tidak tertulis pada nota, gunakan tahun ${new Date().getFullYear()}.`,
    `- ${supplierHint}`,
    `- Keluarkan HANYA JSON valid tanpa penjelasan tambahan.${customNote}`,
  ].join('\n');

  const parts = [
    { text: promptText },
    ...compressedImages.map((img) => ({
      inline_data: { mime_type: img.mimeType, data: img.base64 },
    })),
  ];

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(trimmedKey)}`;

  let resp;
  try {
    resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      }),
    });
  } catch {
    throw new Error('Koneksi internet gagal. Periksa jaringan lalu coba lagi.');
  }

  let data = {};
  try {
    data = await resp.json();
  } catch {
    data = {};
  }

  if (!resp.ok) {
    const apiMsg = data?.error?.message || `HTTP ${resp.status}`;
    throw new Error(`API Gemini menolak permintaan: ${apiMsg}`);
  }

  const rawText = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p?.text || '')
    .join('\n')
    .trim();

  if (!rawText) {
    throw new Error('AI tidak mengembalikan teks. Pastikan foto nota jelas dan tidak blur.');
  }

  const parsed = extractJsonObject(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Respon AI tidak berupa objek JSON valid.');
  }

  const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
  if (!rawItems.length) {
    throw new Error('Tidak ada item barang yang berhasil terbaca dari foto nota.');
  }

  const rawSupplier = String(parsed.supplier || '').trim();
  const matchedSupplier = rawSupplier
    ? suppliers.find((s) => s.toLowerCase() === rawSupplier.toLowerCase()) || rawSupplier
    : '';

  const today = fallbackDate || getTodayISO();
  return {
    tanggal: normalizeDateISO(parsed.tanggal, today),
    refNo: String(parsed.ref_no || parsed.refNo || '').trim(),
    supplier: matchedSupplier,
    keterangan: String(parsed.catatan || parsed.keterangan || '').trim(),
    items: rawItems.map((it) => {
      const qty = Math.max(0.01, parseIndoNumber(it?.qty, 1));
      const hargaSatuan = Math.max(0, Math.round(parseIndoNumber(it?.harga_satuan ?? it?.hargaSatuan, 0)));
      const kategori = CATEGORIES.includes(it?.kategori) ? it.kategori : 'Material';
      return {
        id: crypto.randomUUID(),
        nama: String(it?.nama || '').trim(),
        kategori,
        qty,
        satuan: String(it?.satuan || 'pcs').trim() || 'pcs',
        hargaSatuan,
        titipanDo: Boolean(it?.titipan_do ?? it?.titipanDo),
      };
    }),
  };
}
