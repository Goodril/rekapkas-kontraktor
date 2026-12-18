import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Plus,
  Trash2,
  FileSpreadsheet,
  Camera,
  Upload,
  RotateCcw,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import {
  CATEGORIES,
  computeWeekFromDate,
  DEFAULT_SUPPLIERS,
  INITIAL_ENTRIES,
  INITIAL_PROJECT,
} from './data/seedData';
import { exportRekapExcel } from './utils/exportExcel';

const STORAGE_KEY = 'rekapkas_kontraktor_v1';

const getTodayISO = () => {
  const now = new Date();
  const tzOffsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - tzOffsetMs).toISOString().slice(0, 10);
};

const fmtRp = (n) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(n || 0));

const createEmptyItem = () => ({
  id: crypto.randomUUID(),
  nama: '',
  kategori: 'Material',
  qty: 1,
  satuan: 'zak',
  hargaSatuan: 0,
  titipanDo: false,
});

export default function App() {
  const today = useMemo(() => getTodayISO(), []);

  const [project, setProject] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))?.project;
      return { ...INITIAL_PROJECT, ...(saved || {}), startDate: saved?.startDate || today };
    } catch {
      return { ...INITIAL_PROJECT, startDate: today };
    }
  });
  const [suppliers, setSuppliers] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY))?.suppliers || DEFAULT_SUPPLIERS;
    } catch {
      return DEFAULT_SUPPLIERS;
    }
  });
  const [entries, setEntries] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY))?.entries || INITIAL_ENTRIES;
    } catch {
      return INITIAL_ENTRIES;
    }
  });

  const [tab, setTab] = useState('nota');
  const [weekFilter, setWeekFilter] = useState('all');
  const [newSupplier, setNewSupplier] = useState('');
  const [scanning, setScanning] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState('');

  const [draft, setDraft] = useState({
    tanggal: today,
    refNo: '',
    supplier: DEFAULT_SUPPLIERS[0] || '',
    keterangan: '',
    items: [createEmptyItem()],
  });

  const [cashForm, setCashForm] = useState({
    type: 'deposit',
    tanggal: today,
    week: 1,
    nama: '',
    supplier: 'Kas Proyek',
    total: '',
    keterangan: '',
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ project, suppliers, entries }));
  }, [project, suppliers, entries]);

  useEffect(() => {
    if (suppliers.length && !suppliers.includes(draft.supplier)) {
      setDraft((prev) => ({ ...prev, supplier: suppliers[0] }));
    }
  }, [suppliers, draft.supplier]);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const availableWeeks = useMemo(() => {
    return [...new Set(entries.map((e) => Number(e.week || 1)))].sort((a, b) => a - b);
  }, [entries]);

  const filteredEntries = useMemo(() => {
    if (weekFilter === 'all') return entries;
    return entries.filter((e) => Number(e.week || 1) === Number(weekFilter));
  }, [entries, weekFilter]);

  const filteredSummary = useMemo(() => {
    const expenseEff = filteredEntries
      .filter((e) => e.type !== 'deposit' && !e.titipanDo)
      .reduce((s, e) => s + Number(e.total || 0), 0);
    const titipanDoCount = filteredEntries.filter((e) => e.titipanDo).length;
    return { expenseEff, titipanDoCount };
  }, [filteredEntries]);

  const summary = useMemo(() => {
    const deposit = entries
      .filter((e) => e.type === 'deposit')
      .reduce((s, e) => s + Number(e.total || 0), 0);
    const expenseEff = entries
      .filter((e) => e.type !== 'deposit' && !e.titipanDo)
      .reduce((s, e) => s + Number(e.total || 0), 0);
    const titipanDo = entries
      .filter((e) => e.titipanDo)
      .reduce((s, e) => s + Number(e.total || 0), 0);
    return { deposit, expenseEff, saldo: deposit - expenseEff, titipanDo };
  }, [entries]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportRekapExcel({ project, entries });
      notify('File .xlsx berhasil diunduh.');
    } finally {
      setExporting(false);
    }
  };

  const handleScanNota = async (file) => {
    if (!file) return;
    if (!project.geminiApiKey) {
      notify('API Key kosong. Koreksi manual di Draft Nota.');
      return;
    }
    setScanning(true);
    try {
      const base64 = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result).split(',')[1]);
        r.onerror = rej;
        r.readAsDataURL(file);
      });
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(project.geminiApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: 'Ekstrak nota material ke JSON valid: {"tanggal":"YYYY-MM-DD","supplier":"","items":[{"nama":"","qty":1,"satuan":"pcs","harga_satuan":0,"kategori":"Material","titipan_do":false}]}. Hanya JSON.',
                  },
                  { inline_data: { mime_type: file.type || 'image/jpeg', data: base64 } },
                ],
              },
            ],
          }),
        }
      );
      const data = await resp.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('JSON tidak terbaca');
      const parsed = JSON.parse(jsonMatch[0]);
      setDraft((prev) => ({
        ...prev,
        tanggal: parsed.tanggal || prev.tanggal,
        supplier: suppliers.includes(parsed.supplier) ? parsed.supplier : prev.supplier,
        items: (parsed.items || []).map((it) => ({
          id: crypto.randomUUID(),
          nama: it.nama || '',
          kategori: CATEGORIES.includes(it.kategori) ? it.kategori : 'Material',
          qty: Number(it.qty || 1),
          satuan: it.satuan || 'pcs',
          hargaSatuan: Number(it.harga_satuan || 0),
          titipanDo: Boolean(it.titipan_do),
        })),
      }));
      notify('Nota terbaca. Silakan cek typo di Draft.');
    } catch (err) {
      notify(`Scan gagal: ${err.message}`);
    } finally {
      setScanning(false);
    }
  };

  const commitDraft = () => {
    const week = computeWeekFromDate(draft.tanggal, project.startDate);
    const validItems = draft.items.filter((it) => it.nama.trim());
    if (!validItems.length) {
      notify('Isi minimal 1 nama barang.');
      return;
    }
    const created = validItems.map((it, i) => ({
      id: crypto.randomUUID(),
      type: 'expense',
      tanggal: draft.tanggal,
      week,
      refNo: draft.refNo || `NOTA-${Date.now().toString().slice(-4)}-${i + 1}`,
      supplier: draft.supplier || 'Umum',
      nama: it.nama.trim(),
      kategori: it.kategori,
      qty: Number(it.qty || 1),
      satuan: it.satuan || 'pcs',
      hargaSatuan: Number(it.hargaSatuan || 0),
      total: it.titipanDo ? 0 : Number(it.qty || 1) * Number(it.hargaSatuan || 0),
      titipanDo: Boolean(it.titipanDo),
      keterangan: draft.keterangan,
    }));
    setEntries((prev) => [...created, ...prev]);
    setDraft((prev) => ({
      ...prev,
      tanggal: getTodayISO(),
      refNo: '',
      keterangan: '',
      items: [createEmptyItem()],
    }));
    notify('Nota tersimpan ke rekap.');
  };

  const addCashEntry = (e) => {
    e.preventDefault();
    const total = Number(cashForm.total || 0);
    if (!total) return;
    setEntries((prev) => [
      {
        id: crypto.randomUUID(),
        type: cashForm.type,
        tanggal: cashForm.tanggal,
        week: Number(cashForm.week || 1),
        refNo: cashForm.type === 'deposit' ? 'DEP' : `UPH-W${cashForm.week}`,
        supplier: cashForm.type === 'deposit' ? 'Kas Proyek' : cashForm.supplier || 'Tim Tukang',
        nama:
          cashForm.nama ||
          (cashForm.type === 'deposit' ? 'Deposit Kas' : `Upah Mingguan Ke-${cashForm.week}`),
        kategori: cashForm.type === 'deposit' ? 'Lainnya' : 'Upah',
        qty: 1,
        satuan: 'paket',
        hargaSatuan: total,
        total,
        titipanDo: false,
        keterangan: cashForm.keterangan,
      },
      ...prev,
    ]);
    setCashForm((prev) => ({ ...prev, tanggal: getTodayISO(), nama: '', total: '', keterangan: '' }));
    notify('Transaksi kas tersimpan.');
  };

  const toggleTitipanDo = (id) => {
    setEntries((prev) =>
      prev.map((e) => {
        if (e.id !== id) return e;
        const nextDo = !e.titipanDo;
        return {
          ...e,
          titipanDo: nextDo,
          total: nextDo ? 0 : Number(e.hargaSatuan || 0) * Number(e.qty || 1),
        };
      })
    );
  };

  const exportBackupJson = () => {
    const blob = new Blob([JSON.stringify({ project, suppliers, entries }, null, 2)], {
      type: 'application/json',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'rekapkas-backup.json';
    a.click();
  };

  const restoreBackupJson = (file) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(String(r.result));
        if (data.project) setProject({ ...INITIAL_PROJECT, ...data.project });
        if (data.suppliers) setSuppliers(data.suppliers);
        if (Array.isArray(data.entries)) setEntries(data.entries);
        notify('Backup berhasil dipulihkan.');
      } catch {
        notify('File JSON tidak valid.');
      }
    };
    r.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      <header className="sticky top-0 z-20 bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-amber-400 shrink-0" />
              <h1 className="text-sm sm:text-base font-bold tracking-tight truncate">
                RekapKas Kontraktor
              </h1>
            </div>
            <p className="text-[11px] text-slate-300 truncate">
              {[project.namaProyek, project.lokasi].filter(Boolean).join(' · ') || 'Siap digunakan'}
            </p>
          </div>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="shrink-0 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold text-xs px-3 py-2 rounded-lg flex items-center gap-1.5 transition"
          >
            <Download className="w-4 h-4" />
            {exporting ? 'Menyusun...' : 'Export .xlsx'}
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-4 space-y-4">
        {toast && (
          <div className="bg-slate-900 text-white text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-2 shadow">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
            <div className="text-[11px] font-medium text-slate-500">Total Deposit</div>
            <div className="text-sm font-bold text-emerald-700 mt-0.5 tabular-nums">
              {fmtRp(summary.deposit)}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
            <div className="text-[11px] font-medium text-slate-500">Pengeluaran Efektif</div>
            <div className="text-sm font-bold text-rose-700 mt-0.5 tabular-nums">
              {fmtRp(summary.expenseEff)}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
            <div className="text-[11px] font-medium text-slate-500">Saldo Akhir</div>
            <div
              className={`text-sm font-bold mt-0.5 tabular-nums ${
                summary.saldo < 0 ? 'text-rose-700' : 'text-slate-900'
              }`}
            >
              {fmtRp(summary.saldo)}
            </div>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 shadow-xs">
            <div className="text-[11px] font-medium text-amber-800">Titipan DO</div>
            <div className="text-sm font-bold text-amber-900 mt-0.5 tabular-nums">
              {fmtRp(summary.titipanDo)}
            </div>
          </div>
        </section>

        <nav className="grid grid-cols-4 gap-1 bg-slate-200/80 p-1 rounded-xl text-xs font-semibold">
          {[
            ['nota', 'Nota & Draft'],
            ['kas', 'Upah / Deposit'],
            ['supplier', 'Supplier'],
            ['backup', 'Backup / API'],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`py-2 rounded-lg transition ${
                tab === id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {tab === 'nota' && (
          <div className="space-y-4">
            <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Draft Koreksi Nota</h2>
                  <p className="text-[11px] text-slate-500">
                    Cek & perbaiki typo tulisan tangan sebelum masuk rekap.
                  </p>
                </div>
                <label className="shrink-0 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer">
                  <Camera className="w-3.5 h-3.5" />
                  {scanning ? 'Membaca...' : 'Scan Nota'}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => handleScanNota(e.target.files?.[0])}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Tanggal Nota</label>
                  <input
                    type="date"
                    value={draft.tanggal}
                    onChange={(e) => setDraft({ ...draft, tanggal: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Supplier</label>
                  {suppliers.length ? (
                    <select
                      value={draft.supplier}
                      onChange={(e) => setDraft({ ...draft, supplier: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
                    >
                      {suppliers.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      placeholder="Nama toko / supplier"
                      value={draft.supplier}
                      onChange={(e) => setDraft({ ...draft, supplier: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">No. Nota / Ref</label>
                  <input
                    placeholder="Opsional"
                    value={draft.refNo}
                    onChange={(e) => setDraft({ ...draft, refNo: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Catatan</label>
                  <input
                    placeholder="Contoh: pengecoran lantai 2"
                    value={draft.keterangan}
                    onChange={(e) => setDraft({ ...draft, keterangan: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                {draft.items.map((it, idx) => (
                  <div
                    key={it.id}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5 text-xs"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        placeholder={`Nama barang #${idx + 1}`}
                        value={it.nama}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            items: d.items.map((x) =>
                              x.id === it.id ? { ...x, nama: e.target.value } : x
                            ),
                          }))
                        }
                        className="sm:col-span-2 bg-white border border-slate-300 rounded-lg px-3 py-2"
                      />
                      <select
                        value={it.kategori}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            items: d.items.map((x) =>
                              x.id === it.id ? { ...x, kategori: e.target.value } : x
                            ),
                          }))
                        }
                        className="bg-white border border-slate-300 rounded-lg px-3 py-2"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="number"
                        placeholder="Qty"
                        value={it.qty}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            items: d.items.map((x) =>
                              x.id === it.id ? { ...x, qty: e.target.value } : x
                            ),
                          }))
                        }
                        className="bg-white border border-slate-300 rounded-lg px-3 py-2"
                      />
                      <input
                        placeholder="Satuan"
                        value={it.satuan}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            items: d.items.map((x) =>
                              x.id === it.id ? { ...x, satuan: e.target.value } : x
                            ),
                          }))
                        }
                        className="bg-white border border-slate-300 rounded-lg px-3 py-2"
                      />
                      <input
                        type="number"
                        placeholder="Harga Satuan"
                        value={it.hargaSatuan}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            items: d.items.map((x) =>
                              x.id === it.id ? { ...x, hargaSatuan: e.target.value } : x
                            ),
                          }))
                        }
                        className="bg-white border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <label className="inline-flex items-center gap-2 text-amber-800 font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={it.titipanDo}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              items: d.items.map((x) =>
                                x.id === it.id ? { ...x, titipanDo: e.target.checked } : x
                              ),
                            }))
                          }
                          className="rounded border-slate-400"
                        />
                        Titipan DO (kecualikan dari pengeluaran)
                      </label>
                      {draft.items.length > 1 && (
                        <button
                          onClick={() =>
                            setDraft((d) => ({
                              ...d,
                              items: d.items.filter((x) => x.id !== it.id),
                            }))
                          }
                          className="text-rose-600 hover:text-rose-700 p-1"
                          title="Hapus baris"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      items: [...d.items, createEmptyItem()],
                    }))
                  }
                  className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Tambah Baris
                </button>
                <button
                  onClick={commitDraft}
                  className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400" /> Simpan ke Rekap
                </button>
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Riwayat Transaksi ({filteredEntries.length} / {entries.length})
                  </h3>
                  {weekFilter !== 'all' && (
                    <p className="text-[11px] text-slate-500">
                      Subtotal Efektif Minggu {weekFilter}:{' '}
                      <span className="font-semibold text-slate-800">
                        {fmtRp(filteredSummary.expenseEff)}
                      </span>{' '}
                      · Titipan DO: {filteredSummary.titipanDoCount}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <select
                    value={weekFilter}
                    onChange={(e) => setWeekFilter(e.target.value)}
                    aria-label="Filter per minggu"
                    className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                  >
                    <option value="all">Semua Minggu</option>
                    {availableWeeks.map((w) => (
                      <option key={w} value={w}>
                        Minggu {w}
                      </option>
                    ))}
                  </select>
                  {weekFilter !== 'all' && (
                    <button
                      onClick={() => setWeekFilter('all')}
                      className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 px-2 py-1.5 rounded-lg bg-slate-200/70"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {filteredEntries.length === 0 ? (
                <div className="bg-white border border-dashed border-slate-300 rounded-xl p-6 text-center text-xs text-slate-500">
                  Belum ada transaksi tercatat. Mulai dari Draft Koreksi Nota atau tab Upah / Deposit.
                </div>
              ) : (
                filteredEntries.map((e) => (
                  <div
                    key={e.id}
                    className={`rounded-xl border p-3.5 flex items-start justify-between gap-3 ${
                      e.titipanDo
                        ? 'bg-amber-50/80 border-amber-200'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs sm:text-sm font-semibold text-slate-900">
                          {e.nama}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          Minggu {e.week}
                        </span>
                        {e.titipanDo && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                            Titipan DO
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {e.tanggal} · {e.supplier} · {e.kategori}
                      </p>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <div
                        className={`text-xs sm:text-sm font-bold tabular-nums ${
                          e.type === 'deposit'
                            ? 'text-emerald-700'
                            : e.titipanDo
                            ? 'text-amber-800'
                            : 'text-slate-900'
                        }`}
                      >
                        {e.type === 'deposit' ? '+' : '-'}
                        {fmtRp(e.total)}
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        {e.type !== 'deposit' && (
                          <button
                            onClick={() => toggleTitipanDo(e.id)}
                            className="text-[11px] font-medium text-amber-800 hover:underline"
                          >
                            {e.titipanDo ? 'Jadikan Pengeluaran' : 'Set Titipan DO'}
                          </button>
                        )}
                        <button
                          onClick={() => setEntries((prev) => prev.filter((x) => x.id !== e.id))}
                          className="text-slate-400 hover:text-rose-600"
                          title="Hapus"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </section>
          </div>
        )}

        {tab === 'kas' && (
          <form
            onSubmit={addCashEntry}
            className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3 text-xs"
          >
            <h2 className="text-sm font-bold text-slate-900">Input Deposit / Upah Mingguan</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={cashForm.type}
                onChange={(e) => setCashForm({ ...cashForm, type: e.target.value })}
                className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
              >
                <option value="deposit">Deposit / Kas Masuk</option>
                <option value="wage">Upah Mingguan</option>
              </select>
              <input
                type="number"
                min="1"
                placeholder="Minggu ke-N"
                value={cashForm.week}
                onChange={(e) => setCashForm({ ...cashForm, week: e.target.value })}
                className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
              />
              <input
                type="date"
                value={cashForm.tanggal}
                onChange={(e) => setCashForm({ ...cashForm, tanggal: e.target.value })}
                className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
              />
              <input
                type="number"
                placeholder="Nominal (Rp)"
                value={cashForm.total}
                onChange={(e) => setCashForm({ ...cashForm, total: e.target.value })}
                className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <input
              placeholder="Uraian (opsional)"
              value={cashForm.nama}
              onChange={(e) => setCashForm({ ...cashForm, nama: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
            />
            <button className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl">
              Simpan Transaksi Kas
            </button>
          </form>
        )}

        {tab === 'supplier' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3 text-xs">
            <div className="flex gap-2">
              <input
                placeholder="Nama supplier baru"
                value={newSupplier}
                onChange={(e) => setNewSupplier(e.target.value)}
                className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
              />
              <button
                onClick={() => {
                  if (!newSupplier.trim()) return;
                  setSuppliers((s) => [...new Set([...s, newSupplier.trim().toUpperCase()])]);
                  setNewSupplier('');
                  notify('Supplier ditambahkan.');
                }}
                className="bg-slate-900 text-white font-semibold px-4 py-2 rounded-lg"
              >
                Tambah
              </button>
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {suppliers.length ? (
                suppliers.map((s) => (
                  <div key={s} className="px-3.5 py-2.5 bg-white font-medium text-slate-800">
                    {s}
                  </div>
                ))
              ) : (
                <div className="px-3.5 py-4 text-center text-slate-500 bg-white">
                  Belum ada master supplier. Tambahkan di atas.
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'backup' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-slate-600 font-medium mb-1">Nama Proyek</label>
                <input
                  value={project.namaProyek}
                  onChange={(e) => setProject({ ...project, namaProyek: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Tanggal Mulai (Minggu 1)</label>
                <input
                  type="date"
                  value={project.startDate || today}
                  onChange={(e) => setProject({ ...project, startDate: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-600 font-medium mb-1">
                Gemini API Key (Opsional, tersimpan di browser)
              </label>
              <input
                type="password"
                value={project.geminiApiKey}
                onChange={(e) => setProject({ ...project, geminiApiKey: e.target.value })}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={exportBackupJson}
                className="bg-slate-100 hover:bg-slate-200 border border-slate-300 px-3.5 py-2 rounded-lg font-semibold"
              >
                Backup JSON
              </button>
              <label className="bg-slate-100 hover:bg-slate-200 border border-slate-300 px-3.5 py-2 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Restore JSON
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => restoreBackupJson(e.target.files?.[0])}
                />
              </label>
              <button
                onClick={() => {
                  if (confirm('Bersihkan semua data dan mulai proyek kosong?')) {
                    const freshToday = getTodayISO();
                    const freshProject = { ...INITIAL_PROJECT, startDate: freshToday };
                    setProject(freshProject);
                    setSuppliers(DEFAULT_SUPPLIERS);
                    setEntries(INITIAL_ENTRIES);
                    setWeekFilter('all');
                    localStorage.setItem(
                      STORAGE_KEY,
                      JSON.stringify({
                        project: freshProject,
                        suppliers: DEFAULT_SUPPLIERS,
                        entries: INITIAL_ENTRIES,
                      })
                    );
                    notify('Data dibersihkan.');
                  }
                }}
                className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3.5 py-2 rounded-lg font-semibold flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Bersihkan Data
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
