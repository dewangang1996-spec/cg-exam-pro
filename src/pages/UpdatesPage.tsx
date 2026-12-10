import { useEffect, useState } from 'react';
import { ExternalLink, Newspaper } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { Post, POST_KINDS, fmtDate } from '../lib/types';
import { Empty, PageTitle, Spinner } from '../components/ui';
import AdSlot from '../components/AdSlot';

export default function UpdatesPage({ kind }: { kind?: string }) {
  const { settings, categories } = useStore();
  const enabled = (Object.keys(POST_KINDS) as Post['kind'][]).filter((k) => settings.features[k === 'job' ? 'jobs' : k]);
  const active = enabled.includes(kind as any) ? kind : 'all';
  const [rows, setRows] = useState<Post[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    setRows(null);
    let q = supabase.from('site_posts').select('*').eq('is_published', true).in('kind', enabled).order('created_at', { ascending: false }).limit(100);
    if (active !== 'all') q = q.eq('kind', active);
    q.then(({ data }) => setRows((data as Post[]) || []));
  }, [active]);

  return (
    <div>
      <PageTitle title="अपडेट्स" sub="नई भर्ती, करेंट अफेयर्स व स्टडी नोट्स" />
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 mb-5">
        {[['all', 'सभी'], ...enabled.map((k) => [k, POST_KINDS[k].label])].map(([k, l]) => (
          <a key={k} href={k === 'all' ? '#/updates' : `#/updates/${k}`} className={`btn !py-2 shrink-0 ${active === k ? 'bg-ink-900 text-white dark:bg-white dark:text-ink-900' : 'btn-outline'}`}>{l}</a>
        ))}
      </div>
      <AdSlot />
      <div className="mt-4">
        {!rows ? <Spinner /> : rows.length === 0 ? <Empty icon={<Newspaper />} title="अभी कोई अपडेट नहीं" /> : (
          <div className="space-y-3">
            {rows.map((p) => {
              const cat = categories.find((c) => c.id === p.category_id);
              const isOpen = open === p.id;
              return (
                <article key={p.id} className="card p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="chip bg-brand-50 text-brand-700 dark:bg-white/10 dark:text-brand-100">{POST_KINDS[p.kind].short}</span>
                    {cat && <span>{cat.name}</span>}<span>• {fmtDate(p.created_at)}</span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold leading-snug">{p.title}</h3>
                  {p.body && (
                    <p className={`mt-1.5 text-[14.5px] text-slate-600 dark:text-slate-300 whitespace-pre-line ${isOpen ? '' : 'line-clamp-3'}`}>{p.body}</p>
                  )}
                  <div className="mt-3 flex gap-3 text-sm font-semibold">
                    {p.body && p.body.length > 180 && <button onClick={() => setOpen(isOpen ? null : p.id)} className="text-brand-600 dark:text-brand-100">{isOpen ? 'कम दिखाएँ' : 'पूरा पढ़ें'}</button>}
                    {p.link && <a href={p.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-100">{p.kind === 'job' ? 'आवेदन / अधिसूचना' : 'खोलें'} <ExternalLink className="w-3.5 h-3.5" /></a>}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
