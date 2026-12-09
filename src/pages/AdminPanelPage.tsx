import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Trash2,
  CheckCircle2,
  Lock,
  Upload,
  Briefcase,
  Newspaper,
  FileText,
  Megaphone,
  Settings,
  ClipboardList,
  PlusCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ContentResource, Profile, SiteSettings, TestItem } from '../types/database';

interface Props {
  userProfile: Profile | null;
  settings: SiteSettings;
  onSettingsUpdated: (s: SiteSettings) => void;
}

type AdminSection =
  | 'tests'
  | 'questions'
  | 'vacancy'
  | 'current-affair'
  | 'material'
  | 'ads'
  | 'settings';

export function AdminPanelPage({ userProfile, settings, onSettingsUpdated }: Props) {
  const [section, setSection] = useState<AdminSection>('tests');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // 1) Tests state
  const [tests, setTests] = useState<TestItem[]>([]);
  const [qCounts, setQCounts] = useState<Record<string, number>>({});
  const [title, setTitle] = useState('');
  const [cat, setCat] = useState('CG Vyapam');
  const [dur, setDur] = useState(60);
  const [marks, setMarks] = useState(100);
  const [neg, setNeg] = useState(0.33);
  const [paid, setPaid] = useState(false);

  // 2) Questions state
  const [tid, setTid] = useState('');
  const [qText, setQText] = useState('');
  const [oA, setOA] = useState('');
  const [oB, setOB] = useState('');
  const [oC, setOC] = useState('');
  const [oD, setOD] = useState('');
  const [ans, setAns] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [exp, setExp] = useState('');
  const [bulkJson, setBulkJson] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  // 3, 4, 5) Separate Content states (Vacancy, Current Affair, Study Material)
  const [items, setItems] = useState<ContentResource[]>([]);
  const [cTitle, setCTitle] = useState('');
  const [cSum, setCSum] = useState('');
  const [cUrl, setCUrl] = useState('');
  const [cTag, setCTag] = useState('CG Vyapam');

  // 6 & 7) Ads + Site Settings state
  const [bName, setBName] = useState(settings.brand_name);
  const [tag, setTag] = useState(settings.tagline);
  const [tick, setTick] = useState(settings.ticker_text);
  const [yt, setYt] = useState(settings.youtube_url);
  const [tg, setTg] = useState(settings.telegram_url);
  const [wa, setWa] = useState(settings.whatsapp_url);
  const [ads, setAds] = useState(settings.show_ads);
  const [adCode, setAdCode] = useState<string>((settings as any)?.ad_code || '');

  const notify = (t: string) => {
    setMsg(t);
    setTimeout(() => setMsg(''), 4500);
  };

  const fetchAll = async () => {
    const { data: t, error: tErr } = await supabase
      .from('tests')
      .select('*')
      .order('created_at', { ascending: false });

    if (tErr) {
      notify('टेस्ट लोड करने में त्रुटि: ' + tErr.message);
    } else if (t) {
      setTests(t as TestItem[]);
      if (t.length > 0) {
        setTid((prev) => prev || t[0].id);
      }
    }

    const { data: qRows } = await supabase.from('questions').select('test_id');
    if (Array.isArray(qRows)) {
      const counts: Record<string, number> = {};
      for (const row of qRows as any[]) {
        if (row?.test_id) {
          counts[row.test_id] = (counts[row.test_id] || 0) + 1;
        }
      }
      setQCounts(counts);
    }

    const { data: c } = await supabase
      .from('content_resources')
      .select('*')
      .order('created_at', { ascending: false });
    if (c) setItems(c as ContentResource[]);
  };

  useEffect(() => {
    if (userProfile?.role === 'admin') {
      fetchAll();
    }
  }, [userProfile]);

  useEffect(() => {
    if (tests.length > 0 && !tid) {
      setTid(tests[0].id);
    }
  }, [tests, tid]);

  if (!userProfile || userProfile.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto my-12 bg-white dark:bg-slate-900 p-8 rounded-2xl text-center border dark:border-slate-800">
        <Lock className="w-10 h-10 text-amber-500 mx-auto mb-2" />
        <h2 className="text-lg font-bold">केवल Admin के लिए सुरक्षित</h2>
      </div>
    );
  }

  const addTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);

    const workingPayload: Record<string, any> = {
      title: title.trim(),
      category: cat,
      duration_minutes: Number(dur),
      total_marks: Number(marks),
      negative_marking: Number(neg),
      is_paid: paid,
      is_published: true,
    };

    let created: any = null;
    let error: any = null;

    for (let attempt = 0; attempt < 10; attempt++) {
      const res = await supabase.from('tests').insert([workingPayload]).select().single();
      created = res.data;
      error = res.error;
      if (!error) break;

      const missingColMatch = error.message.match(/Could not find the '([^']+)' column/i);
      if (missingColMatch && missingColMatch[1] && missingColMatch[1] in workingPayload) {
        delete workingPayload[missingColMatch[1]];
      } else {
        break;
      }
    }

    setBusy(false);
    if (error) {
      notify('टेस्ट बनाने में त्रुटि: ' + error.message);
      return;
    }

    setTitle('');
    setPaid(false);
    await fetchAll();
    if (created?.id) setTid(created.id);
    notify(paid ? 'Paid टेस्ट जुड़ गया!' : 'Free टेस्ट जुड़ गया!');
  };

  const addQ = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tid) {
      notify('पहले टेस्ट चुनें!');
      return;
    }
    setBusy(true);
    const { error } = await supabase.from('questions').insert([
      {
        test_id: tid,
        question_text: qText.trim(),
        option_a: oA.trim(),
        option_b: oB.trim(),
        option_c: oC.trim(),
        option_d: oD.trim(),
        correct_option: ans,
        explanation: exp.trim(),
        marks: 1,
      },
    ]);
    setBusy(false);
    if (error) notify(error.message);
    else {
      setQText('');
      setOA('');
      setOB('');
      setOC('');
      setOD('');
      setExp('');
      await fetchAll();
      notify('प्रश्न जुड़ गया!');
    }
  };

  const handleBulkUpload = async () => {
    const activeTestId = tid || (tests.length > 0 ? tests[0].id : '');
    if (!activeTestId) {
      notify('कृपया पहले "टेस्ट बनाएं" सेक्शन में एक टेस्ट बनाएं!');
      return;
    }
    if (!bulkJson.trim()) {
      notify('कृपया JSON प्रश्न डेटा पेस्ट करें!');
      return;
    }

    setBulkBusy(true);
    try {
      const cleaned = bulkJson
        .trim()
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();

      const parsed = JSON.parse(cleaned);
      const list = Array.isArray(parsed) ? parsed : parsed?.questions;

      if (!Array.isArray(list) || list.length === 0) {
        notify('अमान्य JSON: कृपया प्रश्नों की Array [...] पेस्ट करें।');
        setBulkBusy(false);
        return;
      }

      const mappedRows = list.map((item: any, index: number) => {
        const optsObj = item.options || {};
        const optA = String(optsObj.A ?? item.option_a ?? '').trim();
        const optB = String(optsObj.B ?? item.option_b ?? '').trim();
        const optC = String(optsObj.C ?? item.option_c ?? '').trim();
        const optD = String(optsObj.D ?? item.option_d ?? '').trim();
        const correctVal = String(item.correct ?? item.correct_option ?? 'A')
          .trim()
          .toUpperCase();

        return {
          test_id: activeTestId,
          question_number: index + 1,
          section_name: String(item.section ?? item.subject ?? 'सामान्य').trim(),
          subject: String(item.section ?? item.subject ?? 'सामान्य').trim(),
          question_text: String(item.question ?? item.question_text ?? '').trim(),
          option_a: optA,
          option_b: optB,
          option_c: optC,
          option_d: optD,
          options: [optA, optB, optC, optD],
          correct_option: correctVal,
          explanation: String(item.explanation ?? '').trim(),
          marks: Number(item.marks ?? 1),
        };
      });

      const validRows = mappedRows.filter(
        (r) => r.question_text && r.option_a && r.option_b && r.option_c && r.option_d
      );

      if (validRows.length === 0) {
        notify('कोई वैध प्रश्न नहीं मिला। कृपया question और options A/B/C/D जाँचें।');
        setBulkBusy(false);
        return;
      }

      let rowsToInsert: Record<string, any>[] = validRows.map((r) => ({ ...r }));
      let uploadError: any = null;

      for (let attempt = 0; attempt < 12; attempt++) {
        const res = await supabase.from('questions').insert(rowsToInsert);
        uploadError = res.error;
        if (!uploadError) break;

        const missingColMatch = uploadError.message.match(/Could not find the '([^']+)' column/i);
        if (missingColMatch && missingColMatch[1]) {
          const badCol = missingColMatch[1];
          rowsToInsert = rowsToInsert.map((row) => {
            const copy = { ...row };
            delete copy[badCol];
            return copy;
          });
        } else {
          break;
        }
      }

      if (uploadError) {
        notify('अपलोड त्रुटि: ' + uploadError.message);
        setBulkBusy(false);
        return;
      }

      setBulkJson('');
      await fetchAll();
      notify(`${validRows.length} प्रश्न सफलतापूर्वक अपलोड हो गए!`);
    } catch (err: any) {
      notify('JSON पार्स त्रुटि: ' + (err?.message || 'कृपया JSON सिंटैक्स जाँचें।'));
    } finally {
      setBulkBusy(false);
    }
  };

  const addContentByType = async (
    e: React.FormEvent,
    targetType: 'vacancy' | 'current-affair' | 'material'
  ) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.from('content_resources').insert([
      {
        type: targetType,
        title: cTitle.trim(),
        summary: cSum.trim(),
        external_url: cUrl.trim() || '#',
        tag: cTag.trim(),
      },
    ]);
    setBusy(false);
    if (error) notify(error.message);
    else {
      setCTitle('');
      setCSum('');
      setCUrl('');
      notify('नया अपडेट प्रकाशित हो गया!');
      fetchAll();
    }
  };

  const saveSettingsAndAds = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);

    const basePayload: Record<string, any> = {
      ...settings,
      brand_name: bName,
      tagline: tag,
      ticker_text: tick,
      youtube_url: yt,
      telegram_url: tg,
      whatsapp_url: wa,
      show_ads: ads,
      ad_code: adCode,
    };

    const workingPayload: Record<string, any> = { ...basePayload };
    let error: any = null;

    for (let attempt = 0; attempt < 8; attempt++) {
      const res = await supabase
        .from('site_settings')
        .upsert(workingPayload, { onConflict: 'id' });
      error = res.error;
      if (!error) break;

      const missingColMatch = error.message.match(/Could not find the '([^']+)' column/i);
      if (missingColMatch && missingColMatch[1] && missingColMatch[1] in workingPayload) {
        delete workingPayload[missingColMatch[1]];
      } else {
        break;
      }
    }

    setBusy(false);
    if (error) {
      notify('सेव करने में त्रुटि: ' + error.message);
    } else {
      onSettingsUpdated(workingPayload as SiteSettings);
      notify('सेटिंग्स और विज्ञापन सेटिंग सेव हो गई!');
    }
  };

  const inp =
    'w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm';

  const sections: {
    id: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'tests', label: '1. टेस्ट बनाएं', icon: ClipboardList },
    { id: 'questions', label: '2. प्रश्न जोड़ें', icon: PlusCircle },
    { id: 'vacancy', label: '3. वैकेंसी / भर्ती', icon: Briefcase },
    { id: 'current-affair', label: '4. करेंट अफेयर्स', icon: Newspaper },
    { id: 'material', label: '5. स्टडी मटेरियल', icon: FileText },
    { id: 'ads', label: '6. विज्ञापन / Ad स्लॉट', icon: Megaphone },
    { id: 'settings', label: '7. साइट सेटिंग्स', icon: Settings },
  ];

  const filteredContent = items.filter((item) => item.type === section);

  return (
    <div className="pb-16 space-y-5">
      {/* Admin Header */}
      <div className="bg-gradient-to-r from-amber-500 to-orange-600 text-white rounded-2xl p-5 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 shrink-0"/>
          <div>
            <h1 className="text-xl font-bold">Admin कंट्रोल पैनल</h1>
            <p className="text-xs text-amber-100">
              हर सेक्शन अलग-अलग खुलता है ताकि आप आसानी से मैनेज कर सकें
            </p>
          </div>
        </div>
        <div className="text-xs bg-white/15 px-3 py-1.5 rounded-xl font-semibold">
          कुल टेस्ट: {tests.length} • कुल पोस्ट: {items.length}
        </div>
      </div>

      {/* Status Message */}
      {msg && (
        <div className="bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0"/>
          <span>{msg}</span>
        </div>
      )}

      {/* Separate Section Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
        {sections.map((sec) => {
          const Icon = sec.icon;
          const active = section === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => {
                setSection(sec.id);
                setCTitle('');
                setCSum('');
                setCUrl('');
                if (sec.id === 'tests' || sec.id === 'questions') fetchAll();
              }}
              className={`flex items-center gap-2 py-2.5 px-3.5 rounded-xl text-xs sm:text-sm font-bold border text-left transition ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0"/>
              <span className="truncate">{sec.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 1: TESTS */}
      {section === 'tests' && (
        <div className="grid md:grid-cols-2 gap-5">
          <form
            onSubmit={addTest}
            className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-3"
          >
            <h2 className="font-bold text-base">नया मॉक टेस्ट बनाएं</h2>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="टेस्ट का नाम (जैसे: CG Vyapam पटवारी सेट-1)"
              className={inp}
            />
            <div className="grid grid-cols-2 gap-2">
              <select value={cat} onChange={(e) => setCat(e.target.value)} className={inp}>
                <option value="CG Vyapam">CG Vyapam</option>
                <option value="CGPSC">CGPSC</option>
                <option value="Shikshak Bharti">शिक्षक भर्ती</option>
                <option value="CG GK Special">छत्तीसगढ़ GK</option>
              </select>
              <input
                type="number"
                value={dur}
                onChange={(e) => setDur(Number(e.target.value))}
                placeholder="मिनट"
                className={inp}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={marks}
                onChange={(e) => setMarks(Number(e.target.value))}
                placeholder="कुल अंक"
                className={inp}
              />
              <input
                type="number"
                step="0.01"
                value={neg}
                onChange={(e) => setNeg(Number(e.target.value))}
                placeholder="नेगेटिव"
                className={inp}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} />
              <span>केवल Paid छात्रों के लिए</span>
            </label>
            <button
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm"
            >
              {busy ? 'सेव हो रहा है...' : 'टेस्ट प्रकाशित करें'}
            </button>
          </form>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-2.5">
            <h2 className="font-bold text-base">उपलब्ध टेस्ट ({tests.length})</h2>
            {tests.map((t) => (
              <div
                key={t.id}
                className="flex justify-between items-center p-2.5 rounded-xl border dark:border-slate-800 text-sm"
              >
                <div>
                  <div className="font-semibold flex items-center gap-2 flex-wrap">
                    <span>{t.title}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        t.is_paid
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                      }`}
                    >
                      {t.is_paid ? 'PAID' : 'FREE'}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-semibold">
                      {qCounts[t.id] || 0} प्रश्न
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {t.category} • {t.duration_minutes}m
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from('tests').delete().eq('id', t.id);
                    fetchAll();
                  }}
                  className="text-rose-600 p-1.5"
                >
                  <Trash2 className="w-4 h-4"/>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 2: QUESTIONS */}
      {section === 'questions' && (
        <div className="space-y-6 max-w-3xl">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border-2 border-indigo-500/40 dark:border-indigo-500/30 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-indigo-600"/>
                <h2 className="font-bold">एक साथ प्रश्न अपलोड करें (Bulk JSON Paste)</h2>
              </div>
              <span className="text-xs text-slate-500">
                चयनित टेस्ट में {qCounts[tid] || 0} प्रश्न
              </span>
            </div>

            <select value={tid} onChange={(e) => setTid(e.target.value)} className={inp}>
              <option value="">-- पहले "टेस्ट बनाएं" सेक्शन से टेस्ट बनाएं --</option>
              {tests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.category}) — {qCounts[t.id] || 0} प्रश्न
                </option>
              ))}
            </select>

            <textarea
              rows={7}
              value={bulkJson}
              onChange={(e) => setBulkJson(e.target.value)}
              placeholder='[{"section":"सामान्य ज्ञान","question":"...","options":{"A":"...","B":"...","C":"...","D":"..."},"correct":"A","explanation":"..."}]'
              className={`${inp} font-mono text-xs`}
            />

            <button
              type="button"
              disabled={bulkBusy}
              onClick={handleBulkUpload}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm"
            >
              {bulkBusy ? 'अपलोड हो रहा है...' : 'Bulk प्रश्न अपलोड करें'}
            </button>
          </div>

          <form
            onSubmit={addQ}
            className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-3"
          >
            <h2 className="font-bold">एक-एक करके प्रश्न जोड़ें</h2>
            <select value={tid} onChange={(e) => setTid(e.target.value)} className={inp}>
              <option value="">-- टेस्ट चुनें --</option>
              {tests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.category})
                </option>
              ))}
            </select>
            <textarea
              required
              rows={3}
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              placeholder="प्रश्न लिखें"
              className={inp}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                required
                value={oA}
                onChange={(e) => setOA(e.target.value)}
                placeholder="विकल्प A"
                className={inp}
              />
              <input
                required
                value={oB}
                onChange={(e) => setOB(e.target.value)}
                placeholder="विकल्प B"
                className={inp}
              />
              <input
                required
                value={oC}
                onChange={(e) => setOC(e.target.value)}
                placeholder="विकल्प C"
                className={inp}
              />
              <input
                required
                value={oD}
                onChange={(e) => setOD(e.target.value)}
                placeholder="विकल्प D"
                className={inp}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={ans}
                onChange={(e) => setAns(e.target.value as 'A' | 'B' | 'C' | 'D')}
                className={inp}
              >
                <option value="A">सही उत्तर: A</option>
                <option value="B">सही उत्तर: B</option>
                <option value="C">सही उत्तर: C</option>
                <option value="D">सही उत्तर: D</option>
              </select>
              <input
                value={exp}
                onChange={(e) => setExp(e.target.value)}
                placeholder="व्याख्या (वैकल्पिक)"
                className={inp}
              />
            </div>
            <button
              disabled={busy}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm"
            >
              {busy ? 'सेव हो रहा है...' : 'प्रश्न जोड़ें'}
            </button>
          </form>
        </div>
      )}

      {/* SECTIONS 3, 4, 5: SEPARATE VACANCY / CURRENT AFFAIRS / STUDY MATERIAL */}
      {(section === 'vacancy' || section === 'current-affair' || section === 'material') && (
        <div className="grid md:grid-cols-2 gap-5">
          <form
            onSubmit={(e) => addContentByType(e, section)}
            className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-3"
          >
            <h2 className="font-bold text-base">
              {section === 'vacancy'
                ? 'नई वैकेंसी / भर्ती पोस्ट करें'
                : section === 'current-affair'
                ? 'नया करेंट अफेयर्स अपडेट डालें'
                : 'नया स्टडी मटेरियल / PDF जोड़ें'}
            </h2>
            <input
              required
              value={cTitle}
              onChange={(e) => setCTitle(e.target.value)}
              placeholder={
                section === 'vacancy'
                  ? 'भर्ती का नाम (जैसे: CG Vyapam भर्ती 2026)'
                  : section === 'current-affair'
                  ? 'करेंट अफेयर्स शीर्षक'
                  : 'नोट्स / PDF का नाम'
              }
              className={inp}
            />
            <input
              value={cTag}
              onChange={(e) => setCTag(e.target.value)}
              placeholder="टैग (जैसे: CG Vyapam, CGPSC, Railway)"
              className={inp}
            />
            <input
              value={cUrl}
              onChange={(e) => setCUrl(e.target.value)}
              placeholder="लिंक या PDF URL (वैकल्पिक)"
              className={inp}
            />
            <textarea
              required
              rows={3}
              value={cSum}
              onChange={(e) => setCSum(e.target.value)}
              placeholder="विवरण / मुख्य जानकारी लिखें"
              className={inp}
            />
            <button
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm"
            >
              {busy ? 'प्रकाशित हो रहा है...' : 'प्रकाशित करें'}
            </button>
          </form>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-2.5">
            <h2 className="font-bold text-base">
              इस सेक्शन की पोस्ट ({filteredContent.length})
            </h2>
            {filteredContent.length === 0 ? (
              <p className="text-xs text-slate-500">अभी इस सेक्शन में कोई पोस्ट नहीं है।</p>
            ) : (
              filteredContent.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between items-center p-2.5 rounded-xl border dark:border-slate-800 text-sm"
                >
                  <div>
                    <div className="font-semibold">{item.title}</div>
                    <div className="text-xs text-slate-500">{item.tag}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from('content_resources').delete().eq('id', item.id);
                      fetchAll();
                    }}
                    className="text-rose-600 p-1.5"
                  >
                    <Trash2 className="w-4 h-4"/>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SECTION 6: ADS & EARNING */}
      {section === 'ads' && (
        <form
          onSubmit={saveSettingsAndAds}
          className="max-w-2xl bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-4"
        >
          <h2 className="font-bold text-base">विज्ञापन और कमाई (Ads & Earning) सेक्शन</h2>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={ads} onChange={(e) => setAds(e.target.checked)} />
            <span>साइट पर विज्ञापन / Ad स्लॉट दिखाएं</span>
          </label>
          <div>
            <label className="block text-xs font-bold mb-1">
              AdSense / कस्टम HTML विज्ञापन कोड (वैकल्पिक)
            </label>
            <textarea
              rows={5}
              value={adCode}
              onChange={(e) => setAdCode(e.target.value)}
              placeholder="यहाँ अपना AdSense या HTML विज्ञापन कोड पेस्ट करें..."
              className={`${inp} font-mono text-xs`}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">
              Paid Pass / संपर्क WhatsApp लिंक
            </label>
            <input
              value={wa}
              onChange={(e) => setWa(e.target.value)}
              placeholder="[https://wa.me/91](https://wa.me/91)..."
              className={inp}
            />
          </div>
          <button
            disabled={busy}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm"
          >
            {busy ? 'सेव हो रहा है...' : 'विज्ञापन सेटिंग सेव करें'}
          </button>
        </form>
      )}

      {/* SECTION 7: SITE SETTINGS */}
      {section === 'settings' && (
        <form
          onSubmit={saveSettingsAndAds}
          className="max-w-2xl bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-3"
        >
          <h2 className="font-bold text-base">साइट सेटिंग्स</h2>
          <input
            value={bName}
            onChange={(e) => setBName(e.target.value)}
            placeholder="ब्रांड का नाम"
            className={inp}
          />
          <input
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            placeholder="टैगलाइन"
            className={inp}
          />
          <input
            value={tick}
            onChange={(e) => setTick(e.target.value)}
            placeholder="टिकर / सूचना संदेश"
            className={inp}
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              value={yt}
              onChange={(e) => setYt(e.target.value)}
              placeholder="YouTube URL"
              className={inp}
            />
            <input
              value={tg}
              onChange={(e) => setTg(e.target.value)}
              placeholder="Telegram URL"
              className={inp}
            />
            <input
              value={wa}
              onChange={(e) => setWa(e.target.value)}
              placeholder="WhatsApp URL"
              className={inp}
            />
          </div>
          <button
            disabled={busy}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm"
          >
            {busy ? 'सेव हो रहा है...' : 'साइट सेटिंग्स सेव करें'}
          </button>
        </form>
      )}
    </div>
  );
}

export default AdminPanelPage;
