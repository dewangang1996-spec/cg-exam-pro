import { useEffect, useMemo, useState } from 'react';
import { ClipboardList, Search } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { Test, TEST_TYPES } from '../lib/types';
import TestCard from '../components/TestCard';
import { Empty, Spinner } from '../components/ui';
import { TEST_SELECT } from './Home';

export default function ExamsPage({ slug }: { slug?: string }) {
  const { categories, session } = useStore();
  const cat = categories.find((c) => c.slug === slug);
  const [tests, setTests] = useState<Test[] | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [type, setType] = useState('all');
  const [q, setQ] = useState('');

  useEffect(() => {
    setTests(null); setType('all');
    let query = supabase.from('exam_tests').select(TEST_SELECT).eq('is_published', true).order('created_at', { ascending: false });
    if (cat) query = query.eq('category_id', cat.id);
    query.then(({ data }) => setTests((data as Test[]) || []));
  }, [cat?.id]);

  useEffect(() => {
    if (!session) return;
    supabase.from('exam_attempts').select('test_id').eq('user_id', session.user.id)
      .then(({ data }) => setDone(new Set((data || []).map((r: any) => r.test_id))));
  }, [session]);

  const types = useMemo(() => TEST_TYPES.filter((t) => tests?.some((x) => x.test_type === t.value)), [tests]);
  const list = (tests || []).filter((t) => (type === 'all' || t.test_type === type) && t.title.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <div className="mb-6">
        {cat ? (
          <div className="flex items-center gap-4">
            <span className="w-14 h-14 rounded-2xl bg-white dark:bg-ink-900 border border-slate-200 dark:border-white/10 grid place-items-center text-3xl shadow-card">{cat.emoji}</span>
            <div>
              <h1 className="text-[28px] font-bold leading-tight">{cat.name}</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">{cat.description}</p>
            </div>
          </div>
        ) : (
          <h1 className="text-[28px] font-bold">सभी टेस्ट</h1>
        )}
      </div>

      {/* परीक्षा चुनें */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
        <a href="#/exams" className={`btn !py-2 shrink-0 ${!cat ? 'bg-ink-900 text-white dark:bg-white dark:text-ink-900' : 'btn-outline'}`}>सभी परीक्षाएँ</a>
        {categories.filter((c) => c.is_active).map((c) => (
          <a key={c.id} href={`#/exam/${c.slug}`} className={`btn !py-2 shrink-0 ${c.id === cat?.id ? 'bg-ink-900 text-white dark:bg-white dark:text-ink-900' : 'btn-outline'}`}>
            {c.emoji} {c.name}
          </a>
        ))}
      </div>

      <div className="mt-4 flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
          {[{ value: 'all', label: 'सभी' }, ...types].map((t) => (
            <button key={t.value} onClick={() => setType(t.value)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition ${type === t.value ? 'bg-brand-600 text-white' : 'bg-white dark:bg-ink-900 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'}`}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative sm:ml-auto sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input !pl-9 !py-2" placeholder="टेस्ट खोजें…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      <div className="mt-5">
        {!tests ? <Spinner /> : list.length === 0 ? (
          <Empty icon={<ClipboardList />} title="अभी कोई टेस्ट नहीं" text="इस श्रेणी में नए टेस्ट जल्द जोड़े जाएँगे।" />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {list.map((t) => <TestCard key={t.id} test={t} attempted={done.has(t.id)} />)}
          </div>
        )}
      </div>
    </div>
  );
}
