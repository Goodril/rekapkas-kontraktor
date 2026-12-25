import {
  Building2,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Home,
  Moon,
  ReceiptText,
  ScanLine,
  Settings,
  ShieldCheck,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import BrandLogo from './BrandLogo';

const DRAWER_LINKS = [
  { id: 'home', label: 'Beranda', desc: 'Ringkasan saldo & grafik', icon: Home },
  { id: 'scan', label: 'Scan & Draft Nota', desc: 'Multi-foto AI & koreksi', icon: ScanLine },
  { id: 'history', label: 'Riwayat Transaksi', desc: 'Cari, filter & edit nota', icon: ReceiptText },
  { id: 'kas', label: 'Kas & Upah', desc: 'Deposit & upah mingguan', icon: Wallet },
  { id: 'suppliers', label: 'Master Supplier', desc: 'Kelola toko & rekap belanja', icon: Building2 },
  { id: 'settings', label: 'Pengaturan & Backup', desc: 'Proyek, API key & JSON', icon: Settings },
];

export default function SideDrawer({
  open,
  onClose,
  activeTab,
  onSelectTab,
  project,
  theme,
  onToggleTheme,
  onExportExcel,
  onExportBackup,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
      />
      <aside className="relative flex h-full w-[82%] max-w-[320px] flex-col bg-white shadow-2xl dark:bg-[#080D1A] dark:border-l dark:border-slate-800/90 animate-drawer-in pt-safe pb-safe">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800/80">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo size={42} className="rounded-xl shadow-md" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-base font-bold text-slate-900 dark:text-white">
                  RekapKas
                </h2>
                <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  v2.0
                </span>
              </div>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {project?.namaProyek || 'Proyek Baru'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Theme Switcher Card */}
        <div className="px-4 pt-4">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left transition hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-emerald-600/60"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-amber-500 shadow-xs dark:bg-slate-800 dark:text-emerald-400">
                {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  {theme === 'dark' ? 'Dark OLED Aktif' : 'Light Mode Aktif'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Ketuk untuk ganti ke {theme === 'dark' ? 'Light' : 'Dark OLED'}
                </p>
              </div>
            </div>
            <span
              className={`relative h-5 w-9 rounded-full transition ${
                theme === 'dark' ? 'bg-emerald-500' : 'bg-slate-300'
              }`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  theme === 'dark' ? 'translate-x-4.5' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>
        </div>

        {/* Nav List */}
        <div className="flex-1 overflow-y-auto px-3 py-3">
          <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Menu Utama
          </p>
          <div className="space-y-1">
            {DRAWER_LINKS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    onClose();
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                    active
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      active
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold leading-tight">{item.label}</p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {item.desc}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                </button>
              );
            })}
          </div>

          {/* Quick Actions */}
          <p className="mt-5 px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Aksi Cepat
          </p>
          <div className="space-y-1.5 px-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onExportExcel();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98]"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Laporan Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onExportBackup();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-4 w-4 text-slate-500 dark:text-slate-400" />
              Simpan Cadangan JSON
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 px-5 py-3 dark:border-slate-800/80">
          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <span>Offline-first · Tersimpan lokal di perangkat</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
