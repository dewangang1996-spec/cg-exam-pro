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
  Trophy,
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
  const [rankInfo, setRankInfo] = useState<{ rank: number; totalParticipants: number } | null>(null);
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
        .order('created_at', { ascending: false });

      if (data) {
        const submittedOnly = (data as AttemptWithTest[]).filter(
          (row) => !row.status || row.status === 'submitted'
        );
        setHistory(submittedOnly);
      }
      setLoading(false);
    };

    loadHistory();
  }, [userProfile]);

  useEffect(() => {
    if (!activeAttempt || !activeTest) return;

    const loadSolutionsAndRank = async () => {
      const [qRes, sRes, allAttemptsRes] = await Promise.all([
        supabase
          .from('questions')
          .select('*')
          .eq('test_id', activeTest.id),
        supabase.from('question_solutions').select('*'),
        supabase
          .from('test_attempts')
          .select('id, user_id, total_score, score')
          .eq('test_id', activeTest.id),
      ]);

      if (qRes.data) {
        const sortedQ = [...(qRes.data as any[])].sort(
          (a, b) => (a.question_number ?? 0) - (b.question_number ?? 0)
        );
        setQuestions(sortedQ as QuestionItem[]);
      }

      if (sRes.data) {
        const map: Record<string, QuestionSolution> = {};
        (sRes.data as QuestionSolution[]).forEach((item) => {
          map[item.question_id] = item;
        });
        setSolutions(map);
      }

      if (allAttemptsRes.data && allAttemptsRes.data.length > 0) {
        const scores = allAttemptsRes.data.map((a: any) =>
          Number(a.total_score ?? a.score ?? 0)
        );
        const myScore = Number(
          (activeAttempt as any).total_score ?? (activeAttempt as any).score ?? 0
        );
        const higherCount = scores.filter((sc) => sc > myScore).length;
        setRankInfo({
          rank: higherCount + 1,
          totalParticipants: scores.length,
        });
      } else {
        setRankInfo({ rank: 1, totalParticipants: 1 });
      }
    };

    loadSolutionsAndRank();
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

  if (activeAttempt && activeTest) {
    const userCat = (activeAttempt.category_used || userProfile.category || 'UR') as CandidateCategory;
    const cutoffs = activeTest.estimated_cutoffs || { UR: 65, OBC: 60, SC: 52, ST: 48 };
    const targetCutoff = Number(cutoffs[userCat] ?? 50);
    const currentScore = Number(
      (activeAttempt as any).total_score ?? (activeAttempt as any).score ?? 0
    );
    const isQualified = currentScore >= targetCutoff;

    const mins = Math.floor((activeAttempt.time_taken_seconds || 0) / 60);
    const secs = (activeAttempt.time_taken_seconds || 0) % 60;

    // हर सेक्शन का Total, Correct, Wrong, Not Attempted और Score
    const sectionStats: Record<
      string,
      { total: number; correct: number; wrong: number; unattempted: number; score: number }
    > = {};

    questions.forEach((q: any) => {
      const subj = q.section_name || q.subject || 'सामान्य';
      if (!sectionStats[subj]) {
        sectionStats[subj] = { total: 0, correct: 0, wrong: 0, unattempted: 0, score: 0 };
      }
      sectionStats[subj].total += 1;

      const qMarks = Number(q.marks ?? 1);
      const qNeg = Number(q.negative_marks ?? activeTest.negative_marks ?? 0.25);

      const userAns = activeAttempt.answers?.[q.id];
      const sol = solutions[q.id];

      // सपोर्ट: question_solutions टेबल या प्रश्न ऑब्जेक्ट में सीधे correct_option / correct_answer
      const correctIdx =
        sol?.correct_option !== undefined
          ? Number(sol.correct_option)
          : q.correct_option !== undefined
          ? Number(q.correct_option)
          : undefined;

      if (userAns === undefined || userAns === null || userAns === '') {
        sectionStats[subj].unattempted += 1;
      } else if (correctIdx !== undefined && Number(userAns) === correctIdx) {
        sectionStats[subj].correct += 1;
        sectionStats[subj].score += qMarks;
      } else {
        sectionStats[subj].wrong += 1;
        sectionStats[subj].score -= qNeg;
      }
    });

    const totalCorrect =
      activeAttempt.correct_count ??
      Object.values(sectionStats).reduce((s, x) => s + x.correct, 0);
    const totalWrong =
      activeAttempt.wrong_count ??
      Object.values(sectionStats).reduce((s, x) => s + x.wrong, 0);
    const totalUnattempted =
      (activeAttempt as any).unattempted_count ??
      Object.values(sectionStats).reduce((s, x) => s + x.unattempted, 0);

    return (
      <div className="space-y-6 pb-20">
        <button
          onClick={() => {
            setActiveAttempt(null);
            setActiveTest(null);
            setRankInfo(null);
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

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-3.5 rounded-xl bg-white/10">
              <div className="text-xs text-blue-200">कुल प्राप्तांक</div>
              <div className="text-2xl font-extrabold mt-0.5">
                {Number(currentScore.toFixed(2))}{' '}
                <span className="text-sm font-normal">/ {activeTest.total_marks}</span>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/10">
              <div className="text-xs text-blue-200 flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-amber-300" /> आपकी रैंक
              </div>
              <div className="text-2xl font-extrabold mt-0.5 text-amber-300">
                {rankInfo ? `#${rankInfo.rank} / ${rankInfo.totalParticipants}` : '-'}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/10">
              <div className="text-xs text-blue-200">सही / गलत</div>
              <div className="text-xl font-extrabold mt-0.5">
                <span className="text-emerald-300">{totalCorrect}</span> /{' '}
                <span className="text-red-300">{totalWrong}</span>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/10">
              <div className="text-xs text-blue-200">छोड़े गए (Not Attempt)</div>
              <div className="text-2xl font-extrabold mt-0.5 text-slate-200">
                {totalUnattempted}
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

        {/* Section-wise Score, Right, Wrong, Not Attempted */}
        {Object.keys(sectionStats).length > 0 && (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            <h3 className="font-extrabold text-base mb-3 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-700" />
              <span>सेक्शनवार स्कोर एवं प्रदर्शन विश्लेषण</span>
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3">सेक्शन / विषय</th>
                    <th className="py-2 px-2">कुल</th>
                    <th className="py-2 px-2 text-emerald-600">सही</th>
                    <th className="py-2 px-2 text-red-500">गलत</th>
                    <th className="py-2 px-2">छोड़े गए</th>
                    <th className="py-2 px-2 text-blue-700 dark:text-blue-400">सेक्शन स्कोर</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-bold">
                  {Object.entries(sectionStats).map(([subj, st]) => (
                    <tr key={subj}>
                      <td className="py-2.5 pr-3">{subj}</td>
                      <td className="py-2.5 px-2">{st.total}</td>
                      <td className="py-2.5 px-2 text-emerald-600">{st.correct}</td>
                      <td className="py-2.5 px-2 text-red-500">{st.wrong}</td>
                      <td className="py-2.5 px-2 text-slate-500">{st.unattempted}</td>
                      <td className="py-2.5 px-2 text-blue-700 dark:text-blue-400">
                        {Number(st.score.toFixed(2))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Question-by-Question Answer Key & Solutions */}
        {questions.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-extrabold text-base flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-600" />
              <span>आंसर की (Answer Key) एवं विस्तृत व्याख्या</span>
            </h3>

            {questions.map((q: any, idx) => {
              const userAns = activeAttempt.answers?.[q.id];
              const sol = solutions[q.id];
              const correctIdx =
                sol?.correct_option !== undefined
                  ? Number(sol.correct_option)
                  : q.correct_option !== undefined
                  ? Number(q.correct_option)
                  : undefined;

              const isUnattempted = userAns === undefined || userAns === null || userAns === '';
              const isCorrect =
                !isUnattempted && correctIdx !== undefined && Number(userAns) === correctIdx;
              const labels = ['A', 'B', 'C', 'D', 'E'];
              const optsList: string[] = Array.isArray(q.options)
                ? q.options
                : [q.option_a, q.option_b, q.option_c, q.option_d].filter(Boolean);
              const expText = sol?.explanation || q.explanation;

              return (
                <div
                  key={q.id}
                  className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-xs text-blue-700 dark:text-blue-400">
                      प्रश्न {idx + 1} • {q.section_name || q.subject || 'सामान्य'}
                    </span>
                    {isUnattempted ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 flex items-center gap-1">
                        <MinusCircle className="w-3.5 h-3.5" /> छोड़ा गया (Not Attempt)
                      </span>
                    ) : isCorrect ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> सही (+{q.marks ?? 1})
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700 flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> गलत (-
                        {q.negative_marks ?? activeTest.negative_marks ?? 0.25})
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-semibold whitespace-pre-line">
                    {q.question_text || q.question}
                  </p>

                  <div className="space-y-1.5">
                    {optsList.map((opt, optIdx) => {
                      const isRightOpt = correctIdx !== undefined && correctIdx === optIdx;
                      const isUserOpt = !isUnattempted && Number(userAns) === optIdx;

                      let style = 'border-slate-200 dark:border-slate-800';
                      if (isRightOpt) {
                        style =
                          'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 font-bold';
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
                              ✓ सही उत्तर (Answer Key)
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

                  {expText && (
                    <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-xs text-slate-700 dark:text-slate-200 whitespace-pre-line">
                      <strong className="text-blue-800 dark:text-blue-300">व्याख्या: </strong>
                      {expText}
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

  return (
    <div className="space-y-4 pb-20">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
        <h2 className="text-xl font-extrabold flex items-center gap-2">
          <Award className="w-5 h-5 text-blue-700" />
          <span>मेरा रिजल्ट एवं टेस्ट इतिहास</span>
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          किसी भी टेस्ट पर क्लिक करके अपना स्कोरकार्ड, रैंक, सेक्शनवार अंक और सभी प्रश्नों की व्याख्या देखें।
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
                    {item.submitted_at
                      ? new Date(item.submitted_at).toLocaleDateString('hi-IN')
                      : ''}
                  </span>
                </div>
                <h3 className="font-bold text-base mt-1">{item.tests?.title || 'Online Test'}</h3>
                <div className="grid grid-cols-3 gap-2 mt-3 text-xs bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-lg font-bold">
                  <div>
                    अंक:{' '}
                    <span className="text-blue-700 dark:text-blue-400">
                      {item.total_score ?? (item as any).score ?? 0}
                    </span>
                  </div>
                  <div className="text-emerald-600">सही: {item.correct_count ?? 0}</div>
                  <div>सटीकता: {item.accuracy ?? 0}%</div>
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
                  विस्तृत स्कोरकार्ड, रैंक व व्याख्या देखें →
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
