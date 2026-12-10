import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { Attempt, Question, fmtDateTime } from '../lib/types';
import { Empty, Modal, Spinner } from '../components/ui';

export default function Review() {
  const { toast } = useStore();
  const [status, setStatus] = useState<'pending_review' | 'checked'>('pending_review');
  const [rows, setRows] = useState<Attempt[] | null>(null);
  const [open, setOpen] = useState<Attempt | null>(null);
  const [qs, setQs] = useState<Question[]>([]);
  const [marks, setMarks] = useState<Record<string, number>>({});
  const [fb, setFb] = useState('');

  const load = () => { setRows(null); supabase.from('exam_attempts').select('*, exam_tests(title, marks_per_question), members(full_name, email, phone)').eq('status', status).order('created_at').then(({ data }) => setRows((data as Attempt[]) || [])); };
  useEffect(load, [status]);

  const openOne = async (a: Attempt) => {
    setOpen(a); setMarks(a.subjective_marks || {}); setFb(a.admin_feedback || '');
    const { data } = await supabase.from('exam_questions').select('*').eq('test_id', a.test_id).eq('q_kind', 'subjective').order('q_order');
    setQs((data as Question[]) || []);
  };

  const save = async () => {
    const { error } = await supabase.from('exam_attempts').update({ subjective_marks: marks, admin_feedback: fb, status: 'checked' }).eq('id', open!.id);
    if (error) return toast(error.message, 'err');
    toast('जाँच सेव हो गई — विद्यार्थी को परिणाम में अंक दिखेंगे'); setOpen(null); load();
  };

  return (
    <div>
      <div className="flex gap-2 mb-4">
        {([['pending_review', 'जाँच बाकी'], ['checked', 'जाँचे गए']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setStatus(k)} className={`btn !py-2 ${status === k ? 'bg-ink-900 text-white dark:bg-white dark:text-ink-900' : 'btn-outline'}`}>{l}</button>
        ))}
      </div>
      {!rows ? <Spinner /> : rows.length === 0 ? <Empty icon={<CheckCircle2 />} title="कुछ बाकी नहीं" text="सब्जेक्टिव टेस्ट जमा होने पर यहाँ दिखेंगे।" /> : (
        <div className="card divide-y divide-slate-100 dark:divide-white/5">
          {rows.map((a) => (
            <button key={a.id} onClick={() => openOne(a)} className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-white/[.03] flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{a.members?.full_name || a.members?.email}</p>
                <p className="text-xs text-slate-500 truncate">{a.exam_tests?.title} • {fmtDateTime(a.created_at)}</p>
              </div>
              <span className="btn-outline !py-1.5 text-xs">{status === 'checked' ? 'देखें' : 'जाँचें'}</span>
            </button>
          ))}
        </div>
      )}

      <Modal open={!!open} onClose={() => setOpen(null)} title="उत्तर जाँचें" wide>
        {open && (
          <div className="space-y-4">
            <p className="text-sm text-slate-500">{open.members?.full_name} • {open.members?.phone} • MCQ अंक: <b>{Number(open.score)}</b></p>
            {qs.map((q, i) => (
              <div key={q.id} className="rounded-xl border border-slate-200 dark:border-white/10 p-4">
                <p className="font-semibold text-sm whitespace-pre-line">{i + 1}. {q.question_text}</p>
                <p className="mt-2 whitespace-pre-line text-[14.5px] rounded-lg bg-slate-50 dark:bg-white/5 p-3">{(open.answers[q.id] as string) || '— उत्तर नहीं लिखा —'}</p>
                <label className="mt-2 flex items-center gap-2 text-sm">अंक दें (अधिकतम {q.marks ?? (open.exam_tests as any)?.marks_per_question}):
                  <input type="number" step="0.5" className="input !w-24 !py-1.5" value={marks[q.id] ?? ''} onChange={(e) => setMarks({ ...marks, [q.id]: +e.target.value })} />
                </label>
              </div>
            ))}
            <textarea className="input" placeholder="विद्यार्थी के लिए टिप्पणी (वैकल्पिक)" value={fb} onChange={(e) => setFb(e.target.value)} />
            <button onClick={save} className="btn-primary w-full !py-3">जाँच पूरी करें</button>
          </div>
        )}
      </Modal>
    </div>
  );
}
