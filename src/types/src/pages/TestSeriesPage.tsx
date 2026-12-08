import React, { useEffect, useState } from 'react';
import {
  Search,
  Clock,
  HelpCircle,
  Award,
  CheckCircle2,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Profile, TestItem } from '../types/database';
import { CBTExamEngine, TestAttempt } from '../components/CBTExamEngine';
import { PageKey } from '../components/Navbar';

interface TestSeriesPageProps {
  userProfile: Profile | null;
  initialTest: TestItem | null;
  onClearInitialTest: () => void;
  onNavigate: (page: PageKey) => void;
  onViewResult: (attempt: TestAttempt, test: TestItem) => void;
}

export const TestSeriesPage: React.FC<TestSeriesPageProps> = ({
  userProfile,
  initialTest,
  onClearInitialTest,
  onNavigate,
  onViewResult,
}) => {
  const [tests, setTests] = useState<TestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [instructionTest, setInstructionTest] = useState<TestItem | null>(initialTest);
  const [activeExamTest, setActiveExamTest] = useState<TestItem | null>(null);

  useEffect(() => {
    if (initialTest) {
      setInstructionTest(initialTest);
      onClearInitialTest();
    }
  }, [initialTest, onClearInitialTest]);

  useEffect(() => {
    const loadTests = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('tests')
        .select('*')
        .eq('is_published', true)
        .order('created_at', { ascending: false });

      if (data) setTests(data as TestItem[]);
      setLoading(false);
    };
    loadTests();
  }, []);

  if (activeExamTest && userProfile) {
    return (
      <CBTExamEngine
        test={activeExamTest}
        userProfile={userProfile}
        onExit={() => setActiveExamTest(null)}
        onSubmitted={(attempt) => {
          const finishedTest = activeExamTest;
          setActiveExamTest(null);
          onViewResult(attempt, finishedTest);
        }}
      />
    );
  }

  const categories = ['All', 'CG Vyapam', 'CGPSC', 'CG TET / CTET', 'Railway & SSC'];

  const filteredTests = tests.filter((t) => {
    const matchesCat =
      selectedCategory === 'All' ||
      t.exam_category.toLowerCase().includes(selectedCategory.toLowerCase());
    const matchesSearch =
      t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.subject || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleLaunchExam = (test: TestItem) => {
    if (!userProfile) {
      onNavigate('auth');
      return;
    }
    setInstructionTest(null);
    setActiveExamTest(test);
  };

  return (
    <div className="space-y-5 pb-20">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-700" />
              <span>ऑनलाइन CBT टेस्ट सीरीज</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              परीक्षा का चयन करें, निर्देश पढ़ें और वास्तविक CBT माहौल में मॉक टेस्ट दें।
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="टेस्ट या विषय खोजें..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
            />
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
                selectedCategory === cat
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {cat === 'All' ? 'सभी परीक्षाएं' : cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-10 text-sm text-slate-500">टेस्ट लोड हो रहे हैं...</div>
      ) : filteredTests.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
          इस श्रेणी में अभी कोई टेस्ट उपलब्ध नहीं है।
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTests.map((test) => (
            <div
              key={test.id}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between shadow-sm"
            >
              <div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    {test.exam_category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                    {test.test_type}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-emerald-100 text-emerald-800">
                    {test.is_free ? 'FREE' : `₹${test.price}`}
                  </span>
                </div>

                <h3 className="font-bold text-base mb-3">{test.title}</h3>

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
                      निगेटिव: {test.negative_marks > 0 ? `-${test.negative_marks}` : '0'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setInstructionTest(test)}
                className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold text-sm transition"
              >
                टेस्ट दें (Attempt Now) →
              </button>
            </div>
          ))}
        </div>
      )}

      {instructionTest && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-2xl bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-extrabold text-blue-800 dark:text-blue-400">
              परीक्षा के सामान्य निर्देश: {instructionTest.title}
            </h3>

            <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-slate-800 p-3 rounded-xl font-bold">
              <div>कुल प्रश्न: {instructionTest.total_questions}</div>
              <div>कुल अंक: {instructionTest.total_marks}</div>
              <div>अवधि: {instructionTest.duration_minutes} मिनट</div>
              <div>
                निगेटिव मार्किंग:{' '}
                {instructionTest.negative_marks > 0
                  ? `-${instructionTest.negative_marks} प्रति गलत उत्तर`
                  : 'नहीं (0)'}
              </div>
            </div>

            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  प्रत्येक सही उत्तर के लिए <strong>+{instructionTest.marks_per_question}</strong> अंक दिए जाएंगे।
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  समय समाप्त होते ही आपका टेस्ट अपने आप सबमिट हो जाएगा और तुरंत ऑल-छत्तीसगढ़ रैंक व कट-ऑफ विश्लेषण दिखेगा।
                </span>
              </li>
              {instructionTest.instructions && (
                <li className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300">
                  {instructionTest.instructions}
                </li>
              )}
            </ul>

            {!userProfile && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>टेस्ट शुरू करने से पहले लॉगिन या फ्री रजिस्ट्रेशन करना आवश्यक है।</span>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setInstructionTest(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
              >
                रद्द करें
              </button>
              <button
                onClick={() => handleLaunchExam(instructionTest)}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold"
              >
                {userProfile ? 'मैं तैयार हूँ, टेस्ट शुरू करें →' : 'लॉगिन / रजिस्टर करें →'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
              
