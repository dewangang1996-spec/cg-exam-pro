import { ComponentType, useState } from 'react';
import {
  LayoutDashboard, FolderTree, ClipboardList, FileQuestion, PenLine, Newspaper, Users, IndianRupee,
  Settings as Cog, ArrowLeft, Menu, Moon, Sun, X,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { Logo } from '../components/ui';
import Dashboard from './Dashboard';
import Categories from './Categories';
import Tests from './Tests';
import Questions from './Questions';
import Review from './Review';
import Posts from './Posts';
import Students from './Students';
import Payments from './Payments';
import SiteSettings from './SiteSettings';

export interface AdminProps { query: URLSearchParams }

/*
 * ⭐ एडमिन पैनल का हर हिस्सा अलग फ़ाइल में है।
 *   नया हिस्सा जोड़ना हो → नई फ़ाइल बनाकर नीचे की सूची में एक पंक्ति जोड़ें।
 *   कोई हिस्सा हटाना हो → उसकी पंक्ति हटा दें।
 */
const SECTIONS: { key: string; label: string; icon: any; component: ComponentType<AdminProps> }[] = [
  { key: 'dashboard', label: 'डैशबोर्ड', icon: LayoutDashboard, component: Dashboard },
  { key: 'categories', label: 'परीक्षा श्रेणियाँ', icon: FolderTree, component: Categories },
  { key: 'tests', label: 'टेस्ट (मॉक/क्विज़/लाइव)', icon: ClipboardList, component: Tests },
  { key: 'questions', label: 'प्रश्न जोड़ें', icon: FileQuestion, component: Questions },
  { key: 'review', label: 'सब्जेक्टिव जाँच', icon: PenLine, component: Review },
  { key: 'posts', label: 'भर्ती / करेंट अफेयर्स / नोट्स', icon: Newspaper, component: Posts },
  { key: 'students', label: 'विद्यार्थी', icon: Users, component: Students },
  { key: 'payments', label: 'पास प्लान व कमाई', icon: IndianRupee, component: Payments },
  { key: 'settings', label: 'साइट सेटिंग्स', icon: Cog, component: SiteSettings },
];

export default function AdminApp({ section, query, dark, setDark }: { section: string; query: URLSearchParams; dark: boolean; setDark: (v: boolean) => void }) {
  const { settings } = useStore();
  const [open, setOpen] = useState(false);
  const current = SECTIONS.find((s) => s.key === section) || SECTIONS[0];
  const Comp = current.component;

  const Nav = (
    <nav className="space-y-0.5">
      {SECTIONS.map((s) => (
        <a key={s.key} href={`#/admin/${s.key}`} onClick={() => setOpen(false)}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] font-semibold transition ${s.key === current.key ? 'bg-white/10 text-white' : 'text-white/60 hover:text-white hover:bg-white/5'}`}>
          <s.icon className="w-[18px] h-[18px]" /> {s.label}
        </a>
      ))}
    </nav>
  );

  const Brand = (
    <div className="flex items-center gap-2.5 px-2 mb-6">
      <Logo light />
      <div><p className="font-display font-bold text-white leading-none">{settings.brand_name}</p><p className="text-[11px] text-saffron-400 mt-1 font-semibold">ADMIN PANEL</p></div>
    </div>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="hidden lg:flex flex-col bg-ink-950 p-4 sticky top-0 h-screen">
        {Brand}{Nav}
        <a href="#/" className="mt-auto flex items-center gap-2 px-3 py-2.5 text-sm text-white/60 hover:text-white"><ArrowLeft className="w-4 h-4" /> वेबसाइट पर जाएँ</a>
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)}>
          <aside className="w-72 h-full bg-ink-950 p-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between">{Brand}<button onClick={() => setOpen(false)} className="text-white/70 h-9"><X /></button></div>
            {Nav}
            <a href="#/" className="mt-6 flex items-center gap-2 px-3 py-2.5 text-sm text-white/60"><ArrowLeft className="w-4 h-4" /> वेबसाइट पर जाएँ</a>
          </aside>
        </div>
      )}

      <div className="min-w-0">
        <header className="sticky top-0 z-20 bg-white/85 dark:bg-ink-950/85 backdrop-blur-xl border-b border-slate-200/70 dark:border-white/10 h-14 px-4 flex items-center gap-3">
          <button onClick={() => setOpen(true)} className="lg:hidden btn-ghost !p-2"><Menu className="w-5 h-5" /></button>
          <h1 className="font-display font-bold text-lg truncate">{current.label}</h1>
          <button onClick={() => setDark(!dark)} className="ml-auto btn-ghost !p-2">{dark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}</button>
        </header>
        <main className="p-4 sm:p-6 max-w-6xl"><Comp query={query} /></main>
      </div>
    </div>
  );
}
