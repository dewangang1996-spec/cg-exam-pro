import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Clock,
  BarChart3,
  ArrowLeft,
  BookOpen,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  CandidateCategory,
  Profile,
  QuestionItem,
  QuestionSolution,
  TestItem,
} from '../types/database';
import { TestAttempt } from '../components/CBTExamEngine';
import { PageKey } from '../components/Navbar';

interface AttemptWithTest extends TestAttempt {
  tests?: TestItem;
}

interface ResultsPageProps {
  userProfile: Profile | null;
  selectedAttempt: TestAttempt | null;
  selectedTest: TestItem | null;
  onClearSelection: () => void;
  onNavigate: (page: PageKey) => void;
}

export const ResultsPage: React.FC<ResultsPageProps> = ({
  userProfile,
  selectedAttempt,
  selectedTest,
  onClearSelection,
  onNavigate,
}) => {
  const [history, setHistory] = useState<AttemptWithTest[]>([]);
  const [activeAttempt, setActiveAttempt] = useState<TestAttempt | null>(selectedAttempt);
  const [activeTest, setActiveTest] = useState<TestItem | null>(selectedTest);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [solutions, setSolutions] = useState<Record<string, QuestionSolution>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setActiveAttempt(selectedAttempt);
    setActiveTest(selectedTest);
  }, [selectedAttempt, selectedTest]);

  useEffect(() => {
    if (!userProfile) {
      setLoading(false);
      return;
    }

    const loadHistory = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('test_attempts')
        .select('*, tests(*)')
        .eq('user_id', userProfile.id)
        .eq('status', 'submitted')
        .order('submitted_at', { ascending: false });

      if (data) setHistory(data as AttemptWithTest[]);
      setLoading(false);
    };

    loadHistory();
  }, [userProfile]);

  useEffect(() => {
    if (!activeAttempt || !activeTest) return;

    const loadSolutions = async () => {
      const [qRes, sRes] = await Promise.all([
        supabase
          .from('questions')
          .select('*')
          .eq('test_id', activeTest.id)
          .order('question_number', { ascending: true }),
        supabase.from('question_solutions').select('*'),
      ]);

      if (qRes.data) setQuestions(qRes.data as QuestionItem[]);
      if (sRes.data) {
        const map: Record<string, QuestionSolution> = {};
        (sRes.data as QuestionSolution[]).forEach((item) => {
          map[item.question_id] = item;
        });
        setSolutions(map);
      }
    };

    loadSolutions();
  }, [activeAttempt, activeTest]);

  if (!userProfile) {
    return (
      <div className="max-w-md mx-auto p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
        <h2 className="text-lg font-extrabold">अपने रिजल्ट देखने के लिए लॉगिन करें</h2>
        <button
          onClick={() => onNavigate('auth')}
          className="px-5 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-bold"
        >
          लॉगिन पेज खोलें →
        </button>
      </div>
    );
  }

  // Detailed Scorecard & Solution Review View
  if (activeAttempt && activeTest) {
    const userCat = (activeAttempt.category_used || userProfile.category || 'UR') as CandidateCategory;
    const cutoffs = activeTest.estimated_cutoffs || { UR: 65, OBC: 60, SC: 52, ST: 48 };
    const targetCutoff = Number(cutoffs[userCat] ?? 50);
    const isQualified = Number(activeAttempt.total_score) >= targetCutoff;

    const mins = Math.floor((activeAttempt.time_taken_seconds || 0) / 60);
    const secs = (activeAttempt.time_taken_seconds || 0) % 60;

    // Subject-wise analysis
    const subjectStats: Record<
      string,
      { total: number; correct: number; wrong: number; unattempted: number }
    > = {};

    questions.forEach((q) => {
      const subj = q.subject || 'सामान्य';
      if (!subjectStats[subj]) {
        subjectStats[subj] = { total: 0, correct: 0, wrong: 0, unattempted: 0 };
      }
      subjectStats[subj].total += 1;
      const userAns = activeAttempt.answers?.[q.id];
      const sol = solutions[q.id];
      if (userAns === undefined || userAns === null) {
        subjectStats[subj].unattempted += 1;
      } else if (sol && Number(userAns) === sol.correct_option) {
        subjectStats[subj].correct += 1;
      } else {
        subjectStats[subj].wrong += 1;
      }
    });

    return (
      <div className="space-y-6 pb-20">
        <button
          onClick={() => {
            setActiveAttempt(null);
            setActiveTest(null);
            onClearSelection();
          }}
          className="flex items-center gap-1.5 text-xs font-extrabold text-blue-700 dark:text-blue-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>सभी टेस्ट रिजल्ट इतिहास पर वापस जाएं</span>
        </button>

        {/* Main Scorecard Banner */}
        <div className="rounded-2xl bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-900 text-white p-6 shadow-lg space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-4">
            <div>
              <span className="text-xs font-bold text-blue-200">{activeTest.exam_category}</span>
              <h2 className="text-xl font-extrabold">{activeTest.title}</h2>
            </div>
            <div
              className={`px-4 py-2 rounded-xl font-extrabold text-xs sm:text-sm text-center ${
                isQualified
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-amber-400 text-slate-950'
              }`}
            >
              {isQualified
                ? `QUALIFIED (${userCat} कट-ऑफ पार)`
                : `प्रयास जारी रखें (${userCat} कट-ऑफ: ${targetCutoff})`}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-white/10">
              <div className="text-xs text-blue-200">कुल प्राप्तांक</div>
              <div className="text-2xl font-extrabold mt-0.5">
                {activeAttempt.total_score} <span className="text-sm font-normal">/ {activeTest.total_marks}</span>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/10">
              <div className="text-xs text-blue-200">सटीकता (Accuracy)</div>
              <div className="text-2xl font-extrabold mt-0.5 text-emerald-300">
                {activeAttempt.accuracy}%
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/10">
              <div className="text-xs text-blue-200">सही / गलत</div>
              <div className="text-xl font-extrabold mt-0.5">
                <span className="text-emerald-300">{activeAttempt.correct_count}</span> /{' '}
                <span className="text-red-300">{activeAttempt.wrong_count}</span>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/10">
              <div className="text-xs text-blue-200">लिया गया समय</div>
              <div className="text-xl font-extrabold mt-0.5 flex items-center gap-1">
                <Clock className="w-4 h-4 text-amber-300" />
                <span>
                  {mins}m {secs}s
                </span>
              </div>
            </div>
          </div>

          {/* Category Cutoff Comparison Bar */}
          <div className="bg-black/25 rounded-xl p-3.5">
            <div className="text-xs font-bold text-blue-200 mb-2">
              श्रेणीवार अनुमानित कट-ऑफ तुलना (आपकी श्रेणी: {userCat})
            </div>
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              {(['UR', 'OBC', 'SC', 'ST'] as CandidateCategory[]).map((cat) => (
                <div
                  key={cat}
                  className={`p-2 rounded-lg border ${
                    cat === userCat
                      ? 'bg-white text-blue-950 border-white font-extrabold'
                      : 'bg-white/5 border-white/15 text-white'
                  }`}
                >
                  <div>{cat}</div>
                  <div className="text-sm font-extrabold mt-0.5">{cutoffs[cat] ?? '-'}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Subject-wise Breakdown */}
        {Object.keys(subjectStats).length > 0 && (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <h3 className="font-extrabold text-base mb-3 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-700" />
              <span>विषयवार प्रदर्शन विश्लेषण</span>
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3">विषय</th>
                    <th className="py-2 px-2">कुल</th>
                    <th className="py-2 px-2 text-emerald-600">सही</th>
                    <th className="py-2 px-2 text-red-500">गलत</th>
                    <th className="py-2 px-2">छोड़े</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-bold">
                  {Object.entries(subjectStats).map(([subj, st]) => (
                    <tr key={subj}>
                      <td className="py-2.5 pr-3">{subj}</td>
                      <td className="py-2.5 px-2">{st.total}</td>
                      <td className="py-2.5 px-2 text-emerald-600">{st.correct}</td>
                      <td className="py-2.5 px-2 text-red-500">{st.wrong}</td>
                      <td className="py-2.5 px-2 text-slate-500">{st.unattempted}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Question-by-Question Solutions Review */}
        {activeTest.solutions_available && questions.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-extrabold text-base flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-600" />
              <span>सभी प्रश्नों के सही उत्तर एवं विस्तृत व्याख्या</span>
            </h3>

            {questions.map((q, idx) => {
              const userAns = activeAttempt.answers?.[q.id];
              const sol = solutions[q.id];
              const isUnattempted = userAns === undefined || userAns === null;
              const isCorrect = !isUnattempted && sol && Number(userAns) === sol.correct_option;
              const labels = ['A', 'B', 'C', 'D', 'E'];

              return (
                <div
                  key={q.id}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-xs text-blue-700 dark:text-blue-400">
                      प्रश्न {idx + 1} • {q.subject}
                    </span>
                    {isUnattempted ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 flex items-center gap-1">
                        <MinusCircle className="w-3.5 h-3.5" /> छोड़ा गया
                      </span>
                    ) : isCorrect ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> सही (+{q.marks})
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700 flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> गलत (-{q.negative_marks})
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-semibold whitespace-pre-line">{q.question_text}</p>

                  <div className="space-y-1.5">
                    {q.options.map((opt, optIdx) => {
                      const isRightOpt = sol && sol.correct_option === optIdx;
                      const isUserOpt = !isUnattempted && Number(userAns) === optIdx;

                      let style = 'border-slate-200 dark:border-slate-800';
                      if (isRightOpt) {
                        style = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 font-bold';
                      } else if (isUserOpt && !isRightOpt) {
                        style = 'border-red-500 bg-red-50 dark:bg-red-950/40';
                      }

                      return (
                        <div
                          key={optIdx}
                          className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${style}`}
                        >
                          <span>
                            <strong>{labels[optIdx]}.</strong> {opt}
                          </span>
                          {isRightOpt && (
                            <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400 shrink-0">
                              ✓ सही उत्तर
                            </span>
                          )}
                          {isUserOpt && !isRightOpt && (
                            <span className="text-[10px] font-extrabold text-red-600 shrink-0">
                              ✗ आपका उत्तर
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {sol?.explanation && (
                    <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-xs text-slate-700 dark:text-slate-200">
                      <strong className="text-blue-800 dark:text-blue-300">व्याख्या: </strong>
                      {sol.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Test Attempt History List
  return (
    <div className="space-y-4 pb-20">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
        <h2 className="text-xl font-extrabold flex items-center gap-2">
          <Award className="w-5 h-5 text-blue-700" />
          <span>मेरा रिजल्ट एवं टेस्ट इतिहास</span>
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          किसी भी टेस्ट पर क्लिक करके अपना स्कोरकार्ड, कट-ऑफ स्थिति और सभी प्रश्नों की व्याख्या देखें।
        </p>
      </div>

      {loading ? (
        <div className="text-center py-8 text-sm text-slate-500">रिजल्ट लोड हो रहे हैं...</div>
      ) : history.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <p className="text-sm text-slate-500">आपने अभी तक कोई टेस्ट सबमिट नहीं किया है।</p>
          <button
            onClick={() => onNavigate('tests')}
            className="px-5 py-2.5 rounded-xl bg-blue-700 text-white text-xs font-bold"
          >
            पहला टेस्ट दें →
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {history.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-blue-700 dark:text-blue-400">
                    {item.tests?.exam_category || 'Mock Test'}
                  </span>
                  <span className="text-slate-400">
                    {item.submitted_at ? new Date(item.submitted_at).toLocaleDateString('hi-IN') : ''}
                  </span>
                </div>
                <h3 className="font-bold text-base mt-1">{item.tests?.title || 'Online Test'}</h3>
                <div className="grid grid-cols-3 gap-2 mt-3 text-xs bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-lg font-bold">
                  <div>
                    अंक: <span className="text-blue-700 dark:text-blue-400">{item.total_score}</span>
                  </div>
                  <div className="text-emerald-600">सही: {item.correct_count}</div>
                  <div>सटीकता: {item.accuracy}%</div>
                </div>
              </div>

              {item.tests && (
                <button
                  onClick={() => {
                    setActiveAttempt(item);
                    setActiveTest(item.tests!);
                  }}
                  className="w-full py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold transition"
                >
                  विस्तृत स्कोरकार्ड व व्याख्या देखें →
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
          
