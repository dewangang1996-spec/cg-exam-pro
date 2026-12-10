import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { Post, POST_KINDS, fmtDate } from '../lib/types';
import { Empty, Field, Modal, Spinner, Toggle } from '../components/ui';

export default function Posts() {
  const { categories, toast } = useStore();
  const [kind, setKind] = useState<Post['kind']>('job');
  const [rows, setRows] = useState<Post[] | null>(null);
  const [edit, setEdit] = useState<Partial<Post> | null>(null);

  const load = () => { setRows(null); supabase.from('site_posts').select('*').eq('kind', kind).order('created_at', { ascending: false }).then(({ data }) => setRows((data as Post[]) || [])); };
  useEffect(load, [kind]);

  const save = async () => {
    if (!edit?.title) return toast('शीर्षक डालें', 'err');
    const { id, created_at, ...row } = edit as any;
    const { error } = id ? await supabase.from('site_posts').update(row).eq('id', id) : await supabase.from('site_posts').insert(row);
    if (error) return toast(error.message, 'err');
    setEdit(null); load(); toast('सेव हो गया');
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        {(Object.keys(POST_KINDS) as Post['kind'][]).map((k) => (
          <button key={k} onClick={() => setKind(k)} className={`btn !py-2 ${kind === k ? 'bg-ink-900 text-white dark:bg-white dark:text-ink-900' : 'btn-outline'}`}>{POST_KINDS[k].label}</button>
        ))}
        <button onClick={() => setEdit({ kind, title: '', body: '', link: '', category_id: null, is_published: true })} className="btn-primary ml-auto"><Plus className="w-4 h-4" /> नया जोड़ें</button>
      </div>
      {!rows ? <Spinner /> : rows.length === 0 ? <Empty title="अभी कुछ नहीं जोड़ा" /> : (
        <div className="card divide-y divide-slate-100 dark:divide-white/5">
          {rows.map((p) => (
            <div key={p.id} className="px-4 py-3 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{p.title} {!p.is_published && <span className="chip bg-slate-100 text-slate-500 dark:bg-white/10">छिपा</span>}</p>
                <p className="text-xs text-slate-500">{fmtDate(p.created_at)}{p.category_id && ` • ${categories.find((c) => c.id === p.category_id)?.name || ''}`}</p>
              </div>
              <button onClick={() => setEdit(p)} className="btn-ghost !p-2"><Pencil className="w-4 h-4" /></button>
              <button onClick={async () => { if (confirm('हटाएँ?')) { await supabase.from('site_posts').delete().eq('id', p.id); load(); } }} className="btn-ghost !p-2 text-rose-600"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'बदलें' : `नया: ${POST_KINDS[kind].label}`} wide>
        {edit && (
          <div className="space-y-3">
            <Field label="शीर्षक"><input className="input" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
            <Field label={kind === 'job' ? 'विवरण (पद, योग्यता, अंतिम तिथि…)' : 'विवरण'}><textarea className="input min-h-[160px]" value={edit.body} onChange={(e) => setEdit({ ...edit, body: e.target.value })} /></Field>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label={kind === 'notes' ? 'PDF / Drive लिंक' : 'लिंक (अधिसूचना / आवेदन)'}><input className="input" value={edit.link} onChange={(e) => setEdit({ ...edit, link: e.target.value })} placeholder="https://" /></Field>
              <Field label="परीक्षा श्रेणी (वैकल्पिक)">
                <select className="input" value={edit.category_id || ''} onChange={(e) => setEdit({ ...edit, category_id: e.target.value || null })}>
                  <option value="">— कोई नहीं —</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
            </div>
            <Toggle checked={!!edit.is_published} onChange={(v) => setEdit({ ...edit, is_published: v })} label="वेबसाइट पर दिखाएँ" />
            <button onClick={save} className="btn-primary w-full">सेव करें</button>
          </div>
        )}
      </Modal>
    </div>
  );
}
