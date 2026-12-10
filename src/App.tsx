import { useEffect, useState } from 'react';
import { Home as HomeIcon, LayoutGrid, Newspaper, UserRound, Moon, Sun, ShieldCheck, Crown } from 'lucide-react';
import { useRoute, go } from './lib/router';
import { useStore } from './lib/store';
import { Logo, Spinner } from './components/ui';
import Home from './pages/Home';
import ExamsPage from './pages/ExamsPage';
import TestPage from './pages/TestPage';
import ResultPage from './pages/ResultPage';
import MyResults from './pages/MyResults';
import UpdatesPage from './pages/UpdatesPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import PassPage from './pages/PassPage';
import AdminApp from './admin/AdminApp';
import CompleteProfile from './components/CompleteProfile';

export default function App() {
  const { ready, session, member, isAdmin, hasPass, settings } = useStore();
  const { parts, query } = useRoute();
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const page = parts[0] || 'home';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.setItem('cgx_dark', dark ? '1' : '0'); } catch {}
  }, [dark]);

  if (!ready) return <Spinner />;

  // टेस्ट चलते समय पूरा स्क्रीन — कोई मेनू नहीं
  if (page === 'test' && parts[1]) return <TestPage testId={parts[1]} />;
  if (page === 'admin') {
    if (!isAdmin) { go('/'); return null; }
    return <AdminApp section={parts[1] || 'dashboard'} query={query} dark={dark} setDark={setDark} />;
  }

  const needLogin = ['my-results', 'profile', 'result'].includes(page) && !session;

  const nav = [
    { key: 'home', label: 'होम', icon: HomeIcon, to: '/' },
    { key: 'exams', label: 'टेस्ट', icon: LayoutGrid, to: '/exams' },
    { key: 'updates', label: 'अपडेट्स', icon: Newspaper, to: '/updates' },
    { key: 'profile', label: session ? 'मेरा खाता' : 'लॉगिन', icon: UserRound, to: session ? '/profile' : '/login' },
  ];
  const active = (k: string) => page === k || (k === 'profile' && ['profile', 'login', 'my-results'].includes(page)) || (k === 'exams' && page === 'exam');

  return (
    <div className="min-h-screen flex flex-col pb-20 md:pb-0">
      {session && member && !member.phone && <CompleteProfile />}
      {settings.ticker_text && (
        <div className="bg-saffron-500 text-white text-[13px] font-medium overflow-hidden whitespace-nowrap py-1.5">
          <div className="inline-block animate-marquee">
            <span className="px-8">{settings.ticker_text}</span><span className="px-8">{settings.ticker_text}</span>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-30 bg-white/85 dark:bg-ink-950/85 backdrop-blur-xl border-b border-slate-200/70 dark:border-white/10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center gap-4">
          <a href="#/" className="flex items-center gap-2.5 min-w-0">
            <Logo />
            <span className="min-w-0">
              <span className="block font-display font-bold text-[19px] leading-none tracking-tight">{settings.brand_name}</span>
              <span className="block text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-1">{settings.tagline}</span>
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-1 ml-6">
            {nav.slice(0, 3).map((n) => (
              <a key={n.key} href={'#' + n.to}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition ${active(n.key) ? 'bg-brand-50 text-brand-700 dark:bg-white/10 dark:text-white' : 'text-slate-600 hover:text-ink-900 dark:text-slate-300 dark:hover:text-white'}`}>
                {n.label}
              </a>
            ))}
            {session && (
              <a href="#/my-results" className={`px-3.5 py-2 rounded-lg text-sm font-semibold ${page === 'my-results' ? 'bg-brand-50 text-brand-700 dark:bg-white/10 dark:text-white' : 'text-slate-600 dark:text-slate-300'}`}>मेरे परिणाम</a>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {isAdmin && (
              <a href="#/admin" className="btn !px-3 !py-2 bg-ink-900 text-white dark:bg-white dark:text-ink-900 text-xs">
                <ShieldCheck className="w-4 h-4" /> <span className="hidden sm:inline">Admin</span>
              </a>
            )}
            {session && !hasPass && settings.features.payments && (
              <a href="#/pass" className="btn-accent !px-3 !py-2 text-xs hidden sm:inline-flex"><Crown className="w-4 h-4" /> PRO पास</a>
            )}
            <button onClick={() => setDark(!dark)} aria-label="डार्क मोड" className="btn-ghost !p-2.5">
              {dark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>
            {session ? (
              <a href="#/profile" className="hidden md:grid w-9 h-9 rounded-full bg-brand-600 text-white place-items-center font-bold text-sm">
                {(member?.full_name || member?.email || 'U').trim().charAt(0).toUpperCase()}
              </a>
            ) : (
              <a href="#/login" className="btn-primary !py-2 hidden md:inline-flex">लॉगिन / रजिस्टर</a>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6">
        {needLogin ? <LoginPage /> :
          page === 'home' ? <Home /> :
          page === 'exams' ? <ExamsPage /> :
          page === 'exam' ? <ExamsPage slug={parts[1]} /> :
          page === 'result' ? <ResultPage attemptId={parts[1]} /> :
          page === 'my-results' ? <MyResults /> :
          page === 'updates' ? <UpdatesPage kind={parts[1]} /> :
          page === 'login' ? <LoginPage /> :
          page === 'profile' ? <ProfilePage /> :
          page === 'pass' ? <PassPage /> :
          <Home />}
      </main>

      <footer className="hidden md:block border-t border-slate-200/70 dark:border-white/10 py-8 text-center text-sm text-slate-500">
        <p className="font-display font-semibold text-ink-900 dark:text-white">{settings.brand_name}</p>
        <p className="mt-1">{settings.tagline}</p>
        <p className="mt-3 text-xs">© {new Date().getFullYear()} • सभी अधिकार सुरक्षित{settings.support_email && <> • सहायता: {settings.support_email}</>}</p>
      </footer>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-ink-900/95 backdrop-blur-xl border-t border-slate-200 dark:border-white/10 grid grid-cols-4 pb-[env(safe-area-inset-bottom)]">
        {nav.map((n) => (
          <a key={n.key} href={'#' + n.to} className={`py-2.5 flex flex-col items-center gap-0.5 text-[11.5px] font-semibold ${active(n.key) ? 'text-brand-600 dark:text-white' : 'text-slate-500'}`}>
            <span className={`px-4 py-1 rounded-full ${active(n.key) ? 'bg-brand-50 dark:bg-white/10' : ''}`}><n.icon className="w-5 h-5" /></span>
            {n.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
