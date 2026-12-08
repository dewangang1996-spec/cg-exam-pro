import {
  GraduationCap,
  Moon,
  Sun,
  ShieldCheck,
  LogIn,
  LogOut,
  Trophy,
  Award,
  Newspaper,
  BookOpen,
  Briefcase,
  Home,
} from 'lucide-react';
import { Profile, SiteSettings } from '../types/database';
import { supabase } from '../lib/supabase';

export type PageKey =
  | 'home'
  | 'tests'
  | 'vacancies'
  | 'current-affairs'
  | 'materials'
  | 'results'
  | 'leaderboard'
  | 'auth'
  | 'admin';

interface NavbarProps {
  activePage: PageKey;
  onNavigate: (page: PageKey) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  settings: SiteSettings;
  userProfile: Profile | null;
}

export function Navbar({
  activePage,
  onNavigate,
  darkMode,
  onToggleDarkMode,
  settings,
  userProfile,
}: NavbarProps) {
  const handleLogout = async () => {
    await supabase.auth.signOut();
    onNavigate('home');
  };

  const navItems: { key: PageKey; label: string; icon: typeof Home }[] = [
    { key: 'home', label: 'होम', icon: Home },
    { key: 'tests', label: 'टेस्ट सीरीज', icon: GraduationCap },
    { key: 'vacancies', label: 'वैकेंसी', icon: Briefcase },
    { key: 'current-affairs', label: 'करेंट अफेयर्स', icon: Newspaper },
    { key: 'materials', label: 'स्टडी मटेरियल', icon: BookOpen },
    { key: 'results', label: 'रिजल्ट', icon: Award },
    { key: 'leaderboard', label: 'लीडरबोर्ड', icon: Trophy },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 text-left shrink-0"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white flex items-center justify-center font-bold shadow">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="font-extrabold text-sm sm:text-base leading-tight text-indigo-700 dark:text-indigo-400">
              {settings.brand_name || 'CG Exam Pro'}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 hidden sm:block">
              {settings.tagline}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {userProfile?.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                activePage === 'admin'
                  ? 'bg-amber-600 text-white'
                  : 'bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-300'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin</span>
            </button>
          )}

          {userProfile ? (
            <div className="flex items-center gap-1.5">
              <span className="hidden md:inline text-xs font-semibold px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                {userProfile.full_name || userProfile.email}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-400"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">लॉगआउट</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Login</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label="थीम बदलें"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {darkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>
        </div>
      </div>

      <nav className="border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/80 dark:bg-slate-900/60 overflow-x-auto">
        <div className="max-w-7xl mx-auto px-2 sm:px-4 flex items-center gap-1 py-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate(item.key)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
