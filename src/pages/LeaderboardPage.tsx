import { useEffect, useState } from 'react';
import { Trophy, Medal } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Profile } from '../types/database';

interface LeaderRow {
  user_id: string;
  score: number;
  profiles?: { full_name?: string; email?: string } | null;
}

interface Props {
  userProfile: Profile | null;
}

export function LeaderboardPage({ userProfile }: Props) {
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('test_attempts')
      .select('user_id, score, profiles(full_name, email)')
      .order('score', { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (data) setRows(data as unknown as LeaderRow[]);
        setLoading(false);
      });
  }, []);

  return (
    <div className="pb-16 space-y-5">
      <div className="bg-gradient-to-r from-amber-500 to-yellow-500 text-white rounded-2xl p-5 flex items-center gap-3 shadow">
        <Trophy className="w-8 h-8 shrink-0" />
        <div>
          <h1 className="text-xl font-bold">टॉपर लीडरबोर्ड</h1>
          <p className="text-xs text-amber-50">
            मॉक टेस्ट के उच्चतम अंकों के आधार पर रैंकिंग
          </p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-8 text-sm text-slate-500">
          लीडरबोर्ड लोड हो रहा है...
        </div>
      ) : rows.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center border dark:border-slate-800 space-y-1">
          <Medal className="w-10 h-10 text-amber-500 mx-auto" />
          <div className="font-bold text-sm">अभी कोई स्कोर दर्ज नहीं है</div>
          <p className="text-xs text-slate-500">
            विद्यार्थियों द्वारा टेस्ट पूरा करने पर टॉप स्कोर यहाँ दिखेंगे।
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((r, idx) => {
            const isMe = userProfile?.id === r.user_id;
            const displayName =
              r.profiles?.full_name || r.profiles?.email || 'अभ्यर्थी';
            return (
              <div
                key={`${r.user_id}-${idx}`}
                className={`flex items-center justify-between px-4 py-3 text-sm ${
                  isMe ? 'bg-indigo-50/70 dark:bg-indigo-950/30 font-semibold' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 text-center font-bold text-slate-500">
                    #{idx + 1}
                  </span>
                  <span>{displayName}</span>
                </div>
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {r.score} अंक
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default LeaderboardPage;
