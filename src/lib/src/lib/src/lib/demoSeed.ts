import type { ServerQuestionRecord } from '../api/cbtService.js';
import type { ReferenceTestBundle } from './referenceStore.js';

export function createCgDemoTestBundle(testId = 'cg-demo-1'): ReferenceTestBundle {
  const questions: ServerQuestionRecord[] = [
    {
      questionId: 'q_cg_1',
      sectionId: 'sec_cg_gk',
      questionNumber: 1,
      questionType: 'SINGLE_CHOICE',
      prompt: {
        hi: 'छत्तीसगढ़ राज्य का गठन किस तिथि को हुआ था?',
        en: 'On which date was the state of Chhattisgarh formed?',
      },
      options: [
        { key: 'A', label: { hi: '1 नवंबर 1956', en: '1 November 1956' } },
        { key: 'B', label: { hi: '1 नवंबर 2000', en: '1 November 2000' } },
        { key: 'C', label: { hi: '9 नवंबर 2000', en: '9 November 2000' } },
        { key: 'D', label: { hi: '15 नवंबर 2000', en: '15 November 2000' } },
      ],
      correctKeys: ['B'],
      maxMarks: 2,
      negativeMarks: 0.5,
      isDropped: false,
    },
    {
      questionId: 'q_cg_2',
      sectionId: 'sec_cg_gk',
      questionNumber: 2,
      questionType: 'SINGLE_CHOICE',
      prompt: {
        hi: 'छत्तीसगढ़ के किस जिले में 'जाज्वल्यदेव लोक महोत्सव' आयोजित होता है?',
        en: 'In which district of Chhattisgarh is Jajwalya Dev Lok Mahotsav held?',
      },
      options: [
        { key: 'A', label: { hi: 'जांजगीर-चांपा', en: 'Janjgir-Champa' } },
        { key: 'B', label: { hi: 'बिलासपुर', en: 'Bilaspur' } },
        { key: 'C', label: { hi: 'रायगढ़', en: 'Raigarh' } },
        { key: 'D', label: { hi: 'दुर्ग', en: 'Durg' } },
      ],
      correctKeys: ['A'],
      maxMarks: 2,
      negativeMarks: 0.5,
      isDropped: false,
    },
  ];

  return {
    testId,
    durationMs: 30 * 60 * 1000,
    sectionId: 'sec_cg_gk',
    sectionDurationMs: 30 * 60 * 1000,
    shuffleOptions: true,
    randomSeed: 'cg-exam-pro-seed-2026',
    cutoffMarks: 2,
    resultReleased: true,
    questions,
    leaderboardCandidates: [
      {
        entryId: 'att_demo_1',
        userId: 'user_demo_1',
        attemptNumber: 1,
        totalScore: 4,
        wrongCount: 0,
        timeTakenSeconds: 45,
      },
      {
        entryId: 'att_demo_2',
        userId: 'user_demo_2',
        attemptNumber: 1,
        totalScore: 1.5,
        wrongCount: 1,
        timeTakenSeconds: 60,
      },
    ],
    leaderboardIdentities: {
      att_demo_1: {
        entryId: 'att_demo_1',
        displayName: 'Top Scorer',
        district: 'Bilaspur',
        isDeletedAccount: false,
      },
      att_demo_2: {
        entryId: 'att_demo_2',
        displayName: 'Practice User',
        district: 'Raipur',
        isDeletedAccount: false,
      },
    },
  };
}
