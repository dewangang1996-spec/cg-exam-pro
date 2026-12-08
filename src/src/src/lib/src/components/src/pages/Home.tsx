import React, { useEffect, useState } from 'react';
import {
  PlayCircle,
  Send,
  MessageCircle,
  Clock,
  HelpCircle,
  Award,
  ArrowRight,
  Briefcase,
  Newspaper,
  FileText,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  TestItem,
  VacancyItem,
  CurrentAffairItem,
  StudyMaterialItem,
  SiteSettings,
} from '../types/database';
import { PageKey } from '../components/Navbar';

interface HomeProps {
  settings: SiteSettings;
  onNavigate: (page: PageKey) => void;
  onStartTest: (test: TestItem) => void;
}

export const Home: React.FC<HomeProps> = ({ settings, onNavigate, onStartTest }) => {
  const [tests, setTests] = useState<TestItem[]>([]);
  const [vacancies, setVacancies] = useState<VacancyItem[]>([]);
  const [caList, setCaList] = useState<CurrentAffairItem[]>([]);
  const [materials, setMaterials] = useState<StudyMaterialItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHomeData = async () => {
      setLoading(true);
      const [tRes, vRes, caRes, mRes] = await Promise.all([
        supabase
          .from('tests')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false })
          .limit(6),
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
        supabase
          .from('study_materials')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false })
          .limit(3),
      ]);

      if (tRes.data) setTests(tRes.data);
      if (vRes.data) setVacancies(vRes.data);
      if (caRes.data) setCaList(caRes.data);
      if (mRes.data) setMaterials(mRes.data);
      setLoading(false);
    };

    fetchHomeData();
  }, []);

  return (
    <div className="space-y-8 pb-20 md:pb-8">
      <section className="rounded-2xl bg-gradient-to-br from-blue-950 via-blue-800 to-sky-700 text-white p-6 sm:p-8 shadow-lg">
        <div className="max-w-3xl space-y-4">
          <span className="inline-block bg-white/15 text-xs font-bold px-3 py-1 rounded-full">
            CG Vyapam • CGPSC • SSC • Railway • TET
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold leading-snug">
            छत्तीसगढ़ एवं राष्ट्रीय प्रतियोगी परीक्षाओं की स्मार्ट तैयारी
          </h2>
          <p className="text-sm sm:text-base text-blue-100">
            रियल CBT ऑनलाइन मॉक टेस्ट, विषयवार विश्लेषण, लाइव रैंक, नई वेकेंसी अपडेट और डेली करेंट अफेयर्स — एक ही प्लेटफॉर्म पर।
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => onNavigate('tests')}
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center gap-2 transition"
            >
              <span>फ्री टेस्ट शुरू करें</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {settings.youtube_url && (
              <a
                href={settings.youtube_url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm flex items-center gap-1.5 transition"
              >
                <PlayCircle className="w-4 h-4" />
                <span>YouTube</span>
              </a>
            )}
            {settings.telegram_url && (
              <a
                href={settings.telegram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold text-sm flex items-center gap-1.5 transition"
              >
                <Send className="w-4 h-4" />
                <span>Telegram</span>
              </a>
            )}
            {settings.whatsapp_url && (
              <a
                href={settings.whatsapp_url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center gap-1.5 transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mb-3">
          प्रमुख परीक्षा श्रेणियाँ
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { name: 'CG Vyapam', desc: 'पटवारी, RI, छात्रावास अधीक्षक, शिक्षक' },
            { name: 'CGPSC', desc: 'राज्य सेवा प्रीलिम्स एवं व्यापम संयुक्त' },
            { name: 'CG TET / CTET', desc: 'बिना निगेटिव मार्किंग स्पेशल टेस्ट' },
            { name: 'Railway & SSC', desc: 'NTPC, Group D, GD, CHSL' },
          ].map((cat) => (
            <button
              key={cat.name}
              onClick={() => onNavigate('tests')}
              className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left hover:border-blue-600 transition shadow-sm"
            >
              <div className="font-extrabold text-blue-700 dark:text-blue-400 text-sm sm:text-base">
                {cat.name}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{cat.desc}</p>
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
            नवीनतम टेस्ट सीरीज एवं क्विज़
          </h3>
          <button
            onClick={() => onNavigate('tests')}
            className="text-sm font-bold text-blue-700 dark:text-blue-400 hover:underline"
          >
            सभी देखें →
          </button>
        </div>

        {loading ? (
          <div className="text-sm text-slate-500">डेटा लोड हो रहा है...</div>
        ) : tests.length === 0 ? (
          <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
            अभी कोई प्रकाशित टेस्ट उपलब्ध नहीं है। Admin Panel से पहला टेस्ट जोड़ें।
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tests.map((test) => (
              <div
                key={test.id}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition"
              >
                <div>
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                      {test.exam_category}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                      {test.test_type}
                    </span>
                    {test.is_free ? (
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        FREE
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-amber-100 text-amber-800">
                        ₹{test.price}
                      </span>
                    )}
                  </div>

                  <h4 className="font-bold text-base text-slate-900 dark:text-white mb-3">
                    {test.title}
                  </h4>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg mb-4">
                    <div className="flex items-center gap-1">
                      <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
                      <span>प्रश्न: {test.total_questions}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-emerald-600" />
                      <span>अंक: {test.total_marks}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span>समय: {test.duration_minutes} मिनट</span>
                    </div>
                    <div>
                      <span>
                        निगेटिव: {test.negative_marks > 0 ? `-${test.negative_marks}` : 'नहीं (0)'}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onStartTest(test)}
                  className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold text-sm transition"
                >
                  टेस्ट शुरू करें →
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-base flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-blue-600" />
              <span>नवीनतम भर्ती / वेकेंसी</span>
            </h3>
            <button
              onClick={() => onNavigate('vacancies')}
              className="text-xs font-bold text-blue-700 dark:text-blue-400"
            >
              सभी देखें →
            </button>
          </div>
          <div className="space-y-3">
            {vacancies.length === 0 ? (
              <p className="text-xs text-slate-500">कोई नई वेकेंसी पोस्ट नहीं है।</p>
            ) : (
              vacancies.map((v) => (
                <div
                  key={v.id}
                  className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-blue-700 dark:text-blue-400">
                      {v.recruitment_board}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-red-100 text-red-700 font-bold">
                      {v.status}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm mt-1">{v.title}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    पद: {v.total_posts} • अंतिम तिथि: {v.last_date || 'शीघ्र'}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-base flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-emerald-600" />
              <span>डेली करेंट अफेयर्स</span>
            </h3>
            <button
              onClick={() => onNavigate('current-affairs')}
              className="text-xs font-bold text-blue-700 dark:text-blue-400"
            >
              सभी पढ़ें →
            </button>
          </div>
          <div className="space-y-3">
            {caList.length === 0 ? (
              <p className="text-xs text-slate-500">कोई करेंट अफेयर्स पोस्ट नहीं है।</p>
            ) : (
              caList.map((ca) => (
                <div
                  key={ca.id}
                  className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {ca.category}
                    </span>
                    <span>{ca.post_date}</span>
                  </div>
                  <h4 className="font-bold text-sm mt-1">{ca.headline}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                    {ca.summary}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-extrabold text-base flex items-center gap-2">
            <FileText className="w-5 h-5 text-purple-600" />
            <span>फ्री PDF नोट्स एवं स्टडी मटेरियल</span>
          </h3>
          <button
            onClick={() => onNavigate('materials')}
            className="text-xs font-bold text-blue-700 dark:text-blue-400"
          >
            लाइब्रेरी खोलें →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {materials.length === 0 ? (
            <p className="text-xs text-slate-500">अभी कोई स्टडी मटेरियल अपलोड नहीं है।</p>
          ) : (
            materials.map((m) => (
              <div
                key={m.id}
                className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 flex flex-col justify-between"
              >
                <div>
                  <span className="text-[11px] font-bold text-purple-700 dark:text-purple-400">
                    {m.exam_category} • {m.material_type}
                  </span>
                  <h4 className="font-bold text-sm mt-1">{m.title}</h4>
                </div>
                <button
                  onClick={() => onNavigate('materials')}
                  className="mt-3 text-xs font-bold text-blue-700 dark:text-blue-400 text-left"
                >
                  PDF देखें / डाउनलोड करें →
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
