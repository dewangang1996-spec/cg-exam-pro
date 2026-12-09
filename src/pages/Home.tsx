import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Newspaper,
  ArrowRight,
  Clock,
  Award,
  Play,
  Sparkles,
  CheckCircle2,
  Flame,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ContentResource, Profile, SiteSettings, TestItem } from '../types/database';

interface Props {
  userProfile: Profile | null;
  settings: SiteSettings;
  selectedExam?: string;
  searchQuery?: string;
  onNavigate?: (page: string) => void;
  onStartTest?: (test: TestItem) => void;
}

const STORAGE_KEY_DESIGN = 'cg_pro_design_v1';

export function Home({
  userProfile,
  settings,
  selectedExam = 'All Exams',
  searchQuery = '',
  onNavigate,
  onStartTest,
}: Props) {
  const [tests, setTests] = useState<TestItem[]>([]);
  const [resources, setResources] = useState<ContentResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [customBanner, setCustomBanner] = useState<string>('');

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_DESIGN) || '{}');
      if (saved?.bannerImgUrl) setCustomBanner(saved.bannerImgUrl);
    } catch {}
  }, []);

  useEffect(() => {
    let active = true;
    const loadHomeData = async () => {
      setLoading(true);
      const [{ data: tRows }, { data: cRows }] = await Promise.all([
        supabase.from('tests').select('*').order('created_at', { ascending: false }).limit(6),
        supabase
          .from('content_resources')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(8),
      ]);
      if (!active) return;
      if (Array.isArray(tRows)) setTests(tRows as TestItem[]);
      if (Array.isArray(cRows)) setResources(cRows as ContentResource[]);
      setLoading(false);
    };
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const filteredTests = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    return tests.filter((t) => {
      const cat = (t.category || '').toLowerCase();
      if (selectedExam && selectedExam !== 'All Exams') {
        if (selectedExam.includes('Vyapam') && !cat.includes('vyapam')) return false;
        if (selectedExam.includes('CGPSC') && !cat.includes('cgpsc')) return false;
      }
      if (q) {
        const hay = `${t.title || ''} ${t.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tests, selectedExam, searchQuery]);

  const jobs = useMemo(
    () => resources.filter((r) => r.type === 'vacancy').slice(0, 3),
    [resources]
  );

  const currentAffairs = useMemo(
    () => resources.filter((r) => r.type === 'current-affair').slice(0, 3),
    [resources]
  );

  const brandName = settings?.brand_name || 'CG Exam Pro';
  const tagline =
    settings?.tagline ||
    'CG Vyapam, CGPSC और अन्य प्रतियोगी परीक्षाओं के लिए व्यवस्थित मॉक टेस्ट, ताज़ा भर्ती और करेंट अफेयर्स।';

  const categories = [
    {
      title: 'CG Vyapam',
      subtitle: 'पटवारी, छात्रावास अधीक्षक, शिक्षक व अन्य',
      badge: 'लोकप्रिय',
    },
    {
      title: 'CGPSC',
      subtitle: 'प्रारंभिक व मुख्य परीक्षा अभ्यास',
      badge: 'राज्य सेवा',
    },
    {
      title: 'शिक्षक भर्ती',
      subtitle: 'सहायक शिक्षक, शिक्षक व व्याख्याता',
      badge: 'नया बैच',
    },
    {
      title: 'Railway & SSC',
      subtitle: 'CBT पैटर्न व विषयवार प्रैक्टिस',
      badge: 'ऑल इंडिया',
    },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 pb-14">
      {settings?.ticker_text && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 px-4 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-2">
          <Flame className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="font-medium leading-snug">{settings.ticker_text}</span>
        </div>
      )}

      <section className="relative overflow-hidden rounded-2xl bg-slate-900 text-white border border-slate-800 shadow-sm">
        {customBanner && (
          <img
            src={customBanner}
            alt={brandName}
            className="absolute inset-0 w-full h-full object-cover opacity-25"
          />
        )}
        <div className="relative p-5 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {userProfile
                  ? `स्वागत है, ${userProfile.full_name || 'अभ्यर्थी'}`
                  : 'परीक्षा तैयारी मंच'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug">
              {brandName} — वास्तविक CBT पैटर्न पर अभ्यास
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{tagline}</p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onNavigate?.('tests')}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition"
              >
                <Play className="w-4 h-4" />
                <span>टेस्ट सीरीज़ शुरू करें</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate?.('jobs')}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/15 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition"
              >
                <Briefcase className="w-4 h-4" />
                <span>नई भर्ती देखें</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0 sm:w-64">
            <div className="bg-white/5 border border-white/10 rounded-xl p-3.5">
              <div className="text-lg font-bold text-white">CBT</div>
              <div className="text-[11px] text-slate-300 mt-0.5">समय-सीमा व नेगेटिव मार्किंग</div>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-3.5">
              <div className="text-lg font-bold text-emerald-400">Free + Paid</div>
              <div className="text-[11px] text-slate-300 mt-0.5">अभ्यास व फुल मॉक</div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            प्रमुख परीक्षा श्रेणियाँ
          </h2>
          <button
            type="button"
            onClick={() => onNavigate?.('tests')}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 hover:underline"
          >
            <span>सभी टेस्ट</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {categories.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={() => onNavigate?.('tests')}
              className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/60 rounded-xl p-4 transition space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  {item.title}
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {item.badge}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {item.subtitle}
              </p>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            उपलब्ध मॉक टेस्ट
          </h2>
          <button
            type="button"
            onClick={() => onNavigate?.('tests')}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 hover:underline"
          >
            <span>पूरा संग्रह देखें</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-36 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : filteredTests.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center space-y-2">
            <BookOpen className="w-7 h-7 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              अभी कोई टेस्ट प्रकाशित नहीं है
            </p>
            <p className="text-xs text-slate-500">
              Admin पैनल से नया मॉक टेस्ट जोड़ते ही वह यहाँ दिखेगा।
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTests.map((t) => (
              <div
                key={t.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {t.category || 'General'}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                        t.is_paid
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {t.is_paid ? 'PAID' : 'FREE'}
                    </span>
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                    {t.title}
                  </h3>

                  <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {t.duration_minutes || 60} मिनट
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" />
                      {t.total_marks || 100} अंक
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartTest?.(t)}
                  className="w-full py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>टेस्ट शुरू करें</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-indigo-600" />
              <span>ताज़ा सरकारी भर्ती</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigate?.('jobs')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              सभी देखें
            </button>
          </div>

          {jobs.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">
              नई भर्ती की जानकारी Admin से जोड़ते ही यहाँ सूचीबद्ध होगी।
            </p>
          ) : (
            <div className="space-y-2">
              {jobs.map((j) => (
                <div
                  key={j.id}
                  className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800"
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{j.title}</div>
                  {j.tag && <div className="text-[11px] text-slate-500 mt-0.5">{j.tag}</div>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-emerald-600" />
              <span>दैनिक करेंट अफेयर्स</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigate?.('current-affairs')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              सभी देखें
            </button>
          </div>

          {currentAffairs.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">
              नए करेंट अफेयर्स अपडेट यहाँ नियमित रूप से दिखेंगे।
            </p>
          ) : (
            <div className="space-y-2">
              {currentAffairs.map((ca) => (
                <div
                  key={ca.id}
                  className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800"
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{ca.title}</div>
                  {ca.tag && <div className="text-[11px] text-slate-500 mt-0.5">{ca.tag}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default Home;
