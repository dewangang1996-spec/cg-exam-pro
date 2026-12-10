import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { Settings } from '../lib/types';
import { Field, Toggle } from '../components/ui';

const FEATURES: [string, string][] = [
  ['jobs', 'नई भर्ती सेक्शन'],
  ['current_affairs', 'करेंट अफेयर्स सेक्शन'],
  ['notes', 'स्टडी नोट्स सेक्शन'],
  ['leaderboard', 'रैंक / लीडरबोर्ड'],
  ['payments', 'PRO पास खरीदना (Razorpay)'],
];

export default function SiteSettings() {
  const { settings, reloadSettings, toast } = useStore();
  const [s, setS] = useState<Settings>(settings);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from('app_settings').update({ ...s, updated_at: new Date().toISOString() }).eq('id', 1);
    setBusy(false);
    if (error) return toast(error.message, 'err');
    reloadSettings(); toast('सेटिंग्स सेव हो गईं');
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <section className="card p-5 space-y-3">
        <h2 className="font-display font-bold text-lg">ब्रांड</h2>
        <Field label="वेबसाइट का नाम"><input className="input" value={s.brand_name} onChange={(e) => setS({ ...s, brand_name: e.target.value })} /></Field>
        <Field label="टैगलाइन (नाम के नीचे)"><input className="input" value={s.tagline} onChange={(e) => setS({ ...s, tagline: e.target.value })} /></Field>
        <Field label="चलती पट्टी (ऊपर) — खाली छोड़ें तो नहीं दिखेगी"><input className="input" value={s.ticker_text} onChange={(e) => setS({ ...s, ticker_text: e.target.value })} placeholder="जैसे: CGPSC Prelims 2027 लाइव टेस्ट रविवार 10 बजे!" /></Field>
        <Field label="सहायता ईमेल (फ़ुटर में)"><input className="input" value={s.support_email} onChange={(e) => setS({ ...s, support_email: e.target.value })} /></Field>
      </section>

      <section className="card p-5 space-y-3">
        <h2 className="font-display font-bold text-lg">सेक्शन चालू / बंद</h2>
        <p className="text-sm text-slate-500">जो सेक्शन बंद करेंगे वह विद्यार्थियों को नहीं दिखेगा।</p>
        <div className="grid sm:grid-cols-2 gap-3">
          {FEATURES.map(([k, l]) => <Toggle key={k} checked={s.features[k] !== false} onChange={(v) => setS({ ...s, features: { ...s.features, [k]: v } })} label={l} />)}
        </div>
      </section>

      <section className="card p-5 space-y-3">
        <h2 className="font-display font-bold text-lg">विज्ञापन (AdSense)</h2>
        <Toggle checked={s.show_ads} onChange={(v) => setS({ ...s, show_ads: v })} label="विज्ञापन दिखाएँ (PRO पास वालों को नहीं दिखेंगे)" />
        <Field label="AdSense / बैनर कोड"><textarea className="input min-h-[110px] font-mono text-xs" value={s.ad_html} onChange={(e) => setS({ ...s, ad_html: e.target.value })} placeholder='<ins class="adsbygoogle" …></ins><script>…</script>' /></Field>
      </section>

      <button onClick={save} disabled={busy} className="btn-primary !py-3 !px-8">{busy ? 'सेव हो रहा…' : 'सभी सेटिंग्स सेव करें'}</button>
    </div>
  );
}
