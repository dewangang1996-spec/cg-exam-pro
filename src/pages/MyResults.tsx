import { useEffect, useState } from 'react';
import { BarChart3, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { Attempt, fmtDate } from '../lib/types';
import { Empty, PageTitle, Spinner } from '../components/ui';

export default function MyResults() {
  const { session } = useStore();
  const [rows, setRows] = useState<Attempt[] | null>(null);
  useEffect(() => {
    supabase.from('exam_attempts').select('*, exam_tests(title, test_type)').eq('user_id', session!.user.id)
      .order('created_at', { ascending: false }).then(({ data }) => setRows((data as Attempt[]) || []));
  }, []);

  if (!rows) return <Spinner />;
  const avg = rows.length ? Math.round(rows.reduce((s, r) => s + (r.max_score ? (Number(r.score) / Number(r.max_score)) * 100 : 0), 0) / rows.length) : 0;

  return (
    <div>
      <PageTitle title="मेरे परिणाम" sub={rows.length ? `${rows.length} टेस्ट दिए • औसत ${avg}%` : undefined} />
      {rows.length === 0 ? (
        <Empty icon={<BarChart3 />} title="अभी कोई टेस्ट नहीं दिया" text="पहला टेस्ट देकर अपनी तैयारी जाँचें।" action={<a href="#/exams" className="btn-primary">टेस्ट देखें</a>} />
      ) : (
        <div className="card divide-y divide-slate-100 dark:divide-white/5">
          {rows.map((r) => {
            const pct = r.max_score ? Math.max(0, Math.round((Number(r.score) / Number(r.max_score)) * 100)) : 0;
            return (
              <a key={r.id} href={`#/result/${r.id}`} className="flex items-center gap-4 px-4 sm:px-5 py-4 hover:bg-slate-50 dark:hover:bg-white/[.03]">
                <span className={`w-12 h-12 rounded-xl grid place-items-center font-display font-bold shrink-0 ${pct >= 60 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : pct >= 35 ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'}`}>{pct}%</span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold truncate">{r.exam_tests?.title}</span>
                  <span className="block text-xs text-slate-500">{fmtDate(r.created_at)} • {Number(r.score)} / {r.max_score} अंक{r.status === 'pending_review' && ' • जाँच बाकी'}</span>
                </span>
                <ChevronRight className="w-5 h-5 text-slate-400" />
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
