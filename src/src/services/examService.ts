import { supabase } from '../lib/supabase';

export interface BulkQuestionInput {
  question_text?: string;
  question_hi?: string;
  question_en?: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: 'A' | 'B' | 'C' | 'D' | string;
  explanation?: string;
  explanation_hi?: string;
  explanation_en?: string;
  subject?: string;
  marks?: number;
}

export interface CreateUnifiedTestPayload {
  cornerSlug: 'cgpsc' | 'cg-vyapam' | 'state-other-exams' | 'central-exams' | 'teaching-exams';
  cornerName: string;
  title: string;
  description?: string;
  testCategory: 'mock_test' | 'full_test' | 'free_test' | 'quiz';
  isPaid: boolean;
  price: number;
  durationMinutes: number;
  positiveMarks: number;
  negativeMarks: number;
  isPublished: boolean;
}

function normalizeCorrectOption(val: string): 'A' | 'B' | 'C' | 'D' {
  const cleaned = String(val || 'A').trim().toUpperCase();
  if (['A', 'B', 'C', 'D'].includes(cleaned)) {
    return cleaned as 'A' | 'B' | 'C' | 'D';
  }
  if (cleaned === '1') return 'A';
  if (cleaned === '2') return 'B';
  if (cleaned === '3') return 'C';
  if (cleaned === '4') return 'D';
  return 'A';
}

export async function createUnifiedTestWithQuestions(
  payload: CreateUnifiedTestPayload,
  questionsList: BulkQuestionInput[]
) {
  const effectiveIsPaid = payload.testCategory === 'free_test' ? false : Boolean(payload.isPaid);
  const effectivePrice = effectiveIsPaid ? Math.max(1, Number(payload.price) || 0) : 0;

  const insertTestRow: Record<string, unknown> = {
    title: payload.title.trim(),
    description:
      payload.description?.trim() ||
      `${payload.cornerName} • ${payload.testCategory.replace('_', ' ').toUpperCase()}`,
    category_slug: payload.cornerSlug,
    exam_corner: payload.cornerName,
    test_type: payload.testCategory,
    is_paid: effectiveIsPaid,
    price: effectivePrice,
    duration_minutes: Number(payload.durationMinutes) || 60,
    positive_marks: Number(payload.positiveMarks) || 1,
    negative_marks: Number(payload.negativeMarks) || 0,
    is_published: Boolean(payload.isPublished),
  };

  const { data: createdTest, error: testErr } = await supabase
    .from('exam_tests')
    .insert([insertTestRow])
    .select()
    .single();

  if (testErr) {
    throw new Error(`Test save error: ${testErr.message}`);
  }

  const formattedQuestions = questionsList.map((q, index) => {
    const mainQuestion = (q.question_hi || q.question_text || q.question_en || '').trim();
    const explanationText = (q.explanation_hi || q.explanation || q.explanation_en || '').trim();

    return {
      test_id: createdTest.id,
      question_number: index + 1,
      question_text: mainQuestion,
      question_hi: q.question_hi?.trim() || mainQuestion,
      question_en: q.question_en?.trim() || null,
      option_a: String(q.option_a ?? '').trim(),
      option_b: String(q.option_b ?? '').trim(),
      option_c: String(q.option_c ?? '').trim(),
      option_d: String(q.option_d ?? '').trim(),
      correct_option: normalizeCorrectOption(q.correct_option),
      explanation: explanationText,
      explanation_hi: explanationText,
      subject: q.subject?.trim() || null,
      marks: Number(q.marks) || Number(payload.positiveMarks) || 1,
    };
  });

  const { error: qErr } = await supabase.from('exam_questions').insert(formattedQuestions);

  if (qErr) {
    throw new Error(`Questions save error: ${qErr.message}`);
  }

  return createdTest;
}
