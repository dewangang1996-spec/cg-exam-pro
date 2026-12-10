import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, ClipboardPaste, CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { Test, Question } from '../lib/types';
import { Empty, Field, Modal, Spinner } from '../components/ui';
import { parseQuestions, ParsedQ, SAMPLE } from './parseQuestions';
import type { AdminProps } from './AdminApp';

type QWithKey = Question & { correct_index: number | null; explanation: string };
const blankQ = (): Partial<QWithKey> => ({ q_kind: 'mcq', section: '', question_text: '', options: ['', '', '', ''], correct_index: 0, explanation: '', marks: null });

export default function Questions({ query }: AdminProps) {
  const { categories, toast } = useStore();
  const [tests, setTests] = useState<Test[]>([]);
  const [tid, setTid] = useState(query.get('test') || '');
  const [qs, setQs] = useState<QWithKey[] | null>(null);
  const [edit, setEdit] = useState<Partial<QWithKey> | null>(null);
  const [bulk, setBulk] = useState(false);
  const [raw, setRaw] = useState('');
  const [preview, setPreview] = useState<ParsedQ[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { supabase.from('exam_tests').select('*').order('created_at', { ascending: false }).then(({ data }) => setTests((data as Test[]) || [])); }, []);

  const load = async () => {
    if (!tid) return setQs(null);
    setQs(null);
    const { data } = await supabase.from('exam_questions').select('*, exam_answer_keys(*)').eq('test_id', tid).order('q_order');
    setQs((data || []).map((q: any) => {
      const k = Array.isArray(q.exam_answer_keys) ? q.exam_answer_keys[0] : q.exam_answer_keys;
      return { ...q, correct_index: k?.correct_index ?? null, explanation: k?.explanation ?? '' };
    }));
  };
  useEffect(() => { load(); }, [tid]);

  const test = tests.find((t) => t.id === tid);

  const insertMany = async (items: ParsedQ[]) => {
    const start = (qs?.length || 0) + 1;
    const rows = items.map((q, i) => ({ test_id: tid, q_order: start + i, q_kind: q.q_kind, section: q.section, question_text: q.question_text, options: q.options, marks: q.marks }));
    const { data, error } = await supabase.from('exam_questions').insert(rows).select('id, q_order');
    if (error) throw error;
    const keys = (data || []).map((r: any) => { const src = items[r.q_order - start]; return { question_id: r.id, correct_index: src.correct_index, explanation: src.explanation }; });
    if (keys.length) { const k = await supabase.from('exam_answer_keys').insert(keys); if (k.error) throw k.error; }
  };

  const saveOne = async () => {
    if (!edit?.question_text) return toast('प्रश्न लिखें', 'err');
    const opts = edit.q_kind === 'mcq' ? (edit.options || []).map((o) => o.trim()).filter(Boolean) : [];
    if (edit.q_kind === 'mcq' && opts.length < 2) return toast('कम से कम 2 विकल्प डालें', 'err');
    setBusy(true);
    try {
      if (edit.id) {
        const e1 = await supabase.from('exam_questions').update({ q_kind: edit.q_kind, section: edit.section, question_text: edit.question_text, options: opts, marks: edit.marks, word_limit: edit.word_limit }).eq('id', edit.id);
        if (e1.error) throw e1.error;
        const e2 = await supabase.from('exam_answer_keys').upsert({ question_id: edit.id, correct_index: edit.q_kind === 'mcq' ? edit.correct_index : null, explanation: edit.explanation });
        if (e2.error) throw e2.error;
      } else {
        await insertMany([{ q_kind: edit.q_kind!, section: edit.section || '', question_text: edit.question_text, options: opts, correct_index: edit.q_kind === 'mcq' ? edit.correct_index ?? 0 : null, explanation: edit.explanation || '', marks: edit.marks ?? null }]);
      }
      toast('प्रश्न सेव हो गया');
      // अगला प्रश्न तुरंत लिखने के लिए खंड वही रखें
      setEdit(edit.id ? null : { ...blankQ(), section: edit.section, q_kind: edit.q_kind });
      load();
    } catch (e: any) { toast(e.message, 'err'); }
    setBusy(false);
  };

  const saveBulk = async () => {
    if (!preview?.length) return;
    setBusy(true);
    try { await insertMany(preview); toast(`${preview.length} प्रश्न जुड़ गए`); setBulk(false); setRaw(''); setPreview(null); load(); }
    catch (e: any) { toast(e.message, 'err'); }
    setBusy(false);
  };

  const del = async (q: QWithKey) => { if (confirm('यह प्रश्न हटाएँ?')) { await supabase.from('exam_questions').delete().eq('id', q.id); load(); } };
  const delAll = async () => { if (confirm('इस टेस्ट के सभी प्रश्न हटाएँ?')) { await supabase.from('exam_questions').delete().eq('test_id', tid); load(); } };

  return (
    <div>
      <div className="card p-4 mb-4">
        <Field label="किस टेस्ट में प्रश्न जोड़ने हैं?">
          <select className="input" value={tid} onChange={(e) => { setTid(e.target.value); window.history.replaceState(null, '', `#/admin/questions?test=${e.target.value}`); }}>
            <option value="">— टेस्ट चुनें —</option>
            {categories.map((c) => (
              <optgroup key={c.id} label={c.name}>
                {tests.filter((t) => t.category_id === c.id).map((t) => <option key={t.id} value={t.id}>{t.title}{t.is_published ? '' : ' (ड्राफ़्ट)'}</option>)}
              </optgroup>
            ))}
          </select>
        </Field>
      </div>

      {!tid ? <Empty title="पहले ऊपर से टेस्ट चुनें" text="नया टेस्ट बनाना हो तो 'टेस्ट' सेक्शन में जाएँ।" /> : !qs ? <Spinner /> : (
        <>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <p className="text-sm text-slate-500 mr-auto"><b className="text-ink-900 dark:text-white">{qs.length}</b> प्रश्न • {test?.title}</p>
            <button onClick={() => setBulk(true)} className="btn-accent"><ClipboardPaste className="w-4 h-4" /> एक साथ पेस्ट करें</button>
            <button onClick={() => setEdit(blankQ())} className="btn-primary"><Plus className="w-4 h-4" /> एक प्रश्न</button>
          </div>

          {qs.length === 0 ? <Empty title="अभी कोई प्रश्न नहीं" text="'एक साथ पेस्ट करें' से 100 प्रश्न भी एक बार में जोड़ सकते हैं।" /> : (
            <div className="space-y-2">
              {qs.map((q, i) => (
                <div key={q.id} className="card p-4 flex gap-3">
                  <span className="w-7 h-7 shrink-0 rounded-lg bg-slate-100 dark:bg-white/10 grid place-items-center text-xs font-bold">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex gap-1.5 mb-1">
                      {q.section && <span className="chip bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">{q.section}</span>}
                      {q.q_kind === 'subjective' && <span className="chip bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">सब्जेक्टिव</span>}
                      {q.q_kind === 'mcq' && q.correct_index === null && <span className="chip bg-rose-50 text-rose-700">उत्तर नहीं दिया!</span>}
                    </div>
                    <p className="text-[14.5px] whitespace-pre-line line-clamp-3">{q.question_text}</p>
                    {q.q_kind === 'mcq' && (
                      <div className="mt-1.5 grid sm:grid-cols-2 gap-x-4 text-[13px] text-slate-600 dark:text-slate-400">
                        {q.options.map((o, oi) => <span key={oi} className={oi === q.correct_index ? 'text-emerald-600 font-semibold' : ''}>{'ABCDEF'[oi]}. {o} {oi === q.correct_index && <CheckCircle2 className="inline w-3.5 h-3.5" />}</span>)}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <button onClick={() => setEdit({ ...q, options: q.q_kind === 'mcq' ? [...q.options, ...Array(Math.max(0, 4 - q.options.length)).fill('')] : ['', '', '', ''] })} className="btn-ghost !p-2"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => del(q)} className="btn-ghost !p-2 text-rose-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
              <button onClick={delAll} className="btn-ghost text-rose-600 text-xs mt-2">इस टेस्ट के सभी प्रश्न हटाएँ</button>
            </div>
          )}
        </>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'प्रश्न बदलें' : 'नया प्रश्न'} wide>
        {edit && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <Field label="प्रकार">
                <select className="input" value={edit.q_kind} onChange={(e) => setEdit({ ...edit, q_kind: e.target.value as any })}>
                  <option value="mcq">बहुविकल्पीय (MCQ)</option><option value="subjective">सब्जेक्टिव (लिखित)</option>
                </select>
              </Field>
              <Field label="खंड / विषय"><input className="input" value={edit.section || ''} onChange={(e) => setEdit({ ...edit, section: e.target.value })} placeholder="जैसे: इतिहास" /></Field>
              <Field label="अंक (खाली = डिफ़ॉल्ट)"><input type="number" step="0.25" className="input" value={edit.marks ?? ''} onChange={(e) => setEdit({ ...edit, marks: e.target.value === '' ? null : +e.target.value })} /></Field>
            </div>
            <Field label="प्रश्न"><textarea className="input min-h-[90px]" value={edit.question_text} onChange={(e) => setEdit({ ...edit, question_text: e.target.value })} /></Field>
            {edit.q_kind === 'mcq' ? (
              <div className="space-y-2">
                <span className="label">विकल्प — सही उत्तर पर गोला चुनें</span>
                {(edit.options || []).map((o, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input type="radio" name="ans" checked={edit.correct_index === i} onChange={() => setEdit({ ...edit, correct_index: i })} className="w-5 h-5 accent-emerald-600" />
                    <span className="w-6 font-bold text-sm">{'ABCDEF'[i]}</span>
                    <input className="input !py-2" value={o} onChange={(e) => { const op = [...(edit.options || [])]; op[i] = e.target.value; setEdit({ ...edit, options: op }); }} />
                  </div>
                ))}
                {(edit.options || []).length < 6 && <button onClick={() => setEdit({ ...edit, options: [...(edit.options || []), ''] })} className="btn-ghost text-xs">+ विकल्प जोड़ें</button>}
              </div>
            ) : (
              <Field label="शब्द सीमा (वैकल्पिक)"><input type="number" className="input" value={edit.word_limit ?? ''} onChange={(e) => setEdit({ ...edit, word_limit: e.target.value === '' ? null : +e.target.value })} /></Field>
            )}
            <Field label={edit.q_kind === 'mcq' ? 'व्याख्या (वैकल्पिक)' : 'आदर्श उत्तर / मुख्य बिंदु (परिणाम में दिखेगा)'}><textarea className="input min-h-[70px]" value={edit.explanation || ''} onChange={(e) => setEdit({ ...edit, explanation: e.target.value })} /></Field>
            <button onClick={saveOne} disabled={busy} className="btn-primary w-full !py-3">{edit.id ? 'सेव करें' : 'सेव करें व अगला प्रश्न'}</button>
          </div>
        )}
      </Modal>

      <Modal open={bulk} onClose={() => { setBulk(false); setPreview(null); }} title="एक साथ प्रश्न पेस्ट करें" wide>
        {!preview ? (
          <div className="space-y-3">
            <div className="text-[13px] text-slate-600 dark:text-slate-300 rounded-xl bg-slate-50 dark:bg-white/5 p-3 space-y-1">
              <p>• हर प्रश्न के बीच <b>एक खाली लाइन</b> छोड़ें। विकल्प A) B) C) D) या (a) (b) या क) ख) — कुछ भी चलेगा।</p>
              <p>• <b>उत्तर: B</b> या <b>Ans: b</b> लिखें, <b>व्याख्या:</b> वैकल्पिक है। <b>खंड: इतिहास</b> लिखने से आगे के प्रश्न उस खंड में जाएँगे।</p>
              <p>• जिस प्रश्न में विकल्प नहीं होंगे वह अपने-आप <b>सब्जेक्टिव</b> बन जाएगा। JSON भी पेस्ट कर सकते हैं।</p>
              <button onClick={() => setRaw(SAMPLE)} className="text-brand-600 dark:text-brand-100 font-semibold">नमूना देखें →</button>
            </div>
            <textarea className="input min-h-[320px] font-mono text-[13px]" value={raw} onChange={(e) => setRaw(e.target.value)} placeholder="यहाँ प्रश्न पेस्ट करें…" />
            <button onClick={() => { try { const p = parseQuestions(raw); if (!p.length) throw new Error(); setPreview(p); } catch { toast('प्रश्न पढ़े नहीं जा सके — फ़ॉर्मेट जाँचें', 'err'); } }} className="btn-primary w-full !py-3">जाँचें (प्रीव्यू)</button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm"><b>{preview.length}</b> प्रश्न मिले • {preview.filter((p) => p.q_kind === 'mcq' && p.correct_index === null).length > 0 && <span className="text-rose-600 font-semibold">{preview.filter((p) => p.q_kind === 'mcq' && p.correct_index === null).length} में उत्तर नहीं मिला</span>}</p>
            <div className="max-h-[50vh] overflow-y-auto space-y-2">
              {preview.map((p, i) => (
                <div key={i} className="rounded-xl border border-slate-200 dark:border-white/10 p-3 text-sm">
                  <p className="font-medium"><b>{i + 1}.</b> {p.section && <span className="chip bg-slate-100 dark:bg-white/10 mr-1">{p.section}</span>}{p.q_kind === 'subjective' && <span className="chip bg-amber-50 text-amber-800 mr-1">सब्जेक्टिव</span>}{p.question_text}</p>
                  {p.options.map((o, oi) => <p key={oi} className={`pl-4 ${oi === p.correct_index ? 'text-emerald-600 font-semibold' : 'text-slate-600 dark:text-slate-400'}`}>{'ABCDEF'[oi]}. {o}</p>)}
                  {p.q_kind === 'mcq' && p.correct_index === null && <p className="pl-4 text-rose-600 text-xs font-semibold">⚠ उत्तर नहीं मिला</p>}
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setPreview(null)} className="btn-outline flex-1">वापस सुधारें</button>
              <button onClick={saveBulk} disabled={busy} className="btn-primary flex-1">{busy ? 'जोड़ रहे हैं…' : `सभी ${preview.length} प्रश्न जोड़ें`}</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
