import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';

// Google से लॉगिन करने वाले छात्र से एक बार नाम व मोबाइल नंबर ले लें
export default function CompleteProfile() {
  const { member, reloadMember, toast } = useStore();
  const [name, setName] = useState(member?.full_name || '');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = phone.replace(/\D/g, '').slice(-10);
    if (p.length !== 10) return toast('कृपया सही 10 अंकों का नंबर डालें।', 'err');
    setBusy(true);
    const { error } = await supabase.from('members').update({ full_name: name.trim(), phone: p }).eq('id', member!.id);
    setBusy(false);
    if (error) return toast(error.message, 'err');
    await reloadMember();
    toast('धन्यवाद! प्रोफ़ाइल पूरी हो गई।');
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink-950/60 backdrop-blur-sm grid place-items-center p-4">
      <form onSubmit={save} className="card w-full max-w-sm p-6 space-y-3">
        <h3 className="font-display text-xl font-bold">बस एक कदम और</h3>
        <p className="text-sm text-slate-500">परिणाम व महत्वपूर्ण अपडेट के लिए अपना नाम और मोबाइल / WhatsApp नंबर जोड़ें।</p>
        <input className="input" placeholder="पूरा नाम" value={name} onChange={(e) => setName(e.target.value)} required />
        <input className="input" type="tel" inputMode="numeric" placeholder="मोबाइल / WhatsApp नंबर" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        <button disabled={busy} className="btn-primary w-full !py-3">{busy ? 'सेव हो रहा…' : 'सेव करें'}</button>
      </form>
    </div>
  );
}
