import { useEffect, useState } from 'react';
import { PageKey } from './components/Navbar';
import { AppShell } from './components/AppShell';
import { Home } from './pages/Home';
import { AuthPage } from './pages/AuthPage';
import { TestSeriesPage } from './pages/TestSeriesPage';
import { ResultsPage } from './pages/ResultsPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { ContentHubPage } from './pages/ContentHubPage';
import { AdminPanelPage } from './pages/AdminPanelPage';
import { TestAttempt } from './components/CBTExamEngine';
import { supabase } from './lib/supabase';
import { Profile, SiteSettings, TestItem } from './types/database';

const DEFAULT_SETTINGS: SiteSettings = {
  id: 1,
  brand_name: 'CG Exam Pro',
  tagline: 'CG Vyapam (CGSSB) • CGPSC • State & Central Exams',
  ticker_text: 'CG Vyapam एवं CGPSC नई टेस्ट सीरीज और करेंट अफेयर्स लाइव!',
  youtube_url: 'https://www.youtube.com',
  telegram_url: 'https://t.me',
  whatsapp_url: 'https://whatsapp.com',
  instagram_url: 'https://www.instagram.com',
  facebook_url: 'https://www.facebook.com',
  show_ads: true,
};

export function App() {
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [activePage, setActivePage] = useState<string>('tests');
  const [selectedExam, setSelectedExam] = useState<string>('All Exams');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [darkMode, setDarkMode] = useState<boolean>(
    () => localStorage.getItem('cg_pro_dark') === '1'
  );
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [selectedTest, setSelectedTest] = useState<TestItem | null>(null);
  const [resultAttempt, setResultAttempt] = useState<TestAttempt | null>(null);
  const [resultTest, setResultTest] = useState<TestItem | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('cg_pro_dark', darkMode ? '1' : '0');
  }, [darkMode]);

  useEffect(() => {
    supabase
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .single()
      .then(({ data }) => {
        if (data) setSettings((prev) => ({ ...prev, ...(data as SiteSettings) }));
      });

    const syncUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setSessionUser(user ?? null);

      if (user) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();
        if (prof) setUserProfile(prof as Profile);
      } else {
        setUserProfile(null);
      }
      setAuthChecked(true);
    };

    syncUser();
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setSessionUser(nextUser);
      if (nextUser) {
        supabase
          .from('profiles')
          .select('*')
          .eq('id', nextUser.id)
          .single()
          .then(({ data: prof }) => {
            if (prof) setUserProfile(prof as Profile);
          });
      } else {
        setUserProfile(null);
      }
      setAuthChecked(true);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const handleNavigate = (page: string) => {
    // Map sidebar 'vacancy' to existing 'vacancies' route used in ContentHubPage
    if (page === 'vacancy') {
      setActivePage('vacancies');
      return;
    }
    setActivePage(page);
  };

  const handleStartTest = (test: TestItem) => {
    setSelectedTest(test);
    setActivePage('tests');
  };

  const handleViewResult = (attempt: TestAttempt, test: TestItem) => {
    setResultAttempt(attempt);
    setResultTest(test);
    setActivePage('results');
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#f4f6fa] dark:bg-slate-950 text-slate-700 dark:text-slate-300 flex items-center justify-center text-sm font-semibold">
        लोड हो रहा है...
      </div>
    );
  }

  return (
    <AppShell
      sessionUser={sessionUser}
      userProfile={userProfile}
      settings={settings}
      activePage={activePage === 'vacancies' ? 'vacancy' : activePage}
      onNavigate={handleNavigate}
      selectedExam={selectedExam}
      onSelectExam={(exam) => {
        setSelectedExam(exam);
        setActivePage('tests');
      }}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="flex justify-end mb-3">
        <button
          type="button"
          onClick={() => setDarkMode((d) => !d)}
          className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold"
        >
          {darkMode ? 'Light Mode' : 'Dark Mode'}
        </button>
      </div>

      {activePage === 'home' && (
        <Home
          settings={settings}
          onNavigate={(p: PageKey) => handleNavigate(p)}
          onStartTest={handleStartTest}
        />
      )}

      {activePage === 'tests' && (
        <TestSeriesPage
          userProfile={userProfile}
          initialTest={selectedTest}
          onClearInitialTest={() => setSelectedTest(null)}
          onNavigate={(p: PageKey) => handleNavigate(p)}
          onViewResult={handleViewResult}
        />
      )}

      {(activePage === 'vacancies' ||
        activePage === 'current-affair' ||
        activePage === 'materials') && <ContentHubPage mode={activePage as any} />}

      {activePage === 'results' && (
        <ResultsPage
          userProfile={userProfile}
          selectedAttempt={resultAttempt}
          selectedTest={resultTest}
          onClearSelection={() => {
            setResultAttempt(null);
            setResultTest(null);
          }}
          onNavigate={(p: PageKey) => handleNavigate(p)}
        />
      )}

      {activePage === 'leaderboard' && <LeaderboardPage userProfile={userProfile} />}

      {activePage === 'auth' && (
        <AuthPage
          userProfile={userProfile}
          onProfileUpdated={setUserProfile}
          onNavigate={(p: PageKey) => handleNavigate(p)}
        />
      )}

      {activePage === 'admin' && (
        <AdminPanelPage
          userProfile={userProfile}
          settings={settings}
          onSettingsUpdated={setSettings}
        />
      )}
    </AppShell>
  );
}

export default App;
