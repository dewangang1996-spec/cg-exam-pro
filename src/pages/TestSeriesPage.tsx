import { useEffect, useState } from 'react';
import { Clock, FileText, Lock, Play, Award, CheckCircle } from 'lucide-react';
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

interface LoadedQuestion {
  id: string;
  question_text?: string;
  question?: string;
  section_name?: string;
  subject?: string;
  option_a?: string;
  option_b?: string;
  option_c?: string;
  option_d?: string;
  options?: string[];
  correct_option?: number | string;
  explanation?: string;
  question_number?: number;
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
  const [questions, setQuestions] = useState<LoadedQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [submitting, setSubmitting] = useState(false);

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
      startTestSession(initialTest);
      onClearInitialTest();
    }
  }, [initialTest, onClearInitialTest]);

  useEffect(() => {
    if (!activeTest || secondsLeft <= 0 || submitting) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitTest();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeTest, secondsLeft, submitting]);

  const startTestSession = async (testObj: TestItem) => {
    setActiveTest(testObj);
    setLoadingQuestions(true);
    setCurrentIdx(0);
    setAnswers({});
    setSecondsLeft(Number(testObj.duration_minutes || 60) * 60);

    const { data } = await supabase
      .from('questions')
      .select('*')
      .eq('test_id', testObj.id);

    const list = ((data || []) as LoadedQuestion[]).sort(
      (a, b) => (a.question_number ?? 0) - (b.question_number ?? 0)
    );
    setQuestions(list);
    setLoadingQuestions(false);
  };

  const getOptionsList = (q: LoadedQuestion): string[] => {
    if (Array.isArray(q.options) && q.options.length > 0) return q.options;
    return [q.option_a, q.option_b, q.option_c, q.option_d].filter(
      (x): x is string => Boolean(x)
    );
  };

  const getCorrectIdx = (q: LoadedQuestion): number => {
    if (typeof q.correct_option === 'number') return q.correct_option;
    const raw = String(q.correct_option ?? '').trim().toUpperCase();
    if (raw === 'A' || raw === '0') return 0;
    if (raw === 'B' || raw === '1') return 1;
    if (raw === 'C' || raw === '2') return 2;
    if (raw === 'D' || raw === '3') return 3;
    return 0;
  };

  const handleSubmitTest = async () => {
    if (!activeTest || submitting) return;
    setSubmitting(true);

    const posMarks = Number((activeTest as any).marks_per_question ?? 1);
    const negMarks = Number(
      (activeTest as any).negative_marking ?? (activeTest as any).negative_marks ?? 0.25
    );

    let correctCount = 0;
    let wrongCount = 0;
    let unattemptedCount = 0;
    let rawScore = 0;

    questions.forEach((q) => {
      const chosen = answers[q.id];
      if (chosen === undefined || chosen === null) {
        unattemptedCount += 1;
      } else if (Number(chosen) === getCorrectIdx(q)) {
        correctCount += 1;
        rawScore += posMarks;
      } else {
        wrongCount += 1;
        rawScore -= negMarks;
      }
    });

    const finalScore = Number(rawScore.toFixed(2));
    const attemptedTotal = correctCount + wrongCount;
    const accuracy =
      attemptedTotal > 0 ? Number(((correctCount / attemptedTotal) * 100).toFixed(1)) : 0;
    const totalSeconds = Number(activeTest.duration_minutes || 60) * 60;
    const timeTaken = Math.max(0, totalSeconds - secondsLeft);

    const attemptPayload: any = {
      test_id: activeTest.id,
      user_id: userProfile?.id || null,
      score: finalScore,
      total_score: finalScore,
      correct_count: correctCount,
      wrong_count: wrongCount,
      unattempted_count: unattemptedCount,
      accuracy,
      time_taken_seconds: timeTaken,
      answers,
      status: 'submitted',
      submitted_at: new Date().toISOString(),
    };

    const { data: inserted } = await supabase
      .from('test_attempts')
      .insert(attemptPayload)
      .select()
      .single();

    const savedAttempt = (inserted || {
      id: String(Date.now()),
      ...attemptPayload,
    }) as TestAttempt;

    setSubmitting(false);
    setActiveTest(null);
    onViewResult(savedAttempt, activeTest);
  };

  const categories = ['All', 'CGPSC', 'CG Vyapam', 'Shikshak Bharti', 'CG GK Special'];
  const filtered = cat === 'All' ? tests : tests.filter((t) => t.category === cat);

  if (activeTest) {
    const q = questions[currentIdx];
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    const optLabels = ['A', 'B', 'C', 'D'];

    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border dark:border-slate-800 space-y-5 pb-20">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b dark:border-slate-800 pb-3">
          <div>
            <span className="text-xs font-bold text-indigo-600">{activeTest.category}</span>
            <h2 className="text-lg font-extrabold">{activeTest.title}</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 font-mono font-extrabold text-sm">
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </div>
            <button
              type="button"
              onClick={() => setActiveTest(null)}
              className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-semibold"
            >
              बाहर निकलें
            </button>
          </div>
        </div>

        {loadingQuestions ? (
          <div className="py-10 text-center text-sm text-slate-500">प्रश्न लोड हो रहे हैं...</div>
        ) : questions.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-slate-500">इस टेस्ट में अभी कोई प्रश्न नहीं जोड़ा गया है।</p>
            <button
              type="button"
              onClick={() => setActiveTest(null)}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
            >
              सूची पर वापस जाएं
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between text-xs text-slate-500 font-bold">
              <span>
                प्रश्न {currentIdx + 1} / {questions.length}
              </span>
              <span>
                सेक्शन: {q.section_name || q.subject || 'सामान्य'}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-sm font-bold whitespace-pre-line">
              {q.question_text || q.question}
            </div>

            <div className="space-y-2">
              {getOptionsList(q).map((opt, idx) => {
                const selected = answers[q.id] === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                    className={`w-full text-left p-3 rounded-xl border text-xs sm:text-sm transition ${
                      selected
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 font-bold'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <strong>{optLabels[idx]}.</strong> {opt}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t dark:border-slate-800">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 disabled:opacity-40 text-xs font-bold"
                >
                  ← पिछला
                </button>
                <button
                  type="button"
                  disabled={currentIdx === questions.length - 1}
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 disabled:opacity-40 text-xs font-bold"
                >
                  अगला →
                </button>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitTest}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5"
              >
                <CheckCircle className="w-4 h-4" />
                <span>{submitting ? 'सबमिट हो रहा है...' : 'टेस्ट सबमिट करें'}</span>
              </button>
            </div>
          </>
        )}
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
                    else startTestSession(t);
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
      {void onNavigate}
      {void Award}
    </div>
  );
}

export default TestSeriesPage;
