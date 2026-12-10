import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, FileQuestion, Copy } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { Test, TEST_TYPES, typeInfo, fmtDateTime } from '../lib/types';
import { Empty, Field, Modal, Spinner, Toggle } from '../components/ui';
import type { AdminProps } from './AdminApp';

const toLocal = (s?: string | null) => (s ? new Date(new Date(s).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
const fromLocal = (s: string) => (s ? new Date(s).toISOString() : null);

const blank: Partial<Test> = {
  title: '', description: '', test_type: 'mock', duration_minutes: 60, marks_per_question: 1, negative_marks: 0,
  is_free: true, is_published: false, live_start: null, live_end: null, instructions: '',
};

export default function Tests({ query }: AdminProps) {
  const { categories, toast } = useStore();
  const [rows, setRows] = useState<Test[] | null>(null);
  const [cat, setCat] = useState('all');
  const [edit, setEdit] = useState<Partial<Test> | null>(null);

  const load = () => supabase.from('exam_tests').select('*, exam_questions(count)').order('created_at', { ascending: false }).then(({ data }) => setRows((data as Test[]) || []));
  useEffect(() => { load(); if (query.get('new')) setEdit({ ...blank, category_id: categories[0]?.id }); }, []);

  const save = async () => {
    if (!edit?.title) return toast('टेस्ट का नाम डालें', 'err');
    if (!edit.category_id) return toast('परीक्षा श्रेणी चुनें', 'err');
    const { id, exam_questions, created_at, ...row } = edit as any;
    const res = id ? await supabase.from('exam_tests').update(row).eq('id', id).select().single() : await supabase.from('exam_tests').insert(row).select().single();
    if (res.error) return toast(res.error.message, 'err');
    setEdit(null); load();
    if (!id) { toast('टेस्ट बन गया — अब प्रश्न जोड़ें'); window.location.hash = `/admin/questions?test=${res.data.id}`; }
    else toast('सेव हो गया');
  };

  const togglePub = async (t: Test) => { await supabase.from('exam_tests').update({ is_published: !t.is_published }).eq('id', t.id); load(); };
  const del = async (t: Test) => { if (confirm(`"${t.title}" और इसके सभी प्रश्न व परिणाम हटाएँ?`)) { await supabase.from('exam_tests').delete().eq('id', t.id); load(); } };
  const duplicate = async (t: Test) => {
    const { id, exam_questions, created_at, ...row } = t as any;
    const { data: nt } = await supabase.from('exam_tests').insert({ ...row, title: t.title + ' (कॉपी)', is_published: false }).select().single();
    const { data: qs } = await supabase.from('exam_questions').select('*, exam_answer_keys(*)').eq('test_id', t.id);
    for (const q of qs || []) {
      const { id: qid, exam_answer_keys, created_at, ...qr } = q as any;
      const { data: nq } = await supabase.from('exam_questions').insert({ ...qr, test_id: nt!.id }).select().single();
      const k = Array.isArray(exam_answer_keys) ? exam_answer_keys[0] : exam_answer_keys;
      if (k && nq) await supabase.from('exam_answer_keys').insert({ question_id: nq.id, correct_index: k.correct_index, explanation: k.explanation });
    }
    toast('टेस्ट कॉपी हो गया'); load();
  };

  const list = (rows || []).filter((t) => cat === 'all' || t.category_id === cat || (cat === 'none' && !t.category_id));

  return (
    <div>
      <div className="flex flex-wrap gap-2 items-center mb-4">
        <select className="input !w-auto !py-2" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="all">सभी श्रेणियाँ</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          <option value="none">बिना श्रेणी</option>
        </select>
        <button onClick={() => setEdit({ ...blank, category_id: cat !== 'all' && cat !== 'none' ? cat : categories[0]?.id })} className="btn-primary ml-auto"><Plus className="w-4 h-4" /> नया टेस्ट</button>
      </div>

      {!rows ? <Spinner /> : list.length === 0 ? <Empty title="कोई टेस्ट नहीं" text="ऊपर 'नया टेस्ट' दबाकर शुरू करें।" /> : (
        <div className="card divide-y divide-slate-100 dark:divide-white/5">
          {list.map((t) => (
            <div key={t.id} className="px-4 py-3.5 flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[220px]">
                <div className="flex gap-1.5 flex-wrap">
                  <span className={`chip ${typeInfo(t.test_type).tone}`}>{typeInfo(t.test_type).label}</span>
                  <span className={`chip ${t.is_free ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200' : 'bg-saffron-50 text-saffron-600'}`}>{t.is_free ? 'फ्री' : 'PRO'}</span>
                  <span className="chip bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300">{categories.find((c) => c.id === t.category_id)?.name || 'बिना श्रेणी'}</span>
                </div>
                <p className="font-semibold mt-1.5">{t.title}</p>
                <p className="text-xs text-slate-500">{t.exam_questions?.[0]?.count ?? 0} प्रश्न • {t.duration_minutes} मिनट{t.live_start && ` • लाइव: ${fmtDateTime(t.live_start)}`}</p>
              </div>
              <Toggle checked={t.is_published} onChange={() => togglePub(t)} label={t.is_published ? 'प्रकाशित' : 'ड्राफ़्ट'} />
              <div className="flex gap-1">
                <a href={`#/admin/questions?test=${t.id}`} className="btn-outline !px-3 !py-2"><FileQuestion className="w-4 h-4" /> प्रश्न</a>
                <button title="कॉपी" onClick={() => duplicate(t)} className="btn-ghost !p-2"><Copy className="w-4 h-4" /></button>
                <button onClick={() => setEdit(t)} className="btn-ghost !p-2"><Pencil className="w-4 h-4" /></button>
                <button onClick={() => del(t)} className="btn-ghost !p-2 text-rose-600"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'टेस्ट बदलें' : 'नया टेस्ट'} wide>
        {edit && (
          <div className="space-y-4">
            <Field label="टेस्ट का नाम"><input className="input" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="जैसे: CGPSC Prelims मॉक टेस्ट – 01" /></Field>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="परीक्षा श्रेणी (टेस्ट केवल यहीं दिखेगा)">
                <select className="input" value={edit.category_id || ''} onChange={(e) => setEdit({ ...edit, category_id: e.target.value })}>
                  <option value="">— चुनें —</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="टेस्ट का प्रकार">
                <select className="input" value={edit.test_type} onChange={(e) => setEdit({ ...edit, test_type: e.target.value as any })}>
                  {TEST_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field label="समय (मिनट)"><input type="number" className="input" value={edit.duration_minutes} onChange={(e) => setEdit({ ...edit, duration_minutes: +e.target.value })} /></Field>
              <Field label="प्रति प्रश्न अंक"><input type="number" step="0.25" className="input" value={edit.marks_per_question} onChange={(e) => setEdit({ ...edit, marks_per_question: +e.target.value })} /></Field>
              <Field label="नेगेटिव अंक"><input type="number" step="0.01" className="input" value={edit.negative_marks} onChange={(e) => setEdit({ ...edit, negative_marks: +e.target.value })} /></Field>
            </div>
            {edit.test_type === 'live' && (
              <div className="grid sm:grid-cols-2 gap-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 p-3">
                <Field label="लाइव शुरू"><input type="datetime-local" className="input" value={toLocal(edit.live_start)} onChange={(e) => setEdit({ ...edit, live_start: fromLocal(e.target.value) })} /></Field>
                <Field label="लाइव समाप्त"><input type="datetime-local" className="input" value={toLocal(edit.live_end)} onChange={(e) => setEdit({ ...edit, live_end: fromLocal(e.target.value) })} /></Field>
              </div>
            )}
            <Field label="निर्देश (वैकल्पिक)" hint="खाली छोड़ें तो सामान्य निर्देश दिखेंगे"><textarea className="input min-h-[80px]" value={edit.instructions} onChange={(e) => setEdit({ ...edit, instructions: e.target.value })} /></Field>
            <div className="flex flex-wrap gap-6">
              <Toggle checked={!!edit.is_free} onChange={(v) => setEdit({ ...edit, is_free: v })} label="फ्री टेस्ट (बंद = केवल PRO पास वाले)" />
              <Toggle checked={!!edit.is_published} onChange={(v) => setEdit({ ...edit, is_published: v })} label="अभी प्रकाशित करें" />
            </div>
            <button onClick={save} className="btn-primary w-full !py-3">{edit.id ? 'सेव करें' : 'टेस्ट बनाएँ और प्रश्न जोड़ें →'}</button>
          </div>
        )}
      </Modal>
    </div>
  );
}
