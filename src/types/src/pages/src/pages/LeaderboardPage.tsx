import React, { useEffect, useState } from 'react';
import { Trophy, Medal, Clock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Profile, TestItem } from '../types/database';

interface LeaderboardRow {
  attempt_id: string;
  user_id: string;
  full_name: string;
  category: string;
  total_score: number;
  accuracy: number;
  time_taken_seconds: number;
}

interface LeaderboardPageProps {
  userProfile: Profile | null;
}

export const LeaderboardPage: React.FC<LeaderboardPageProps> = ({ userProfile }) => {
  const [tests, setTests] = useState<TestItem[]>([]);
  const [selectedTestId, setSelectedTestId] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('tests')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        const list = (data || []) as TestItem[];
        setTests(list);
        if (list.length > 0) setSelectedTestId(list[0].id);
        else setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!selectedTestId) return;

    const loadRankings = async () => {
      setLoading(true);
      const { data: rpcData, error: rpcError } = await supabase.rpc('get_test_leaderboard', {
        p_test_id: selectedTestId,
      });

      if (!rpcError && Array.isArray(rpcData)) {
        setRows(rpcData as LeaderboardRow[]);
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from('test_attempts')
        .select('id, user_id, category_used, total_score, accuracy, time_taken_seconds')
        .eq('test_id', selectedTestId)
        .eq('status', 'submitted')
        .order('total_score', { ascending: false })
        .order('time_taken_seconds', { ascending: true })
        .limit(50);

      if (data) {
        const mapped: LeaderboardRow[] = data.map((item: Record<string, unknown>) => ({
          attempt_id: String(item.id),
          user_id: String(item.user_id),
          full_name:
            item.user_id === userProfile?.id
              ? `${userProfile.full_name} (आप)`
              : `अभ्यर्थी #${String(item.user_id).slice(0, 5).toUpperCase()}`,
          category: String(item.category_used || 'UR'),
          total_score: Number(item.total_score || 0),
          accuracy: Number(item.accuracy || 0),
          time_taken_seconds: Number(item.time_taken_seconds || 0),
        }));
        setRows(mapped);
      }
      setLoading(false);
    };

    loadRankings();
  }, [selectedTestId, userProfile]);

  const filteredRows = rows.filter(
    (r) => categoryFilter === 'ALL' || r.category === categoryFilter
  );

  return (
    <div className="space-y-5 pb-20">
      <div className="rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-slate-950 p-5 shadow-sm">
        <h2 className="text-xl font-extrabold flex items-center gap-2">
          <Trophy className="w-6 h-6" />
          <span>ऑल-छत्तीसगढ़ लाइव लीडरबोर्ड</span>
        </h2>
        <p className="text-xs font-semibold mt-1">
          अधिक अंक और कम समय में टेस्ट हल करने वाले शीर्ष अभ्यर्थियों की रैंकिंग।
        </p>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row gap-3 justify-between">
        <select
          value={selectedTestId}
          onChange={(e) => setSelectedTestId(e.target.value)}
          className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-bold flex-1"
        >
          {tests.length === 0 && <option value="">कोई टेस्ट उपलब्ध नहीं</option>}
          {tests.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title} ({t.exam_category})
            </option>
          ))}
        </select>

        <div className="flex gap-1.5 overflow-x-auto">
          {['ALL', 'UR', 'OBC', 'SC', 'ST'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-2 rounded-xl text-xs font-extrabold ${
                categoryFilter === cat
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {cat === 'ALL' ? 'सभी' : cat}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">रैंकिंग लोड हो रही है...</div>
        ) : filteredRows.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            इस टेस्ट के लिए अभी कोई सबमिटेड परिणाम उपलब्ध नहीं है।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 font-bold">
                <tr>
                  <th className="py-3 px-4">रैंक</th>
                  <th className="py-3 px-4">अभ्यर्थी</th>
                  <th className="py-3 px-3">श्रेणी</th>
                  <th className="py-3 px-3">अंक</th>
                  <th className="py-3 px-3">सटीकता</th>
                  <th className="py-3 px-4">समय</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-bold">
                {filteredRows.map((row, index) => {
                  const rank = index + 1;
                  const isMe = userProfile && row.user_id === userProfile.id;
                  return (
                    <tr
                      key={row.attempt_id}
                      className={isMe ? 'bg-blue-50/80 dark:bg-blue-950/40' : ''}
                    >
                      <td className="py-3 px-4">
                        {rank <= 3 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                            <Medal className="w-3.5 h-3.5" /> #{rank}
                          </span>
                        ) : (
                          `#${rank}`
                        )}
                      </td>
                      <td className="py-3 px-4">{row.full_name}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs">
                          {row.category}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-blue-700 dark:text-blue-400 font-extrabold">
                        {row.total_score}
                      </td>
                      <td className="py-3 px-3 text-emerald-600">{row.accuracy}%</td>
                      <td className="py-3 px-4 text-slate-500 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {Math.floor(row.time_taken_seconds / 60)}m {row.time_taken_seconds % 60}s
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
