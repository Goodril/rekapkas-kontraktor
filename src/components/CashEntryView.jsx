import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Wallet } from 'lucide-react';
import { CATEGORIES, computeWeekFromDate } from '../data/seedData';
import { fmtRp, getTodayISO, parseIndoNumber } from '../utils/formatters';

export default function CashEntryView({ project, suppliers, onAddEntry, onToast }) {
  const [entryType, setEntryType] = useState('deposit'); // 'deposit' | 'wage' | 'expense'
  const [tanggal, setTanggal] = useState(getTodayISO());
  const [weekOverride, setWeekOverride] = useState('');
  const [pihak, setPihak] = useState('');
  const [nama, setNama] = useState('');
  const [nominal, setNominal] = useState('');
  const [kategori, setKategori] = useState('Lainnya');
  const [keterangan, setKeterangan] = useState('');
  const [titipanDo, setTitipanDo] = useState(false);

  const autoWeek = computeWeekFromDate(tanggal, project?.startDate);
  const resolvedWeek = weekOverride ? Math.max(1, parseInt(weekOverride, 10) || autoWeek) : autoWeek;
  const amountNum = Math.max(0, Math.round(parseIndoNumber(nominal, 0)));

  const handleSelectType = (t) => {
    setEntryType(t);
    setTitipanDo(false);
    if (t === 'wage') setKategori('Upah');
    else if (t === 'deposit') setKategori('Lainnya');
    else setKategori('Material');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (amountNum <= 0) {
      onToast('Masukkan nominal lebih dari Rp 0.');
      return;
    }

    const defaultLabel =
      entryType === 'deposit'
        ? `Deposit Kas Minggu ${resolvedWeek}`
        : entryType === 'wage'
          ? `Upah Tukang Minggu ${resolvedWeek}`
          : 'Pengeluaran Langsung';

    const defaultParty =
      entryType === 'deposit' ? 'Kas Proyek' : entryType === 'wage' ? 'Tim Tukang' : 'Umum';

    const newEntry = {
      id: crypto.randomUUID(),
      type: entryType,
      tanggal,
      week: resolvedWeek,
      refNo: '',
      supplier: pihak.trim() || defaultParty,
      nama: nama.trim() || defaultLabel,
      kategori: entryType === 'wage' ? 'Upah' : entryType === 'deposit' ? 'Lainnya' : kategori,
      qty: 1,
      satuan: entryType === 'deposit' ? 'termin' : 'paket',
      hargaSatuan: amountNum,
      total: amountNum,
      titipanDo: entryType !== 'deposit' ? titipanDo : false,
      keterangan: keterangan.trim(),
    };

    onAddEntry(newEntry);
    setNominal('');
    setNama('');
    setKeterangan('');
    setWeekOverride('');
    setTitipanDo(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 animate-slide-up">
      {/* Mode selector */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1221]">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          Catat Kas Masuk &amp; Pengeluaran
        </h2>
        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          Untuk deposit termin, upah mingguan, atau belanja langsung tanpa scan foto.
        </p>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            { id: 'deposit', label: 'Deposit', icon: ArrowDownLeft, activeCls: 'bg-emerald-600 text-white shadow-sm' },
            { id: 'wage', label: 'Upah', icon: Wallet, activeCls: 'bg-sky-600 text-white shadow-sm' },
            { id: 'expense', label: 'Langsung', icon: ArrowUpRight, activeCls: 'bg-slate-900 text-white shadow-sm dark:bg-emerald-600' },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = entryType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectType(tab.id)}
                className={`flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold transition ${
                  active
                    ? tab.activeCls
                    : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Nominal (Rp)
            </label>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={nominal}
              onChange={(e) => setNominal(e.target.value)}
              placeholder="Contoh: 5000000"
              className="mt-1 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-lg font-extrabold tabular-nums text-slate-900 placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            {amountNum > 0 && (
              <p className="mt-1 text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                Terbaca: {fmtRp(amountNum)}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Tanggal
              </label>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => {
                  setTanggal(e.target.value);
                  setWeekOverride('');
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Minggu ke- (Auto: {autoWeek})
              </label>
              <input
                type="number"
                min="1"
                value={weekOverride}
                onChange={(e) => setWeekOverride(e.target.value)}
                placeholder={`Otomatis (${autoWeek})`}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              {entryType === 'deposit'
                ? 'Sumber Dana'
                : entryType === 'wage'
                  ? 'Nama Tim / Mandor'
                  : 'Supplier / Penerima'}
            </label>
            <input
              type="text"
              list="kas-party-list"
              value={pihak}
              onChange={(e) => setPihak(e.target.value)}
              placeholder={
                entryType === 'deposit'
                  ? 'Misal: Owner / Termin 1'
                  : entryType === 'wage'
                    ? 'Misal: Tim Tukang'
                    : 'Nama toko / vendor'
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <datalist id="kas-party-list">
              {suppliers.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Uraian Transaksi
            </label>
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder={
                entryType === 'deposit'
                  ? `Deposit Kas Minggu ${resolvedWeek}`
                  : entryType === 'wage'
                    ? `Upah Tukang Minggu ${resolvedWeek}`
                    : 'Misal: Utilitas Proyek / Sewa Alat'
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {entryType === 'expense' && (
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Kategori
              </label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Catatan Tambahan (Opsional)
            </label>
            <textarea
              rows={2}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Detail transfer, jumlah tukang, dll."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {entryType !== 'deposit' && (
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2.5 text-xs font-semibold text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/25 dark:text-amber-300">
              <input
                type="checkbox"
                checked={titipanDo}
                onChange={(e) => setTitipanDo(e.target.checked)}
                className="h-4 w-4 accent-amber-500"
              />
              Catat sebagai Titipan DO (dikecualikan dari saldo efektif)
            </label>
          )}

          <button
            type="submit"
            className={`flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold text-white shadow-sm transition active:scale-[0.98] ${
              entryType === 'deposit'
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : entryType === 'wage'
                  ? 'bg-sky-600 hover:bg-sky-700'
                  : 'bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            Simpan{' '}
            {entryType === 'deposit'
              ? 'Deposit'
              : entryType === 'wage'
                ? 'Upah'
                : 'Pengeluaran'}
          </button>
        </div>
      </section>
    </form>
  );
}
