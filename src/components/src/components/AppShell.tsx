import React, { useState } from 'react';
import {
  Search,
  BookOpen,
  Briefcase,
  Newspaper,
  Award,
  FileText,
  Sparkles,
  LogOut,
  ShieldCheck,
  Lock,
  Menu,
  X,
  CheckCircle2,
  GraduationCap,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Profile, SiteSettings } from '../types/database';

interface LayoutProps {
  sessionUser: any;
  userProfile: Profile | null;
  settings: SiteSettings;
  activePage: string;
  onNavigate: (page: string) => void;
  selectedExam?: string;
  onSelectExam?: (exam: string) => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  children: React.ReactNode;
}

const EXAM_TRACKS = [
  'All Exams',
  'CG Vyapam (CGSSB)',
  'CGPSC',
  'State & Central',
];

export function AppShell({
  sessionUser,
  userProfile,
  settings,
  activePage,
  onNavigate,
  selectedExam = 'All Exams',
  onSelectExam,
  searchQuery = '',
  onSearchChange,
  children,
}: LayoutProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [authMsg, setAuthMsg] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthMsg('');

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) setAuthMsg(error.message);
        else setAuthMsg('अकाउंट बन गया! अब लॉगिन करें या ईमेल कन्फ़र्म करें।');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) setAuthMsg(error.message);
      }
    } catch (err: any) {
      setAuthMsg(err?.message || 'लॉगिन में समस्या आई।');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const customAdCode = (settings as any)?.ad_code || '';
  const showAds = settings?.show_ads !== false;
  const brandName = settings?.brand_name || 'CG Exam Pro';

  // =========================================================================
  // 1) LOGIN SE PAHLE: MOBILE + DESKTOP CLEAN GET STARTED SCREEN (Image 6)
  // =========================================================================
  if (!sessionUser) {
    return (
      <div className="min-h-screen bg-[#f4f6fa] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between">
        {/* Top Bar */}
        <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center font-extrabold text-lg shadow-sm">
              {brandName[0] || 'C'}
            </div>
            <div>
              <div className="font-extrabold text-base sm:text-lg leading-tight text-slate-900 dark:text-white">
                {brandName}
              </div>
              <div className="text-[11px] text-slate-500 hidden sm:block">
                {settings?.tagline || 'CG Vyapam (CGSSB) • CGPSC • State & Central Exams'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsSignUp((prev) => !prev)}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition"
          >
            {isSignUp ? 'Login' : 'Get Started'}
          </button>
        </header>

        {/* Center Split Layout */}
        <main className="max-w-5xl w-full mx-auto px-4 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Login / SignUp Form Card */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 mb-1.5">
              <GraduationCap className="w-4 h-4" />
              <span>CG Vyapam (CGSSB) • CGPSC • Other Exams</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mb-1.5">
              {isSignUp ? 'Create Student Account' : 'Get Started with Exam Prep'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mb-6">
              मॉक टेस्ट, करेंट अफेयर्स, नई भर्ती (New Jobs) और स्टडी नोट्स के लिए लॉगिन करें।
            </p>

            {authMsg && (
              <div className="mb-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                {authMsg}
              </div>
            )}

            <form onSubmit={handleAuth} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition"
              >
                {authBusy ? 'Please wait...' : isSignUp ? 'Create Account' : 'Continue'}
              </button>
            </form>

            <div className="mt-4 text-center text-xs sm:text-sm text-slate-500">
              {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button
                type="button"
                onClick={() => setIsSignUp((prev) => !prev)}
                className="text-indigo-600 font-bold hover:underline"
              >
                {isSignUp ? 'Login' : 'Sign Up'}
              </button>
            </div>
          </div>

          {/* Right: Exam Highlights + Ad / Earning Box */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-gradient-to-br from-indigo-600 via-blue-600 to-sky-600 text-white rounded-2xl p-6 sm:p-7 shadow-md">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                <span>All-in-One Exam Portal</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold mb-2">
                CG Vyapam (CGSSB), CGPSC & Central Exams
              </h2>
              <p className="text-xs sm:text-sm text-blue-100 mb-4">
                ताज़ा Current Affairs, Latest Job Notifications, Free & Paid Mock Tests और रैंक एनालिसिस एक ही जगह।
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-semibold">
                <div className="bg-white/10 rounded-xl p-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300" />
                  <span>CG Vyapam & CGPSC Tests</span>
                </div>
                <div className="bg-white/10 rounded-xl p-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300" />
                  <span>Daily Current Affairs</span>
                </div>
                <div className="bg-white/10 rounded-xl p-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300" />
                  <span>New Job & Vacancy Alerts</span>
                </div>
                <div className="bg-white/10 rounded-xl p-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300" />
                  <span>Free & Pro Pass Tests</span>
                </div>
              </div>
            </div>

            {showAds && (
              <div className="bg-white dark:bg-slate-900 border border-dashed border-amber-400 dark:border-amber-700 rounded-2xl p-4 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600 mb-1">
                  Sponsored / Ad Space
                </div>
                {customAdCode ? (
                  <div dangerouslySetInnerHTML={{ __html: customAdCode }} />
                ) : (
                  <p className="text-xs text-slate-500">
                    यहाँ आप अपना AdSense कोड या अपना बैनर / टेस्ट पास ऑफ़र दिखा सकते हैं।
                  </p>
                )}
              </div>
            )}
          </div>
        </main>

        <footer className="text-center text-xs text-slate-400 py-4 px-4">
          © {new Date().getFullYear()} {brandName} — CG Vyapam (CGSSB) • CGPSC • State & Central Exams
        </footer>
      </div>
    );
  }

  // =========================================================================
  // 2) LOGIN KE BAAD: SIDEBAR + TOPBAR + DASHBOARD & EARNING SLOTS (Image 7)
  // =========================================================================
  const navItems = [
    { id: 'home', label: 'Home', icon: Sparkles, badge: '' },
    { id: 'tests', label: 'Test Series', icon: BookOpen, badge: 'PRO' },
    { id: 'current-affair', label: 'Current Affairs', icon: Newspaper, badge: 'NEW' },
    { id: 'vacancy', label: 'New Jobs', icon: Briefcase, badge: 'NEW' },
    { id: 'material', label: 'Study Notes', icon: FileText, badge: '' },
    { id: 'results', label: 'Results & Rank', icon: Award, badge: '' },
  ];

  const isPaidMember = Boolean((userProfile as any)?.is_paid);

  return (
    <div className="min-h-screen bg-[#f4f6fa] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((p) => !p)}
            className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('tests')}
            className="flex items-center gap-2 text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center font-extrabold">
              {brandName[0] || 'C'}
            </div>
            <div>
              <div className="font-extrabold text-sm sm:text-base leading-none">{brandName}</div>
              <div className="text-[10px] text-slate-500 hidden sm:block mt-0.5">
                CG Vyapam • CGPSC • Exams
              </div>
            </div>
          </button>
        </div>

        {/* Search Bar */}
        <div className="hidden md:flex items-center flex-1 max-w-md bg-slate-100 dark:bg-slate-800 rounded-xl px-3 py-1.5 border border-slate-200 dark:border-slate-700">
          <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
          <input
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search CG Vyapam, CGPSC, Current Affairs, Jobs..."
            className="bg-transparent w-full text-sm outline-none"
          />
        </div>

        {/* Right Controls: Pass Status, Admin, Logout */}
        <div className="flex items-center gap-2">
          <span
            className={`hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
              isPaidMember
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
            }`}
          >
            {isPaidMember ? 'Pass Active' : 'Free Plan'}
          </span>

          {userProfile?.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Left Sidebar (Like Image 7) */}
        <aside
          className={`${
            mobileMenuOpen ? 'block' : 'hidden'
          } lg:block w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 space-y-1.5`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-3 mb-2">
            Exams & Updates
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-extrabold ${
                      active
                        ? 'bg-white/20 text-white'
                        : item.badge === 'PRO'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          {/* Earning / Paid Pass Box */}
          {!isPaidMember && (
            <div className="mt-5 p-4 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white space-y-2 shadow-sm">
              <div className="flex items-center gap-1.5 text-xs font-extrabold">
                <Lock className="w-3.5 h-3.5" />
                <span>Unlock Paid Tests</span>
              </div>
              <p className="text-[11px] text-amber-100 leading-relaxed">
                Paid मॉक टेस्ट अनलॉक करने के लिए पेमेंट के बाद Admin से अपना Pass एक्टिव कराएं।
              </p>
              {settings?.whatsapp_url && (
                <a
                  href={settings.whatsapp_url}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-center py-1.5 rounded-lg bg-white text-orange-700 font-bold text-xs hover:bg-amber-50"
                >
                  WhatsApp पर संपर्क करें
                </a>
              )}
            </div>
          )}
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 space-y-5 min-w-0">
          {/* Exam Track Filter Strip */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {EXAM_TRACKS.map((track) => {
                const isSelected = selectedExam === track;
                return (
                  <button
                    key={track}
                    type="button"
                    onClick={() => onSelectExam?.(track)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      isSelected
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {track}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => onNavigate('current-affair')}
                className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 font-bold"
              >
                Current Affairs
              </button>
              <button
                type="button"
                onClick={() => onNavigate('vacancy')}
                className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 font-bold"
              >
                New Jobs
              </button>
            </div>
          </div>

          {/* Earning / Advertisement Banner Slot */}
          {showAds && (
            <div className="bg-white dark:bg-slate-900 border border-dashed border-amber-400 dark:border-amber-700 rounded-2xl p-3.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600 mb-1">
                Advertisement / Earning Slot
              </div>
              {customAdCode ? (
                <div dangerouslySetInnerHTML={{ __html: customAdCode }} />
              ) : (
                <p className="text-xs text-slate-500">
                  यहाँ आप अपना AdSense या प्रमोशनल बैनर लगा सकते हैं (Site Settings से ऑन/ऑफ़ करें)।
                </p>
              )}
            </div>
          )}

          {/* Active Page Content */}
          <div>{children}</div>
        </main>
      </div>
    </div>
  );
}

export default AppShell;
