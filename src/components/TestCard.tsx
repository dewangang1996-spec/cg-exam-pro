import { Clock, FileQuestion, Lock, Radio, Play, CalendarClock } from 'lucide-react';
import { Test, typeInfo, liveState, fmtDateTime } from '../lib/types';
import { go } from '../lib/router';
import { useStore } from '../lib/store';

export default function TestCard({ test, attempted }: { test: Test; attempted?: boolean }) {
  const { hasPass, categories } = useStore();
  const info = typeInfo(test.test_type);
  const qCount = test.exam_questions?.[0]?.count ?? 0;
  const live = liveState(test);
  const locked = !test.is_free && !hasPass;
  const cat = categories.find((c) => c.id === test.category_id);

  return (
    <div className="card p-4 sm:p-5 flex flex-col hover:shadow-lift hover:-translate-y-0.5 transition duration-200">
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className={`chip ${info.tone}`}>{info.label}</span>
        {test.is_free ? (
          <span className="chip bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200">फ्री</span>
        ) : (
          <span className="chip bg-saffron-50 text-saffron-600 dark:bg-saffron-500/15 dark:text-saffron-400">PRO</span>
        )}
        {live === 'live' && (
          <span className="chip bg-rose-600 text-white"><Radio className="w-3 h-3 animate-pulse" /> अभी लाइव</span>
        )}
        {attempted && <span className="chip bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300">✓ दिया गया</span>}
      </div>

      <h3 className="mt-3 font-display text-[17px] font-semibold leading-snug line-clamp-2">{test.title}</h3>
      {cat && <p className="text-xs text-slate-500 mt-0.5">{cat.name}</p>}

      <div className="mt-3 flex items-center gap-4 text-[13px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1"><FileQuestion className="w-4 h-4" /> {qCount} प्रश्न</span>
        <span className="inline-flex items-center gap-1"><Clock className="w-4 h-4" /> {test.duration_minutes} मिनट</span>
      </div>
      {live === 'upcoming' && (
        <p className="mt-2 text-[13px] text-rose-600 inline-flex items-center gap-1"><CalendarClock className="w-4 h-4" /> शुरू: {fmtDateTime(test.live_start)}</p>
      )}

      <div className="mt-auto pt-4">
        <button
          onClick={() => go(`/test/${test.id}`)}
          disabled={live === 'upcoming'}
          className={`w-full ${locked ? 'btn-outline' : 'btn-primary'}`}
        >
          {locked ? <><Lock className="w-4 h-4" /> पास से अनलॉक करें</> : live === 'upcoming' ? 'जल्द शुरू होगा' : <><Play className="w-4 h-4" /> {attempted ? 'फिर से दें' : 'टेस्ट शुरू करें'}</>}
        </button>
      </div>
    </div>
  );
}
