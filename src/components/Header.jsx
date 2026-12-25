import { FileSpreadsheet, Loader2, Menu } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Header({ projectName, onExport, exporting, onOpenDrawer, onGoHome }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#080D1A]/90 pt-safe">
      <div className="mx-auto flex max-w-lg items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          onClick={onGoHome}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left active:opacity-80"
        >
          <BrandLogo size={36} className="rounded-[10px] shadow-sm" />
          <div className="min-w-0">
            <h1 className="truncate text-[15px] font-bold leading-tight tracking-tight text-slate-900 dark:text-white">
              RekapKas
            </h1>
            <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {projectName || 'Proyek Baru'}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExport}
            disabled={exporting}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white shadow-sm shadow-emerald-600/20 transition active:scale-[0.97] hover:bg-emerald-700 disabled:opacity-60"
            title="Export laporan Excel (.xlsx)"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-3.5 w-3.5" />
            )}
            <span>Excel</span>
          </button>

          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Buka menu navigasi"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 active:scale-[0.96] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Menu className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
