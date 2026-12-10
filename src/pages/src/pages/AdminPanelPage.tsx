import React, { useState } from 'react';
import {
  createTestWithBulkQuestions,
  type BulkQuestionInput,
  type CreateTestPayload,
} from '../services/examService';

export default function AdminPanelPage() {
  const [form, setForm] = useState<CreateTestPayload>({
    corner: 'CG Vyapam',
    title: '',
    testType: 'full_test',
    accessType: 'free',
    price: 0,
    duration: 120,
    positiveMarks: 1,
    negativeMarks: 0.25,
    isPublished: true,
  });

  const [rawJson, setRawJson] = useState('');
  const [questions, setQuestions] = useState<BulkQuestionInput[]>([]);
  const [status, setStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleParseBulk = () => {
    setStatus('');
    try {
      const parsed = JSON.parse(rawJson);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        setStatus('कृपया प्रश्नों की valid JSON array पेस्ट करें।');
        return;
      }
      setQuestions(parsed);
      setStatus(`${parsed.length} प्रश्न लोड हो गए हैं।`);
    } catch {
      setStatus('JSON फॉर्मेट गलत है। कृपया commas और quotes जांचें।');
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setStatus('कृपया टेस्ट का शीर्षक (Title) लिखें।');
      return;
    }
    if (questions.length === 0) {
      setStatus('पहले कम से कम 1 या अधिक प्रश्न लोड करें।');
      return;
    }

    setSubmitting(true);
    setStatus('');
    try {
      await createTestWithBulkQuestions(form, questions);
      setStatus('टेस्ट और सभी प्रश्न सफलतापूर्वक पब्लिश हो गए!');
      setForm({ ...form, title: '' });
      setRawJson('');
      setQuestions([]);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setStatus(`त्रुटि: ${message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6 my-6 bg-slate-900 text-white rounded-xl">
      <h1 className="text-2xl font-bold text-amber-400 mb-4">
        Admin Panel — Test & Bulk Question Upload
      </h1>

      <form onSubmit={handlePublish} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-800 p-4 rounded-lg">
          <div>
            <label className="block text-xs text-slate-300 mb-1">Exam Corner</label>
            <select
              className="w-full p-2 rounded bg-slate-700"
              value={form.corner}
              onChange={(e) => setForm({ ...form, corner: e.target.value })}
            >
              <option value="CGPSC">CGPSC</option>
              <option value="CG Vyapam">CG Vyapam</option>
              <option value="State Other Exams">State Other Exams</option>
              <option value="Central Exams">Central Exams</option>
              <option value="Teaching Exams">Teaching Exams</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Test Type</label>
            <select
              className="w-full p-2 rounded bg-slate-700"
              value={form.testType}
              onChange={(e) =>
                setForm({
                  ...form,
                  testType: e.target.value as CreateTestPayload['testType'],
                })
              }
            >
              <option value="full_test">Full Test</option>
              <option value="mock_test">Mock Test</option>
              <option value="quiz">Quiz</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Access Type</label>
            <select
              className="w-full p-2 rounded bg-slate-700"
              value={form.accessType}
              onChange={(e) =>
                setForm({
                  ...form,
                  accessType: e.target.value as CreateTestPayload['accessType'],
                })
              }
            >
              <option value="free">Free Test</option>
              <option value="paid">Paid Test</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs text-slate-300 mb-1">Test Title</label>
            <input
              type="text"
              placeholder="उदा. CG Vyapam Full Mock Test 01"
              className="w-full p-2 rounded bg-slate-700"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          {form.accessType === 'paid' && (
            <div>
              <label className="block text-xs text-slate-300 mb-1">Price (₹)</label>
              <input
                type="number"
                min={1}
                className="w-full p-2 rounded bg-slate-700"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
              />
            </div>
          )}

          <div>
            <label className="block text-xs text-slate-300 mb-1">Duration (Minutes)</label>
            <input
              type="number"
              min={1}
              className="w-full p-2 rounded bg-slate-700"
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })}
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Positive Marks</label>
            <input
              type="number"
              step="0.25"
              className="w-full p-2 rounded bg-slate-700"
              value={form.positiveMarks}
              onChange={(e) =>
                setForm({ ...form, positiveMarks: Number(e.target.value) })
              }
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Negative Marks</label>
            <input
              type="number"
              step="0.05"
              className="w-full p-2 rounded bg-slate-700"
              value={form.negativeMarks}
              onChange={(e) =>
                setForm({ ...form, negativeMarks: Number(e.target.value) })
              }
            />
          </div>
        </div>

        <div className="bg-slate-800 p-4 rounded-lg">
          <label className="block text-sm font-semibold mb-2">
            Bulk Questions (एक साथ 100+ प्रश्न JSON Array में पेस्ट करें)
          </label>
          <textarea
            rows={9}
            className="w-full p-3 rounded bg-slate-950 text-green-400 font-mono text-xs"
            placeholder='[{"question_hi":"प्रश्न...","option_a":"A","option_b":"B","option_c":"C","option_d":"D","correct_option":"A","explanation_hi":"हल..."}]'
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
          />

          <div className="flex flex-wrap gap-3 mt-3">
            <button
              type="button"
              onClick={handleParseBulk}
              className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded font-semibold"
            >
              प्रश्न लोड करें ({questions.length})
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-6 py-2 rounded font-bold disabled:opacity-50"
            >
              {submitting ? 'पब्लिश हो रहा है...' : 'टेस्ट पब्लिश करें'}
            </button>
          </div>
        </div>

        {status && (
          <div className="bg-slate-800 border border-amber-400/40 text-amber-300 p-3 rounded text-sm">
            {status}
          </div>
        )}
      </form>
    </div>
  );
}
