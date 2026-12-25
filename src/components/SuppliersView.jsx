import { useMemo, useState } from 'react';
import { Building2, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { fmtRp } from '../utils/formatters';
import ConfirmModal from './ConfirmModal';

export default function SuppliersView({
  suppliers,
  entries,
  onAddSupplier,
  onRenameSupplier,
  onDeleteSupplier,
}) {
  const [newName, setNewName] = useState('');
  const [editTarget, setEditTarget] = useState(null);
  const [editName, setEditName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const statsMap = useMemo(() => {
    const map = {};
    entries.forEach((e) => {
      if (e.type === 'deposit') return;
      const key = (e.supplier || 'Umum').toLowerCase();
      if (!map[key]) map[key] = { count: 0, eff: 0, doSum: 0 };
      map[key].count++;
      if (e.titipanDo) map[key].doSum += Number(e.total || 0);
      else map[key].eff += Number(e.total || 0);
    });
    return map;
  }, [entries]);

  const handleAdd = (e) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddSupplier(trimmed);
    setNewName('');
  };

  const commitRename = (oldName) => {
    const trimmed = editName.trim();
    if (trimmed && trimmed !== oldName) {
      onRenameSupplier(oldName, trimmed);
    }
    setEditTarget(null);
    setEditName('');
  };

  return (
    <div className="space-y-4 animate-slide-up">
      <section className="rounded-3xl border border-slate-200/90 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1221]">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Master Supplier</h2>
        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          Daftar toko membantu AI mencocokkan nama supplier dengan konsisten di setiap nota.
        </p>

        <form onSubmit={handleAdd} className="mt-3 flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Tambah toko / supplier baru..."
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.97]"
          >
            <Plus className="h-4 w-4" />
            Tambah
          </button>
        </form>
      </section>

      {suppliers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center dark:border-slate-800 dark:bg-[#0B1221]">
          <Building2 className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-700" />
          <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
            Belum ada supplier terdaftar
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tambahkan manual di atas atau otomatis saat menyimpan hasil Scan Nota.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {suppliers.map((sup) => {
            const st = statsMap[sup.toLowerCase()] || { count: 0, eff: 0, doSum: 0 };
            const isEditing = editTarget === sup;
            return (
              <div
                key={sup}
                className="rounded-2xl border border-slate-200/90 bg-white p-3.5 dark:border-slate-800 dark:bg-[#0B1221]"
              >
                {isEditing ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      autoFocus
                      className="min-w-0 flex-1 rounded-xl border border-emerald-400 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => commitRename(sup)}
                      className="rounded-lg bg-emerald-600 p-1.5 text-white"
                      aria-label="Simpan nama"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditTarget(null)}
                      className="rounded-lg bg-slate-100 p-1.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      aria-label="Batal"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {sup}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {st.count} transaksi · Efektif{' '}
                        <strong className="tabular-nums text-slate-800 dark:text-slate-200">
                          {fmtRp(st.eff)}
                        </strong>
                      </p>
                      {st.doSum > 0 && (
                        <p className="mt-0.5 text-[10px] font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                          Titipan DO: {fmtRp(st.doSum)}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditTarget(sup);
                          setEditName(sup);
                        }}
                        className="rounded-lg bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                        aria-label="Ubah nama supplier"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(sup)}
                        className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-400"
                        aria-label="Hapus supplier"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Supplier?"
        message={
          deleteTarget
            ? `"${deleteTarget}" akan dihapus dari Master Supplier. Transaksi yang sudah tercatat tetap aman di Riwayat.`
            : ''
        }
        confirmLabel="Hapus"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteSupplier(deleteTarget);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
