import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Flag,
  RotateCcw,
  Send,
  Grid,
  X,
  AlertTriangle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Profile, QuestionItem, TestItem } from '../types/database';

export interface TestAttempt {
  id: string;
  user_id: string;
  test_id: string;
  category_used: string;
  status: 'in_progress' | 'submitted';
  answers: Record<string, number>;
  review_flags: string[];
  remaining_seconds: number;
  total_score: number;
  correct_count: number;
  wrong_count: number;
  unattempted_count: number;
  negative_deducted: number;
  accuracy: number;
  time_taken_seconds: number;
  started_at: string;
  submitted_at?: string;
}

interface CBTExamEngineProps {
  test: TestItem;
  userProfile: Profile;
  onExit: () => void;
  onSubmitted: (attempt: TestAttempt) => void;
}

export const CBTExamEngine: React.FC<CBTExamEngineProps> = ({
  test,
  userProfile,
  onExit,
  onSubmitted,
}) => {
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [attempt, setAttempt] = useState<TestAttempt | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [reviewFlags, setReviewFlags] = useState<string[]>([]);
  const [visitedIds, setVisitedIds] = useState<string[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(test.duration_minutes * 60);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showPaletteMobile, setShowPaletteMobile] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const submittingRef = useRef(false);

  useEffect(() => {
    const initExam = async () => {
      setLoading(true);
      const { data: qData } = await supabase
        .from('questions')
        .select('*')
        .eq('test_id', test.id)
        .order('question_number', { ascending: true });

      const loadedQuestions = (qData || []) as QuestionItem[];
      setQuestions(loadedQuestions);
      if (loadedQuestions.length > 0) {
        setVisitedIds([loadedQuestions[0].id]);
      }

      const { data: existing } = await supabase
        .from('test_attempts')
        .select('*')
        .eq('user_id', userProfile.id)
        .eq('test_id', test.id)
        .eq('status', 'in_progress')
        .order('started_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existing) {
        const att = existing as TestAttempt;
        setAttempt(att);
        setAnswers(att.answers || {});
        setReviewFlags(att.review_flags || []);
        if (att.remaining_seconds > 0) {
          setSecondsLeft(att.remaining_seconds);
        }
      } else {
        const { data: created } = await supabase
          .from('test_attempts')
          .insert({
            user_id: userProfile.id,
            test_id: test.id,
            category_used: userProfile.category || 'UR',
            status: 'in_progress',
            answers: {},
            review_flags: [],
            remaining_seconds: test.duration_minutes * 60,
          })
          .select()
          .single();

        if (created) setAttempt(created as TestAttempt);
      }
      setLoading(false);
    };

    initExam();
  }, [test, userProfile]);

  const handleFinalSubmit = async () => {
    if (!attempt || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);

    const totalAllowed = test.duration_minutes * 60;
    const timeTaken = Math.max(1, totalAllowed - secondsLeft);

    const { data, error } = await supabase.rpc('submit_test_attempt', {
      p_attempt_id: attempt.id,
      p_answers: answersRef.current,
      p_time_taken: timeTaken,
    });

    setSubmitting(false);
    if (!error && data) {
      onSubmitted(data as TestAttempt);
    } else {
      submittingRef.current = false;
      alert('टेस्ट सबमिट करने में त्रुटि आई। कृपया इंटरनेट जांच कर पुनः प्रयास करें।');
    }
  };

  useEffect(() => {
    if (loading || !attempt) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinalSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, attempt]);

  const subjects = useMemo(() => {
    const unique: string[] = [];
    questions.forEach((q) => {
      if (q.subject && !unique.includes(q.subject)) unique.push(q.subject);
    });
    return unique;
  }, [questions]);

  const currentQuestion = questions[currentIndex];

  const goToQuestion = (idx: number) => {
    if (idx < 0 || idx >= questions.length) return;
    setCurrentIndex(idx);
    const qId = questions[idx].id;
    setVisitedIds((prev) => (prev.includes(qId) ? prev : [...prev, qId]));
    setShowPaletteMobile(false);
  };

  const selectOption = (optIndex: number) => {
    if (!currentQuestion) return;
    const updated = { ...answers, [currentQuestion.id]: optIndex };
    setAnswers(updated);
    if (attempt) {
      supabase
        .from('test_attempts')
        .update({
          answers: updated,
          review_flags: reviewFlags,
          remaining_seconds: secondsLeft,
        })
        .eq('id', attempt.id)
        .then(() => {});
    }
  };

  const clearResponse = () => {
    if (!currentQuestion) return;
    const updated = { ...answers };
    delete updated[currentQuestion.id];
    setAnswers(updated);
  };

  const toggleMarkReviewAndNext = () => {
    if (!currentQuestion) return;
    setReviewFlags((prev) =>
      prev.includes(currentQuestion.id)
        ? prev.filter((id) => id !== currentQuestion.id)
        : [...prev, currentQuestion.id]
    );
    if (currentIndex < questions.length - 1) {
      goToQuestion(currentIndex + 1);
    }
  };

  const formatTime = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm font-bold">
        CBT परीक्षा स्क्रीन लोड हो रही है...
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
        <p className="font-bold text-base">इस टेस्ट में अभी कोई प्रश्न नहीं जोड़ा गया है।</p>
        <button
          onClick={onExit}
          className="px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-bold"
        >
          वापस जाएं
        </button>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const markedCount = reviewFlags.length;
  const notVisitedCount = questions.length - visitedIds.length;
  const notAnsweredCount = Math.max(0, visitedIds.length - answeredCount);

  return (
    <div className="fixed inset-0 z-50 bg-slate-100 dark:bg-slate-950 flex flex-col">
      <div className="bg-blue-950 text-white px-4 py-2.5 flex items-center justify-between gap-2 shadow">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-extrabold truncate">{test.title}</h2>
          <p className="text-[11px] text-blue-200 truncate">
            अभ्यर्थी: {userProfile.full_name} ({userProfile.category})
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className={`px-3 py-1.5 rounded-lg font-mono font-extrabold text-sm flex items-center gap-1.5 ${
              secondsLeft <= 120 ? 'bg-red-600 animate-pulse' : 'bg-blue-800'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatTime(secondsLeft)}</span>
          </div>

          <button
            onClick={() => setShowPaletteMobile(true)}
            className="lg:hidden p-2 rounded-lg bg-white/15 hover:bg-white/25"
            title="Question Palette"
          >
            <Grid className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowSubmitModal(true)}
            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-1"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Submit</span>
          </button>
        </div>
      </div>

      {subjects.length > 1 && (
        <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 py-1.5 flex gap-1.5 overflow-x-auto">
          {subjects.map((subj) => {
            const isActive = currentQuestion?.subject === subj;
            return (
              <button
                key={subj}
                onClick={() => {
                  const firstIdx = questions.findIndex((q) => q.subject === subj);
                  if (firstIdx >= 0) goToQuestion(firstIdx);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                  isActive
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {subj}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <span className="font-extrabold text-sm sm:text-base text-blue-700 dark:text-blue-400">
                प्रश्न {currentIndex + 1} / {questions.length}
              </span>
              <div className="flex items-center gap-2 text-xs font-bold">
                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                  {currentQuestion.subject}
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  +{currentQuestion.marks} अंक
                </span>
                <span className="px-2 py-0.5 rounded bg-red-100 text-red-700">
                  -{currentQuestion.negative_marks}
                </span>
              </div>
            </div>

            <div className="text-base sm:text-lg font-semibold leading-relaxed whitespace-pre-line">
              {currentQuestion.question_text}
            </div>

            {currentQuestion.question_image_url && (
              <img
                src={currentQuestion.question_image_url}
                alt="Question diagram"
                className="max-h-64 rounded-xl border border-slate-200 dark:border-slate-700"
              />
            )}

            <div className="space-y-2.5 pt-1">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = answers[currentQuestion.id] === idx;
                const labels = ['A', 'B', 'C', 'D', 'E'];
                return (
                  <button
                    key={idx}
                    onClick={() => selectOption(idx)}
                    className={`w-full text-left p-3.5 rounded-xl border-2 transition flex items-start gap-3 ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50'
                        : 'border-slate-200 dark:border-slate-800 hover:border-blue-300'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-blue-700 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {labels[idx] || idx + 1}
                    </span>
                    <span className="text-sm sm:text-base pt-0.5">{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <aside className="hidden lg:flex w-80 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex-col p-4">
          <h3 className="font-extrabold text-sm mb-3">Question Palette</h3>
          <div className="grid grid-cols-2 gap-2 text-[11px] font-bold mb-4 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl">
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-emerald-600 inline-block" />
              <span>उत्तरित ({answeredCount})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-red-500 inline-block" />
              <span>अनुत्तरित ({notAnsweredCount})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-purple-600 inline-block" />
              <span>समीक्षा ({markedCount})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-slate-300 dark:bg-slate-700 inline-block" />
              <span>नहीं देखा ({notVisitedCount})</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto grid grid-cols-5 gap-2 content-start">
            {questions.map((q, idx) => {
              const isAns = answers[q.id] !== undefined;
              const isRev = reviewFlags.includes(q.id);
              const isVis = visitedIds.includes(q.id);
              let btnClass = 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300';
              if (isRev) btnClass = 'bg-purple-600 text-white';
              else if (isAns) btnClass = 'bg-emerald-600 text-white';
              else if (isVis) btnClass = 'bg-red-500 text-white';

              return (
                <button
                  key={q.id}
                  onClick={() => goToQuestion(idx)}
                  className={`h-9 rounded-lg text-xs font-extrabold ${btnClass} ${
                    idx === currentIndex ? 'ring-2 ring-blue-500 ring-offset-1' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={clearResponse}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>

          <button
            onClick={toggleMarkReviewAndNext}
            className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Mark & Next</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            disabled={currentIndex === 0}
            onClick={() => goToQuestion(currentIndex - 1)}
            className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold flex items-center gap-1 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Prev</span>
          </button>

          {currentIndex < questions.length - 1 ? (
            <button
              onClick={() => goToQuestion(currentIndex + 1)}
              className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-extrabold flex items-center gap-1"
            >
              <span>Save & Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => setShowSubmitModal(true)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold"
            >
              Finish & Submit
            </button>
          )}
        </div>
      </div>

      {showPaletteMobile && (
        <div className="fixed inset-0 z-50 bg-black/60 flex justify-end lg:hidden">
          <div className="w-72 bg-white dark:bg-slate-900 h-full p-4 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-extrabold text-sm">सभी प्रश्न ({questions.length})</h3>
              <button onClick={() => setShowPaletteMobile(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto grid grid-cols-5 gap-2 content-start">
              {questions.map((q, idx) => {
                const isAns = answers[q.id] !== undefined;
                const isRev = reviewFlags.includes(q.id);
                const isVis = visitedIds.includes(q.id);
                let btnClass = 'bg-slate-200 dark:bg-slate-800';
                if (isRev) btnClass = 'bg-purple-600 text-white';
                else if (isAns) btnClass = 'bg-emerald-600 text-white';
                else if (isVis) btnClass = 'bg-red-500 text-white';

                return (
                  <button
                    key={q.id}
                    onClick={() => goToQuestion(idx)}
                    className={`h-9 rounded-lg text-xs font-extrabold ${btnClass}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="max-w-sm w-full rounded-2xl bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 text-amber-600 font-extrabold text-base">
              <AlertTriangle className="w-5 h-5" />
              <span>क्या आप टेस्ट सबमिट करना चाहते हैं?</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-slate-800 p-3 rounded-xl font-bold">
              <div>कुल प्रश्न: {questions.length}</div>
              <div className="text-emerald-600">उत्तरित: {answeredCount}</div>
              <div className="text-red-500">अनुत्तरित: {questions.length - answeredCount}</div>
              <div className="text-purple-600">समीक्षा हेतु: {markedCount}</div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => setShowSubmitModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
              >
                वापस टेस्ट में जाएं
              </button>
              <button
                disabled={submitting}
                onClick={handleFinalSubmit}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold"
              >
                {submitting ? 'गणना हो रही है...' : 'हाँ, सबमिट करें'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
