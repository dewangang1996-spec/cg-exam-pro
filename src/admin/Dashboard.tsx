import { useEffect, useState } from 'react';
import { Users, Crown, ClipboardList, FileQuestion, BarChart3, PenLine, IndianRupee, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Spinner } from '../components/ui';

export default function Dashboard() {
  const [s, setS] = useState<any>(null);
  useEffect(() => { supabase.rpc('admin_stats').then(({ data }) => setS(data || {})); }, []);
  if (!s) return <Spinner />;
  const tiles = [
    { icon: IndianRupee, l: 'इस महीने की कमाई', v: `₹${s.revenue_month ?? 0}`, hi: true },
    { icon: IndianRupee, l: 'कुल कमाई', v: `₹${s.revenue ?? 0}` },
    { icon: Users, l: 'कुल विद्यार्थी', v: s.students },
    { icon: Crown, l: 'सक्रिय PRO पास', v: s.paid },
    { icon: ClipboardList, l: 'टेस्ट', v: s.tests },
    { icon: FileQuestion, l: 'प्रश्न', v: s.questions },
    { icon: BarChart3, l: 'कुल प्रयास', v: s.attempts },
    { icon: PenLine, l: 'जाँच बाकी', v: s.pending, href: '#/admin/review' },
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {tiles.map((t) => (
          <a key={t.l} href={t.href} className={`card p-4 ${t.hi ? '!bg-ink-900 text-white !border-ink-900' : ''}`}>
            <t.icon className={`w-5 h-5 ${t.hi ? 'text-saffron-400' : 'text-brand-600 dark:text-brand-100'}`} />
            <p className="font-display text-2xl font-bold mt-2">{t.v ?? 0}</p>
            <p className={`text-xs ${t.hi ? 'text-white/60' : 'text-slate-500'}`}>{t.l}</p>
          </a>
        ))}
      </div>
      <div className="card p-5">
        <h2 className="font-display font-bold text-lg mb-3">तुरंत करें</h2>
        <div className="flex flex-wrap gap-2">
          <a href="#/admin/tests?new=1" className="btn-primary"><Plus className="w-4 h-4" /> नया टेस्ट</a>
          <a href="#/admin/questions" className="btn-outline"><FileQuestion className="w-4 h-4" /> प्रश्न जोड़ें</a>
          <a href="#/admin/posts" className="btn-outline"><Plus className="w-4 h-4" /> नई भर्ती / अपडेट</a>
        </div>
        <ol className="mt-5 text-sm text-slate-600 dark:text-slate-300 space-y-1 list-decimal pl-5">
          <li>"टेस्ट" में नया टेस्ट बनाएँ — परीक्षा श्रेणी चुनें (जैसे CGPSC), तो वह सिर्फ़ उसी श्रेणी में दिखेगा।</li>
          <li>"प्रश्न जोड़ें" में प्रश्न एक-एक करके या एक साथ पेस्ट करें।</li>
          <li>टेस्ट को "प्रकाशित" करें — विद्यार्थियों को तुरंत दिखने लगेगा।</li>
        </ol>
      </div>
    </div>
  );
}
