import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Clock, Flag, Grid3x3, Lock, LogIn, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { go } from '../lib/router';
import { Question, Test, liveState, typeInfo, fmtDateTime } from '../lib/types';
import { Logo, Spinner } from '../components/ui';

type Ans = Record<string, number | string>;
const saveKey = (id: string) => `cgx_progress_${id}`;

export default function TestPage({ testId }: { testId: string }) {
  const { session, hasPass, settings } = useStore();
  const [test, setTest] = useState<Test | null>(null);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [started, setStarted] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    supabase.from('exam_tests').select('*').eq('id', testId).maybeSingle().then(({ data }) => {
      if (!data) setErr('यह टेस्ट उपलब्ध नहीं है।');
      setTest(data as Test);
    });
  }, [testId]);

  const locked = test && !test.is_free && !hasPass;
  const live = test ? liveState(test) : null;

  useEffect(() => {
    if (!test || !session || locked || live === 'upcoming') return;
    supabase.from('exam_questions').select('*').eq('test_id', testId).order('q_order').then(({ data }) => setQuestions((data as Question[]) || []));
  }, [test, session, locked, live]);

  const Shell = ({ children }: { children: React.ReactNode }) => (
    <div className="min-h-screen grid place-items-center p-4">
      <div className="card w-full max-w-xl p-6 sm:p-8">
        <a href="#/exams" className="inline-flex items-center gap-1 text-sm text-slate-500 mb-5"><ArrowLeft className="w-4 h-4" /> वापस</a>
        {children}
      </div>
    </div>
  );

  if (err) return <Shell><p className="font-semibold">{err}</p></Shell>;
  if (!test) return <Spinner />;

  if (!session) return (
    <Shell>
      <h1 className="text-2xl font-bold">{test.title}</h1>
      <p className="mt-2 text-slate-500">टेस्ट देने के लिए पहले लॉगिन करें — रजिस्ट्रेशन बिल्कुल फ्री है।</p>
      <a href="#/login" className="btn-primary mt-6 w-full !py-3"><LogIn className="w-4 h-4" /> लॉगिन / रजिस्टर करें</a>
    </Shell>
  );

  if (locked) return (
    <Shell>
      <span className="w-12 h-12 rounded-2xl bg-saffron-50 dark:bg-saffron-500/15 grid place-items-center"><Lock className="w-6 h-6 text-saffron-600" /></span>
      <h1 className="mt-4 text-2xl font-bold">{test.title}</h1>
      <p className="mt-2 text-slate-500">यह PRO टेस्ट है। पास लेते ही यह और सभी पेड टेस्ट तुरंत खुल जाएँगे।</p>
      {settings.features.payments && <a href="#/pass" className="btn-accent mt-6 w-full !py-3">PRO पास देखें</a>}
    </Shell>
  );

  if (live === 'upcoming') return (
    <Shell>
      <h1 className="text-2xl font-bold">{test.title}</h1>
      <p className="mt-2 text-slate-500">यह लाइव टेस्ट {fmtDateTime(test.live_start)} पर शुरू होगा।</p>
    </Shell>
  );

  if (!questions) return <Spinner />;
  if (questions.length === 0) return <Shell><p className="font-semibold">इस टेस्ट में अभी प्रश्न नहीं जोड़े गए हैं।</p></Shell>;

  if (!started) {
    const max = questions.reduce((s, q) => s + Number(q.marks ?? test.marks_per_question), 0);
    return (
      <Shell>
        <span className={`chip ${typeInfo(test.test_type).tone}`}>{typeInfo(test.test_type).label}</span>
        <h1 className="mt-3 text-2xl font-bold leading-snug">{test.title}</h1>
        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          {[[questions.length, 'प्रश्न'], [max, 'कुल अंक'], [test.duration_minutes, 'मिनट']].map(([v, l]) => (
            <div key={l as string} className="rounded-xl bg-slate-50 dark:bg-white/5 py-3">
              <p className="font-display text-2xl font-bold">{v}</p><p className="text-xs text-slate-500">{l}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 text-sm text-slate-600 dark:text-slate-300 space-y-1.5">
          <p className="font-semibold text-ink-900 dark:text-white">निर्देश</p>
          {test.instructions ? <p className="whitespace-pre-line">{test.instructions}</p> : (
            <ul className="list-disc pl-5 space-y-1">
              <li>प्रत्येक सही उत्तर पर {test.marks_per_question} अंक मिलेंगे।</li>
              {Number(test.negative_marks) > 0 && <li>प्रत्येक गलत उत्तर पर {test.negative_marks} अंक कटेंगे।</li>}
              <li>समय समाप्त होते ही टेस्ट अपने-आप सबमिट हो जाएगा।</li>
              <li>"रिव्यू के लिए चिह्नित" करके प्रश्न बाद में देख सकते हैं।</li>
            </ul>
          )}
        </div>
        <button onClick={() => setStarted(true)} className="btn-primary mt-7 w-full !py-3 !text-base">मैं तैयार हूँ — टेस्ट शुरू करें</button>
      </Shell>
    );
  }

  return <Player test={test} questions={questions} />;
}

function Player({ test, questions }: { test: Test; questions: Question[] }) {
  const { toast } = useStore();
  const saved = useMemo(() => { try { return JSON.parse(localStorage.getItem(saveKey(test.id)) || 'null'); } catch { return null; } }, [test.id]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Ans>(saved?.answers || {});
  const [flags, setFlags] = useState<string[]>(saved?.flags || []);
  const [visited, setVisited] = useState<string[]>([questions[0].id]);
  const [left, setLeft] = useState<number>(saved?.left > 0 ? saved.left : test.duration_minutes * 60);
  const [palette, setPalette] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const stateRef = useRef({ answers, left });
  stateRef.current = { answers, left };
  const submitted = useRef(false);

  const q = questions[idx];
  const sections = useMemo(() => [...new Set(questions.map((x) => x.section).filter(Boolean))], [questions]);

  useEffect(() => {
    try { localStorage.setItem(saveKey(test.id), JSON.stringify({ answers, flags, left })); } catch {}
  }, [answers, flags, left]);

  const submit = useCallback(async () => {
    if (submitted.current) return;
    submitted.current = true; setBusy(true);
    const taken = test.duration_minutes * 60 - stateRef.current.left;
    const { data, error } = await supabase.rpc('submit_attempt', { p_test_id: test.id, p_answers: stateRef.current.answers, p_time: taken });
    if (error) { submitted.current = false; setBusy(false); toast('सबमिट नहीं हुआ, इंटरनेट जाँचकर फिर प्रयास करें।', 'err'); return; }
    try { localStorage.removeItem(saveKey(test.id)); } catch {}
    go(`/result/${data}`);
  }, [test]);

  useEffect(() => {
    const t = setInterval(() => setLeft((s) => {
      if (s <= 1) { clearInterval(t); submit(); return 0; }
      return s - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [submit]);

  const jump = (i: number) => {
    if (i < 0 || i >= questions.length) return;
    setIdx(i); setPalette(false);
    setVisited((v) => (v.includes(questions[i].id) ? v : [...v, questions[i].id]));
  };
  const answered = (id: string) => answers[id] !== undefined && answers[id] !== '';
  const status = (id: string) =>
    flags.includes(id) ? (answered(id) ? 'flag-ans' : 'flag') : answered(id) ? 'ans' : visited.includes(id) ? 'skip' : 'new';
  const tone: Record<string, string> = {
    ans: 'bg-emerald-600 text-white border-emerald-600',
    skip: 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-500/15 dark:text-rose-200 dark:border-rose-500/40',
    flag: 'bg-violet-600 text-white border-violet-600',
    'flag-ans': 'bg-violet-600 text-white border-violet-600 ring-2 ring-emerald-400 ring-offset-1 dark:ring-offset-ink-900',
    new: 'bg-white text-slate-600 border-slate-300 dark:bg-transparent dark:text-slate-300 dark:border-white/20',
  };
  const counts = questions.reduce((c, x) => { const s = status(x.id); c[s] = (c[s] || 0) + 1; return c; }, {} as Record<string, number>);
  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0');
  const lowTime = left < 300;

  const Palette = (
    <div>
      <div className="grid grid-cols-2 gap-2 text-[11.5px] mb-4">
        {[['ans', 'उत्तर दिया'], ['skip', 'उत्तर नहीं दिया'], ['flag', 'रिव्यू हेतु'], ['new', 'नहीं देखा']].map(([k, l]) => (
          <span key={k} className="flex items-center gap-1.5"><span className={`w-6 h-6 rounded-md border grid place-items-center text-[11px] font-bold ${tone[k]}`}>{counts[k] || 0}</span>{l}</span>
        ))}
      </div>
      {(sections.length ? sections : ['']).map((sec) => (
        <div key={sec} className="mb-3">
          {sec && <p className="text-xs font-bold text-slate-500 mb-2">{sec}</p>}
          <div className="grid grid-cols-6 sm:grid-cols-5 gap-2">
            {questions.map((x, i) => (!sec || x.section === sec) && (
              <button key={x.id} onClick={() => jump(i)} className={`h-9 rounded-lg border text-[13px] font-bold ${tone[status(x.id)]} ${i === idx ? 'outline outline-2 outline-brand-500 outline-offset-1' : ''}`}>{i + 1}</button>
            ))}
          </div>
        </div>
      ))}
      <button onClick={() => setConfirm(true)} className="btn-primary w-full mt-3">टेस्ट सबमिट करें</button>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7fb] dark:bg-ink-950">
      <header className="sticky top-0 z-20 bg-ink-900 text-white">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-3">
          <Logo light />
          <p className="font-semibold text-sm truncate flex-1">{test.title}</p>
          <span className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono font-bold text-[15px] tabular-nums ${lowTime ? 'bg-rose-600 animate-pulse' : 'bg-white/10'}`}>
            <Clock className="w-4 h-4" /> {mm}:{ss}
          </span>
          <button onClick={() => setPalette(true)} className="lg:hidden p-2 rounded-lg bg-white/10"><Grid3x3 className="w-5 h-5" /></button>
        </div>
      </header>

      <div className="flex-1 w-full max-w-6xl mx-auto px-4 py-5 grid lg:grid-cols-[1fr_300px] gap-5">
        <div className="card flex flex-col min-h-[60vh]">
          <div className="px-5 py-3 border-b border-slate-100 dark:border-white/10 flex items-center gap-2 text-sm">
            <span className="font-display font-bold text-base">प्रश्न {idx + 1}<span className="text-slate-400 font-normal"> / {questions.length}</span></span>
            {q.section && <span className="chip bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">{q.section}</span>}
            <span className="ml-auto text-xs text-slate-500">+{q.marks ?? test.marks_per_question}{q.q_kind === 'mcq' && Number(test.negative_marks) > 0 && <span className="text-rose-500"> / −{test.negative_marks}</span>}</span>
          </div>
          <div className="p-5 flex-1">
            <p className="text-[17px] leading-relaxed whitespace-pre-line font-medium">{q.question_text}</p>
            {q.q_kind === 'subjective' ? (
              <div className="mt-5">
                <textarea className="input min-h-[220px] leading-relaxed" placeholder="अपना उत्तर यहाँ लिखें…"
                  value={(answers[q.id] as string) || ''} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />
                <p className="text-xs text-slate-500 mt-1.5">
                  {String(answers[q.id] || '').trim().split(/\s+/).filter(Boolean).length} शब्द{q.word_limit ? ` / सीमा ${q.word_limit}` : ''}
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-2.5">
                {q.options.map((o, i) => {
                  const sel = answers[q.id] === i;
                  return (
                    <button key={i} onClick={() => setAnswers({ ...answers, [q.id]: i })}
                      className={`w-full flex items-start gap-3 text-left rounded-xl border-2 px-4 py-3 transition ${sel ? 'border-brand-600 bg-brand-50 dark:bg-brand-500/15' : 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25'}`}>
                      <span className={`w-7 h-7 shrink-0 rounded-full grid place-items-center text-sm font-bold ${sel ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-white/10'}`}>{'ABCDEF'[i]}</span>
                      <span className="pt-0.5 text-[15.5px]">{o}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="px-4 sm:px-5 py-3 border-t border-slate-100 dark:border-white/10 flex flex-wrap gap-2">
            <button onClick={() => { setFlags((f) => (f.includes(q.id) ? f.filter((x) => x !== q.id) : [...f, q.id])); jump(idx + 1); }} className="btn-outline !px-3">
              <Flag className="w-4 h-4 text-violet-600" /> <span className="hidden sm:inline">रिव्यू हेतु चिह्नित करें</span><span className="sm:hidden">रिव्यू</span>
            </button>
            <button onClick={() => { const a = { ...answers }; delete a[q.id]; setAnswers(a); }} className="btn-ghost !px-3">मिटाएँ</button>
            <div className="ml-auto flex gap-2">
              <button onClick={() => jump(idx - 1)} disabled={idx === 0} className="btn-outline !px-3"><ChevronLeft className="w-4 h-4" /></button>
              {idx < questions.length - 1 ? (
                <button onClick={() => jump(idx + 1)} className="btn-primary">सेव करें व आगे <ChevronRight className="w-4 h-4" /></button>
              ) : (
                <button onClick={() => setConfirm(true)} className="btn-accent">सबमिट करें</button>
              )}
            </div>
          </div>
        </div>

        <aside className="hidden lg:block card p-4 self-start sticky top-20">{Palette}</aside>
      </div>

      {palette && (
        <div className="fixed inset-0 z-40 bg-ink-950/60 lg:hidden" onClick={() => setPalette(false)}>
          <div className="absolute right-0 top-0 bottom-0 w-[86%] max-w-sm bg-white dark:bg-ink-900 p-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4"><p className="font-display font-bold text-lg">प्रश्न सूची</p><button onClick={() => setPalette(false)}><X className="w-5 h-5" /></button></div>
            {Palette}
          </div>
        </div>
      )}

      {confirm && (
        <div className="fixed inset-0 z-50 bg-ink-950/60 grid place-items-center p-4">
          <div className="card w-full max-w-sm p-6">
            <h3 className="font-display text-xl font-bold">टेस्ट सबमिट करें?</h3>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 py-2"><p className="text-xl font-bold text-emerald-700 dark:text-emerald-300">{(counts.ans || 0) + (counts['flag-ans'] || 0)}</p>उत्तर दिए</div>
              <div className="rounded-xl bg-rose-50 dark:bg-rose-500/15 py-2"><p className="text-xl font-bold text-rose-700 dark:text-rose-300">{questions.length - (counts.ans || 0) - (counts['flag-ans'] || 0)}</p>बाकी</div>
              <div className="rounded-xl bg-violet-50 dark:bg-violet-500/15 py-2"><p className="text-xl font-bold text-violet-700 dark:text-violet-300">{(counts.flag || 0) + (counts['flag-ans'] || 0)}</p>रिव्यू</div>
            </div>
            <div className="mt-6 flex gap-2">
              <button onClick={() => setConfirm(false)} className="btn-outline flex-1">वापस जाएँ</button>
              <button onClick={submit} disabled={busy} className="btn-primary flex-1">{busy ? 'सबमिट हो रहा…' : 'हाँ, सबमिट करें'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
