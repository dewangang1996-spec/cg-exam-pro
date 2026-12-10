export type TestType = 'mock' | 'sectional' | 'quiz' | 'live' | 'subjective' | 'pyq';

export const TEST_TYPES: { value: TestType; label: string; tone: string }[] = [
  { value: 'mock', label: 'फुल मॉक टेस्ट', tone: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-100' },
  { value: 'sectional', label: 'सेक्शनल टेस्ट', tone: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-200' },
  { value: 'quiz', label: 'क्विज़', tone: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-200' },
  { value: 'live', label: 'लाइव टेस्ट', tone: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-200' },
  { value: 'subjective', label: 'सब्जेक्टिव', tone: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200' },
  { value: 'pyq', label: 'पिछले वर्ष के प्रश्न', tone: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200' },
];
export const typeInfo = (t: string) => TEST_TYPES.find((x) => x.value === t) || TEST_TYPES[0];

export interface Member {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: 'student' | 'admin';
  target_exam: string;
  pass_until: string | null;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  emoji: string;
  sort_order: number;
  is_active: boolean;
}

export interface Test {
  id: string;
  category_id: string | null;
  title: string;
  description: string;
  test_type: TestType;
  duration_minutes: number;
  marks_per_question: number;
  negative_marks: number;
  is_free: boolean;
  is_published: boolean;
  live_start: string | null;
  live_end: string | null;
  instructions: string;
  created_at: string;
  exam_questions?: { count: number }[];
}

export interface Question {
  id: string;
  test_id: string;
  q_order: number;
  q_kind: 'mcq' | 'subjective';
  section: string;
  question_text: string;
  options: string[];
  marks: number | null;
  word_limit: number | null;
}

export interface Attempt {
  id: string;
  user_id: string;
  test_id: string;
  answers: Record<string, number | string>;
  score: number;
  max_score: number;
  correct: number;
  wrong: number;
  skipped: number;
  time_taken_sec: number;
  status: 'submitted' | 'pending_review' | 'checked';
  subjective_marks: Record<string, number>;
  admin_feedback: string;
  created_at: string;
  exam_tests?: Test;
  members?: Pick<Member, 'full_name' | 'email' | 'phone'>;
}

export interface Post {
  id: string;
  kind: 'job' | 'current_affairs' | 'notes';
  title: string;
  body: string;
  link: string;
  category_id: string | null;
  is_published: boolean;
  created_at: string;
}

export interface Plan {
  id: string;
  name: string;
  price_rupees: number;
  duration_days: number;
  features: string;
  is_active: boolean;
  sort_order: number;
}

export interface Settings {
  brand_name: string;
  tagline: string;
  ticker_text: string;
  show_ads: boolean;
  ad_html: string;
  razorpay_key_id: string;
  support_email: string;
  features: Record<string, boolean>;
}

export const DEFAULT_SETTINGS: Settings = {
  brand_name: 'CG Exam Pro',
  tagline: 'वास्तविक परीक्षा पर आधारित अभ्यास प्रश्न',
  ticker_text: '',
  show_ads: false,
  ad_html: '',
  razorpay_key_id: '',
  support_email: '',
  features: { current_affairs: true, jobs: true, notes: true, leaderboard: true, payments: true },
};

export const POST_KINDS = {
  job: { label: 'नई भर्ती', short: 'भर्ती' },
  current_affairs: { label: 'करेंट अफेयर्स', short: 'करेंट अफेयर्स' },
  notes: { label: 'स्टडी नोट्स', short: 'नोट्स' },
} as const;

export const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export const fmtDateTime = (s?: string | null) =>
  s ? new Date(s).toLocaleString('hi-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
export const fmtDuration = (sec: number) => {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m} मि ${s.toString().padStart(2, '0')} से`;
};

export function liveState(t: Test): 'upcoming' | 'live' | 'ended' | null {
  if (t.test_type !== 'live' || !t.live_start) return null;
  const now = Date.now();
  if (now < new Date(t.live_start).getTime()) return 'upcoming';
  if (t.live_end && now > new Date(t.live_end).getTime()) return 'ended';
  return 'live';
}
