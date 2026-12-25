import { Home, ReceiptText, ScanLine, Wallet } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', label: 'Beranda', icon: Home },
  { id: 'scan', label: 'Scan Nota', icon: ScanLine },
  { id: 'history', label: 'Riwayat', icon: ReceiptText },
  { id: 'kas', label: 'Kas', icon: Wallet },
];

export default function BottomNav({ activeTab, onChangeTab }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-md dark:border-slate-800/90 dark:bg-[#080D1A]/95 pb-safe">
      <div className="mx-auto grid max-w-lg grid-cols-4 px-2 py-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              className={`group flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition active:scale-[0.95] ${
                active
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                  active ? 'bg-emerald-50 dark:bg-emerald-500/15' : 'bg-transparent'
                }`}
              >
                <Icon className={`h-4.5 w-4.5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
              </span>
              <span className="leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
