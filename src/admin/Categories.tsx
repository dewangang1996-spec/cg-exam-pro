import { useState } from 'react';
import { Plus, Pencil, Trash2, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { Category } from '../lib/types';
import { Field, Modal, Toggle } from '../components/ui';

const blank = { name: '', slug: '', description: '', emoji: '📘', sort_order: 0, is_active: true };
const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'exam-' + Date.now().toString(36);

export default function Categories() {
  const { categories, reloadCategories, toast } = useStore();
  const [edit, setEdit] = useState<Partial<Category> | null>(null);

  const save = async () => {
    if (!edit?.name) return;
    const row = { ...blank, ...edit, slug: edit.slug || slugify(edit.name) };
    const { error } = edit.id ? await supabase.from('exam_categories').update(row).eq('id', edit.id) : await supabase.from('exam_categories').insert(row);
    if (error) return toast(error.message, 'err');
    setEdit(null); reloadCategories(); toast('सेव हो गया');
  };
  const del = async (c: Category) => {
    if (!confirm(`"${c.name}" हटाएँ? इसके टेस्ट बिना श्रेणी के रह जाएँगे।`)) return;
    await supabase.from('exam_categories').delete().eq('id', c.id); reloadCategories();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-slate-500">हर श्रेणी का अपना पेज बनता है; उसमें डाले गए टेस्ट केवल वहीं दिखते हैं।</p>
        <button onClick={() => setEdit({ ...blank, sort_order: categories.length + 1 })} className="btn-primary shrink-0"><Plus className="w-4 h-4" /> नई श्रेणी</button>
      </div>
      <div className="card divide-y divide-slate-100 dark:divide-white/5">
        {categories.map((c) => (
          <div key={c.id} className="flex items-center gap-3 px-4 py-3">
            <span className="text-2xl">{c.emoji}</span>
            <div className="flex-1 min-w-0">
              <p className="font-semibold">{c.name} {!c.is_active && <span className="chip bg-slate-100 text-slate-500 dark:bg-white/10">छिपा हुआ</span>}</p>
              <p className="text-xs text-slate-500 truncate">/exam/{c.slug} • {c.description}</p>
            </div>
            <button title="दिखाएँ/छिपाएँ" onClick={async () => { await supabase.from('exam_categories').update({ is_active: !c.is_active }).eq('id', c.id); reloadCategories(); }} className="btn-ghost !p-2">{c.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}</button>
            <button onClick={() => setEdit(c)} className="btn-ghost !p-2"><Pencil className="w-4 h-4" /></button>
            <button onClick={() => del(c)} className="btn-ghost !p-2 text-rose-600"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'श्रेणी बदलें' : 'नई श्रेणी'}>
        {edit && (
          <div className="space-y-3">
            <div className="grid grid-cols-[80px_1fr] gap-3">
              <Field label="इमोजी"><input className="input text-center text-xl" value={edit.emoji} onChange={(e) => setEdit({ ...edit, emoji: e.target.value })} /></Field>
              <Field label="नाम"><input className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="जैसे: CG Police" /></Field>
            </div>
            <Field label="छोटा विवरण"><input className="input" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="URL (अंग्रेज़ी में)" hint="खाली छोड़ें तो अपने-आप बनेगा"><input className="input" value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: slugify(e.target.value) })} /></Field>
              <Field label="क्रम"><input type="number" className="input" value={edit.sort_order} onChange={(e) => setEdit({ ...edit, sort_order: +e.target.value })} /></Field>
            </div>
            <Toggle checked={!!edit.is_active} onChange={(v) => setEdit({ ...edit, is_active: v })} label="वेबसाइट पर दिखाएँ" />
            <button onClick={save} className="btn-primary w-full">सेव करें</button>
          </div>
        )}
      </Modal>
    </div>
  );
}
