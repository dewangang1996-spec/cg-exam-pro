import { useEffect, useState } from 'react';
import { Download, Search, Crown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { Member, fmtDate } from '../lib/types';
import { Spinner } from '../components/ui';

export default function Students() {
  const { toast, member: me } = useStore();
  const [rows, setRows] = useState<Member[] | null>(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'paid' | 'free'>('all');

  const load = () => supabase.from('members').select('*').order('created_at', { ascending: false }).then(({ data }) => setRows((data as Member[]) || []));
  useEffect(() => { load(); }, []);

  const active = (m: Member) => m.pass_until && new Date(m.pass_until) > new Date();
  const list = (rows || []).filter((m) =>
    (filter === 'all' || (filter === 'paid' ? active(m) : !active(m))) &&
    `${m.full_name} ${m.email} ${m.phone}`.toLowerCase().includes(q.toLowerCase()));

  const givePass = async (m: Member) => {
    const d = prompt(`${m.full_name || m.email} को कितने दिन का पास दें? (0 = पास हटाएँ)`, '30');
    if (d === null) return;
    const days = +d;
    const base = active(m) ? new Date(m.pass_until!) : new Date();
    base.setDate(base.getDate() + days);
    await supabase.from('members').update({ pass_until: days > 0 ? base.toISOString() : null }).eq('id', m.id);
    toast('अपडेट हो गया'); load();
  };
  const toggleAdmin = async (m: Member) => {
    if (m.id === me?.id) return toast('अपनी Admin भूमिका यहाँ से नहीं हटा सकते', 'err');
    if (!confirm(m.role === 'admin' ? 'Admin अधिकार हटाएँ?' : 'इस यूज़र को Admin बनाएँ? उसे पूरा पैनल दिखेगा।')) return;
    await supabase.from('members').update({ role: m.role === 'admin' ? 'student' : 'admin' }).eq('id', m.id); load();
  };
  const exportCsv = () => {
    const csv = ['नाम,ईमेल,मोबाइल,लक्ष्य,पास तक,जुड़े', ...list.map((m) => [m.full_name, m.email, m.phone, m.target_exam, m.pass_until ? fmtDate(m.pass_until) : '', fmtDate(m.created_at)].map((v) => `"${(v || '').replace(/"/g, '""')}"`).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = 'students.csv'; a.click();
  };

  if (!rows) return <Spinner />;
  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input !pl-9 !py-2" placeholder="नाम, ईमेल या मोबाइल से खोजें" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input !w-auto !py-2" value={filter} onChange={(e) => setFilter(e.target.value as any)}>
          <option value="all">सभी ({rows.length})</option><option value="paid">PRO पास वाले</option><option value="free">फ्री</option>
        </select>
        <button onClick={exportCsv} className="btn-outline !py-2"><Download className="w-4 h-4" /> Excel/CSV</button>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-slate-500 border-b border-slate-100 dark:border-white/10">
            <tr><th className="px-4 py-3">विद्यार्थी</th><th className="px-4 py-3">मोबाइल</th><th className="px-4 py-3">पास</th><th className="px-4 py-3">जुड़े</th><th className="px-4 py-3"></th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
            {list.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-3"><p className="font-semibold">{m.full_name || '—'} {m.role === 'admin' && <span className="chip bg-ink-900 text-white">Admin</span>}</p><p className="text-xs text-slate-500">{m.email}</p></td>
                <td className="px-4 py-3">{m.phone ? <a className="text-brand-600 dark:text-brand-100" href={`https://wa.me/91${m.phone}`} target="_blank" rel="noreferrer">{m.phone}</a> : '—'}</td>
                <td className="px-4 py-3">{active(m) ? <span className="chip bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">{fmtDate(m.pass_until)} तक</span> : <span className="text-slate-400">फ्री</span>}</td>
                <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{fmtDate(m.created_at)}</td>
                <td className="px-4 py-3 whitespace-nowrap text-right">
                  <button onClick={() => givePass(m)} className="btn-ghost !px-2 !py-1 text-xs"><Crown className="w-3.5 h-3.5" /> पास</button>
                  <button onClick={() => toggleAdmin(m)} className="btn-ghost !px-2 !py-1 text-xs">{m.role === 'admin' ? 'Admin हटाएँ' : 'Admin बनाएँ'}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
