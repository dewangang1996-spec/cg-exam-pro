import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  PlusCircle,
  FileText,
  Briefcase,
  Newspaper,
  Settings,
  Trash2,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  ContentResource,
  Profile,
  SiteSettings,
  TestItem,
} from '../types/database';

interface AdminPanelPageProps {
  userProfile: Profile | null;
  settings: SiteSettings;
  onSettingsUpdated: (settings: SiteSettings) => void;
}

type AdminTab = 'tests' | 'questions' | 'content' | 'settings';

export function AdminPanelPage({
  userProfile,
  settings,
  onSettingsUpdated,
}: AdminPanelPageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('tests');
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  // Tests state
  const [tests, setTests] = useState<TestItem[]>([]);
  const [testTitle, setTestTitle] = useState('');
  const [testCategory, setTestCategory] = useState('CGPSC');
  const [testDuration, setTestDuration] = useState(60);
  const [testTotalMarks, setTestTotalMarks] = useState(100);
  const [testNegative, setTestNegative] = useState(0.33);
  const [testIsPaid, setTestIsPaid] = useState(false);

  // Question state
  const [selectedTestId, setSelectedTestId] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctOpt, setCorrectOpt] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [explanation, setExplanation] = useState('');

  // Content hub state
  const [contents, setContents] = useState<ContentResource[]>([]);
  const [contentType, setContentType] = useState<
    'vacancy' | 'current-affair' | 'material'
  >('vacancy');
  const [contentTitle, setContentTitle] = useState('');
  const [contentSummary, setContentSummary] = useState('');
  const [contentUrl, setContentUrl] = useState('');
  const [contentTag, setContentTag] = useState('CG Vyapam');

  // Settings state
  const [brandName, setBrandName] = useState(settings.brand_name);
  const [tagline, setTagline] = useState(settings.tagline);
  const [tickerText, setTickerText] = useState(settings.ticker_text);
  const [youtubeUrl, setYoutubeUrl] = useState(settings.youtube_url);
  const [telegramUrl, setTelegramUrl] = useState(settings.telegram_url);
  const [whatsappUrl, setWhatsappUrl] = useState(settings.whatsapp_url);
  const [showAds, setShowAds] = useState(settings.show_ads);

  useEffect(() => {
    if (userProfile?.role === 'admin') {
      loadTests();
      loadContents();
    }
  }, [userProfile]);

  const showToast = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 4000);
  };

  const loadTests = async () => {
    const { data } = await supabase
      .from('tests')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) {
      const list = data as TestItem[];
      setTests(list);
      if (list.length > 0 && !selectedTestId) {
        setSelectedTestId(list[0].id);
      }
    }
  };

  const loadContents = async () => {
    const { data } = await supabase
      .from('content_resources')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setContents(data as ContentResource[]);
  };

  if (!userProfile || userProfile.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto my-12 bg-white dark:bg-slate-900 rounded-2xl p-8 text-center border border-slate-200 dark:border-slate-800 shadow-sm">
        <Lock className="w-12 h-12 text-amber-500 mx-auto mb-3" />
        <h2 className="text-xl font-bold mb-2">केवल Admin के लिए सुरक्षित</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          इस पेज को खोलने के लिए आपके अकाउंट का रोल <strong>admin</strong> होना
          आवश्यक है।
        </p>
      </div>
    );
  }

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testTitle.trim()) return;
    setLoading(true);
    const { error } = await supabase.from('tests').insert([
      {
        title: testTitle.trim(),
        category: testCategory,
        duration_minutes: Number(testDuration),
        total_marks: Number(testTotalMarks),
        negative_marking: Number(testNegative),
        is_paid: testIsPaid,
        is_published: true,
      },
    ]);
    setLoading(false);
    if (error) {
      showToast('त्रुटि: ' + error.message);
    } else {
      setTestTitle('');
      showToast('नया मॉक टेस्ट सफलतापूर्वक जुड़ गया!');
      loadTests();
    }
  };

  const handleDeleteTest = async (id: string) => {
    const { error } = await supabase.from('tests').delete().eq('id', id);
    if (!error) {
      showToast('टेस्ट हटा दिया गया।');
      loadTests();
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTestId || !questionText.trim()) return;
    setLoading(true);
    const { error } = await supabase.from('questions').insert([
      {
        test_id: selectedTestId,
        question_text: questionText.trim(),
        option_a: optA.trim(),
        option_b: optB.trim(),
        option_c: optC.trim(),
        option_d: optD.trim(),
        correct_option: correctOpt,
        explanation: explanation.trim(),
        marks: 1,
      },
    ]);
    setLoading(false);
    if (error) {
      showToast('त्रुटि: ' + error.message);
    } else {
      setQuestionText('');
      setOptA('');
      setOptB('');
      setOptC('');
      setOptD('');
      setExplanation('');
      showToast('प्रश्न सफलतापूर्वक टेस्ट में जुड़ गया!');
    }
  };

  const handleAddContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentTitle.trim()) return;
    setLoading(true);
    const { error } = await supabase.from('content_resources').insert([
      {
        type: contentType,
        title: contentTitle.trim(),
        summary: contentSummary.trim(),
        external_url: contentUrl.trim() || '#',
        tag: contentTag.trim(),
      },
    ]);
    setLoading(false);
    if (error) {
      showToast('त्रुटि: ' + error.message);
    } else {
      setContentTitle('');
      setContentSummary('');
      setContentUrl('');
      showToast('नई पोस्ट/PDF सफलतापूर्वक प्रकाशित हो गई!');
      loadContents();
    }
  };

  const handleDeleteContent = async (id: string) => {
    const { error } = await supabase
      .from('content_resources')
      .delete()
      .eq('id', id);
    if (!error) {
      showToast('पोस्ट हटा दी गई।');
      loadContents();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const updated: SiteSettings = {
      ...settings,
      brand_name: brandName.trim() || 'CG Exam Pro',
      tagline: tagline.trim(),
      ticker_text: tickerText.trim(),
      youtube_url: youtubeUrl.trim(),
      telegram_url: telegramUrl.trim(),
      whatsapp_url: whatsappUrl.trim(),
      show_ads: showAds,
    };
    const { error } = await supabase
      .from('site_settings')
      .upsert(updated, { onConflict: 'id' });
    setLoading(false);
    if (error) {
      showToast('त्रुटि: ' + error.message);
    } else {
      onSettingsUpdated(updated);
      showToast('वेबसाइट सेटिंग्स सेव हो गईं!');
    }
  };

  return (
    <div className="pb-16 space-y-6">
      <div className="bg-gradient-to-r from-amber-500 to-orange-600 text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-9 h-9 shrink-0" />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">
              Admin कंट्रोल पैनल
            </h1>
            <p className="text-xs sm:text-sm text-amber-100">
              मोबाइल से टेस्ट सीरीज, प्रश्न, वैकेंसी, PDF और वेबसाइट सेटिंग्स
              प्रबंधित करें
            </p>
          </div>
        </div>
      </div>

      {statusMsg && (
        <div className="bg-emerald-600 text-white px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2 shadow">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('tests')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold border transition ${
            activeTab === 'tests'
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <PlusCircle className="w-4 h-4" />
          <span>टेस्ट बनाएं</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('questions')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold border transition ${
            activeTab === 'questions'
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>प्रश्न जोड़ें</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('content')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold border transition ${
            activeTab === 'content'
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>वैकेंसी / PDF</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold border transition ${
            activeTab === 'settings'
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>साइट सेटिंग्स</span>
        </button>
      </div>

      {activeTab === 'tests' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleCreateTest}
            className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <h2 className="font-bold text-lg">नया मॉक टेस्ट तैयार करें</h2>
            <div>
              <label className="block text-xs font-semibold mb-1">
                टेस्ट का नाम
              </label>
              <input
                type="text"
                required
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                placeholder="जैसे: CGPSC Prelims Full Mock Test - 01"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  परीक्षा वर्ग
                </label>
                <select
                  value={testCategory}
                  onChange={(e) => setTestCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  <option value="CGPSC">CGPSC</option>
                  <option value="CG Vyapam">CG Vyapam</option>
                  <option value="Shikshak Bharti">शिक्षक भर्ती</option>
                  <option value="Hostel Warden">छात्रावास अधीक्षक</option>
                  <option value="CG GK Special">छत्तीसगढ़ GK</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  समय (मिनट में)
                </label>
                <input
                  type="number"
                  min={5}
                  value={testDuration}
                  onChange={(e) => setTestDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  कुल अंक
                </label>
                <input
                  type="number"
                  min={1}
                  value={testTotalMarks}
                  onChange={(e) => setTestTotalMarks(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  नेगेटिव मार्किंग
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={testNegative}
                  onChange={(e) => setTestNegative(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={testIsPaid}
                onChange={(e) => setTestIsPaid(e.target.checked)}
              />
              <span>केवल Premium / Paid छात्रों के लिए</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm"
            >
              {loading ? 'सेव हो रहा है...' : 'टेस्ट प्रकाशित करें'}
            </button>
          </form>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="font-bold text-lg">
              उपलब्ध टेस्ट ({tests.length})
            </h2>
            {tests.length === 0 ? (
              <p className="text-sm text-slate-500">
                अभी कोई टेस्ट नहीं बनाया गया है।
              </p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {tests.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-sm"
                  >
                    <div>
                      <div className="font-semibold">{t.title}</div>
                      <div className="text-xs text-slate-500">
                        {t.category} • {t.duration_minutes} मिनट •{' '}
                        {t.is_paid ? 'Paid' : 'Free'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteTest(t.id)}
                      className="p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 rounded-lg"
                      title="हटाएं"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'questions' && (
        <form
          onSubmit={handleAddQuestion}
          className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 max-w-3xl"
        >
          <h2 className="font-bold text-lg">टेस्ट में नया प्रश्न जोड़ें</h2>

          <div>
            <label className="block text-xs font-semibold mb-1">
              टेस्ट चुनें
            </label>
            <select
              value={selectedTestId}
              onChange={(e) => setSelectedTestId(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              <option value="">-- पहले टेस्ट चुनें --</option>
              {tests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.category})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              प्रश्न लिखें
            </label>
            <textarea
              rows={3}
              required
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="यहाँ प्रश्न टाइप या पेस्ट करें..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>

          <div className="grid grid-cols-1
