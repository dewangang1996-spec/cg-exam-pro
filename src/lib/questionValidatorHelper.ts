export interface DraftQuestionInput {
  questionId: string;
  promptText: string;
  options: string[];
  correctOptionIndex: number;
}

export interface QuestionValidationResult {
  questionId: string;
  isValid: boolean;
  errors: string[];
}

export function validateDraftQuestion(input: DraftQuestionInput): QuestionValidationResult {
  const errors: string[] = [];

  if (!input.questionId.trim()) {
    errors.push('Missing questionId');
  }
  if (!input.promptText.trim()) {
    errors.push('Missing promptText');
  }
  if (!Array.isArray(input.options) || input.options.length < 2) {
    errors.push('At least two options required');
  } else if (input.options.some((opt) => !opt || !opt.trim())) {
    errors.push('One or more options are empty');
  }

  const maxIndex = Array.isArray(input.options) ? input.options.length - 1 : -1;
  if (
    typeof input.correctOptionIndex !== 'number' ||
    !Number.isInteger(input.correctOptionIndex) ||
    input.correctOptionIndex < 0 ||
    input.correctOptionIndex > maxIndex
  ) {
    errors.push('Invalid correctOptionIndex');
  }

  return {
    questionId: input.questionId,
    isValid: errors.length === 0,
    errors,
  };
}
