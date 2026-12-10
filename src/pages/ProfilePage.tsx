import { useState } from 'react';
import { Crown, LogOut, BarChart3, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { go } from '../lib/router';
import { fmtDate } from '../lib/types';
import { Field } from '../components/ui';

export default function ProfilePage() {
  const { member, hasPass, isAdmin, categories, settings, reloadMember, toast } = useStore();
  const [f, setF] = useState({ full_name: member?.full_name || '', phone: member?.phone || '', target_exam: member?.target_exam || '' });
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  if (!member) return null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    const { error } = await supabase.from('members').update(f).eq('id', member.id);
    if (pw) {
      const r = await supabase.auth.updateUser({ password: pw });
      if (r.error) toast(r.error.message, 'err'); else setPw('');
    }
    setBusy(false);
    if (error) return toast(error.message, 'err');
    await reloadMember(); toast('प्रोफ़ाइल सेव हो गई।');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="card p-5 sm:p-6 flex items-center gap-4">
        <span className="w-14 h-14 rounded-2xl bg-brand-600 text-white grid place-items-center font-display text-2xl font-bold">{(member.full_name || member.email).charAt(0).toUpperCase()}</span>
        <div className="flex-1 min-w-0">
          <p className="font-display text-xl font-bold truncate">{member.full_name || 'विद्यार्थी'}</p>
          <p className="text-sm text-slate-500 truncate">{member.email}</p>
        </div>
      </div>

      <div className={`rounded-2xl p-5 flex items-center gap-4 ${hasPass ? 'bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30' : 'bg-saffron-50 dark:bg-saffron-500/10 border border-saffron-100 dark:border-saffron-500/30'}`}>
        <Crown className={`w-8 h-8 ${hasPass ? 'text-emerald-600' : 'text-saffron-500'}`} />
        <div className="flex-1">
          <p className="font-semibold">{isAdmin ? 'Admin खाता' : hasPass ? 'PRO पास सक्रिय है' : 'फ्री प्लान'}</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">{hasPass && !isAdmin ? `वैध: ${fmtDate(member.pass_until)} तक` : !hasPass ? 'सभी पेड टेस्ट खोलने के लिए PRO पास लें' : 'सभी टेस्ट खुले हैं'}</p>
        </div>
        {!hasPass && settings.features.payments && <a href="#/pass" className="btn-accent">पास लें</a>}
      </div>

      <a href="#/my-results" className="card p-4 flex items-center gap-3 hover:shadow-lift transition">
        <BarChart3 className="w-5 h-5 text-brand-600" /><span className="flex-1 font-semibold">मेरे परिणाम</span><ChevronRight className="w-5 h-5 text-slate-400" />
      </a>

      <form onSubmit={save} className="card p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-bold">प्रोफ़ाइल</h2>
        <Field label="पूरा नाम"><input className="input" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></Field>
        <Field label="मोबाइल / WhatsApp नंबर"><input className="input" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="लक्ष्य परीक्षा">
          <select className="input" value={f.target_exam} onChange={(e) => setF({ ...f, target_exam: e.target.value })}>
            <option value="">— चुनें —</option>
            {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="नया पासवर्ड (बदलना हो तो)"><input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="खाली छोड़ें यदि नहीं बदलना" /></Field>
        <button disabled={busy} className="btn-primary">{busy ? 'सेव हो रहा…' : 'सेव करें'}</button>
      </form>

      <button onClick={async () => { await supabase.auth.signOut(); go('/'); }} className="btn-outline w-full text-rose-600"><LogOut className="w-4 h-4" /> लॉगआउट</button>
    </div>
  );
}
