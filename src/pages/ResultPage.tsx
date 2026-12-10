import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, MinusCircle, Clock, Trophy, RotateCcw, Hourglass } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { Attempt, Question, fmtDuration } from '../lib/types';
import { Spinner, Empty } from '../components/ui';

export default function ResultPage({ attemptId }: { attemptId: string }) {
  const { settings } = useStore();
  const [a, setA] = useState<Attempt | null | undefined>();
  const [qs, setQs] = useState<Question[]>([]);
  const [keys, setKeys] = useState<Record<string, { correct_index: number; explanation: string }>>({});
  const [board, setBoard] = useState<any[]>([]);
  const [filter, setFilter] = useState<'all' | 'right' | 'wrong' | 'skip'>('all');

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('exam_attempts').select('*, exam_tests(*)').eq('id', attemptId).maybeSingle();
      setA((data as Attempt) || null);
      if (!data) return;
      const [{ data: q }, { data: k }, { data: b }] = await Promise.all([
        supabase.from('exam_questions').select('*').eq('test_id', data.test_id).order('q_order'),
        supabase.rpc('get_solutions', { p_attempt_id: attemptId }),
        settings.features.leaderboard ? supabase.rpc('test_leaderboard', { p_test_id: data.test_id }) : Promise.resolve({ data: [] }),
      ]);
      setQs((q as Question[]) || []);
      setKeys(Object.fromEntries(((k as any[]) || []).map((r) => [r.question_id, r])));
      setBoard((b as any[]) || []);
    })();
  }, [attemptId]);

  if (a === undefined) return <Spinner />;
  if (!a) return <Empty title="परिणाम नहीं मिला" />;

  const t = a.exam_tests!;
  const subjTotal = Object.values(a.subjective_marks || {}).reduce((s, v) => s + Number(v), 0);
  const score = Number(a.score) + subjTotal;
  const pct = a.max_score ? Math.max(0, Math.round((score / Number(a.max_score)) * 100)) : 0;
  const attemptedMcq = a.correct + a.wrong;
  const accuracy = attemptedMcq ? Math.round((a.correct / attemptedMcq) * 100) : 0;
  const rank = board.findIndex((r) => Number(r.score) <= Number(a.score)) + 1;

  const verdict = (q: Question) => {
    const ans = a.answers[q.id];
    if (q.q_kind === 'subjective') return 'subj';
    if (ans === undefined || ans === '') return 'skip';
    return keys[q.id]?.correct_index === ans ? 'right' : 'wrong';
  };
  const shown = qs.filter((q) => filter === 'all' || verdict(q) === filter);

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-ink-900 text-white p-6 sm:p-8">
        <div className="absolute inset-0 hero-grid" />
        <div className="relative grid sm:grid-cols-[auto_1fr] gap-6 items-center">
          <div className="relative w-36 h-36 mx-auto">
            <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="3" />
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#f5821f" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${pct} 100`} />
            </svg>
            <div className="absolute inset-0 grid place-items-center text-center">
              <div><p className="font-display text-3xl font-extrabold leading-none">{score.toFixed(2).replace(/\.00$/, '')}</p><p className="text-xs text-white/60 mt-1">/ {a.max_score} अंक</p></div>
            </div>
          </div>
          <div>
            <p className="text-white/60 text-sm">परिणाम</p>
            <h1 className="text-2xl sm:text-3xl font-bold leading-snug">{t.title}</h1>
            {a.status === 'pending_review' && (
              <p className="mt-2 inline-flex items-center gap-1.5 chip bg-amber-400/20 text-amber-200 !text-sm !py-1"><Hourglass className="w-4 h-4" /> लिखित उत्तरों की जाँच बाकी है — अंक जल्द जुड़ेंगे</p>
            )}
            {a.admin_feedback && <p className="mt-2 text-sm text-white/80">शिक्षक की टिप्पणी: {a.admin_feedback}</p>}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                [CheckCircle2, a.correct, 'सही', 'text-emerald-400'],
                [XCircle, a.wrong, 'गलत', 'text-rose-400'],
                [MinusCircle, a.skipped, 'छोड़े', 'text-slate-300'],
                [Clock, fmtDuration(a.time_taken_sec), 'समय', 'text-sky-300'],
              ].map(([Icon, v, l, c]: any) => (
                <div key={l} className="rounded-xl bg-white/[.06] border border-white/10 px-3 py-2.5">
                  <p className="flex items-center gap-1.5 text-xs text-white/60"><Icon className={`w-3.5 h-3.5 ${c}`} />{l}</p>
                  <p className="font-display text-lg font-bold mt-0.5">{v}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/70">
              <span>सटीकता: <b className="text-white">{accuracy}%</b></span>
              {rank > 0 && <span>रैंक: <b className="text-white">{rank}</b> / {board.length}</span>}
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        <a href={`#/test/${t.id}`} className="btn-outline"><RotateCcw className="w-4 h-4" /> फिर से दें</a>
        <a href="#/my-results" className="btn-ghost">मेरे सभी परिणाम</a>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
        <section>
          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
            <h2 className="text-xl font-bold">समाधान</h2>
            <div className="flex gap-1.5">
              {([['all', 'सभी'], ['right', 'सही'], ['wrong', 'गलत'], ['skip', 'छोड़े']] as const).map(([k, l]) => (
                <button key={k} onClick={() => setFilter(k)} className={`px-3 py-1 rounded-full text-[13px] font-semibold ${filter === k ? 'bg-ink-900 text-white dark:bg-white dark:text-ink-900' : 'bg-white dark:bg-ink-900 border border-slate-200 dark:border-white/10'}`}>{l}</button>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            {shown.map((q) => {
              const i = qs.indexOf(q); const v = verdict(q); const my = a.answers[q.id]; const key = keys[q.id];
              return (
                <div key={q.id} className="card p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <span className={`w-7 h-7 shrink-0 rounded-lg grid place-items-center text-xs font-bold text-white ${v === 'right' ? 'bg-emerald-600' : v === 'wrong' ? 'bg-rose-600' : v === 'subj' ? 'bg-amber-500' : 'bg-slate-400'}`}>{i + 1}</span>
                    <p className="font-medium whitespace-pre-line leading-relaxed">{q.question_text}</p>
                  </div>
                  {q.q_kind === 'subjective' ? (
                    <div className="mt-3 pl-10 text-sm">
                      <p className="text-xs font-bold text-slate-500 mb-1">आपका उत्तर</p>
                      <p className="whitespace-pre-line rounded-lg bg-slate-50 dark:bg-white/5 p-3">{(my as string) || '— उत्तर नहीं लिखा —'}</p>
                      {a.subjective_marks?.[q.id] !== undefined && <p className="mt-2 font-semibold text-emerald-600">प्राप्त अंक: {a.subjective_marks[q.id]}</p>}
                    </div>
                  ) : (
                    <div className="mt-3 pl-10 space-y-1.5">
                      {q.options.map((o, oi) => {
                        const isKey = key?.correct_index === oi, isMine = my === oi;
                        return (
                          <div key={oi} className={`rounded-lg px-3 py-2 text-[14.5px] border ${isKey ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10' : isMine ? 'border-rose-400 bg-rose-50 dark:bg-rose-500/10' : 'border-transparent'}`}>
                            <b className="mr-2">{'ABCDEF'[oi]}.</b>{o}
                            {isKey && <span className="ml-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">✓ सही</span>}
                            {isMine && !isKey && <span className="ml-2 text-xs font-bold text-rose-600">आपका उत्तर</span>}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {key?.explanation && (
                    <div className="mt-3 ml-10 rounded-lg bg-brand-50 dark:bg-brand-500/10 px-3 py-2.5 text-sm"><b>व्याख्या: </b><span className="whitespace-pre-line">{key.explanation}</span></div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {settings.features.leaderboard && board.length > 0 && (
          <aside className="card p-4 lg:sticky lg:top-20">
            <h3 className="font-display font-bold text-lg flex items-center gap-2 mb-3"><Trophy className="w-5 h-5 text-saffron-500" /> टॉप रैंकर्स</h3>
            <ol className="space-y-1.5">
              {board.slice(0, 10).map((r, i) => (
                <li key={i} className="flex items-center gap-3 text-sm rounded-lg px-2 py-1.5 odd:bg-slate-50 dark:odd:bg-white/[.03]">
                  <span className={`w-6 h-6 rounded-full grid place-items-center text-xs font-bold ${i < 3 ? 'bg-saffron-500 text-white' : 'bg-slate-200 dark:bg-white/10'}`}>{i + 1}</span>
                  <span className="flex-1 truncate">{r.full_name}</span>
                  <b>{Number(r.score)}</b>
                </li>
              ))}
            </ol>
          </aside>
        )}
      </div>
    </div>
  );
}
