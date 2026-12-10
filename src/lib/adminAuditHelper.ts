export interface AdminTestStatusInput {
  testId: string;
  isPublished: boolean;
  questionCount: number;
  hasAnswerKey: boolean;
}

export interface AdminPublishAudit {
  testId: string;
  isPublished: boolean;
  readyToPublish: boolean;
  issues: string[];
}

export function auditTestForPublish(input: AdminTestStatusInput): AdminPublishAudit {
  const issues: string[] = [];

  if (!input.testId || !input.testId.trim()) {
    issues.push('Missing testId');
  }
  if (input.questionCount <= 0) {
    issues.push('No questions added');
  }
  if (!input.hasAnswerKey) {
    issues.push('Answer key incomplete');
  }

  return {
    testId: input.testId,
    isPublished: input.isPublished,
    readyToPublish: issues.length === 0,
    issues,
  };
}
