import { useEffect, useState } from 'react';
import { Navbar, PageKey } from './components/Navbar';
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
  tagline: 'आपकी सफलता की तैयारी, एक ही प्लेटफॉर्म पर',
  ticker_text: 'CG Vyapam एवं CGPSC नई टेस्ट सीरीज और करेंट अफेयर्स लाइव!',
  youtube_url: 'https://www.youtube.com',
  telegram_url: 'https://t.me',
  whatsapp_url: 'https://whatsapp.com',
  instagram_url: 'https://www.instagram.com',
  facebook_url: 'https://www.facebook.com',
  show_ads: true,
};

export function App() {
  const [activePage, setActivePage] = useState<PageKey>('home');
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
        if (data) setSettings(data as SiteSettings);
      });

    const syncUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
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
    };

    syncUser();
    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      syncUser();
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const handleStartTest = (test: TestItem) => {
    setSelectedTest(test);
    setActivePage('tests');
  };

  const handleViewResult = (attempt: TestAttempt, test: TestItem) => {
    setResultAttempt(attempt);
    setResultTest(test);
    setActivePage('results');
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar
        activePage={activePage}
        onNavigate={setActivePage}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        settings={settings}
        userProfile={userProfile}
      />

      <main className="max-w-7xl mx-auto px-4 pt-5">
        {activePage === 'home' && (
          <Home
            settings={settings}
            onNavigate={setActivePage}
            onStartTest={handleStartTest}
          />
        )}

        {activePage === 'tests' && (
          <TestSeriesPage
            userProfile={userProfile}
            initialTest={selectedTest}
            onClearInitialTest={() => setSelectedTest(null)}
            onNavigate={setActivePage}
            onViewResult={handleViewResult}
          />
        )}

        {(activePage === 'vacancies' ||
          activePage === 'current-affairs' ||
          activePage === 'materials') && <ContentHubPage mode={activePage} />}

        {activePage === 'results' && (
          <ResultsPage
            userProfile={userProfile}
            selectedAttempt={resultAttempt}
            selectedTest={resultTest}
            onClearSelection={() => {
              setResultAttempt(null);
              setResultTest(null);
            }}
            onNavigate={setActivePage}
          />
        )}

        {activePage === 'leaderboard' && <LeaderboardPage userProfile={userProfile} />}

        {activePage === 'auth' && (
          <AuthPage
            userProfile={userProfile}
            onProfileUpdated={setUserProfile}
            onNavigate={setActivePage}
          />
        )}

        {activePage === 'admin' && (
          <AdminPanelPage
            userProfile={userProfile}
            settings={settings}
            onSettingsUpdated={setSettings}
          />
        )}
      </main>
    </div>
  );
}

export default App;
      
