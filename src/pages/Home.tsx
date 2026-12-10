import { useEffect, useState } from 'react';
import { ArrowRight, Timer, ListChecks, BarChart3, Radio, Newspaper, Briefcase, BookOpen } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { Post, Test, liveState, fmtDate, POST_KINDS } from '../lib/types';
import TestCard from '../components/TestCard';
import AdSlot from '../components/AdSlot';

export const TEST_SELECT = '*, exam_questions(count)';

const EXAM_CORNERS = [
  { slug: 'cgpsc', name: 'CGPSC', emoji: '🏛️', description: 'राज्य सेवा, प्रीलिम्स व अन्य CGPSC परीक्षाएं' },
  { slug: 'cg-vyapam', name: 'CG Vyapam', emoji: '📝', description: 'पटवारी, छात्रावास अधीक्षक, RI व अन्य भर्ती' },
  { slug: 'state-other-exams', name: 'State Other Exams', emoji: '🛡️', description: 'अन्य राज्य परीक्षाएं व विभागीय भर्तियां' },
  { slug: 'central-exams', name: 'Central Exams', emoji: '🇮🇳', description: 'SSC, Railway, Banking व केंद्र स्तरीय परीक्षाएं' },
  { slug: 'teaching-exams', name: 'Teaching Exams', emoji: '📚', description: 'CG TET, CTET, सहायक शिक्षक व शिक्षक भर्ती' },
];

export default function Home() {
  const { categories, session, member, settings } = useStore();
  const [tests, setTests] = useState<Test[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);

  useEffect(() => {
    supabase.from('exam_tests').select(TEST_SELECT).eq('is_published', true)
      .order('created_at', { ascending: false }).limit(12)
      .then(({ data }) => setTests((data as Test[]) || []));
    supabase.from('site_posts').select('*').eq('is_published', true)
      .order('created_at', { ascending: false }).limit(5)
      .then(({ data }) => setPosts((data as Post[]) || []));
  }, []);

  const live = tests.filter((t) => ['live', 'upcoming'].includes(liveState(t) || ''));
  const latest = tests.filter((t) => !live.includes(t)).slice(0, 6);
  const activeCats = categories.filter((c) => c.is_active);
  const showUpdates = settings.features.jobs || settings.features.current_affairs || settings.features.notes;

  return (
    <div className="space-y-10">
      {/* HERO */}
      <section className="relative overflow-hidden rounded-3xl bg-ink-900 text-white">
        <div className="absolute inset-0 hero-grid" />
        <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-brand-500/40 blur-3xl" />
        <div className="absolute -left-16 -bottom-28 w-72 h-72 rounded-full bg-saffron-500/30 blur-3xl" />
        <div className="relative px-6 py-10 sm:px-10 sm:py-14 grid lg:grid-cols-[1.4fr_1fr] gap-10 items-center">
          <div>
            <span className="chip bg-white/10 text-white/90 !text-xs !px-3 !py-1">
              {session ? `नमस्ते, ${member?.full_name?.split(' ')[0] || 'विद्यार्थी'} 👋` : 'छत्तीसगढ़ का अपना परीक्षा मंच'}
            </span>
            <h1 className="mt-4 text-[32px] sm:text-5xl font-extrabold leading-[1.15] tracking-tight">
              {settings.brand_name}
              <span className="block text-saffron-400 text-[22px] sm:text-[32px] font-bold mt-2">{settings.tagline}</span>
            </h1>
            <p className="mt-4 text-white/70 max-w-lg text-[15px] leading-relaxed">
              CG Vyapam, CGPSC, शिक्षक भर्ती व अन्य परीक्षाओं के लिए असली CBT जैसा अनुभव — टाइमर, नेगेटिव मार्किंग, रैंक और पूरा समाधान।
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#/exams" className="btn-accent !px-6 !py-3 !text-[15px]">टेस्ट शुरू करें <ArrowRight className="w-4 h-4" /></a>
              {!session && <a href="#/login" className="btn !px-6 !py-3 !text-[15px] bg-white/10 hover:bg-white/15 text-white">फ्री रजिस्टर करें</a>}
            </div>
          </div>
          <div className="grid grid-cols-3 lg:grid-cols-1 gap-3">
            {[
              { icon: Timer, t: 'वास्तविक CBT', s: 'समय-सीमा व नेगेटिव मार्किंग' },
              { icon: ListChecks, t: 'पूरा समाधान', s: 'हर प्रश्न की व्याख्या' },
              { icon: BarChart3, t: 'रैंक व विश्लेषण', s: 'सबके साथ तुलना' },
            ].map((f) => (
              <div key={f.t} className="rounded-2xl bg-white/[.06] border border-white/10 p-3 sm:p-4 lg:flex lg:items-center lg:gap-4">
                <span className="w-10 h-10 rounded-xl bg-white/10 grid place-items-center shrink-0"><f.icon className="w-5 h-5 text-saffron-400" /></span>
                <span className="block mt-2 lg:mt-0">
                  <span className="block font-semibold text-sm sm:text-base">{f.t}</span>
                  <span className="hidden sm:block text-xs text-white/60">{f.s}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <AdSlot />

      {/* 5 EXAM CORNERS */}
      <section>
        <div className="flex items-end justify-between mb-4">
          <h2 className="text-2xl font-bold">परीक्षा कॉर्नर</h2>
          <a href="#/exams" className="text-sm font-semibold text-brand-600 dark:text-brand-100 inline-flex items-center gap-1">सभी कॉर्नर <ArrowRight className="w-4 h-4" /></a>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {EXAM_CORNERS.map((corner) => (
            <a
              key={corner.slug}
              href={`#/exam/${corner.slug}`}
              className="card p-4 sm:p-5 group hover:border-brand-500/40 hover:shadow-lift transition"
            >
              <span className="text-3xl">{corner.emoji}</span>
              <p className="mt-3 font-display text-base sm:text-lg font-bold leading-tight group-hover:text-brand-600 dark:group-hover:text-brand-100">
                {corner.name}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                {corner.description}
              </p>
            </a>
          ))}
        </div>
      </section>

      {/* CATEGORIES */}
      {activeCats.length > 0 && (
        <section>
          <div className="flex items-end justify-between mb-4">
            <h2 className="text-2xl font-bold">अपनी परीक्षा चुनें</h2>
            <a href="#/exams" className="text-sm font-semibold text-brand-600 dark:text-brand-100 inline-flex items-center gap-1">सभी टेस्ट <ArrowRight className="w-4 h-4" /></a>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {activeCats.map((c) => (
              <a key={c.id} href={`#/exam/${c.slug}`} className="card p-4 sm:p-5 group hover:border-brand-500/40 hover:shadow-lift transition">
                <span className="text-3xl">{c.emoji}</span>
                <p className="mt-3 font-display text-lg font-bold leading-tight group-hover:text-brand-600 dark:group-hover:text-brand-100">{c.name}</p>
                <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400 line-clamp-2">{c.description}</p>
              </a>
            ))}
          </div>
        </section>
      )}

      {live.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2"><Radio className="w-6 h-6 text-rose-600" /> लाइव टेस्ट</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{live.map((t) => <TestCard key={t.id} test={t} />)}</div>
        </section>
      )}

      {latest.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold mb-4">नए टेस्ट</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{latest.map((t) => <TestCard key={t.id} test={t} />)}</div>
        </section>
      )}

      {showUpdates && posts.length > 0 && (
        <section>
          <div className="flex items-end justify-between mb-4">
            <h2 className="text-2xl font-bold">ताज़ा अपडेट्स</h2>
            <a href="#/updates" className="text-sm font-semibold text-brand-600 dark:text-brand-100 inline-flex items-center gap-1">सभी देखें <ArrowRight className="w-4 h-4" /></a>
          </div>
          <div className="card divide-y divide-slate-100 dark:divide-white/5">
            {posts.filter((p) => settings.features[p.kind === 'job' ? 'jobs' : p.kind]).map((p) => {
              const Icon = p.kind === 'job' ? Briefcase : p.kind === 'notes' ? BookOpen : Newspaper;
              return (
                <a key={p.id} href={`#/updates/${p.kind}`} className="flex items-center gap-3 px-4 sm:px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-white/[.03]">
                  <span className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-white/5 grid place-items-center shrink-0"><Icon className="w-4 h-4 text-brand-600 dark:text-brand-100" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-[15px] truncate">{p.title}</span>
                    <span className="block text-xs text-slate-500">{POST_KINDS[p.kind].label} • {fmtDate(p.created_at)}</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </a>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
