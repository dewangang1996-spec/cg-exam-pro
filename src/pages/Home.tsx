import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Newspaper,
  Award,
  Clock,
  HelpCircle,
  ArrowRight,
  Youtube,
  Send,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  CurrentAffairItem,
  SiteSettings,
  TestItem,
  VacancyItem,
} from '../types/database';
import { PageKey } from '../components/Navbar';

interface HomeProps {
  settings: SiteSettings;
  onNavigate: (page: PageKey) => void;
  onStartTest: (test: TestItem) => void;
}

export const Home: React.FC<HomeProps> = ({ settings, onNavigate, onStartTest }) => {
  const [featuredTests, setFeaturedTests] = useState<TestItem[]>([]);
  const [latestVacancies, setLatestVacancies] = useState<VacancyItem[]>([]);
  const [latestCA, setLatestCA] = useState<CurrentAffairItem[]>([]);

  useEffect(() => {
    const loadHomeData = async () => {
      const [tRes, vRes, caRes] = await Promise.all([
        supabase
          .from('tests')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false })
          .limit(3),
        supabase
          .from('vacancies')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false })
          .limit(3),
        supabase
          .from('current_affairs')
          .select('*')
          .eq('is_published', true)
          .order('post_date', { ascending: false })
          .limit(3),
      ]);

      if (tRes.data) setFeaturedTests(tRes.data as TestItem[]);
      if (vRes.data) setLatestVacancies(vRes.data as VacancyItem[]);
      if (caRes.data) setLatestCA(caRes.data as CurrentAffairItem[]);
    };

    loadHomeData();
  }, []);

  const examCategories = [
    { name: 'CG Vyapam', desc: 'पटवारी, आरआई, छात्रावास अधीक्षक, शिक्षक भर्ती' },
    { name: 'CGPSC', desc: 'राज्य सेवा प्रारंभिक एवं मुख्य परीक्षा' },
    { name: 'CG TET / CTET', desc: 'पेपर-1 एवं पेपर-2 बाल विकास व शिक्षाशास्त्र' },
    { name: 'Railway & SSC', desc: 'NTPC, Group-D, SSC GD एवं सामान्य ज्ञान' },
  ];

  return (
    <div className="space-y-6 pb-20">
      {/* Hero Section */}
      <section className="rounded-2xl bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-900 text-white p-6 sm:p-8 shadow-lg">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-extrabold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>छत्तीसगढ़ का आधुनिक ऑनलाइन परीक्षा पोर्टल</span>
          </span>

          <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
            {settings.brand_name || 'CG Exam Pro'} — वास्तविक CBT पैटर्न पर तैयारी करें
          </h2>

          <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
            {settings.tagline ||
              'CG Vyapam, CGPSC, शिक्षक भर्ती और प्रतियोगी परीक्षाओं के लिए ऑनलाइन मॉक टेस्ट, ऑल-छत्तीसगढ़ रैंक, श्रेणीवार कट-ऑफ और फ्री PDF नोट्स।'}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => onNavigate('tests')}
              className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center gap-2 transition shadow"
            >
              <BookOpen className="w-4 h-4" />
              <span>टेस्ट सीरीज शुरू करें</span>
            </button>

            <button
              onClick={() => onNavigate('vacancies')}
              className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm flex items-center gap-2 transition"
            >
              <Briefcase className="w-4 h-4" />
              <span>नई सरकारी भर्ती देखें</span>
            </button>
          </div>
        </div>
      </section>

      {/* Exam Categories */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {examCategories.map((cat) => (
          <div
            key={cat.name}
            onClick={() => onNavigate('tests')}
            className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 cursor-pointer hover:border-blue-500 transition shadow-sm"
          >
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-extrabold text-base text-blue-800 dark:text-blue-400">
                {cat.name}
              </h3>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{cat.desc}</p>
          </div>
        ))}
      </section>

      {/* Featured Mock Tests */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-700" />
            <span>प्रमुख ऑनलाइन मॉक टेस्ट</span>
          </h3>
          <button
            onClick={() => onNavigate('tests')}
            className="text-xs font-extrabold text-blue-700 dark:text-blue-400 hover:underline"
          >
            सभी टेस्ट देखें →
          </button>
        </div>

        {featuredTests.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
            अभी Admin Panel से पहला मॉक टेस्ट जोड़ने की प्रतीक्षा है।
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {featuredTests.map((test) => (
              <div
                key={test.id}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between shadow-sm"
              >
                <div>
                  <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    {test.exam_category}
                  </span>
                  <h4 className="font-bold text-base mt-2 mb-3">{test.title}</h4>
                  <div className="flex items-center gap-4 text-xs text-slate-500 mb-4">
                    <span className="flex items-center gap-1">
                      <HelpCircle className="w-3.5 h-3.5" /> {test.total_questions} प्रश्न
                    </span>
                    <span className="flex items-center gap-1">
                      <Award className="w-3.5 h-3.5" /> {test.total_marks} अंक
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {test.duration_minutes} मिनट
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => onStartTest(test)}
                  className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-extrabold transition"
                >
                  टेस्ट शुरू करें →
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Vacancies & Current Affairs Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-base flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-blue-700" />
              <span>ताज़ा सरकारी भर्ती</span>
            </h3>
            <button
              onClick={() => onNavigate('vacancies')}
              className="text-xs font-bold text-blue-700 dark:text-blue-400"
            >
              सभी देखें →
            </button>
          </div>

          {latestVacancies.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">नई वेकेंसी जल्द अपडेट होंगी।</p>
          ) : (
            <div className="space-y-2.5">
              {latestVacancies.map((v) => (
                <div
                  key={v.id}
                  onClick={() => onNavigate('vacancies')}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 cursor-pointer hover:bg-blue-50/60 transition"
                >
                  <div className="font-bold text-sm">{v.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {v.recruitment_board} • कुल पद: {v.total_posts} • अंतिम तिथि:{' '}
                    <span className="text-red-600 font-bold">{v.last_date || 'शीघ्र'}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-base flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-emerald-600" />
              <span>डेली करेंट अफेयर्स</span>
            </h3>
            <button
              onClick={() => onNavigate('current-affairs')}
              className="text-xs font-bold text-emerald-600"
            >
              सभी पढ़ें →
            </button>
          </div>

          {latestCA.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">आज के करेंट अफेयर्स जल्द अपडेट होंगे।</p>
          ) : (
            <div className="space-y-2.5">
              {latestCA.map((c) => (
                <div
                  key={c.id}
                  onClick={() => onNavigate('current-affairs')}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 cursor-pointer hover:bg-emerald-50/60 transition"
                >
                  <div className="text-[11px] font-bold text-emerald-600">
                    {c.category} • {c.post_date}
                  </div>
                  <div className="font-bold text-sm mt-0.5">{c.headline}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Social Links */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-extrabold text-sm">हमारे स्टडी ग्रुप और चैनल से जुड़ें</h4>
          <p className="text-xs text-slate-500">
            फ्री डेली क्विज़, एडमिट कार्ड अलर्ट और क्लास लिंक के लिए फॉलो करें।
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-extrabold">
          <a
            href={settings.youtube_url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-red-600 text-white flex items-center gap-1.5"
          >
            <Youtube className="w-4 h-4" />
            <span>YouTube</span>
          </a>
          <a
            href={settings.telegram_url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-sky-600 text-white flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            <span>Telegram</span>
          </a>
          <a
            href={settings.whatsapp_url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white flex items-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp</span>
          </a>
        </div>
      </section>
    </div>
  );
};
                  
