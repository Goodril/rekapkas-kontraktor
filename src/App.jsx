import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_GEMINI_MODEL,
  INITIAL_PROJECT,
  STORAGE_KEY,
  THEME_KEY,
  computeWeekFromDate,
  loadLocalWorkspace,
  normalizeEntry,
} from './data/seedData';
import { exportRekapExcel } from './utils/exportExcel';
import { getTodayISO, safeFileSlug } from './utils/formatters';
import { saveDeviceFile } from './utils/saveDeviceFile';
import Header from './components/Header';
import SideDrawer from './components/SideDrawer';
import BottomNav from './components/BottomNav';
import HomeView from './components/HomeView';
import ScanDraftView from './components/ScanDraftView';
import HistoryView from './components/HistoryView';
import CashEntryView from './components/CashEntryView';
import SuppliersView from './components/SuppliersView';
import SettingsView from './components/SettingsView';

export default function App() {
  const initial = useMemo(() => loadLocalWorkspace(), []);
  const [project, setProject] = useState(initial.project);
  const [suppliers, setSuppliers] = useState(initial.suppliers);
  const [entries, setEntries] = useState(initial.entries);

  // Default strictly Light Mode unless user explicitly chose 'dark'
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [activeTab, setActiveTab] = useState('home');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef(null);

  const showToast = (msg) => {
    setToast(String(msg || ''));
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 3200);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Persist workspace locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ project, suppliers, entries }));
    } catch {
      // Storage quota full or disabled
    }
  }, [project, suppliers, entries]);

  // Apply Tailwind class-based dark mode + dynamic theme-color meta
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#030617' : '#FFFFFF');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const summary = useMemo(() => {
    let totalDeposit = 0;
    let totalExpense = 0;
    let totalDo = 0;
    let expenseCount = 0;
    let doCount = 0;
    entries.forEach((e) => {
      const val = Number(e.total || 0);
      if (e.type === 'deposit') {
        totalDeposit += val;
      } else if (e.titipanDo) {
        totalDo += val;
        doCount++;
      } else {
        totalExpense += val;
        expenseCount++;
      }
    });
    return {
      totalDeposit,
      totalExpense,
      saldo: totalDeposit - totalExpense,
      totalDo,
      expenseCount,
      doCount,
    };
  }, [entries]);

  const handleExportExcel = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportRekapExcel({ project, entries });
      showToast('Laporan Excel (.xlsx) siap disimpan / dibagikan.');
    } catch (err) {
      showToast(`Gagal export Excel: ${err?.message || 'Unknown error'}`);
    } finally {
      setExporting(false);
    }
  };

  const handleExportBackup = async (includeApiKey = false) => {
    try {
      const safeProject = { ...project };
      if (!includeApiKey) delete safeProject.geminiApiKey;
      const payload = {
        app: 'RekapKas Kontraktor',
        version: 2,
        exportedAt: new Date().toISOString(),
        project: safeProject,
        suppliers,
        entries,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const fileName = `rekapkas-backup-${safeFileSlug(project.namaProyek)}-${getTodayISO()}.json`;
      await saveDeviceFile(blob, fileName, {
        title: fileName,
        text: `Cadangan Data RekapKas (${entries.length} transaksi)`,
        dialogTitle: 'Simpan atau Bagikan Backup JSON',
      });
      showToast('Backup JSON siap disimpan / dibagikan.');
    } catch (err) {
      showToast(`Gagal membuat backup: ${err?.message || 'Unknown error'}`);
    }
  };

  const handleImportBackup = (rawText, mode = 'merge') => {
    if (!rawText) {
      showToast('File backup kosong atau gagal dibaca.');
      return;
    }
    try {
      const data = JSON.parse(rawText);
      if (!data || typeof data !== 'object' || !Array.isArray(data.entries)) {
        throw new Error('Struktur JSON tidak sesuai format backup RekapKas.');
      }
      const nextStartDate = data.project?.startDate || project.startDate || getTodayISO();
      const incomingEntries = data.entries.map((e) => normalizeEntry(e, nextStartDate));
      const incomingSuppliers = Array.isArray(data.suppliers)
        ? data.suppliers.map((s) => String(s || '').trim()).filter(Boolean)
        : [];

      // Always preserve local Gemini API key if backup doesn't supply one
      const preservedKey = data.project?.geminiApiKey
        ? String(data.project.geminiApiKey)
        : project.geminiApiKey || '';

      if (mode === 'replace') {
        setProject({
          ...INITIAL_PROJECT,
          ...(data.project || {}),
          geminiApiKey: preservedKey,
          geminiModel:
            String(data.project?.geminiModel || project.geminiModel || DEFAULT_GEMINI_MODEL).trim() ||
            DEFAULT_GEMINI_MODEL,
          startDate: nextStartDate,
        });
        setSuppliers([...new Set(incomingSuppliers)]);
        setEntries(incomingEntries);
        showToast(`Data diganti: ${incomingEntries.length} transaksi dipulihkan.`);
      } else {
        setSuppliers((prev) => {
          const seen = new Set(prev.map((s) => s.toLowerCase()));
          const merged = [...prev];
          incomingSuppliers.forEach((s) => {
            if (!seen.has(s.toLowerCase())) {
              seen.add(s.toLowerCase());
              merged.push(s);
            }
          });
          return merged;
        });
        const map = new Map(entries.map((e) => [e.id, e]));
        let added = 0;
        incomingEntries.forEach((e) => {
          if (!map.has(e.id)) added++;
          map.set(e.id, e);
        });
        setEntries(Array.from(map.values()));
        showToast(`Berhasil gabung: ${added} transaksi baru ditambahkan.`);
        if (data.project?.geminiApiKey && !project.geminiApiKey) {
          setProject((prev) => ({ ...prev, geminiApiKey: String(data.project.geminiApiKey) }));
        }
      }
    } catch (err) {
      showToast(`Gagal restore JSON: ${err?.message || 'File tidak valid'}`);
    }
  };

  const addSupplier = (name) => {
    const trimmed = String(name || '').trim();
    if (!trimmed) return;
    setSuppliers((prev) => {
      if (prev.some((s) => s.toLowerCase() === trimmed.toLowerCase())) return prev;
      return [...prev, trimmed];
    });
  };

  const renameSupplier = (oldName, newName) => {
    const trimmed = String(newName || '').trim();
    if (!trimmed || trimmed === oldName) return;
    setSuppliers((prev) => {
      const next = prev.map((s) => (s === oldName ? trimmed : s));
      const seen = new Set();
      return next.filter((s) => {
        const k = s.toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    });
    setEntries((prev) =>
      prev.map((e) => (e.supplier === oldName ? { ...e, supplier: trimmed } : e))
    );
    showToast(`Supplier diperbarui menjadi "${trimmed}".`);
  };

  const deleteSupplier = (name) => {
    setSuppliers((prev) => prev.filter((s) => s !== name));
    showToast(`Supplier "${name}" dihapus.`);
  };

  const commitEntries = (newItems) => {
    setEntries((prev) => [...newItems, ...prev]);
    showToast(`${newItems.length} item berhasil disimpan ke rekap.`);
    setActiveTab('history');
  };

  const addSingleEntry = (entry) => {
    setEntries((prev) => [entry, ...prev]);
    showToast('Transaksi berhasil dicatat.');
    setActiveTab('home');
  };

  const updateEntry = (updated) => {
    setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    showToast('Perubahan transaksi disimpan.');
  };

  const deleteEntry = (id) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    showToast('Transaksi dihapus.');
  };

  const toggleTitipanDo = (id) => {
    setEntries((prev) =>
      prev.map((e) => {
        if (e.id !== id || e.type === 'deposit') return e;
        const nextDo = !e.titipanDo;
        // Preserve REAL total nominal (never zero out when marking as Titipan DO!)
        const qty = Number(e.qty || 1);
        const harga = Number(e.hargaSatuan || 0);
        const preservedTotal = Number(e.total || 0) > 0 ? Number(e.total) : Math.round(qty * harga);
        return { ...e, titipanDo: nextDo, total: preservedTotal };
      })
    );
  };

  const updateProject = (patch) => {
    setProject((prev) => ({ ...prev, ...patch }));
  };

  const recalcWeeks = () => {
    setEntries((prev) =>
      prev.map((e) => ({
        ...e,
        week: computeWeekFromDate(e.tanggal, project.startDate),
      }))
    );
    showToast('Nomor minggu seluruh transaksi telah diperbarui.');
  };

  const resetAll = (keepApiKey = true) => {
    setEntries([]);
    setSuppliers([]);
    setProject({
      ...INITIAL_PROJECT,
      startDate: getTodayISO(),
      geminiApiKey: keepApiKey ? project.geminiApiKey : '',
      geminiModel: keepApiKey ? project.geminiModel : DEFAULT_GEMINI_MODEL,
    });
    showToast('Data lokal berhasil dikosongkan.');
    setActiveTab('home');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-[#030617] dark:text-slate-100">
      <Header
        projectName={project.namaProyek}
        onExport={handleExportExcel}
        exporting={exporting}
        onOpenDrawer={() => setDrawerOpen(true)}
        onGoHome={() => setActiveTab('home')}
      />

      <main className="mx-auto max-w-lg px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] pt-4">
        {activeTab === 'home' && (
          <HomeView
            project={project}
            entries={entries}
            suppliers={suppliers}
            summary={summary}
            onNavigate={setActiveTab}
            onExport={handleExportExcel}
          />
        )}

        {activeTab === 'scan' && (
          <ScanDraftView
            project={project}
            suppliers={suppliers}
            onAddSupplier={addSupplier}
            onCommitEntries={commitEntries}
            onGoSettings={() => setActiveTab('settings')}
            onToast={showToast}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            project={project}
            entries={entries}
            suppliers={suppliers}
            onToggleDo={toggleTitipanDo}
            onUpdateEntry={updateEntry}
            onDeleteEntry={deleteEntry}
          />
        )}

        {activeTab === 'kas' && (
          <CashEntryView
            project={project}
            suppliers={suppliers}
            onAddEntry={addSingleEntry}
            onToast={showToast}
          />
        )}

        {activeTab === 'suppliers' && (
          <SuppliersView
            suppliers={suppliers}
            entries={entries}
            onAddSupplier={(name) => {
              addSupplier(name);
              showToast(`Supplier "${name}" ditambahkan.`);
            }}
            onRenameSupplier={renameSupplier}
            onDeleteSupplier={deleteSupplier}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            project={project}
            theme={theme}
            onToggleTheme={toggleTheme}
            onUpdateProject={updateProject}
            onRecalcWeeks={recalcWeeks}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onExportExcel={handleExportExcel}
            onResetAll={resetAll}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />

      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        project={project}
        theme={theme}
        onToggleTheme={toggleTheme}
        onExportExcel={handleExportExcel}
        onExportBackup={() => handleExportBackup(false)}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] left-1/2 z-50 w-[90%] max-w-sm rounded-2xl bg-slate-900 px-4 py-2.5 text-center text-xs font-semibold text-white shadow-xl dark:bg-emerald-600 animate-toast"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
