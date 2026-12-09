import React, { useEffect, useState } from 'react';
import {
  Home as HomeIcon,
  ClipboardList,
  Newspaper,
  Trophy,
  User,
  ShieldCheck,
  Moon,
  Sun,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { Profile, SiteSettings, TestItem } from './types/database';
import Home from './pages/Home';
import TestSeriesPage from './pages/TestSeriesPage';
import ContentHubPage from './pages/ContentHubPage';
import LeaderboardPage from './pages/LeaderboardPage';
import ResultsPage from './pages/ResultsPage';
import AuthPage from './pages/AuthPage';
import AdminPanelPage from './pages/AdminPanelPage';

const DEFAULT_SETTINGS: SiteSettings = {
  id: 'default',
  brand_name: 'CG Exam Pro',
  tagline: 'CG Vyapam व CGPSC के लिए वास्तविक CBT मॉक टेस्ट और भर्ती अपडेट',
  ticker_text: '',
  whatsapp_url: '',
  show_ads: false,
} as SiteSettings;

export function App() {
  const [page, setPage] = useState('home');
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [selectedTest, setSelectedTest] = useState<TestItem | null>(null);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    const loadUserAndSettings = async () => {
      const { data: s } = await supabase.from('site_settings').select('*').limit(1).single();
      if (s) setSettings({ ...DEFAULT_SETTINGS, ...(s as SiteSettings) });

      const { data: auth } = await supabase.auth.getUser();
      const user = auth?.user;
      if (user) {
        const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single();
        if (prof) setUserProfile(prof as Profile);
      }
    };
    loadUserAndSettings();
  }, []);

  const isAdmin = userProfile?.role === 'admin';
  const hasPaidPass = Boolean((userProfile as any)?.is_paid || (userProfile as any)?.has_pass || isAdmin);

  const go = (nextPage: string) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-[15px] sm:text-base pb-24 md:pb-10">
      {/* साफ़ टॉप हेडर */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 h-15 py-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => go('home')}
            className="flex items-center gap-2 font-bold text-lg text-blue-900 dark:text-blue-300 truncate"
          >
            <span className="w-8 h-8 rounded-lg bg-blue-900 text-white flex items-center justify-center text-sm font-extrabold shrink-0">
              CG
            </span>
            <span className="truncate">{settings.brand_name || 'CG Exam Pro'}</span>
          </button>

          {/* डेस्कटॉप मेनू */}
          <nav className="hidden md:flex items-center gap-5 text-sm font-semibold">
            <button type="button" onClick={() => go('home')} className={page === 'home' ? 'text-blue-900 dark:text-orange-400 font-bold' : 'text-slate-600 dark:text-slate-300'}>
              होम
            </button>
            <button type="button" onClick={() => go('tests')} className={page === 'tests' ? 'text-blue-900 dark:text-orange-400 font-bold' : 'text-slate-600 dark:text-slate-300'}>
              टेस्ट सीरीज़
            </button>
            <button type="button" onClick={() => go('jobs')} className={page === 'jobs' ? 'text-blue-900 dark:text-orange-400 font-bold' : 'text-slate-600 dark:text-slate-300'}>
              भर्ती व नोट्स
            </button>
            <button type="button" onClick={() => go('leaderboard')} className={page === 'leaderboard' ? 'text-blue-900 dark:text-orange-400 font-bold' : 'text-slate-600 dark:text-slate-300'}>
              रैंक व रिज़ल्ट
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => go('admin')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-bold"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Admin
              </button>
            )}
          </nav>

          {/* दाईं ओर: पास स्टेटस + Dark Mode आइकन + Login/Profile */}
          <div className="flex items-center gap-2 shrink-0">
            {userProfile && (
              <span
                className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                  hasPaidPass
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300'
                }`}
              >
                {hasPaidPass ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                {hasPaidPass ? 'Active Pass' : 'Free Plan'}
              </span>
            )}

            <button
              type="button"
              onClick={() => setDark(!dark)}
              aria-label="Dark Mode"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => go('auth')}
              className="px-3.5 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold"
            >
              {userProfile ? 'Profile' : 'Login'}
            </button>
          </div>
        </div>
      </header>

      {/* मुख्य कंटेंट */}
      <main className="max-w-6xl mx-auto px-4 pt-5">
        {page === 'home' && (
          <Home
            userProfile={userProfile}
            settings={settings}
            onNavigate={go}
            onStartTest={(t) => {
              setSelectedTest(t);
              go('tests');
            }}
          />
        )}
        {page === 'tests' && (
          <TestSeriesPage
            userProfile={userProfile}
            selectedTest={selectedTest}
            onClearSelectedTest={() => setSelectedTest(null)}
            onFinishTest={() => go('results')}
          />
        )}
        {page === 'jobs' && <ContentHubPage userProfile={userProfile} />}
        {page === 'leaderboard' && <LeaderboardPage />}
        {page === 'results' && <ResultsPage userProfile={userProfile} />}
        {page === 'auth' && (
          <AuthPage
            userProfile={userProfile}
            onAuthSuccess={(p) => {
              setUserProfile(p);
              go('home');
            }}
          />
        )}
        {page === 'admin' && isAdmin && (
          <AdminPanelPage
            userProfile={userProfile}
            settings={settings}
            onSettingsUpdated={setSettings}
          />
        )}
      </main>

      {/* मोबाइल बॉटम नेविगेशन बार */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 text-xs font-semibold shadow-lg">
        <button
          type="button"
          onClick={() => go('home')}
          className={`py-2.5 flex flex-col items-center gap-1 ${
            page === 'home' ? 'text-blue-900 dark:text-orange-400 font-bold' : 'text-slate-500'
          }`}
        >
          <HomeIcon className="w-5 h-5" />
          <span>Home</span>
        </button>
        <button
          type="button"
          onClick={() => go('tests')}
          className={`py-2.5 flex flex-col items-center gap-1 ${
            page === 'tests' ? 'text-blue-900 dark:text-orange-400 font-bold' : 'text-slate-500'
          }`}
        >
          <ClipboardList className="w-5 h-5" />
          <span>Tests</span>
        </button>
        <button
          type="button"
          onClick={() => go('jobs')}
          className={`py-2.5 flex flex-col items-center gap-1 ${
            page === 'jobs' ? 'text-blue-900 dark:text-orange-400 font-bold' : 'text-slate-500'
          }`}
        >
          <Newspaper className="w-5 h-5" />
          <span>Current/Jobs</span>
        </button>
        <button
          type="button"
          onClick={() => go(isAdmin ? 'admin' : 'auth')}
          className={`py-2.5 flex flex-col items-center gap-1 ${
            page === 'auth' || page === 'admin' ? 'text-blue-900 dark:text-orange-400 font-bold' : 'text-slate-500'
          }`}
        >
          {isAdmin ? <ShieldCheck className="w-5 h-5" /> : <User className="w-5 h-5" />}
          <span>{isAdmin ? 'Admin' : 'Profile'}</span>
        </button>
      </nav>
    </div>
  );
}

export default App;
