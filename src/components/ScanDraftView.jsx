import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Images,
  Loader2,
  Package,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  computeWeekFromDate,
  createEmptyDraftItem,
} from '../data/seedData';
import { fmtRp, getTodayISO, parseIndoNumber } from '../utils/formatters';
import { scanNotaWithGemini } from '../utils/geminiScan';

export default function ScanDraftView({
  project,
  suppliers,
  onAddSupplier,
  onCommitEntries,
  onGoSettings,
  onToast,
}) {
  const galleryRef = useRef(null);
  const cameraRef = useRef(null);

  const [photos, setPhotos] = useState([]); // [{ id, file, url }]
  const [aiNote, setAiNote] = useState('');
  const [scanning, setScanning] = useState(false);

  const [tanggal, setTanggal] = useState(getTodayISO());
  const [supplier, setSupplier] = useState('');
  const [customSupplier, setCustomSupplier] = useState('');
  const [refNo, setRefNo] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [items, setItems] = useState([createEmptyDraftItem()]);

  // Cleanup preview object URLs on unmount
  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => {
    return () => {
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, []);

  const addFiles = (fileList) => {
    const list = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (!list.length) return;
    const mapped = list.map((file) => ({
      id: crypto.randomUUID(),
      file,
      url: URL.createObjectURL(file),
    }));
    setPhotos((prev) => [...prev, ...mapped].slice(0, 8));
  };

  const removePhoto = (id) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((p) => p.id !== id);
    });
  };

  const clearPhotos = () => {
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setPhotos([]);
  };

  const handleScan = async () => {
    if (!project?.geminiApiKey?.trim()) {
      onToast('Isi Gemini API Key dulu di menu Pengaturan.');
      onGoSettings();
      return;
    }
    if (!photos.length) {
      onToast('Tambahkan minimal 1 foto nota terlebih dahulu.');
      return;
    }
    setScanning(true);
    try {
      const result = await scanNotaWithGemini({
        files: photos.map((p) => p.file),
        apiKey: project.geminiApiKey,
        modelName: project.geminiModel,
        suppliers,
        userInstruction: aiNote,
        fallbackDate: tanggal,
      });

      setTanggal(result.tanggal);
      setRefNo(result.refNo);
      setKeterangan(result.keterangan);

      if (result.supplier) {
        const exists = suppliers.find(
          (s) => s.toLowerCase() === result.supplier.toLowerCase()
        );
        if (exists) {
          setSupplier(exists);
          setCustomSupplier('');
        } else {
          setSupplier('__custom__');
          setCustomSupplier(result.supplier);
        }
      }

      setItems(result.items);
      onToast(`Berhasil membaca ${result.items.length} item dari ${photos.length} foto.`);
    } catch (err) {
      onToast(err?.message || 'Gagal memindai nota.');
    } finally {
      setScanning(false);
    }
  };

  const updateItem = (id, patch) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeItem = (id) => {
    setItems((prev) => (prev.length === 1 ? [createEmptyDraftItem()] : prev.filter((it) => it.id !== id)));
  };

  const effectiveSupplier = supplier === '__custom__' ? customSupplier.trim() : supplier.trim();
  const isNewSupplier =
    effectiveSupplier.length > 0 &&
    !suppliers.some((s) => s.toLowerCase() === effectiveSupplier.toLowerCase());

  const draftTotals = useMemo(() => {
    let efektif = 0;
    let doTotal = 0;
    let validCount = 0;
    items.forEach((it) => {
      const qty = Math.max(0, parseIndoNumber(it.qty, 0));
      const hrg = Math.max(0, parseIndoNumber(it.hargaSatuan, 0));
      const sub = Math.round(qty * hrg);
      if (it.nama.trim() && sub > 0) validCount++;
      if (it.titipanDo) doTotal += sub;
      else efektif += sub;
    });
    return { efektif, doTotal, validCount };
  }, [items]);

  const weekPreview = computeWeekFromDate(tanggal, project?.startDate);

  const handleCommit = () => {
    const valid = items.filter(
      (it) => it.nama.trim().length > 0 && parseIndoNumber(it.hargaSatuan, 0) > 0
    );
    if (!valid.length) {
      onToast('Isi minimal 1 item lengkap dengan nama dan harga satuan.');
      return;
    }

    const supName = effectiveSupplier || 'Umum';
    if (effectiveSupplier && isNewSupplier) {
      onAddSupplier(effectiveSupplier);
    }

    const week = computeWeekFromDate(tanggal, project?.startDate);
    const newEntries = valid.map((it) => {
      const qty = Math.max(0.01, parseIndoNumber(it.qty, 1));
      const hargaSatuan = Math.max(0, Math.round(parseIndoNumber(it.hargaSatuan, 0)));
      const total = Math.round(qty * hargaSatuan);
      const isWage = it.kategori === 'Upah';
      return {
        id: crypto.randomUUID(),
        type: isWage ? 'wage' : 'expense',
        tanggal,
        week,
        refNo: refNo.trim(),
        supplier: supName,
        nama: it.nama.trim(),
        kategori: it.kategori,
        qty,
        satuan: it.satuan.trim() || 'pcs',
        hargaSatuan,
        total,
        titipanDo: Boolean(it.titipanDo),
        keterangan: keterangan.trim(),
      };
    });

    onCommitEntries(newEntries);
    clearPhotos();
    setAiNote('');
    setRefNo('');
    setKeterangan('');
    setItems([createEmptyDraftItem()]);
  };

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Multi-photo AI Scanner Card */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1221]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Scan Nota AI (Multi-Foto)
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Pilih hingga 8 foto sekaligus untuk nota panjang atau beberapa halaman.
            </p>
          </div>
          <span className="rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            {photos.length}/8
          </span>
        </div>

        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-400 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Camera className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Ambil Foto
          </button>
          <button
            type="button"
            onClick={() => galleryRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-400 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Images className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            Pilih Galeri
          </button>
        </div>

        {/* Thumbnails */}
        {photos.length > 0 && (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {photos.map((p, idx) => (
              <div
                key={p.id}
                className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
              >
                <img src={p.url} alt={`Nota ${idx + 1}`} className="h-full w-full object-cover" />
                <span className="absolute bottom-1 left-1 rounded bg-slate-950/70 px-1 text-[9px] font-bold text-white">
                  #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removePhoto(p.id)}
                  aria-label="Hapus foto"
                  className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-white shadow"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Custom AI Instruction */}
        <div className="mt-3">
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Catatan / Instruksi Khusus AI (Opsional)
          </label>
          <textarea
            rows={2}
            value={aiNote}
            onChange={(e) => setAiNote(e.target.value)}
            placeholder="Contoh: Foto 2 lanjutan nota 1. Baris semen/besi pre-paid tandai Titipan DO. Abaikan angka coret."
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500"
          />
        </div>

        <button
          type="button"
          onClick={handleScan}
          disabled={scanning || photos.length === 0}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition active:scale-[0.98] disabled:opacity-50"
        >
          {scanning ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Memindai {photos.length} foto...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Baca Otomatis dengan Gemini AI
            </>
          )}
        </button>

        {!project?.geminiApiKey?.trim() && (
          <button
            type="button"
            onClick={onGoSettings}
            className="mt-2.5 flex w-full items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-left text-[11px] font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>API Key Gemini belum diatur. Ketuk untuk isi di Pengaturan.</span>
          </button>
        )}
      </section>

      {/* Draft Correction Form */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1221]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Draft Koreksi Nota
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Periksa tanggal, supplier & harga sebelum disimpan ke rekap.
            </p>
          </div>
          <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Minggu {weekPreview}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Tanggal Nota
            </label>
            <input
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              No. Nota / Ref
            </label>
            <input
              type="text"
              value={refNo}
              onChange={(e) => setRefNo(e.target.value)}
              placeholder="Opsional"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="mt-2.5">
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Supplier / Toko
          </label>
          <select
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="">-- Pilih Supplier --</option>
            {suppliers.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
            <option value="__custom__">+ Tulis Supplier Baru...</option>
          </select>

          {supplier === '__custom__' && (
            <input
              type="text"
              value={customSupplier}
              onChange={(e) => setCustomSupplier(e.target.value)}
              placeholder="Nama toko / supplier baru"
              className="mt-2 w-full rounded-xl border border-emerald-300 bg-emerald-50/40 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-emerald-800 dark:bg-emerald-950/20 dark:text-white"
            />
          )}

          {isNewSupplier && (
            <p className="mt-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
              Supplier &ldquo;{effectiveSupplier}&rdquo; akan otomatis ditambahkan ke Master Supplier saat disimpan.
            </p>
          )}
        </div>

        <div className="mt-2.5">
          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Catatan Nota (Opsional)
          </label>
          <input
            type="text"
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            placeholder="Misal: Belanja tahap pengecoran"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        {/* Items list */}
        <div className="mt-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Daftar Barang ({items.length})
            </span>
            <button
              type="button"
              onClick={() => setItems((prev) => [...prev, createEmptyDraftItem()])}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300"
            >
              <Plus className="h-3.5 w-3.5" />
              Baris
            </button>
          </div>

          {items.map((it, idx) => {
            const sub = Math.round(
              Math.max(0, parseIndoNumber(it.qty, 0)) *
                Math.max(0, parseIndoNumber(it.hargaSatuan, 0))
            );
            return (
              <div
                key={it.id}
                className={`rounded-2xl border p-3 transition ${
                  it.titipanDo
                    ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800/70 dark:bg-amber-950/20'
                    : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-400">#{idx + 1}</span>
                  <input
                    type="text"
                    value={it.nama}
                    onChange={(e) => updateItem(it.id, { nama: e.target.value })}
                    placeholder="Nama barang / pekerjaan"
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(it.id)}
                    aria-label="Hapus baris"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-2 grid grid-cols-12 gap-2">
                  <div className="col-span-3">
                    <label className="text-[10px] text-slate-500 dark:text-slate-400">Qty</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={it.qty}
                      onChange={(e) => updateItem(it.id, { qty: e.target.value })}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs tabular-nums text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                  <div className="col-span-3">
                    <label className="text-[10px] text-slate-500 dark:text-slate-400">Satuan</label>
                    <input
                      type="text"
                      value={it.satuan}
                      onChange={(e) => updateItem(it.id, { satuan: e.target.value })}
                      placeholder="zak"
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                  <div className="col-span-6">
                    <label className="text-[10px] text-slate-500 dark:text-slate-400">
                      Harga Satuan (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={it.hargaSatuan}
                      onChange={(e) => updateItem(it.id, { hargaSatuan: e.target.value })}
                      placeholder="65000"
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs tabular-nums text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <select
                    value={it.kategori}
                    onChange={(e) => updateItem(it.id, { kategori: e.target.value })}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-amber-700 border border-amber-200 dark:border-amber-800/70 dark:bg-slate-950 dark:text-amber-300">
                    <input
                      type="checkbox"
                      checked={Boolean(it.titipanDo)}
                      onChange={(e) => updateItem(it.id, { titipanDo: e.target.checked })}
                      className="h-3.5 w-3.5 accent-amber-500"
                    />
                    <Package className="h-3 w-3" />
                    Titipan DO
                  </label>

                  <span
                    className={`ml-auto text-xs font-bold tabular-nums ${
                      it.titipanDo
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {fmtRp(sub)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Totals + Save */}
        <div className="mt-4 rounded-2xl bg-slate-100 p-3 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-400">
              Total Efektif (Masuk Saldo)
            </span>
            <span className="font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
              {fmtRp(draftTotals.efektif)}
            </span>
          </div>
          {draftTotals.doTotal > 0 && (
            <div className="mt-1 flex items-center justify-between text-[11px]">
              <span className="font-medium text-amber-700 dark:text-amber-400">
                Info Titipan DO (Dicatat, dikecualikan)
              </span>
              <span className="font-bold tabular-nums text-amber-700 dark:text-amber-300">
                {fmtRp(draftTotals.doTotal)}
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleCommit}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98] dark:bg-emerald-600 dark:hover:bg-emerald-500"
        >
          <CheckCircle2 className="h-4 w-4" />
          Simpan ke Rekap ({draftTotals.validCount} item)
        </button>
      </section>
    </div>
  );
}
