import React, { useEffect, useState } from 'react';
import { ShieldCheck, Trash2, CheckCircle2, Lock, Upload } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ContentResource, Profile, SiteSettings, TestItem } from '../types/database';

interface Props {
  userProfile: Profile | null;
  settings: SiteSettings;
  onSettingsUpdated: (s: SiteSettings) => void;
}

export function AdminPanelPage({ userProfile, settings, onSettingsUpdated }: Props) {
  const [tab, setTab] = useState<'tests' | 'questions' | 'content' | 'settings'>('tests');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const [tests, setTests] = useState<TestItem[]>([]);
  const [title, setTitle] = useState('');
  const [cat, setCat] = useState('CGPSC');
  const [dur, setDur] = useState(60);
  const [marks, setMarks] = useState(100);
  const [neg, setNeg] = useState(0.33);
  const [paid, setPaid] = useState(false);

  const [tid, setTid] = useState('');
  const [qText, setQText] = useState('');
  const [oA, setOA] = useState('');
  const [oB, setOB] = useState('');
  const [oC, setOC] = useState('');
  const [oD, setOD] = useState('');
  const [ans, setAns] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [exp, setExp] = useState('');

  // Bulk JSON Upload state (up to 150+ questions at once)
  const [bulkJson, setBulkJson] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  const [items, setItems] = useState<ContentResource[]>([]);
  const [cType, setCType] = useState<'vacancy' | 'current-affair' | 'material'>('vacancy');
  const [cTitle, setCTitle] = useState('');
  const [cSum, setCSum] = useState('');
  const [cUrl, setCUrl] = useState('');
  const [cTag, setCTag] = useState('CG Vyapam');

  const [bName, setBName] = useState(settings.brand_name);
  const [tag, setTag] = useState(settings.tagline);
  const [tick, setTick] = useState(settings.ticker_text);
  const [yt, setYt] = useState(settings.youtube_url);
  const [tg, setTg] = useState(settings.telegram_url);
  const [wa, setWa] = useState(settings.whatsapp_url);
  const [ads, setAds] = useState(settings.show_ads);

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

    const basePayload = {
      title: title.trim(),
      category: cat,
      duration_minutes: Number(dur),
      total_marks: Number(marks),
      negative_marking: Number(neg),
    };

    let { data: created, error } = await supabase
      .from('tests')
      .insert([{ ...basePayload, is_paid: paid, is_published: true }])
      .select()
      .single();

    if (
      error &&
      (error.message.includes('is_paid') ||
        error.message.includes('is_published') ||
        error.message.includes('schema cache'))
    ) {
      const fallback = await supabase
        .from('tests')
        .insert([basePayload])
        .select()
        .single();
      created = fallback.data;
      error = fallback.error;
    }

    setBusy(false);
    if (error) {
      notify('टेस्ट बनाने में त्रुटि: ' + error.message);
      return;
    }

    setTitle('');
    setPaid(false);
    await fetchAll();
    if (created?.id) {
      setTid(created.id);
    }
    notify('टेस्ट जुड़ गया और अपने आप चुन लिया गया है!');
  };

  const addQ = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tid) {
      notify('पहले ऊपर से टेस्ट चुनें!');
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
      notify('प्रश्न जुड़ गया!');
    }
  };

  const handleBulkUpload = async () => {
    const activeTestId = tid || (tests.length > 0 ? tests[0].id : '');
    if (!activeTestId) {
      notify('कृपया पहले "टेस्ट बनाएं" टैब में जाकर एक टेस्ट बनाएं!');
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

      const rowsToInsert = list.map((item: any, index: number) => {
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

      const validRows = rowsToInsert.filter(
        (r) => r.question_text && r.option_a && r.option_b && r.option_c && r.option_d
      );

      if (validRows.length === 0) {
        notify('कोई वैध प्रश्न नहीं मिला। कृपया question और options A/B/C/D जाँचें।');
        setBulkBusy(false);
        return;
      }

      const { error } = await supabase.from('questions').insert(validRows);

      if (error) {
        const fallbackRows = validRows.map((r) => ({
          test_id: r.test_id,
          question_text: r.question_text,
          option_a: r.option_a,
          option_b: r.option_b,
          option_c: r.option_c,
          option_d: r.option_d,
          correct_option: r.correct_option,
          explanation: r.explanation,
          marks: r.marks,
        }));
        const fallbackRes = await supabase.from('questions').insert(fallbackRows);
        if (fallbackRes.error) {
          notify('अपलोड त्रुटि: ' + fallbackRes.error.message);
          setBulkBusy(false);
          return;
        }
      }

      setBulkJson('');
      notify(`${validRows.length} प्रश्न सफलतापूर्वक अपलोड हो गए!`);
    } catch (err: any) {
      notify('JSON पार्स त्रुटि: ' + (err?.message || 'कृपया JSON सिंटैक्स जाँचें।'));
    } finally {
      setBulkBusy(false);
    }
  };

  const addContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.from('content_resources').insert([
      {
        type: cType,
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
      notify('पोस्ट प्रकाशित!');
      fetchAll();
    }
  };

  const saveSet = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const upd: SiteSettings = {
      ...settings,
      brand_name: bName,
      tagline: tag,
      ticker_text: tick,
      youtube_url: yt,
      telegram_url: tg,
      whatsapp_url: wa,
      show_ads: ads,
    };
    const { error } = await supabase.from('site_settings').upsert(upd, { onConflict: 'id' });
    setBusy(false);
    if (error) notify(error.message);
    else {
      onSettingsUpdated(upd);
      notify('सेटिंग्स सेव!');
    }
  };

  const inp = 'w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm';

  return (
    <div className="pb-16 space-y-5">
      <div className="bg-gradient-to-r from-amber-500 to-orange-600 text-white rounded-2xl p-5 flex items-center gap-3">
        <ShieldCheck className="w-8 h-8"/>
        <div>
          <h1 className="text-xl font-bold">Admin कंट्रोल पैनल</h1>
          <p className="text-xs text-amber-100">टेस्ट, प्रश्न, वैकेंसी, PDF और सेटिंग्स प्रबंधित करें</p>
        </div>
      </div>

      {msg && (
        <div className="bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4"/>
          <span>{msg}</span>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(['tests', 'questions', 'content', 'settings'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setTab(k);
              if (k === 'questions') fetchAll();
            }}
            className={`py-2 px-3 rounded-xl text-sm font-semibold border ${
              tab === k
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white dark:bg-slate-900 dark:border-slate-800'
            }`}
          >
            {k === 'tests'
              ? 'टेस्ट बनाएं'
              : k === 'questions'
              ? 'प्रश्न जोड़ें'
              : k === 'content'
              ? 'वैकेंसी / PDF'
              : 'साइट सेटिंग्स'}
          </button>
        ))}
      </div>

      {tab === 'tests' && (
        <div className="grid md:grid-cols-2 gap-5">
          <form onSubmit={addTest} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-3">
            <h2 className="font-bold">नया मॉक टेस्ट</h2>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="टेस्ट का नाम"
              className={inp}
            />
            <div className="grid grid-cols-2 gap-2">
              <select value={cat} onChange={(e) => setCat(e.target.value)} className={inp}>
                <option value="CGPSC">CGPSC</option>
                <option value="CG Vyapam">CG Vyapam</option>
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
            <button disabled={busy} className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm">
              {busy ? 'सेव हो रहा है...' : 'टेस्ट प्रकाशित करें'}
            </button>
          </form>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-2">
            <h2 className="font-bold">उपलब्ध टेस्ट ({tests.length})</h2>
            {tests.map((t) => (
              <div
                key={t.id}
                className="flex justify-between items-center p-2.5 rounded-xl border dark:border-slate-800 text-sm"
              >
                <div>
                  <div className="font-semibold flex items-center gap-2">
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

      {tab === 'questions' && (
        <div className="space-y-6 max-w-3xl">
          {/* Bulk JSON Paste Box (Up to 150+ questions at once) */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border-2 border-indigo-500/40 dark:border-indigo-500/30 space-y-3 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-extrabold text-base flex items-center gap-2 text-indigo-700 dark:text-indigo-400">
                <Upload className="w-5 h-5"/>
                <span>एक साथ प्रश्न अपलोड करें (Bulk JSON Paste — 150 तक)</span>
              </h2>
            </div>

            <select required value={tid} onChange={(e) => setTid(e.target.value)} className={inp}>
              <option value="">
                {tests.length === 0
                  ? '-- पहले "टेस्ट बनाएं" टैब से टेस्ट बनाएं --'
                  : '-- टेस्ट चुनें --'}
              </option>
              {tests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.category})
                </option>
              ))}
            </select>

            <textarea
              rows={8}
              value={bulkJson}
              onChange={(e) => setBulkJson(e.target.value)}
              placeholder='यहाँ AI से मिला शुद्ध JSON Array [...] पेस्ट करें (जैसे 15 या 150 प्रश्नों का डेटा)...'
              className={`${inp} font-mono text-xs`}
            />

            <button
              type="button"
              disabled={bulkBusy}
              onClick={handleBulkUpload}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4"/>
              <span>{bulkBusy ? 'प्रश्न अपलोड हो रहे हैं...' : 'एक साथ सभी प्रश्न अपलोड करें'}</span>
            </button>
          </div>

          {/* Single Question Form */}
          <form
            onSubmit={addQ}
            className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-3"
          >
            <h2 className="font-bold">या एक-एक करके नया प्रश्न जोड़ें</h2>
            <textarea
              rows={2}
              required
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              placeholder="प्रश्न लिखें..."
              className={inp}
            />
            <div className="grid sm:grid-cols-2 gap-2">
              <input required value={oA} onChange={(e) => setOA(e.target.value)} placeholder="विकल्प A" className={inp} />
              <input required value={oB} onChange={(e) => setOB(e.target.value)} placeholder="विकल्प B" className={inp} />
              <input required value={oC} onChange={(e) => setOC(e.target.value)} placeholder="विकल्प C" className={inp} />
              <input required value={oD} onChange={(e) => setOD(e.target.value)} placeholder="विकल्प D" className={inp} />
            </div>
            <div className="grid sm:grid-cols-3 gap-2">
              <select
                value={ans}
                onChange={(e) => setAns(e.target.value as 'A' | 'B' | 'C' | 'D')}
                className={inp}
              >
                <option value="A">सही: A</option>
                <option value="B">सही: B</option>
                <option value="C">सही: C</option>
                <option value="D">सही: D</option>
              </select>
              <input
                value={exp}
                onChange={(e) => setExp(e.target.value)}
                placeholder="व्याख्या (वैकल्पिक)"
                className={`${inp} sm:col-span-2`}
              />
            </div>
            <button disabled={busy} className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm">
              प्रश्न जोड़ें
            </button>
          </form>
        </div>
      )}

      {tab === 'content' && (
        <div className="grid md:grid-cols-2 gap-5">
          <form onSubmit={addContent} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-3">
            <h2 className="font-bold">वैकेंसी / करेंट अफेयर्स / PDF डालें</h2>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={cType}
                onChange={(e) => setCType(e.target.value as 'vacancy' | 'current-affair' | 'material')}
                className={inp}
              >
                <option value="vacancy">सरकारी वैकेंसी</option>
                <option value="current-affair">करेंट अफेयर्स</option>
                <option value="material">स्टडी PDF</option>
              </select>
              <input value={cTag} onChange={(e) => setCTag(e.target.value)} placeholder="विभाग/टैग" className={inp} />
            </div>
            <input required value={cTitle} onChange={(e) => setCTitle(e.target.value)} placeholder="शीर्षक" className={inp} />
            <textarea rows={2} required value={cSum} onChange={(e) => setCSum(e.target.value)} placeholder="संक्षिप्त विवरण" className={inp} />
            <input value={cUrl} onChange={(e) => setCUrl(e.target.value)} placeholder="PDF या आवेदन लिंक (https://...)" className={inp} />
            <button disabled={busy} className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm">
              प्रकाशित करें
            </button>
          </form>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-2">
            <h2 className="font-bold">प्रकाशित पोस्ट ({items.length})</h2>
            {items.map((it) => (
              <div
                key={it.id}
                className="flex justify-between items-center p-2.5 rounded-xl border dark:border-slate-800 text-sm"
              >
                <div>
                  <div className="font-semibold">{it.title}</div>
                  <div className="text-xs text-slate-500">
                    {it.type} • {it.tag}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from('content_resources').delete().eq('id', it.id);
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

      {tab === 'settings' && (
        <form onSubmit={saveSet} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-3 max-w-xl">
          <h2 className="font-bold">वेबसाइट सेटिंग्स</h2>
          <input value={bName} onChange={(e) => setBName(e.target.value)} placeholder="वेबसाइट नाम" className={inp} />
          <input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="टैगलाइन" className={inp} />
          <input value={tick} onChange={(e) => setTick(e.target.value)} placeholder="सूचना पट्टी (Ticker)" className={inp} />
          <input value={yt} onChange={(e) => setYt(e.target.value)} placeholder="YouTube URL" className={inp} />
          <input value={tg} onChange={(e) => setTg(e.target.value)} placeholder="Telegram URL" className={inp} />
          <input value={wa} onChange={(e) => setWa(e.target.value)} placeholder="WhatsApp URL" className={inp} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={ads} onChange={(e) => setAds(e.target.checked)} />
            <span>विज्ञापन दिखाएं</span>
          </label>
          <button disabled={busy} className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm">
            सेव करें
          </button>
        </form>
      )}
    </div>
  );
}

export default AdminPanelPage;
