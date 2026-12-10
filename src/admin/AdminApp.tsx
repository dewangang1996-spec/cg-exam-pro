import React, { useState } from 'react';
import AdminPanelPage from '../pages/AdminPanelPage';

type AdminTab = 'create_test' | 'guide';

export default function AdminApp() {
  const [activeTab, setActiveTab] = useState<AdminTab>('create_test');

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="border-b border-slate-800 bg-slate-900 px-4 py-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs uppercase tracking-wider text-amber-400 font-bold">
              CG Exam Pro • Admin Console
            </span>
            <h2 className="text-lg font-bold">परीक्षा व टेस्ट प्रबंधन (Admin Control)</h2>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('create_test')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                activeTab === 'create_test'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              टेस्ट और 100+ प्रश्न जोड़ें
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                activeTab === 'guide'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              Bulk JSON Format
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'create_test' ? (
        <AdminPanelPage />
      ) : (
        <div className="max-w-5xl mx-auto p-6 my-6 bg-slate-900 rounded-xl border border-slate-800">
          <h3 className="text-xl font-bold text-amber-400 mb-3">
            एक साथ 100+ प्रश्न अपलोड करने का JSON फॉर्मेट
          </h3>
          <p className="text-sm text-slate-300 mb-3">
            प्रश्नों को इस JSON array format में बनाकर{' '}
            <strong>Admin Panel</strong> के box mein paste karein:
          </p>
          <pre className="bg-slate-950 p-4 rounded-lg text-xs text-green-400 overflow-x-auto">
{`[
  {
    "question_hi": "छत्तीसगढ़ का गठन किस वर्ष हुआ था?",
    "option_a": "1998",
    "option_b": "2000",
    "option_c": "2001",
    "option_d": "2002",
    "correct_option": "B",
    "explanation_hi": "1 नवंबर 2000 को छत्तीसगढ़ भारत का 26वां राज्य बना।",
    "subject_tag": "CG GK"
  }
]`}
          </pre>
        </div>
      )}
    </div>
  );
}
