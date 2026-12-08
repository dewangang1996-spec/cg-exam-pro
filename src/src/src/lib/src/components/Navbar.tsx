import React from 'react';
import {
  BookOpen,
  Briefcase,
  Newspaper,
  FileText,
  Trophy,
  BarChart3,
  User,
  ShieldCheck,
  Sun,
  Moon,
  Home,
} from 'lucide-react';
import { Profile, SiteSettings } from '../types/database';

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

export const Navbar: React.FC<NavbarProps> = ({
  activePage,
  onNavigate,
  darkMode,
  onToggleDarkMode,
  settings,
  userProfile,
}) => {
  const navItems: { key: PageKey; label: string; icon: React.ReactNode }[] = [
    { key: 'home', label: 'Home', icon: <Home className="w-4 h-4" /> },
    { key: 'tests', label: 'Test Series', icon: <BookOpen className="w-4 h-4" /> },
    { key: 'vacancies', label: 'New Vacancy', icon: <Briefcase className="w-4 h-4" /> },
    { key: 'current-affairs', label: 'Current Affairs', icon: <Newspaper className="w-4 h-4" /> },
    { key: 'materials', label: 'Study Material', icon: <FileText className="w-4 h-4" /> },
    { key: 'results', label: 'My Result', icon: <BarChart3 className="w-4 h-4" /> },
    { key: 'leaderboard', label: 'Leaderboard', icon: <Trophy className="w-4 h-4" /> },
  ];

  return (
    <>
      <header className="sticky top-0 z-50 bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 cursor-pointer select-none"
          >
            <div className="w-10 h-10 rounded-xl bg-white text-blue-900 font-extrabold text-lg flex items-center justify-center shadow">
              CG
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold leading-tight">
                {settings.brand_name || 'CG Exam Pro'}
              </h1>
              <p className="text-[11px] text-blue-100 hidden sm:block">
                {settings.tagline || 'आपकी सफलता की तैयारी, एक ही प्लेटफॉर्म पर'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onToggleDarkMode}
              className="p-2 rounded-lg bg-white/15 hover:bg-white/25 transition"
              title="थीम बदलें"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
            </button>

            {userProfile?.role === 'admin' && (
              <button
                onClick={() => onNavigate('admin')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm transition"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin</span>
              </button>
            )}

            <button
              onClick={() => onNavigate('auth')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-blue-900 hover:bg-blue-50 font-bold text-xs sm:text-sm transition"
            >
              <User className="w-4 h-4" />
              <span>{userProfile ? userProfile.full_name.split(' ')[0] : 'Login'}</span>
            </button>
          </div>
        </div>

        {settings.ticker_text && (
          <div className="bg-slate-950/90 text-slate-100 text-xs py-1.5 px-4 border-t border-white/10">
            <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-hidden">
              <span className="bg-red-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded shrink-0">
                ताज़ा अपडेट
              </span>
              <button
                onClick={() => onNavigate('vacancies')}
                className="truncate text-left hover:underline"
              >
                {settings.ticker_text}
              </button>
            </div>
          </div>
        )}

        <nav className="hidden md:block bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => onNavigate(item.key)}
                className={`flex items-center gap-1.5 px-4 py-3 text-sm font-bold border-b-2 transition whitespace-nowrap ${
                  activePage === item.key
                    ? 'border-blue-700 text-blue-700 dark:border-blue-400 dark:text-blue-400'
                    : 'border-transparent hover:text-blue-700 dark:hover:text-blue-400'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </nav>
      </header>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-1 py-1.5 flex justify-around shadow-lg">
        {[
          { key: 'home' as PageKey, label: 'Home', icon: <Home className="w-5 h-5" /> },
          { key: 'tests' as PageKey, label: 'Tests', icon: <BookOpen className="w-5 h-5" /> },
          { key: 'vacancies' as PageKey, label: 'Vacancy', icon: <Briefcase className="w-5 h-5" /> },
          { key: 'current-affairs' as PageKey, label: 'CA', icon: <Newspaper className="w-5 h-5" /> },
          { key: 'results' as PageKey, label: 'Result', icon: <BarChart3 className="w-5 h-5" /> },
        ].map((item) => (
          <button
            key={item.key}
            onClick={() => onNavigate(item.key)}
            className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[11px] font-bold ${
              activePage === item.key
                ? 'text-blue-700 dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
};
