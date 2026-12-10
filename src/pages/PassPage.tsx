import { useEffect, useState } from 'react';
import { Check, Crown, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { go } from '../lib/router';
import { Plan, fmtDate } from '../lib/types';
import { Spinner } from '../components/ui';

declare global { interface Window { Razorpay: any } }

const loadRazorpay = () => new Promise<boolean>((res) => {
  if (window.Razorpay) return res(true);
  const s = document.createElement('script');
  s.src = 'https://checkout.razorpay.com/v1/checkout.js';
  s.onload = () => res(true); s.onerror = () => res(false);
  document.body.appendChild(s);
});

export default function PassPage() {
  const { session, member, hasPass, settings, reloadMember, toast } = useStore();
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('pass_plans').select('*').eq('is_active', true).order('sort_order').then(({ data }) => setPlans((data as Plan[]) || []));
  }, []);

  const buy = async (plan: Plan) => {
    if (!session) return go('/login');
    setBusy(plan.id);
    try {
      if (!(await loadRazorpay())) throw new Error('भुगतान पेज लोड नहीं हुआ, इंटरनेट जाँचें।');
      const { data, error } = await supabase.functions.invoke('razorpay-order', { body: { plan_id: plan.id } });
      if (error || data?.error) throw new Error(data?.error || 'भुगतान अभी चालू नहीं है।');
      const rzp = new window.Razorpay({
        key: data.key_id, order_id: data.order_id, amount: data.amount, currency: 'INR',
        name: settings.brand_name, description: plan.name,
        prefill: { name: member?.full_name, email: member?.email, contact: member?.phone },
        theme: { color: '#3d42cf' },
        handler: async (resp: any) => {
          const v = await supabase.functions.invoke('razorpay-verify', { body: resp });
          if (v.error || v.data?.error) return toast('भुगतान सत्यापन में समस्या — कृपया पेज रीफ़्रेश करें।', 'err');
          await reloadMember();
          toast('बधाई! आपका PRO पास सक्रिय हो गया 🎉');
          go('/exams');
        },
        modal: { ondismiss: () => setBusy(null) },
      });
      rzp.open();
    } catch (e: any) {
      toast(e.message, 'err');
      setBusy(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-saffron-50 dark:bg-saffron-500/15"><Crown className="w-7 h-7 text-saffron-500" /></span>
        <h1 className="mt-3 text-3xl font-bold">PRO पास</h1>
        <p className="text-slate-500 mt-1">भुगतान होते ही सभी पेड व लाइव टेस्ट तुरंत खुल जाएँगे — किसी से संपर्क की ज़रूरत नहीं।</p>
        {hasPass && member?.pass_until && <p className="mt-3 chip bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 !text-sm !py-1">आपका पास {fmtDate(member.pass_until)} तक सक्रिय है — नया पास लेने पर समय जुड़ जाएगा</p>}
      </div>
      {!plans ? <Spinner /> : (
        <div className="grid sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
          {plans.map((p, i) => {
            const best = i === plans.length - 1 && plans.length > 1;
            return (
              <div key={p.id} className={`card p-6 relative ${best ? 'ring-2 ring-saffron-500' : ''}`}>
                {best && <span className="absolute -top-3 left-6 chip bg-saffron-500 text-white !py-1">सबसे लोकप्रिय</span>}
                <p className="font-display text-xl font-bold">{p.name}</p>
                <p className="mt-2"><span className="font-display text-4xl font-extrabold">₹{p.price_rupees}</span><span className="text-slate-500"> / {p.duration_days} दिन</span></p>
                <ul className="mt-5 space-y-2 text-[14.5px]">
                  {p.features.split('•').map((f) => f.trim()).filter(Boolean).map((f) => (
                    <li key={f} className="flex gap-2"><Check className="w-5 h-5 text-emerald-600 shrink-0" />{f}</li>
                  ))}
                </ul>
                <button onClick={() => buy(p)} disabled={busy !== null} className={`w-full mt-6 !py-3 ${best ? 'btn-accent' : 'btn-primary'}`}>
                  {busy === p.id ? 'खुल रहा है…' : 'अभी खरीदें'}
                </button>
              </div>
            );
          })}
        </div>
      )}
      <p className="mt-6 text-center text-xs text-slate-500 inline-flex w-full justify-center items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> UPI, कार्ड व नेट बैंकिंग — Razorpay द्वारा सुरक्षित भुगतान</p>
    </div>
  );
}
