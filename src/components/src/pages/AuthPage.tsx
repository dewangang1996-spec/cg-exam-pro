import React, { useState } from 'react';
import {
  User,
  Mail,
  Lock,
  Phone,
  Award,
  LogOut,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { CandidateCategory, Profile } from '../types/database';
import { PageKey } from '../components/Navbar';

interface AuthPageProps {
  userProfile: Profile | null;
  onProfileUpdated: (profile: Profile | null) => void;
  onNavigate: (page: PageKey) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  userProfile,
  onProfileUpdated,
  onNavigate,
}) => {
  const [isRegister, setIsRegister] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [category, setCategory] = useState<CandidateCategory>('UR');
  const [targetExam, setTargetExam] = useState('CG Vyapam');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (isRegister) {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim() || 'Student',
              phone: phone.trim(),
              category,
              target_exam: targetExam,
            },
          },
        });
        if (error) throw error;
        setSuccessMsg('रजिस्ट्रेशन सफल! अब आप लॉगिन करके टेस्ट दे सकते हैं।');
        setIsRegister(false);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;

        if (data.user) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .single();
          if (prof) onProfileUpdated(prof as Profile);
        }
        setSuccessMsg('सफलतापूर्वक लॉगिन हो गया!');
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'लॉगिन/रजिस्ट्रेशन में समस्या आई।'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCategory = async (newCat: CandidateCategory, newExam: string) => {
    if (!userProfile) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .update({ category: newCat, target_exam: newExam })
      .eq('id', userProfile.id)
      .select()
      .single();

    if (!error && data) {
      onProfileUpdated(data as Profile);
      setSuccessMsg('प्रोफाइल सेटिंग्स अपडेट हो गईं!');
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    onProfileUpdated(null);
    onNavigate('home');
  };

  if (userProfile) {
    return (
      <div className="max-w-xl mx-auto pb-20">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-blue-700 text-white font-extrabold text-lg flex items-center justify-center">
                {userProfile.full_name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="text-lg font-extrabold">{userProfile.full_name}</h2>
                <p className="text-xs text-slate-500">{userProfile.email}</p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
              {userProfile.role}
            </span>
          </div>

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                आरक्षण श्रेणी (Cut-off के लिए)
              </label>
              <select
                value={userProfile.category}
                onChange={(e) =>
                  handleUpdateCategory(
                    e.target.value as CandidateCategory,
                    userProfile.target_exam || 'CG Vyapam'
                  )
                }
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
              >
                <option value="UR">सामान्य (General / UR)</option>
                <option value="OBC">अन्य पिछड़ा वर्ग (OBC)</option>
                <option value="SC">अनुसूचित जाति (SC)</option>
                <option value="ST">अनुसूचित जनजाति (ST)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                मुख्य लक्ष्य परीक्षा
              </label>
              <select
                value={userProfile.target_exam || 'CG Vyapam'}
                onChange={(e) => handleUpdateCategory(userProfile.category, e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
              >
                <option value="CG Vyapam">CG Vyapam</option>
                <option value="CGPSC">CGPSC</option>
                <option value="CG TET / CTET">CG TET / CTET</option>
                <option value="Railway & SSC">Railway & SSC</option>
              </select>
            </div>
          </div>

          <div className="pt-2 space-y-2.5">
            {userProfile.role === 'admin' && (
              <button
                onClick={() => onNavigate('admin')}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 transition"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Master Admin Control Panel खोलें</span>
              </button>
            )}

            <button
              onClick={() => onNavigate('results')}
              className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold text-sm transition"
            >
              मेरा टेस्ट इतिहास एवं रिजल्ट देखें →
            </button>

            <button
              onClick={handleLogout}
              className="w-full py-2.5 rounded-xl border border-red-200 dark:border-red-900 text-red-600 font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>लॉगआउट करें</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto pb-20">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <div className="text-center mb-6">
          <h2 className="text-xl font-extrabold">
            {isRegister ? 'नया विद्यार्थी खाता बनाएं' : 'अपने खाते में लॉगिन करें'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            ऑल-छत्तीसगढ़ रैंक, कट-ऑफ विश्लेषण और सेव रिजल्ट के लिए लॉगिन आवश्यक है।
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleAuthSubmit} className="space-y-3.5">
          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-bold mb-1">पूरा नाम</label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="अपना पूरा नाम लिखें"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">मोबाइल नंबर (वैकल्पिक)</label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10 अंकों का मोबाइल नंबर"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">श्रेणी (Category)</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CandidateCategory)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
                  >
                    <option value="UR">UR (General)</option>
                    <option value="OBC">OBC</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">लक्ष्य परीक्षा</label>
                  <div className="relative">
                    <Award className="w-4 h-4 absolute left-2.5 top-3 text-slate-400" />
                    <select
                      value={targetExam}
                      onChange={(e) => setTargetExam(e.target.value)}
                      className="w-full pl-8 pr-2 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
                    >
                      <option value="CG Vyapam">CG Vyapam</option>
                      <option value="CGPSC">CGPSC</option>
                      <option value="CG TET">CG TET</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold mb-1">ईमेल पता (Email)</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@gmail.com"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">पासवर्ड</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="कम से कम 6 अक्षर"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-extrabold text-sm transition disabled:opacity-60"
          >
            {loading
              ? 'प्रतीक्षा करें...'
              : isRegister
              ? 'अकाउंट बनाएं (Register)'
              : 'लॉगिन करें (Login)'}
          </button>
        </form>

        <div className="mt-5 text-center text-xs">
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className="font-bold text-blue-700 dark:text-blue-400 hover:underline"
          >
            {isRegister
              ? 'पहले से अकाउंट है? यहाँ लॉगिन करें'
              : 'नया विद्यार्थी हैं? यहाँ फ्री रजिस्ट्रेशन करें'}
          </button>
        </div>
      </div>
    </div>
  );
};
