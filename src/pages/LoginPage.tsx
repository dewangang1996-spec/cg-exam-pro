import { useState } from 'react';
import { Mail, Lock, User, Phone, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { go } from '../lib/router';

const GoogleIcon = () => (
  <svg viewBox="0 0 48 48" className="w-5 h-5"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
);

export default function LoginPage() {
  const { session, toast } = useStore();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  if (session) { go('/profile'); return null; }

  const google = async () => {
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
    if (error) toast('Google लॉगिन चालू नहीं है — कृपया ईमेल से रजिस्टर करें।', 'err');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === 'register') {
        const phone = f.phone.replace(/\D/g, '').slice(-10);
        if (phone.length !== 10) throw new Error('कृपया सही 10 अंकों का मोबाइल / WhatsApp नंबर डालें।');
        if (f.password.length < 6) throw new Error('पासवर्ड कम से कम 6 अक्षर का रखें।');
        const { data, error } = await supabase.auth.signUp({
          email: f.email.trim(), password: f.password,
          options: { data: { full_name: f.name.trim(), phone }, emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (!data.session) { toast('रजिस्ट्रेशन सफल! अपने ईमेल में आया लिंक खोलकर पुष्टि करें।'); setMode('login'); }
        else { toast('स्वागत है! आपका खाता बन गया।'); go('/exams'); }
      } else if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
        if (error) throw new Error('ईमेल या पासवर्ड गलत है।');
        go('/');
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(f.email.trim(), { redirectTo: window.location.origin + '/#/profile' });
        if (error) throw error;
        toast('पासवर्ड बदलने का लिंक आपके ईमेल पर भेज दिया गया है।'); setMode('login');
      }
    } catch (err: any) {
      toast(err.message || 'कुछ गलत हुआ', 'err');
    }
    setBusy(false);
  };

  const Input = ({ icon: Icon, ...p }: any) => (
    <div className="relative">
      <Icon className="w-[18px] h-[18px] absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <input className="input !pl-11 !py-3" {...p} />
    </div>
  );

  return (
    <div className="max-w-md mx-auto py-4">
      <div className="card p-6 sm:p-8">
        <h1 className="text-[26px] font-bold text-center">
          {mode === 'register' ? 'फ्री रजिस्टर करें' : mode === 'login' ? 'लॉगिन करें' : 'पासवर्ड भूल गए?'}
        </h1>
        <p className="text-center text-sm text-slate-500 mt-1">
          {mode === 'forgot' ? 'अपना ईमेल डालें, रीसेट लिंक भेजेंगे' : 'टेस्ट दें, परिणाम व रैंक देखें'}
        </p>

        {mode !== 'forgot' && (
          <>
            <button onClick={google} className="btn-outline w-full !py-3 mt-6 !text-[15px]"><GoogleIcon /> Gmail (Google) से जारी रखें</button>
            <div className="flex items-center gap-3 my-5 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />या ईमेल से<span className="h-px flex-1 bg-slate-200 dark:bg-white/10" /></div>
          </>
        )}

        <form onSubmit={submit} className={`space-y-3 ${mode === 'forgot' ? 'mt-6' : ''}`}>
          {mode === 'register' && Input({ icon: User, placeholder: 'पूरा नाम', value: f.name, onChange: set('name'), required: true })}
          {Input({ icon: Mail, type: 'email', placeholder: 'ईमेल (Gmail)', value: f.email, onChange: set('email'), required: true, autoComplete: 'email' })}
          {mode === 'register' && Input({ icon: Phone, type: 'tel', inputMode: 'numeric', placeholder: 'मोबाइल / WhatsApp नंबर', value: f.phone, onChange: set('phone'), required: true })}
          {mode !== 'forgot' && (
            <div className="relative">
              <Lock className="w-[18px] h-[18px] absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="input !pl-11 !pr-11 !py-3" type={show ? 'text' : 'password'} placeholder="पासवर्ड" value={f.password} onChange={set('password')} required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
              <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{show ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}</button>
            </div>
          )}
          {mode === 'login' && <button type="button" onClick={() => setMode('forgot')} className="text-[13px] text-brand-600 dark:text-brand-100 font-semibold">पासवर्ड भूल गए?</button>}
          <button disabled={busy} className="btn-primary w-full !py-3 !text-[15px]">
            {busy ? 'कृपया प्रतीक्षा करें…' : mode === 'register' ? 'खाता बनाएँ' : mode === 'login' ? 'लॉगिन' : 'लिंक भेजें'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          {mode === 'register' ? <>पहले से खाता है? <button onClick={() => setMode('login')} className="font-bold text-brand-600 dark:text-brand-100">लॉगिन करें</button></>
            : <>नए हैं? <button onClick={() => setMode('register')} className="font-bold text-brand-600 dark:text-brand-100">फ्री रजिस्टर करें</button></>}
        </p>
      </div>
    </div>
  );
}
