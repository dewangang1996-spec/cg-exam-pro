import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Newspaper,
  ArrowRight,
  Clock,
  Award,
  Play,
  CheckCircle2,
  Timer,
  Trophy,
  Gift,
  GraduationCap,
  Landmark,
  Train,
  ShieldCheck,
  Lock,
  Megaphone,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ContentResource, Profile, SiteSettings, TestItem } from '../types/database';

interface Props {
  userProfile: Profile | null;
  settings: SiteSettings;
  onNavigate?: (page: string) => void;
  onStartTest?: (test: TestItem) => void;
}

export function Home({ userProfile, settings, onNavigate, onStartTest }: Props) {
  const [tests, setTests] = useState<TestItem[]>([]);
  const [resources, setResources] = useState<ContentResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [infoModal, setInfoModal] = useState<'about' | 'contact' | 'privacy' | 'terms' | null>(null);

  useEffect(() => {
    let active = true;
    const loadHomeData = async () => {
      setLoading(true);
      const [{ data: tRows }, { data: cRows }] = await Promise.all([
        supabase.from('tests').select('*').order('created_at', { ascending: false }).limit(6),
        supabase.from('content_resources').select('*').order('created_at', { ascending: false }).limit(10),
      ]);
      if (!active) return;
      if (Array.isArray(tRows)) setTests(tRows as TestItem[]);
      if (Array.isArray(cRows)) setResources(cRows as ContentResource[]);
      setLoading(false);
    };
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const jobs = useMemo(() => resources.filter((r) => r.type === 'vacancy').slice(0, 5), [resources]);
  const currentAffairs = useMemo(() => resources.filter((r) => r.type === 'current-affair').slice(0, 5), [resources]);

  const isAdmin = userProfile?.role === 'admin';
  const hasPaidPass = Boolean((userProfile as any)?.is_paid || (userProfile as any)?.has_pass || isAdmin);
  const brandName = settings?.brand_name || 'CG Exam Pro';
  const tagline =
    settings?.tagline ||
    'CG Vyapam, CGPSC और शिक्षक भर्ती की वास्तविक CBT पैटर्न पर सटीक ऑनलाइन तैयारी।';

  const categories = [
    {
      title: 'CG Vyapam',
      subtitle: 'पटवारी, छात्रावास अधीक्षक, R.I. व संयुक्त भर्ती',
      icon: GraduationCap,
      border: 'border-l-4 border-l-blue-900',
    },
    {
      title: 'CGPSC',
      subtitle: 'राज्य सेवा प्रारंभिक परीक्षा व छत्तीसगढ़ सामान्य ज्ञान',
      icon: Landmark,
      border: 'border-l-4 border-l-orange-600',
    },
    {
      title: 'शिक्षक भर्ती',
      subtitle: 'सहायक शिक्षक, शिक्षक, व्याख्याता व CG TET',
      icon: BookOpen,
      border: 'border-l-4 border-l-blue-900',
    },
    {
      title: 'Railway & SSC',
      subtitle: 'NTPC, Group D, SSC GD व सामान्य अध्ययन',
      icon: Train,
      border: 'border-l-4 border-l-orange-600',
    },
  ];

  return (
    <div className="space-y-8 pb-6">
      {/* केवल Admin लॉग-इन पर दिखने वाला Advertisement / Admin Slot */}
      {isAdmin && (
        <section className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-dashed border-amber-400 dark:border-amber-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200 text-sm">
            <Megaphone className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <span className="font-bold">Admin Ad Slot Preview: </span>
              <span>
                {settings?.show_ads
                  ? 'विज्ञापन स्लॉट सक्रिय है (केवल Admin को प्रीव्यू दिख रहा है, स्टूडेंट व्यू साफ़ है)।'
                  : 'विज्ञापन स्लॉट अभी बंद है (Admin पैनल से नियंत्रित)।'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate?.('admin')}
            className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shrink-0"
          >
            Admin सेटिंग्स
          </button>
        </section>
      )}

      {/* हीरो सेक्शन */}
      <section className="rounded-2xl bg-blue-950 text-white p-6 sm:p-8 shadow-sm border border-blue-900">
        <div className="max-w-3xl space-y-3">
          <span className="inline-block px-3 py-1 rounded-full bg-orange-600/20 border border-orange-500/40 text-orange-300 text-xs font-bold">
            छत्तीसगढ़ का भरोसेमंद ऑनलाइन अभ्यास मंच
          </span>

          <h1 className="text-2xl sm:text-4xl font-bold leading-snug tracking-tight">
            {brandName} — वास्तविक परीक्षा जैसा अनुभव
          </h1>

          <p className="text-base text-blue-100 leading-relaxed">{tagline}</p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate?.('tests')}
              className="px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-sm sm:text-base inline-flex items-center gap-2 shadow-sm"
            >
              <Play className="w-4 h-4" />
              <span>मॉक टेस्ट शुरू करें</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate?.('jobs')}
              className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/20 font-semibold text-sm sm:text-base inline-flex items-center gap-2"
            >
              <Briefcase className="w-4 h-4" />
              <span>ताज़ा भर्ती व नोट्स</span>
            </button>
          </div>
        </div>

        {/* 3 साफ आइकन-कार्ड */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-6 pt-6 border-t border-blue-900">
          <div className="flex items-center gap-3 bg-blue-900/50 rounded-xl p-3.5">
            <div className="w-10 h-10 rounded-lg bg-orange-600/20 text-orange-300 flex items-center justify-center shrink-0">
              <Timer className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm">लाइव टाइमर व CBT</div>
              <div className="text-xs text-blue-200">असली परीक्षा जैसा इंटरफ़ेस</div>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-blue-900/50 rounded-xl p-3.5">
            <div className="w-10 h-10 rounded-lg bg-orange-600/20 text-orange-300 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm">तुरंत रैंक व व्याख्या</div>
              <div className="text-xs text-blue-200">हर प्रश्न का सही विश्लेषण</div>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-blue-900/50 rounded-xl p-3.5">
            <div className="w-10 h-10 rounded-lg bg-orange-600/20 text-orange-300 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm">फ्री डेमो टेस्ट</div>
              <div className="text-xs text-blue-200">हर सीरीज़ का पहला टेस्ट निःशुल्क</div>
            </div>
          </div>
        </div>
      </section>

      {/* स्टूडेंट Pass स्टेटस कार्ड */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-start sm:items-center gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              hasPaidPass
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                : 'bg-orange-100 text-orange-600 dark:bg-orange-950 dark:text-orange-300'
            }`}
          >
            {hasPaidPass ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
          </div>
          <div>
            <h2 className="font-bold text-base text-slate-900 dark:text-white">
              {hasPaidPass
                ? 'आपका All-Exam Pass सक्रिय है'
                : 'सभी प्रीमियम मॉक टेस्ट अनलॉक करें'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {hasPaidPass
                ? 'आप सभी Paid और Free मॉक टेस्ट बिना किसी रुकावट के दे सकते हैं।'
                : 'हर टेस्ट सीरीज़ का पहला टेस्ट सभी के लिए निःशुल्क है; पूर्ण सीरीज़ के लिए पास सक्रिय करें।'}
            </p>
          </div>
        </div>

        {!hasPaidPass && (
          <button
            type="button"
            onClick={() => onNavigate?.(userProfile ? 'tests' : 'auth')}
            className="px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-bold shrink-0"
          >
            {userProfile ? 'टेस्ट देखें' : 'अभी लॉगिन करें'}
          </button>
        )}
      </section>

      {/* प्रमुख परीक्षा श्रेणियाँ */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            प्रमुख परीक्षा श्रेणियाँ
          </h2>
          <button
            type="button"
            onClick={() => onNavigate?.('tests')}
            className="text-sm font-bold text-blue-900 dark:text-orange-400 inline-flex items-center gap-1 hover:underline"
          >
            <span>सभी देखें</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => onNavigate?.('tests')}
                className={`text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 ${item.border} rounded-xl p-4 shadow-sm hover:shadow transition space-y-2`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-5 h-5 text-blue-900 dark:text-orange-400 shrink-0" />
                  <span className="font-bold text-base text-slate-900 dark:text-white">
                    {item.title}
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* उपलब्ध मॉक टेस्ट */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            नवीनतम मॉक टेस्ट
          </h2>
          <button
            type="button"
            onClick={() => onNavigate?.('tests')}
            className="text-sm font-bold text-blue-900 dark:text-orange-400 inline-flex items-center gap-1 hover:underline"
          >
            <span>पूरा संग्रह</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-40 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : tests.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center space-y-2">
            <BookOpen className="w-8 h-8 text-blue-900 mx-auto" />
            <p className="text-base font-bold">नए मॉक टेस्ट जल्द उपलब्ध होंगे</p>
            <p className="text-sm text-slate-500">तब तक भर्ती अपडेट और स्टडी नोट्स पढ़ें।</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tests.map((t, idx) => {
              const isFreeCard = !t.is_paid || idx === 0;
              return (
                <div
                  key={t.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {t.category || 'CG Exam'}
                      </span>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-md ${
                          isFreeCard
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300'
                        }`}
                      >
                        {isFreeCard ? 'FREE' : 'PAID'}
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-slate-900 dark:text-white leading-snug">
                      {t.title}
                    </h3>

                    <div className="flex items-center gap-4 text-sm text-slate-600 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-4 h-4 text-blue-900 dark:text-orange-400" />
                        {t.duration_minutes || 60} मिनट
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Award className="w-4 h-4 text-blue-900 dark:text-orange-400" />
                        {t.total_marks || 100} अंक
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartTest?.(t)}
                    className="w-full py-2.5 px-4 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>टेस्ट शुरू करें</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ताज़ा सरकारी भर्ती और दैनिक करेंट अफेयर्स */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-blue-900 dark:text-orange-400" />
              <span>ताज़ा सरकारी भर्ती</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigate?.('jobs')}
              className="text-xs font-bold text-blue-900 dark:text-orange-400 hover:underline"
            >
              सभी देखें
            </button>
          </div>

          {jobs.length === 0 ? (
            <p className="text-sm text-slate-500 py-2">
              CG Vyapam, CGPSC व अन्य भर्तियों की सूचना यहाँ नियमित अपडेट होती है।
            </p>
          ) : (
            <div className="space-y-2.5">
              {jobs.map((j) => (
                <div
                  key={j.id}
                  className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-800"
                >
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{j.title}</div>
                  {j.tag && <div className="text-xs text-slate-500 mt-0.5">{j.tag}</div>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-orange-600" />
              <span>दैनिक करेंट अफेयर्स</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigate?.('jobs')}
              className="text-xs font-bold text-blue-900 dark:text-orange-400 hover:underline"
            >
              सभी देखें
            </button>
          </div>

          {currentAffairs.length === 0 ? (
            <p className="text-sm text-slate-500 py-2">
              छत्तीसगढ़ व राष्ट्रीय करेंट अफेयर्स के महत्वपूर्ण बिंदु यहाँ पढ़ सकते हैं।
            </p>
          ) : (
            <div className="space-y-2.5">
              {currentAffairs.map((ca) => (
                <div
                  key={ca.id}
                  className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-800"
                >
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{ca.title}</div>
                  {ca.tag && <div className="text-xs text-slate-500 mt-0.5">{ca.tag}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* कैसे काम करता है */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          तैयारी कैसे शुरू करें?
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-1">
            <div className="font-bold text-blue-900 dark:text-orange-400">1. अपनी परीक्षा चुनें</div>
            <p className="text-slate-600 dark:text-slate-400">
              CG Vyapam, CGPSC या शिक्षक भर्ती का फ्री डेमो टेस्ट खोलें।
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-1">
            <div className="font-bold text-blue-900 dark:text-orange-400">2. टाइमर के साथ हल करें</div>
            <p className="text-slate-600 dark:text-slate-400">
              निर्धारित समय और नेगेटिव मार्किंग के साथ प्रश्न हल करें।
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-1">
            <div className="font-bold text-blue-900 dark:text-orange-400">3. रैंक व व्याख्या देखें</div>
            <p className="text-slate-600 dark:text-slate-400">
              सबमिट करते ही स्कोर, सही उत्तर, व्याख्या और रैंक जांचें।
            </p>
          </div>
        </div>
      </section>

      {/* फुटर */}
      <footer className="border-t border-slate-200 dark:border-slate-800 pt-6 text-xs sm:text-sm text-slate-600 dark:text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div>© {new Date().getFullYear()} {brandName}. सर्वाधिकार सुरक्षित।</div>
        <div className="flex flex-wrap items-center gap-4 font-semibold">
          <button type="button" onClick={() => setInfoModal('about')} className="hover:text-blue-900 dark:hover:text-orange-400">About</button>
          <button type="button" onClick={() => setInfoModal('contact')} className="hover:text-blue-900 dark:hover:text-orange-400">Contact</button>
          <button type="button" onClick={() => setInfoModal('privacy')} className="hover:text-blue-900 dark:hover:text-orange-400">Privacy Policy</button>
          <button type="button" onClick={() => setInfoModal('terms')} className="hover:text-blue-900 dark:hover:text-orange-400">Terms</button>
        </div>
      </footer>

      {infoModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setInfoModal(null)}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 space-y-3 border border-slate-200 dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-lg text-slate-900 dark:text-white uppercase">{infoModal}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {infoModal === 'about' && `${brandName} छत्तीसगढ़ की प्रतियोगी परीक्षाओं (CG Vyapam, CGPSC, शिक्षक भर्ती) के अभ्यर्थियों के लिए निर्मित ऑनलाइन मॉक टेस्ट व अध्ययन मंच है।`}
              {infoModal === 'contact' && 'सहायता, सुझाव या पास एक्टिवेशन के लिए हमारे आधिकारिक WhatsApp या संपर्क अनुभाग से जुड़ें।'}
              {infoModal === 'privacy' && 'हम उपयोगकर्ताओं की व्यक्तिगत जानकारी (नाम, ईमेल, टेस्ट रिकॉर्ड) केवल परीक्षा प्रगति दिखाने हेतु सुरक्षित रखते हैं और किसी तीसरे पक्ष को साझा नहीं करते।'}
              {infoModal === 'terms' && 'सभी मॉक टेस्ट और अध्ययन सामग्री केवल शैक्षणिक अभ्यास के उद्देश्य से उपलब्ध कराई गई हैं।'}
            </p>
            <button type="button" onClick={() => setInfoModal(null)} className="w-full py-2 rounded-xl bg-blue-900 text-white text-sm font-bold">
              बंद करें
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Home;
