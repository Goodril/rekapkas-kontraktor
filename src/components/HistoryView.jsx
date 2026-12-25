import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Package,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORIES, computeWeekFromDate } from '../data/seedData';
import { fmtDateShort, fmtRp, parseIndoNumber } from '../utils/formatters';
import ConfirmModal from './ConfirmModal';

export default function HistoryView({
  project,
  entries,
  suppliers,
  onToggleDo,
  onUpdateEntry,
  onDeleteEntry,
}) {
  const [search, setSearch] = useState('');
  const [weekFilter, setWeekFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [catFilter, setCatFilter] = useState('all');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const weeks = useMemo(() => {
    return [...new Set(entries.map((e) => Number(e.week || 1)))].sort((a, b) => a - b);
  }, [entries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...entries]
      .filter((e) => {
        if (weekFilter !== 'all' && Number(e.week || 1) !== Number(weekFilter)) return false;
        if (statusFilter === 'deposit' && e.type !== 'deposit') return false;
        if (statusFilter === 'expense' && (e.type !== 'expense' || e.titipanDo)) return false;
        if (statusFilter === 'wage' && (e.type !== 'wage' || e.titipanDo)) return false;
        if (statusFilter === 'do' && !e.titipanDo) return false;
        if (catFilter !== 'all' && e.kategori !== catFilter) return false;
        if (q) {
          const hay = `${e.nama} ${e.supplier} ${e.refNo} ${e.keterangan} ${e.kategori}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const d = String(b.tanggal || '').localeCompare(String(a.tanggal || ''));
        if (d !== 0) return d;
        return Number(b.week || 1) - Number(a.week || 1);
      });
  }, [entries, search, weekFilter, statusFilter, catFilter]);

  const stats = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    let doSum = 0;
    filtered.forEach((e) => {
      const val = Number(e.total || 0);
      if (e.type === 'deposit') masuk += val;
      else if (e.titipanDo) doSum += val;
      else keluar += val;
    });
    return { masuk, keluar, doSum };
  }, [filtered]);

  const openEdit = (entry) => {
    setEditing({
      ...entry,
      qty: String(entry.qty ?? 1),
      hargaSatuan: String(entry.hargaSatuan ?? entry.total ?? 0),
    });
  };

  const saveEdit = () => {
    if (!editing) return;
    const qty = Math.max(0.01, parseIndoNumber(editing.qty, 1));
    const hargaSatuan = Math.max(0, Math.round(parseIndoNumber(editing.hargaSatuan, 0)));
    const total = Math.round(qty * hargaSatuan);
    const updated = {
      ...editing,
      nama: String(editing.nama || '').trim() || 'Transaksi',
      supplier: String(editing.supplier || '').trim() || 'Umum',
      refNo: String(editing.refNo || '').trim(),
      satuan: String(editing.satuan || '').trim() || 'pcs',
      keterangan: String(editing.keterangan || '').trim(),
      qty,
      hargaSatuan,
      total,
      week: Math.max(1, parseInt(editing.week, 10) || computeWeekFromDate(editing.tanggal, project?.startDate)),
      titipanDo: editing.type !== 'deposit' ? Boolean(editing.titipanDo) : false,
    };
    onUpdateEntry(updated);
    setEditing(null);
  };

  return (
    <div className="space-y-3.5 animate-slide-up">
      {/* Search & Filters */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-3.5 dark:border-slate-800 dark:bg-[#0B1221]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari barang, toko, ref, atau catatan..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-2">
          <select
            value={weekFilter}
            onChange={(e) => setWeekFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] font-medium text-slate-700 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="all">Semua Minggu</option>
            {weeks.map((w) => (
              <option key={w} value={w}>
                Minggu {w}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] font-medium text-slate-700 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="all">Semua Status</option>
            <option value="expense">Material/Ops</option>
            <option value="wage">Upah</option>
            <option value="deposit">Deposit</option>
            <option value="do">Titipan DO</option>
          </select>

          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] font-medium text-slate-700 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="all">Semua Kat.</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Filtered Subtotal Strip */}
        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-2.5 text-center dark:border-slate-800/80">
          <div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Masuk</p>
            <p className="truncate text-[11px] font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {fmtRp(stats.masuk)}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Keluar</p>
            <p className="truncate text-[11px] font-bold tabular-nums text-slate-900 dark:text-white">
              {fmtRp(stats.keluar)}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-amber-600 dark:text-amber-400">Titipan DO</p>
            <p className="truncate text-[11px] font-bold tabular-nums text-amber-700 dark:text-amber-300">
              {fmtRp(stats.doSum)}
            </p>
          </div>
        </div>
      </section>

      {/* Entries list */}
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Menampilkan {filtered.length} transaksi
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center dark:border-slate-800 dark:bg-[#0B1221]">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Tidak ada transaksi yang cocok
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Coba ubah filter minggu, status, atau kata kunci pencarian.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((e) => {
            const isDep = e.type === 'deposit';
            const isDo = !isDep && Boolean(e.titipanDo);
            return (
              <article
                key={e.id}
                className={`rounded-2xl border p-3.5 transition ${
                  isDo
                    ? 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/20'
                    : 'border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#0B1221]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isDep
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : isDo
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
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
                      <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {e.nama}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {e.supplier} · {fmtDateShort(e.tanggal)} · M{e.week}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {e.kategori}
                        </span>
                        {!isDep && (
                          <span className="text-[10px] text-slate-500 tabular-nums dark:text-slate-400">
                            {e.qty} {e.satuan} × {fmtRp(e.hargaSatuan)}
                          </span>
                        )}
                        {e.refNo && (
                          <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                            #{e.refNo}
                          </span>
                        )}
                        {isDo && (
                          <span className="rounded-md bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-500/25 dark:text-amber-200">
                            TITIPAN DO
                          </span>
                        )}
                      </div>
                      {e.keterangan && (
                        <p className="mt-1 text-[11px] italic text-slate-500 dark:text-slate-400">
                          {e.keterangan}
                        </p>
                      )}
                    </div>
                  </div>

                  <p
                    className={`shrink-0 text-sm font-extrabold tabular-nums ${
                      isDep
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : isDo
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {isDep ? '+' : isDo ? '' : '-'}
                    {fmtRp(e.total)}
                  </p>
                </div>

                <div className="mt-2.5 flex items-center justify-end gap-2 border-t border-slate-100 pt-2 dark:border-slate-800/80">
                  {!isDep && (
                    <button
                      type="button"
                      onClick={() => onToggleDo(e.id)}
                      className={`mr-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        isDo
                          ? 'bg-amber-200/80 text-amber-900 dark:bg-amber-500/25 dark:text-amber-200'
                          : 'bg-slate-100 text-slate-600 hover:bg-amber-100 hover:text-amber-800 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <Package className="h-3.5 w-3.5" />
                      {isDo ? 'Kembalikan ke Efektif' : 'Tandai Titipan DO'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(e)}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(e)}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                    Hapus
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <div
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setEditing(null)}
          />
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#0B1221] animate-slide-up pb-safe">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Edit Transaksi</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Uraian / Nama Barang
                </label>
                <input
                  type="text"
                  value={editing.nama}
                  onChange={(e) => setEditing((prev) => ({ ...prev, nama: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={editing.tanggal}
                    onChange={(e) => {
                      const d = e.target.value;
                      setEditing((prev) => ({
                        ...prev,
                        tanggal: d,
                        week: computeWeekFromDate(d, project?.startDate),
                      }));
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Minggu ke-
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={editing.week}
                    onChange={(e) => setEditing((prev) => ({ ...prev, week: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs tabular-nums text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Supplier / Pihak
                  </label>
                  <input
                    type="text"
                    list="edit-supplier-list"
                    value={editing.supplier}
                    onChange={(e) => setEditing((prev) => ({ ...prev, supplier: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <datalist id="edit-supplier-list">
                    {suppliers.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Kategori
                  </label>
                  <select
                    value={editing.kategori}
                    onChange={(e) => setEditing((prev) => ({ ...prev, kategori: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-3">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Qty
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={editing.qty}
                    onChange={(e) => setEditing((prev) => ({ ...prev, qty: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs tabular-nums text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div className="col-span-3">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Satuan
                  </label>
                  <input
                    type="text"
                    value={editing.satuan}
                    onChange={(e) => setEditing((prev) => ({ ...prev, satuan: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div className="col-span-6">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Harga Satuan (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editing.hargaSatuan}
                    onChange={(e) =>
                      setEditing((prev) => ({ ...prev, hargaSatuan: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs tabular-nums text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    No. Ref
                  </label>
                  <input
                    type="text"
                    value={editing.refNo || ''}
                    onChange={(e) => setEditing((prev) => ({ ...prev, refNo: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Subtotal Preview
                  </label>
                  <div className="mt-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold tabular-nums text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                    {fmtRp(
                      Math.round(
                        Math.max(0, parseIndoNumber(editing.qty, 1)) *
                          Math.max(0, parseIndoNumber(editing.hargaSatuan, 0))
                      )
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Keterangan
                </label>
                <input
                  type="text"
                  value={editing.keterangan || ''}
                  onChange={(e) =>
                    setEditing((prev) => ({ ...prev, keterangan: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {editing.type !== 'deposit' && (
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.titipanDo)}
                    onChange={(e) =>
                      setEditing((prev) => ({ ...prev, titipanDo: e.target.checked }))
                    }
                    className="h-4 w-4 accent-amber-500"
                  />
                  Tandai sebagai Titipan DO (nominal tetap tercatat, dikecualikan dari saldo)
                </label>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={saveEdit}
                  className="rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                >
                  Simpan Perubahan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleting)}
        title="Hapus Transaksi?"
        message={
          deleting
            ? `Transaksi "${deleting.nama}" (${fmtRp(deleting.total)}) akan dihapus permanen dari perangkat ini.`
            : ''
        }
        confirmLabel="Hapus"
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) onDeleteEntry(deleting.id);
          setDeleting(null);
        }}
      />
    </div>
  );
}
