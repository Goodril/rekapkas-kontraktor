import { useRef, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sun,
  Upload,
} from 'lucide-react';
import { DEFAULT_GEMINI_MODEL } from '../data/seedData';
import ConfirmModal from './ConfirmModal';

export default function SettingsView({
  project,
  theme,
  onToggleTheme,
  onUpdateProject,
  onRecalcWeeks,
  onExportBackup,
  onImportBackup,
  onExportExcel,
  onResetAll,
}) {
  const fileRef = useRef(null);
  const [showKey, setShowKey] = useState(false);
  const [includeKeyInBackup, setIncludeKeyInBackup] = useState(false);
  const [restoreMode, setRestoreMode] = useState('merge'); // 'merge' | 'replace'
  const [confirmReset, setConfirmReset] = useState(false);
  const [keepKeyOnReset, setKeepKeyOnReset] = useState(true);
  const [confirmRecalc, setConfirmRecalc] = useState(false);

  const handleFilePick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const txt = await file.text();
      onImportBackup(txt, restoreMode);
    } catch {
      onImportBackup('', restoreMode);
    }
  };

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Theme */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1221]">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Tampilan Aplikasi</h2>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => theme === 'dark' && onToggleTheme()}
            className={`flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-bold transition ${
              theme === 'light'
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                : 'border-slate-700 bg-slate-900 text-slate-300'
            }`}
          >
            <Sun className="h-4 w-4" />
            Light Mode
          </button>
          <button
            type="button"
            onClick={() => theme === 'light' && onToggleTheme()}
            className={`flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-bold transition ${
              theme === 'dark'
                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            <Moon className="h-4 w-4" />
            Dark OLED
          </button>
        </div>
      </section>

      {/* Project Profile */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1221]">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Profil Proyek</h2>
        <div className="mt-3 space-y-2.5">
          <div>
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Nama Proyek
            </label>
            <input
              type="text"
              value={project.namaProyek}
              onChange={(e) => onUpdateProject({ namaProyek: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Lokasi
              </label>
              <input
                type="text"
                value={project.lokasi}
                onChange={(e) => onUpdateProject({ lokasi: e.target.value })}
                placeholder="Opsional"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Periode
              </label>
              <input
                type="text"
                value={project.periode}
                onChange={(e) => onUpdateProject({ periode: e.target.value })}
                placeholder="Misal: Q4 2026"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Tanggal Mulai Proyek (Basis Minggu 1)
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="date"
                value={project.startDate}
                onChange={(e) => onUpdateProject({ startDate: e.target.value })}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setConfirmRecalc(true)}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Hitung Ulang
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Gemini API Key */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1221]">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Koneksi AI (Scan Nota)
          </h2>
        </div>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          API Key hanya disimpan di perangkat ini dan tidak ikut terkirim ke file cadangan kecuali Anda mencentang opsi di bawah.
        </p>

        <div className="mt-3 space-y-2.5">
          <div>
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Gemini API Key
            </label>
            <div className="relative mt-1">
              <input
                type={showKey ? 'text' : 'password'}
                value={project.geminiApiKey}
                onChange={(e) => onUpdateProject({ geminiApiKey: e.target.value })}
                placeholder="Tempel API Key Gemini Anda"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-10 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label="Tampilkan atau sembunyikan API Key"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Model Gemini (Default: {DEFAULT_GEMINI_MODEL})
            </label>
            <input
              type="text"
              value={project.geminiModel || DEFAULT_GEMINI_MODEL}
              onChange={(e) => onUpdateProject({ geminiModel: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>
      </section>

      {/* Export & Backup / Restore */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1221]">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          Laporan &amp; Cadangan Data
        </h2>

        <div className="mt-3 space-y-2.5">
          <button
            type="button"
            onClick={onExportExcel}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98]"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Laporan Excel (.xlsx)
          </button>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <input
              type="checkbox"
              checked={includeKeyInBackup}
              onChange={(e) => setIncludeKeyInBackup(e.target.checked)}
              className="h-3.5 w-3.5 accent-emerald-600"
            />
            Sertakan API Key saat ekspor backup JSON (default tidak)
          </label>

          <button
            type="button"
            onClick={() => onExportBackup(includeKeyInBackup)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <Download className="h-4 w-4 text-slate-500" />
            Simpan Backup Data (.json)
          </button>

          <div className="border-t border-slate-100 pt-2.5 dark:border-slate-800/80">
            <p className="mb-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Mode Pemulihan (Restore JSON)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRestoreMode('merge')}
                className={`rounded-xl py-1.5 text-[11px] font-semibold transition ${
                  restoreMode === 'merge'
                    ? 'bg-sky-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                Gabung (Merge)
              </button>
              <button
                type="button"
                onClick={() => setRestoreMode('replace')}
                className={`rounded-xl py-1.5 text-[11px] font-semibold transition ${
                  restoreMode === 'replace'
                    ? 'bg-amber-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                Ganti Semua
              </button>
            </div>

            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleFilePick}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-emerald-400 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Upload className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Pulihkan dari File JSON
            </button>
          </div>
        </div>
      </section>

      {/* Danger Zone */}
      <section className="rounded-3xl border border-rose-200/80 bg-rose-50/50 p-4 dark:border-rose-900/50 dark:bg-rose-950/15">
        <h2 className="text-sm font-bold text-rose-700 dark:text-rose-400">Reset Ruang Kerja</h2>
        <p className="mt-0.5 text-[11px] text-rose-600/90 dark:text-rose-300/80">
          Menghapus seluruh transaksi dan supplier di perangkat ini. Pastikan Anda sudah menyimpan backup JSON bila perlu.
        </p>

        <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-[11px] font-medium text-rose-800 dark:text-rose-200">
          <input
            type="checkbox"
            checked={keepKeyOnReset}
            onChange={(e) => setKeepKeyOnReset(e.target.checked)}
            className="h-3.5 w-3.5 accent-rose-600"
          />
          Pertahankan Gemini API Key setelah reset
        </label>

        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700 active:scale-[0.98]"
        >
          <RotateCcw className="h-4 w-4" />
          Bersihkan Semua Data Lokal
        </button>
      </section>

      <div className="flex items-center justify-center gap-1.5 pb-2 text-[11px] text-slate-400">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
        <span>RekapKas Kontraktor v2.0 · Offline-First</span>
      </div>

      <ConfirmModal
        open={confirmRecalc}
        title="Hitung Ulang Nomor Minggu?"
        message={`Semua nomor minggu transaksi akan disesuaikan ulang berdasarkan tanggal mulai proyek (${project.startDate}).`}
        confirmLabel="Hitung Ulang"
        onCancel={() => setConfirmRecalc(false)}
        onConfirm={() => {
          onRecalcWeeks();
          setConfirmRecalc(false);
        }}
      />

      <ConfirmModal
        open={confirmReset}
        title="Reset Seluruh Data?"
        message="Tindakan ini akan mengosongkan semua transaksi dan daftar supplier di perangkat ini."
        confirmLabel="Ya, Kosongkan"
        danger
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onResetAll(keepKeyOnReset);
          setConfirmReset(false);
        }}
      />
    </div>
  );
}
