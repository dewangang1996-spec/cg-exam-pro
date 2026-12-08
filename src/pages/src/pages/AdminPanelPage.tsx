import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  PlusCircle,
  Trash2,
  BookOpen,
  Briefcase,
  Newspaper,
  FileText,
  Settings,
  CheckCircle2,
  Upload,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  CurrentAffairItem,
  Profile,
  SiteSettings,
  StudyMaterialItem,
  TestItem,
  TestType,
  VacancyItem,
} from '../types/database';

interface AdminPanelPageProps {
  userProfile: Profile | null;
  settings: SiteSettings;
  onSettingsUpdated: (s: SiteSettings) => void;
}

type AdminTab = 'tests' | 'vacancies' | 'ca' | 'materials' | 'settings';

export const AdminPanelPage: React.FC<AdminPanelPageProps> = ({
  userProfile,
  settings,
  onSettingsUpdated,
}) => {
  const [tab, setTab] = useState<AdminTab>('tests');
  const [statusMsg, setStatusMsg] = useState('');

  // Tests & Questions State
  const [tests, setTests] = useState<TestItem[]>([]);
  const [testTitle, setTestTitle] = useState('');
  const [examCategory, setExamCategory] = useState('CG Vyapam');
  const [testSubject, setTestSubject] = useState('सामान्य अध्ययन');
  const [testType, setTestType] = useState<TestType>('Full Length Test');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [marksPerQ, setMarksPerQ] = useState(1);
  const [negativeMarks, setNegativeMarks] = useState(0.25);
  const [cutoffUR, setCutoffUR] = useState(65);
  const [cutoffOBC, setCutoffOBC] = useState(60);
  const [cutoffSC, setCutoffSC] = useState(52);
  const [cutoffST, setCutoffST] = useState(48);

  // Add Question State
  const [selectedTestId, setSelectedTestId] = useState('');
  const [qSubject, setQSubject] = useState('छत्तीसगढ़ सामान्य ज्ञान');
  const [qText, setQText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctOpt, setCorrectOpt] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [bulkJson, setBulkJson] = useState('');

  // Vacancies State
  const [vacancies, setVacancies] = useState<VacancyItem[]>([]);
  const [vTitle, setVTitle] = useState('');
  const [vDept, setVDept] = useState('');
  const [vBoard, setVBoard] = useState('CG Vyapam');
  const [vPosts, setVPosts] = useState('');
  const [vQual, setVQual] = useState('');
  const [vLastDate, setVLastDate] = useState('');
  const [vApplyLink, setVApplyLink] = useState('');
  const [vPdfUrl, setVPdfUrl] = useState('');

  // Current Affairs State
  const [caList, setCaList] = useState<CurrentAffairItem[]>([]);
  const [caCategory, setCaCategory] = useState('छत्तीसगढ़ विशेष');
  const [caHeadline, setCaHeadline] = useState('');
  const [caSummary, setCaSummary] = useState('');
  const [caDetail, setCaDetail] = useState('');

  // Materials State
  const [materials, setMaterials] = useState<StudyMaterialItem[]>([]);
  const [mTitle, setMTitle] = useState('');
  const [mCat, setMCat] = useState('CG Vyapam');
  const [mSubject, setMSubject] = useState('सामान्य अध्ययन');
  const [mType, setMType] = useState<StudyMaterialItem['material_type']>('PDF Notes');
  const [mUrl, setMUrl] = useState('');
  const [uploadingPdf, setUploadingPdf] = useState(false);

  // Site Settings State
  const [siteForm, setSiteForm] = useState<SiteSettings>(settings);

  useEffect(() => {
    setSiteForm(settings);
  }, [settings]);

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 4000);
  };

  const loadAllAdminData = async () => {
    const [tRes, vRes, caRes, mRes] = await Promise.all([
      supabase.from('tests').select('*').order('created_at', { ascending: false }),
      supabase.from('vacancies').select('*').order('created_at', { ascending: false }),
      supabase.from('current_affairs').select('*').order('post_date', { ascending: false }),
      supabase.from('study_materials').select('*').order('created_at', { ascending: false }),
    ]);
    if (tRes.data) {
      const list = tRes.data as TestItem[];
      setTests(list);
      if (list.length > 0 && !selectedTestId) setSelectedTestId(list[0].id);
    }
    if (vRes.data) setVacancies(vRes.data as VacancyItem[]);
    if (caRes.data) setCaList(caRes.data as CurrentAffairItem[]);
    if (mRes.data) setMaterials(mRes.data as StudyMaterialItem[]);
  };

  useEffect(() => {
    if (userProfile?.role === 'admin') {
      loadAllAdminData();
    }
  }, [userProfile]);

  if (!userProfile || userProfile.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto p-6 rounded-2xl bg-white dark:bg-slate-900 border border-red-200 text-center space-y-2">
        <h2 className="text-lg font-extrabold text-red-600">केवल Admin के लिए सुरक्षित क्षेत्र</h2>
        <p className="text-xs text-slate-500">
          यदि आप वेबसाइट के मालिक हैं, तो Supabase के profiles टेबल में अपनी ईमेल का role &quot;admin&quot; सेट करें।
        </p>
      </div>
    );
  }

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data, error } = await supabase
      .from('tests')
      .insert({
        title: testTitle.trim(),
        exam_category: examCategory,
        subject: testSubject,
        test_type: testType,
        duration_minutes: Number(durationMinutes),
        marks_per_question: Number(marksPerQ),
        negative_marks: Number(negativeMarks),
        is_free: true,
        is_published: true,
        estimated_cutoffs: {
          UR: Number(cutoffUR),
          OBC: Number(cutoffOBC),
          SC: Number(cutoffSC),
          ST: Number(cutoffST),
        },
        created_by: userProfile.id,
      })
      .select()
      .single();

    if (!error && data) {
      setTestTitle('');
      setSelectedTestId(data.id);
      notify('नया टेस्ट सफलतापूर्वक बन गया! अब नीचे इसमें प्रश्न जोड़ें।');
      loadAllAdminData();
    }
  };

  const syncTestTotals = async (testId: string) => {
    const testObj = tests.find((t) => t.id === testId);
    const { count } = await supabase
      .from('questions')
      .select('*', { count: 'exact', head: true })
      .eq('test_id', testId);

    const totalQ = count || 0;
    const mpq = testObj?.marks_per_question || 1;
    await supabase
      .from('tests')
      .update({ total_questions: totalQ, total_marks: totalQ * mpq })
      .eq('id', testId);
  };

  const handleAddSingleQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTestId) return;

    const testObj = tests.find((t) => t.id === selectedTestId);
    const { count } = await supabase
      .from('questions')
      .select('*', { count: 'exact', head: true })
      .eq('test_id', selectedTestId);

    const nextNum = (count || 0) + 1;
    const { data: qData, error: qErr } = await supabase
      .from('questions')
      .insert({
        test_id: selectedTestId,
        question_number: nextNum,
        subject: qSubject,
        question_text: qText.trim(),
        options: [optA.trim(), optB.trim(), optC.trim(), optD.trim()],
        marks: testObj?.marks_per_question ?? 1,
        negative_marks: testObj?.negative_marks ?? 0.25,
      })
      .select()
      .single();

    if (!qErr && qData) {
      await supabase.from('question_solutions').insert({
        question_id: qData.id,
        correct_option: Number(correctOpt),
        explanation: explanation.trim(),
      });

      await syncTestTotals(selectedTestId);
      setQText('');
      setOptA('');
      setOptB('');
      setOptC('');
      setOptD('');
      setExplanation('');
      notify(`प्रश्न #${nextNum} सफलतापूर्वक जुड़ गया!`);
      loadAllAdminData();
    }
  };

  const handleBulkJsonUpload = async () => {
    if (!selectedTestId || !bulkJson.trim()) return;
    try {
      const parsed = JSON.parse(bulkJson);
      if (!Array.isArray(parsed)) throw new Error('JSON एक Array [...] होना चाहिए।');

      const testObj = tests.find((t) => t.id === selectedTestId);
      const { count } = await supabase
        .from('questions')
        .select('*', { count: 'exact', head: true })
        .eq('test_id', selectedTestId);

      let num = (count || 0) + 1;
      for (const item of parsed) {
        const { data: qData, error } = await supabase
          .from('questions')
          .insert({
            test_id: selectedTestId,
            question_number: num++,
            subject: item.subject || qSubject,
            question_text: item.question_text,
            options: item.options,
            marks: testObj?.marks_per_question ?? 1,
            negative_marks: testObj?.negative_marks ?? 0.25,
          })
          .select()
          .single();

        if (!error && qData) {
          await supabase.from('question_solutions').insert({
            question_id: qData.id,
            correct_option: Number(item.correct_option ?? 0),
            explanation: item.explanation || '',
          });
        }
      }

      await syncTestTotals(selectedTestId);
      setBulkJson('');
      notify(`${parsed.length} प्रश्न एक साथ सफलतापूर्वक जुड़ गए!`);
      loadAllAdminData();
    } catch (err: any) {
      alert('JSON फॉर्मेट गलत है: ' + err.message);
    }
  };

  const handleDeleteTest = async (id: string) => {
    await supabase.from('tests').delete().eq('id', id);
    notify('टेस्ट हटाया गया।');
    loadAllAdminData();
  };

  const handleCreateVacancy = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('vacancies').insert({
      title: vTitle.trim(),
      department: vDept.trim(),
      recruitment_board: vBoard,
      total_posts: vPosts.trim(),
      qualification: vQual.trim(),
      last_date: vLastDate.trim(),
      apply_link: vApplyLink.trim(),
      notification_pdf_url: vPdfUrl.trim(),
      status: 'Active',
      is_published: true,
    });
    if (!error) {
      setVTitle('');
      setVDept('');
      setVPosts('');
      setVQual('');
      setVLastDate('');
      setVApplyLink('');
      setVPdfUrl('');
      notify('नई वेकेंसी प्रकाशित हो गई!');
      loadAllAdminData();
    }
  };

  const handleCreateCA = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('current_affairs').insert({
      category: caCategory,
      headline: caHeadline.trim(),
      summary: caSummary.trim(),
      detailed_content: caDetail.trim() || caSummary.trim(),
      is_published: true,
    });
    if (!error) {
      setCaHeadline('');
      setCaSummary('');
      setCaDetail('');
      notify('करेंट अफेयर्स पोस्ट प्रकाशित हो गया!');
      loadAllAdminData();
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    const filePath = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
    const { error } = await supabase.storage.from('study-materials').upload(filePath, file);
    if (!error) {
      const { data } = supabase.storage.from('study-materials').getPublicUrl(filePath);
      setMUrl(data.publicUrl);
      notify('PDF फाइल अपलोड हो गई! अब नीचे Save बटन दबाएं।');
    } else {
      alert('अपलोड त्रुटि: ' + error.message);
    }
    setUploadingPdf(false);
  };

  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('study_materials').insert({
      title: mTitle.trim(),
      exam_category: mCat,
      subject: mSubject,
      material_type: mType,
      file_url: mUrl.trim(),
      is_free: true,
      is_published: true,
    });
    if (!error) {
      setMTitle('');
      setMUrl('');
      notify('स्टडी मटेरियल प्रकाशित हो गया!');
      loadAllAdminData();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data, error } = await supabase
      .from('site_settings')
      .update({
        brand_name: siteForm.brand_name,
        tagline: siteForm.tagline,
        ticker_text: siteForm.ticker_text,
        youtube_url: siteForm.youtube_url,
        telegram_url: siteForm.telegram_url,
        whatsapp_url: siteForm.whatsapp_url,
      })
      .eq('id', 1)
      .select()
      .single();

    if (!error && data) {
      onSettingsUpdated(data as SiteSettings);
      notify('वेबसाइट सेटिंग्स अपडेट हो गईं!');
    }
  };

  return (
    <div className="space-y-5 pb-20">
      <div className="rounded-2xl bg-slate-900 text-white p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold flex items-center gap-2 text-amber-400">
            <ShieldCheck className="w-6 h-6" />
            <span>Master Admin Control Panel</span>
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            बिना किसी कोडिंग के सीधे मोबाइल से टेस्ट, प्रश्न, वेकेंसी और PDF अपलोड करें।
          </p>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold flex items-center gap-2 shadow">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Admin Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { key: 'tests' as AdminTab, label: 'Test & Questions', icon: <BookOpen className="w-4 h-4" /> },
          { key: 'vacancies' as AdminTab, label: 'Vacancy', icon: <Briefcase className="w-4 h-4" /> },
          { key: 'ca' as AdminTab, label: 'Current Affairs', icon: <Newspaper className="w-4 h-4" /> },
          { key: 'materials' as AdminTab, label: 'PDF Notes', icon: <FileText className="w-4 h-4" /> },
          { key: 'settings' as AdminTab, label: 'Site Settings', icon: <Settings className="w-4 h-4" /> },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap transition ${
              tab === t.key
                ? 'bg-blue-700 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: TESTS & QUESTIONS */}
      {tab === 'tests' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateTest}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4"
          >
            <h3 className="font-extrabold text-base flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-blue-700" />
              <span>1. नया ऑनलाइन टेस्ट बनाएं</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                required
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                placeholder="टेस्ट का नाम (जैसे: CG Vyapam मॉक टेस्ट - 01)"
                className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
              />
              <select
                value={examCategory}
                onChange={(e) => setExamCategory(e.target.value)}
                className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
              >
                <option value="CG Vyapam">CG Vyapam</option>
                <option value="CGPSC">CGPSC</option>
                <option value="CG TET / CTET">CG TET / CTET</option>
                <option value="Railway & SSC">Railway & SSC</option>
              </select>
              <input
                value={testSubject}
                onChange={(e) => setTestSubject(e.target.value)}
                placeholder="मुख्य विषय"
                className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
              />
              <select
                value={testType}
                onChange={(e) => setTestType(e.target.value as TestType)}
                className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
              >
                <option value="Full Length Test">Full Length Test</option>
                <option value="Subject-wise Test">Subject-wise Test</option>
                <option value="Daily Quiz">Daily Quiz</option>
                <option value="Previous Year Paper">Previous Year Paper</option>
              </select>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-7 gap-2 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-500">समय (मिनट)</label>
                <input
                  type="number"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500">सही अंक</label>
                <input
                  type="number"
                  step="0.25"
                  value={marksPerQ}
                  onChange={(e) => setMarksPerQ(Number(e.target.value))}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500">निगेटिव अंक</label>
                <input
                  type="number"
                  step="0.05"
                  value={negativeMarks}
                  onChange={(e) => setNegativeMarks(Number(e.target.value))}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500">UR कट-ऑफ</label>
                <input
                  type="number"
                  value={cutoffUR}
                  onChange={(e) => setCutoffUR(Number(e.target.value))}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500">OBC कट-ऑफ</label>
                <input
                  type="number"
                  value={cutoffOBC}
                  onChange={(e) => setCutoffOBC(Number(e.target.value))}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500">SC कट-ऑफ</label>
                <input
                  type="number"
                  value={cutoffSC}
                  onChange={(e) => setCutoffSC(Number(e.target.value))}
                  className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500">ST कट-ऑफ</label>
                <input
                  type="number"
                  value={cutoffST}
                  onChange={(e) => setCutoffST(Number(e.target.va
