import { useEffect, useState } from 'react';
import { Clock, FileText, Lock, Play, Award } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Profile, TestItem } from '../types/database';
import { PageKey } from '../components/Navbar';
import { TestAttempt } from '../components/CBTExamEngine';

interface Props {
  userProfile: Profile | null;
  initialTest: TestItem | null;
  onClearInitialTest: () => void;
  onNavigate: (page: PageKey) => void;
  onViewResult: (attempt: TestAttempt, test: TestItem) => void;
}

export function TestSeriesPage({
  userProfile,
  initialTest,
  onClearInitialTest,
  onNavigate,
  onViewResult,
}: Props) {
  const [tests, setTests] = useState<TestItem[]>([]);
  const [cat, setCat] = useState<string>('All');
  const [activeTest, setActiveTest] = useState<TestItem | null>(initialTest);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('tests')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setTests(data as TestItem[]);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (initialTest) {
      setActiveTest(initialTest);
      onClearInitialTest();
    }
  }, [initialTest, onClearInitialTest]);

  const categories = ['All', 'CGPSC', 'CG Vyapam', 'Shikshak Bharti', 'CG GK Special'];
  const filtered = cat === 'All' ? tests : tests.filter((t) => t.category === cat);

  if (activeTest) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-bold">{activeTest.title}</h2>
          <button
            type="button"
            onClick={() => setActiveTest(null)}
            className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-semibold"
          >
            वापस जाएं
          </button>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          वर्ग: <strong>{activeTest.category}</strong> • समय:{' '}
          <strong>{activeTest.duration_minutes} मिनट</strong> • कुल अंक:{' '}
          <strong>{activeTest.total_marks}</strong> • नेगेटिव:{' '}
          <strong>{activeTest.negative_marking}</strong>
        </p>
        <p className="text-xs text-amber-600 dark:text-amber-400">
          परीक्षा इंजन (CBTExamEngine) तैयार हो रहा है—आप Admin पैनल से इस टेस्ट में प्रश्न जोड़ सकते हैं।
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onNavigate('results')}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold flex items-center gap-1.5"
          >
            <Award className="w-4 h-4" />
            <span>रिजल्ट देखें</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-16 space-y-5">
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
              cat === c
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white dark:bg-slate-900 dark:border-slate-800'
            }`}
          >
            {c === 'All' ? 'सभी टेस्ट' : c}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-sm text-slate-500 py-8 text-center">टेस्ट लोड हो रहे हैं...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center border dark:border-slate-800 space-y-2">
          <FileText className="w-10 h-10 text-indigo-500 mx-auto" />
          <div className="font-bold">अभी कोई मॉक टेस्ट उपलब्ध नहीं है</div>
          <p className="text-xs text-slate-500">
            Admin बनने के बाद आप Admin पैनल से आसानी से नए मॉक टेस्ट जोड़ सकते हैं।
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((t) => {
            const locked = t.is_paid && !userProfile;
            return (
              <div
                key={t.id}
                className="bg-white dark:bg-slate-900 rounded-2xl p-5 border dark:border-slate-800 flex flex-col justify-between gap-4"
              >
                <div>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {t.category}
                  </span>
                  <h3 className="font-bold text-base mt-2">{t.title}</h3>
                  <div className="flex items-center gap-3 text-xs text-slate-500 mt-2">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {t.duration_minutes} मिनट
                    </span>
                    <span>•</span>
                    <span>{t.total_marks} अंक</span>
                    <span>•</span>
                    <span>-{t.negative_marking}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (locked) onNavigate('auth');
                    else setActiveTest(t);
                  }}
                  className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  {locked ? <Lock className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{locked ? 'Login करें' : 'टेस्ट खोलें'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
      {void onViewResult}
    </div>
  );
}

export default TestSeriesPage;
