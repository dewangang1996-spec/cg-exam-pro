import { supabase } from '../lib/supabase';

export interface BulkQuestionInput {
  question_hi: string;
  question_en?: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: 'A' | 'B' | 'C' | 'D';
  explanation_hi?: string;
  explanation_en?: string;
  subject_tag?: string;
}

export interface CreateTestPayload {
  corner: string;
  title: string;
  testType: 'full_test' | 'mock_test' | 'quiz';
  accessType: 'free' | 'paid';
  price: number;
  duration: number;
  positiveMarks: number;
  negativeMarks: number;
  isPublished: boolean;
}

export async function getExamCorners() {
  const { data, error } = await supabase
    .from('exam_corners')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function getTestsByCorner(cornerId?: string) {
  let query = supabase
    .from('tests')
    .select('*, exam_corners(name, slug)')
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  if (cornerId) {
    query = query.eq('corner_id', cornerId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function createTestWithBulkQuestions(
  payload: CreateTestPayload,
  questionsList: BulkQuestionInput[]
) {
  const { data: cornerRow, error: cornerErr } = await supabase
    .from('exam_corners')
    .select('id')
    .eq('name', payload.corner)
    .single();

  if (cornerErr) throw cornerErr;

  const { data: createdTest, error: testErr } = await supabase
    .from('tests')
    .insert([
      {
        corner_id: cornerRow.id,
        title: payload.title.trim(),
        test_type: payload.testType,
        access_type: payload.accessType,
        price: payload.accessType === 'paid' ? Number(payload.price) : 0,
        duration_minutes: Number(payload.duration),
        positive_marks: Number(payload.positiveMarks),
        negative_marks: Number(payload.negativeMarks),
        is_published: Boolean(payload.isPublished),
      },
    ])
    .select()
    .single();

  if (testErr) throw testErr;

  const formattedQuestions = questionsList.map((q) => ({
    test_id: createdTest.id,
    question_hi: q.question_hi,
    question_en: q.question_en ?? null,
    option_a: q.option_a,
    option_b: q.option_b,
    option_c: q.option_c,
    option_d: q.option_d,
    correct_option: String(q.correct_option).toUpperCase(),
    explanation_hi: q.explanation_hi ?? '',
    explanation_en: q.explanation_en ?? '',
    subject_tag: q.subject_tag ?? '',
  }));

  const { error: qErr } = await supabase.from('questions').insert(formattedQuestions);
  if (qErr) throw qErr;

  return createdTest;
}

export async function getTestQuestions(testId: string) {
  const { data, error } = await supabase
    .from('questions')
    .select('*')
    .eq('test_id', testId);

  if (error) throw error;
  return data ?? [];
}

export async function submitAttemptAndGetRank(params: {
  userId: string;
  testId: string;
  score: number;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  answersJson: Record<string, unknown>;
}) {
  const { error: insertErr } = await supabase.from('test_attempts').insert([
    {
      user_id: params.userId,
      test_id: params.testId,
      score: params.score,
      correct_count: params.correctCount,
      wrong_count: params.wrongCount,
      unattempted_count: params.unattemptedCount,
      answers_json: params.answersJson,
    },
  ]);

  if (insertErr) throw insertErr;

  const { data: attempts, error: rankErr } = await supabase
    .from('test_attempts')
    .select('user_id, score, submitted_at')
    .eq('test_id', params.testId)
    .order('score', { ascending: false })
    .order('submitted_at', { ascending: true });

  if (rankErr) throw rankErr;

  const list = attempts ?? [];
  const idx = list.findIndex((item) => item.user_id === params.userId);
  return {
    rank: idx >= 0 ? idx + 1 : list.length,
    totalAttempts: list.length,
  };
}
