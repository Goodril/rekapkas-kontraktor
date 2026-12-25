import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  ChevronRight,
  FileSpreadsheet,
  Package,
  ScanLine,
  Wallet,
} from 'lucide-react';
import { fmtDateShort, fmtRp, fmtRpCompact } from '../utils/formatters';

export default function HomeView({
  project,
  entries,
  suppliers,
  summary,
  onNavigate,
  onExport,
}) {
  const { totalDeposit, totalExpense, saldo, totalDo, expenseCount, doCount } = summary;
  const spendRatio =
    totalDeposit > 0 ? Math.min(100, Math.round((totalExpense / totalDeposit) * 100)) : 0;

  // Category breakdown (effective expenses only)
  const catMap = {};
  entries.forEach((e) => {
    if (e.type === 'deposit' || e.titipanDo) return;
    const cat = e.kategori || 'Lainnya';
    catMap[cat] = (catMap[cat] || 0) + Number(e.total || 0);
  });
  const catRows = Object.entries(catMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const recent = [...entries]
    .sort((a, b) => String(b.tanggal || '').localeCompare(String(a.tanggal || '')))
    .slice(0, 5);

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Hero Saldo Card */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1626] via-[#0D2332] to-[#0C5C3F] p-5 text-white shadow-lg shadow-slate-900/15 dark:shadow-emerald-950/40 dark:border dark:border-emerald-900/40">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-emerald-400/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 left-6 h-36 w-36 rounded-full bg-emerald-500/20 blur-2xl" />

        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-200">
              {project?.lokasi || 'Saldo Kas Proyek'}
            </span>
            <p className="mt-2.5 text-xs font-medium text-slate-300">Saldo Akhir Tersedia</p>
            <p
              className={`mt-0.5 text-[28px] font-extrabold leading-tight tracking-tight tabular-nums ${
                saldo < 0 ? 'text-rose-300' : 'text-white'
              }`}
            >
              {fmtRp(saldo)}
            </p>
          </div>
          <span className="rounded-2xl bg-white/10 p-2.5 text-emerald-300 backdrop-blur-sm">
            <Wallet className="h-5 w-5" />
          </span>
        </div>

        {/* Cashflow progress */}
        <div className="relative mt-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
            <span>Serapan Dana</span>
            <span className="tabular-nums text-emerald-200">
              {totalDeposit > 0 ? `${spendRatio}% terpakai` : 'Belum ada deposit'}
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                spendRatio > 95 ? 'bg-rose-400' : spendRatio > 80 ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
              style={{ width: `${spendRatio}%` }}
            />
          </div>
        </div>

        {/* Quick stats row inside hero */}
        <div className="relative mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white/10 px-3 py-2.5 backdrop-blur-sm">
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-200">
              <ArrowDownLeft className="h-3.5 w-3.5" />
              <span>Total Deposit</span>
            </div>
            <p className="mt-0.5 truncate text-sm font-bold tabular-nums text-white">
              {fmtRp(totalDeposit)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 px-3 py-2.5 backdrop-blur-sm">
            <div className="flex items-center gap-1.5 text-[11px] text-rose-200">
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>Keluar Efektif</span>
            </div>
            <p className="mt-0.5 truncate text-sm font-bold tabular-nums text-white">
              {fmtRp(totalExpense)}
            </p>
          </div>
        </div>
      </section>

      {/* Secondary KPI strip */}
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/80 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/25">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              Titipan DO (Info)
            </span>
            <Package className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-1 truncate text-base font-bold tabular-nums text-amber-950 dark:text-amber-100">
            {fmtRp(totalDo)}
          </p>
          <p className="mt-0.5 text-[10px] text-amber-700/90 dark:text-amber-400/80">
            {doCount} item dikecualikan dari saldo
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('suppliers')}
          className="rounded-2xl border border-slate-200/90 bg-white p-3.5 text-left transition hover:border-emerald-300 active:scale-[0.98] dark:border-slate-800 dark:bg-[#0B1221] dark:hover:border-emerald-700"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Supplier & Nota
            </span>
            <Building2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-1 text-base font-bold tabular-nums text-slate-900 dark:text-white">
            {suppliers.length} <span className="text-xs font-medium text-slate-500">toko</span>
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
            {expenseCount} transaksi pengeluaran
          </p>
        </button>
      </section>

      {/* Quick Actions */}
      <section className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => onNavigate('scan')}
          className="flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white py-3 text-center shadow-2xs transition hover:border-emerald-400 active:scale-[0.97] dark:border-slate-800 dark:bg-[#0B1221]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
            <ScanLine className="h-5 w-5" />
          </span>
          <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
            Scan Nota
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('kas')}
          className="flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white py-3 text-center shadow-2xs transition hover:border-emerald-400 active:scale-[0.97] dark:border-slate-800 dark:bg-[#0B1221]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
            <Wallet className="h-5 w-5" />
          </span>
          <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
            Input Kas
          </span>
        </button>

        <button
          type="button"
          onClick={onExport}
          className="flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white py-3 text-center shadow-2xs transition hover:border-emerald-400 active:scale-[0.97] dark:border-slate-800 dark:bg-[#0B1221]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <FileSpreadsheet className="h-5 w-5" />
          </span>
          <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
            Export .xlsx
          </span>
        </button>
      </section>

      {/* Category Breakdown */}
      {catRows.length > 0 && (
        <section className="rounded-3xl border border-slate-200/90 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1221]">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Distribusi Pengeluaran
            </h2>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Efektif
            </span>
          </div>
          <div className="space-y-3">
            {catRows.map(([cat, amount]) => {
              const pct = totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0;
              return (
                <div key={cat}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{cat}</span>
                    <span className="tabular-nums text-slate-500 dark:text-slate-400">
                      <strong className="text-slate-900 dark:text-white">
                        {fmtRpCompact(amount)}
                      </strong>{' '}
                      · {pct}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Recent Transactions */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1221]">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Transaksi Terbaru</h2>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
          >
            Semua
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recent.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center dark:border-slate-800">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Belum ada transaksi
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Mulai dengan mencatat deposit di tab <strong>Kas</strong> atau foto nota di{' '}
              <strong>Scan Nota</strong>.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {recent.map((e) => {
              const isDep = e.type === 'deposit';
              const isDo = !isDep && e.titipanDo;
              return (
                <div key={e.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                        isDep
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                          : isDo
                            ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {isDep ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : isDo ? (
                        <Package className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {e.nama}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {e.supplier} · {fmtDateShort(e.tanggal)} · M{e.week}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-bold tabular-nums ${
                        isDep
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : isDo
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {isDep ? '+' : isDo ? '' : '-'}
                      {fmtRp(e.total)}
                    </p>
                    {isDo && (
                      <span className="inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                        TITIPAN DO
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
