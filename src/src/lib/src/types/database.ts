export type UserRole = 'student' | 'admin';
export type CandidateCategory = 'UR' | 'OBC' | 'SC' | 'ST';
export type TestType =
  | 'Full Length Test'
  | 'Subject-wise Test'
  | 'Sectional Test'
  | 'Chapter-wise Test'
  | 'Daily Quiz'
  | 'Weekly Test'
  | 'Previous Year Paper'
  | 'Practice Test';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  role: UserRole;
  category: CandidateCategory;
  target_exam?: string;
  created_at: string;
}

export interface TestItem {
  id: string;
  title: string;
  exam_category: string;
  subject?: string;
  test_type: TestType;
  total_questions: number;
  total_marks: number;
  duration_minutes: number;
  marks_per_question: number;
  negative_marks: number;
  passing_marks: number;
  is_free: boolean;
  price: number;
  is_published: boolean;
  start_date?: string | null;
  end_date?: string | null;
  instructions?: string;
  solutions_available: boolean;
  randomize_questions: boolean;
  randomize_options: boolean;
  estimated_cutoffs?: Record<CandidateCategory, number>;
  created_at: string;
}

export interface QuestionItem {
  id: string;
  test_id: string;
  question_number: number;
  subject: string;
  topic?: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  question_type: 'MCQ' | 'Assertion-Reason' | 'Matching' | 'Statement';
  question_text: string;
  question_image_url?: string | null;
  options: string[];
  marks: number;
  negative_marks: number;
  language: 'Hindi' | 'English' | 'Bilingual';
}

export interface QuestionSolution {
  question_id: string;
  correct_option: number;
  explanation: string;
}

export interface VacancyItem {
  id: string;
  title: string;
  department: string;
  recruitment_board: string;
  total_posts: string;
  qualification: string;
  age_limit?: string;
  application_fee?: string;
  start_date?: string;
  last_date?: string;
  admit_card_date?: string;
  exam_date?: string;
  result_date?: string;
  notification_pdf_url?: string;
  apply_link?: string;
  official_website?: string;
  description?: string;
  status: 'Active' | 'Admit Card' | 'Result' | 'Upcoming' | 'Expired';
  is_published: boolean;
  created_at: string;
}

export interface CurrentAffairItem {
  id: string;
  post_date: string;
  category: string;
  headline: string;
  summary: string;
  detailed_content: string;
  image_url?: string | null;
  pdf_url?: string | null;
  video_link?: string | null;
  is_published: boolean;
  created_at: string;
}

export interface StudyMaterialItem {
  id: string;
  title: string;
  exam_category: string;
  subject: string;
  material_type: 'PDF Notes' | 'Previous Year Paper' | 'Model Paper' | 'Syllabus' | 'E-Book';
  file_url: string;
  video_link?: string | null;
  is_free: boolean;
  price: number;
  allow_download: boolean;
  is_published: boolean;
  created_at: string;
}

export interface SiteSettings {
  id: number;
  brand_name: string;
  tagline: string;
  ticker_text: string;
  youtube_url: string;
  telegram_url: string;
  whatsapp_url: string;
  instagram_url: string;
  facebook_url: string;
  adsense_client_id?: string;
  show_ads: boolean;
}
