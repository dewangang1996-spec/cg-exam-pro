import React, { useState } from 'react';
import {
  createUnifiedTestWithQuestions,
  type BulkQuestionInput,
  type CreateUnifiedTestPayload,
} from '../services/examService';

const CORNER_OPTIONS: Array<{
  slug: CreateUnifiedTestPayload['cornerSlug'];
  name: string;
}> = [
  { slug: 'cgpsc', name: 'CGPSC' },
  { slug: 'cg-vyapam', name: 'CG Vyapam' },
  { slug: 'state-other-exams', name: 'State Other Exams' },
  { slug: 'central-exams', name: 'Central Exams' },
  { slug: 'teaching-exams', name: 'Teaching Exams' },
];

const SAMPLE_BULK_JSON = `[
  {
    "question_hi": "छत्तीसगढ़ में कुल कितने संभाग हैं?",
    "option_a": "3",
    "option_b": "4",
    "option_c": "5",
    "option_d": "6",
    "correct_option": "C",
    "explanation_hi": "छत्तीसगढ़ में वर्तमान में 5 संभाग हैं।",
    "subject": "CG GK"
  }
]`;

export default function AdminPanelPage() {
  const [form, setForm] = useState<CreateUnifiedTestPayload>({
    cornerSlug: 'cg-vyapam',
    cornerName: 'CG Vyapam',
    title: '',
    description: '',
    testCategory: 'mock_test',
    isPaid: false,
    price: 0,
    durationMinutes: 60,
    positiveMarks: 1,
    negativeMarks: 0.25,
    isPublished: true,
  });

  const [rawJson, setRawJson] = useState('');
  const [questions, setQuestions] = useState<BulkQuestionInput[]>([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCornerChange = (slug: CreateUnifiedTestPayload['cornerSlug']) => {
    const found = CORNER_OPTIONS.find((c) => c.slug === slug);
    setForm((prev) => ({
      ...prev,
      cornerSlug: slug,
      cornerName: found ? found.name : 'CG Vyapam',
    }));
  };

  const handleCategoryChange = (category: CreateUnifiedTestPayload['testCategory']) => {
    setForm((prev) => ({
      ...prev,
      testCategory: category,
      isPaid: category === 'free_test' ? false : prev.isPaid,
      price: category === 'free_test' ? 0 : prev.price,
    }));
  };

  const handleLoadBulk = () => {
    setStatus('');
    try {
      const parsed = JSON.parse(rawJson);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        setStatus('कृपया कम से कम 1 प्रश्न की valid JSON Array [...] पेस्ट करें।');
        return;
      }
      setQuestions(parsed);
      setStatus(`${parsed.length} प्रश्न सफलतापूर्वक लोड हो गए हैं। अब "टेस्ट पब्लिश करें" दबाएं।`);
    } catch {
      setStatus('JSON फॉर्मेट में गलती है। कृपया commas, double quotes (" ") और brackets [ ] चेक करें।');
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setStatus('कृपया टेस्ट का नाम लिखें।');
      return;
    }
    if (questions.length === 0) {
      setStatus('पहले Bulk Questions बॉक्स में प्रश्न पेस्ट करके "प्रश्न लोड करें" दबाएं।');
      return;
    }

    setLoading(true);
    setStatus('');
    try {
      await createUnifiedTestWithQuestions(form, questions);
      setStatus(`"${form.title}" (${questions.length} प्रश्न) सफलतापूर्वक पब्लिश हो गया!`);
      setForm((prev) => ({ ...prev, title: '', description: '' }));
      setRawJson('');
      setQuestions([]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'कुछ त्रुटि हुई है';
      setStatus(`Error: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 my-6 bg-slate-900 text-white rounded-2xl border border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-amber-400">
            Admin Panel — Test, Quiz & Bulk Questions
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Mock Test, Full Test, Free Test या Quiz बनाएं और एक साथ 100+ प्रश्न अपलोड करें
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRawJson(SAMPLE_BULK_JSON)}
          className="text-xs bg-slate-800 hover:bg-slate-700 text-amber-300 px-3 py-1.5 rounded-lg border border-slate-700"
        >
          Sample JSON भरें
        </button>
      </div>

      <form onSubmit={handlePublish} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-slate-800/80 p-4 rounded-xl">
          <div>
            <label className="block text-xs text-slate-300 mb-1">Exam Corner</label>
            <select
              className="w-full p-2.5 rounded-lg bg-slate-700 text-white text-sm"
              value={form.cornerSlug}
              onChange={(e) =>
                handleCornerChange(e.target.value as CreateUnifiedTestPayload['cornerSlug'])
              }
            >
              {CORNER_OPTIONS.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Test / Quiz Type</label>
            <select
              className="w-full p-2.5 rounded-lg bg-slate-700 text-white text-sm"
              value={form.testCategory}
              onChange={(e) =>
                handleCategoryChange(e.target.value as CreateUnifiedTestPayload['testCategory'])
              }
            >
              <option value="mock_test">Mock Test</option>
              <option value="full_test">Full Test</option>
              <option value="free_test">Free Test</option>
              <option value="quiz">Quiz</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Free / Purchase Mode</label>
            <select
              disabled={form.testCategory === 'free_test'}
              className="w-full p-2.5 rounded-lg bg-slate-700 text-white text-sm disabled:opacity-60"
              value={form.isPaid ? 'paid' : 'free'}
              onChange={(e) => {
                const paid = e.target.value === 'paid';
                setForm((prev) => ({
                  ...prev,
                  isPaid: paid,
                  price: paid ? prev.price || 49 : 0,
                }));
              }}
            >
              <option value="free">Free (मुफ्त)</option>
              <option value="paid">Paid / Purchase (खरीदने योग्य)</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs text-slate-300 mb-1">टेस्ट / क्विज़ का नाम</label>
            <input
              type="text"
              placeholder="उदा. CG Vyapam Full Test 01 या Daily CG Quiz"
              className="w-full p-2.5 rounded-lg bg-slate-700 text-white text-sm"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            />
          </div>

          {form.isPaid && form.testCategory !== 'free_test' ? (
            <div>
              <label className="block text-xs text-slate-300 mb-1">कीमत (₹)</label>
              <input
                type="number"
                min={1}
                className="w-full p-2.5 rounded-lg bg-slate-700 text-white text-sm"
                value={form.price}
                onChange={(e) => setForm((prev) => ({ ...prev, price: Number(e.target.value) }))}
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs text-slate-300 mb-1">Status</label>
              <select
                className="w-full p-2.5 rounded-lg bg-slate-700 text-white text-sm"
                value={form.isPublished ? 'published' : 'draft'}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, isPublished: e.target.value === 'published' }))
                }
              >
                <option value="published">Published (Live)</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs text-slate-300 mb-1">समय (Minutes)</label>
            <input
              type="number"
              min={1}
              className="w-full p-2.5 rounded-lg bg-slate-700 text-white text-sm"
              value={form.durationMinutes}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, durationMinutes: Number(e.target.value) }))
              }
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">सही उत्तर के अंक (+)</label>
            <input
              type="number"
              step="0.25"
              className="w-full p-2.5 rounded-lg bg-slate-700 text-white text-sm"
              value={form.positiveMarks}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, positiveMarks: Number(e.target.value) }))
              }
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">नेगेटिव मार्किंग (-)</label>
            <input
              type="number"
              step="0.05"
              className="w-full p-2.5 rounded-lg bg-slate-700 text-white text-sm"
              value={form.negativeMarks}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, negativeMarks: Number(e.target.value) }))
              }
            />
          </div>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-xl">
          <label className="block text-sm font-semibold mb-2">
            Bulk Questions JSON (100 या जितने चाहें उतने प्रश्न एक साथ पेस्ट करें)
          </label>
          <textarea
            rows={10}
            className="w-full p-3 rounded-xl bg-slate-950 text-emerald-400 font-mono text-xs border border-slate-700"
            placeholder={SAMPLE_BULK_JSON}
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
          />

          <div className="flex flex-wrap gap-3 mt-3">
            <button
              type="button"
              onClick={handleLoadBulk}
              className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold"
            >
              प्रश्न लोड करें ({questions.length} Loaded)
            </button>

            <button
              type="submit"
              disabled={loading}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-6 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50"
            >
              {loading ? 'पब्लिश हो रहा है...' : 'टेस्ट पब्लिश करें'}
            </button>
          </div>
        </div>

        {status && (
          <div className="bg-slate-800 border border-amber-400/40 text-amber-300 p-3.5 rounded-xl text-sm">
            {status}
          </div>
        )}
      </form>
    </div>
  );
}
