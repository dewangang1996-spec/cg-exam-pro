import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { Plan, fmtDateTime } from '../lib/types';
import { Field, Modal, Toggle } from '../components/ui';

export default function Payments() {
  const { toast } = useStore();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [pays, setPays] = useState<any[]>([]);
  const [edit, setEdit] = useState<Partial<Plan> | null>(null);

  const load = () => {
    supabase.from('pass_plans').select('*').order('sort_order').then(({ data }) => setPlans((data as Plan[]) || []));
    supabase.from('payments').select('*, members(full_name, email, phone), pass_plans(name)').eq('status', 'paid').order('created_at', { ascending: false }).limit(200).then(({ data }) => setPays(data || []));
  };
  useEffect(load, []);

  const save = async () => {
    const { id, ...row } = edit as any;
    const { error } = id ? await supabase.from('pass_plans').update(row).eq('id', id) : await supabase.from('pass_plans').insert(row);
    if (error) return toast(error.message, 'err');
    setEdit(null); load();
  };
  const total = pays.reduce((s, p) => s + p.amount_rupees, 0);

  return (
    <div className="space-y-6">
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg font-bold">पास प्लान</h2>
          <button onClick={() => setEdit({ name: '', price_rupees: 99, duration_days: 30, features: '', is_active: true, sort_order: plans.length + 1 })} className="btn-primary"><Plus className="w-4 h-4" /> नया प्लान</button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {plans.map((p) => (
            <div key={p.id} className={`card p-4 ${!p.is_active ? 'opacity-60' : ''}`}>
              <p className="font-semibold">{p.name}</p>
              <p className="font-display text-2xl font-bold">₹{p.price_rupees} <span className="text-sm font-normal text-slate-500">/ {p.duration_days} दिन</span></p>
              <p className="text-xs text-slate-500 mt-1">{p.features}</p>
              <div className="mt-3 flex gap-1">
                <button onClick={() => setEdit(p)} className="btn-outline !py-1.5 text-xs"><Pencil className="w-3.5 h-3.5" /> बदलें</button>
                <button onClick={async () => { if (confirm('प्लान हटाएँ?')) { await supabase.from('pass_plans').delete().eq('id', p.id); load(); } }} className="btn-ghost !py-1.5 text-xs text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold mb-3">सफल भुगतान <span className="text-sm font-normal text-slate-500">(कुल ₹{total})</span></h2>
        <div className="card divide-y divide-slate-100 dark:divide-white/5">
          {pays.length === 0 && <p className="p-4 text-sm text-slate-500">अभी कोई भुगतान नहीं।</p>}
          {pays.map((p) => (
            <div key={p.id} className="px-4 py-3 flex items-center gap-3 text-sm">
              <div className="flex-1 min-w-0"><p className="font-semibold truncate">{p.members?.full_name || p.members?.email}</p><p className="text-xs text-slate-500">{p.pass_plans?.name} • {fmtDateTime(p.created_at)} • {p.razorpay_payment_id}</p></div>
              <b className="text-emerald-600">₹{p.amount_rupees}</b>
            </div>
          ))}
        </div>
      </section>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'प्लान बदलें' : 'नया प्लान'}>
        {edit && (
          <div className="space-y-3">
            <Field label="नाम"><input className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="जैसे: CGPSC 6 माह पास" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="कीमत (₹)"><input type="number" className="input" value={edit.price_rupees} onChange={(e) => setEdit({ ...edit, price_rupees: +e.target.value })} /></Field>
              <Field label="अवधि (दिन)"><input type="number" className="input" value={edit.duration_days} onChange={(e) => setEdit({ ...edit, duration_days: +e.target.value })} /></Field>
            </div>
            <Field label="सुविधाएँ" hint="हर सुविधा के बीच • लगाएँ"><input className="input" value={edit.features} onChange={(e) => setEdit({ ...edit, features: e.target.value })} /></Field>
            <Toggle checked={!!edit.is_active} onChange={(v) => setEdit({ ...edit, is_active: v })} label="विद्यार्थियों को दिखाएँ" />
            <button onClick={save} className="btn-primary w-full">सेव करें</button>
          </div>
        )}
      </Modal>
    </div>
  );
}
