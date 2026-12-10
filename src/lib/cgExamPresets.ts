export interface CgExamPreset {
  id: string;
  code: 'CGPSC' | 'CG_VYAPAM' | 'SAHAYAK_SHIKSHAK';
  titleHi: string;
  titleEn: string;
  defaultDurationMinutes: number;
}

export function getCgExamPresets(): CgExamPreset[] {
  return [
    {
      id: 'preset-cgpsc',
      code: 'CGPSC',
      titleHi: 'छत्तीसगढ़ लोक सेवा आयोग (CGPSC)',
      titleEn: 'Chhattisgarh Public Service Commission (CGPSC)',
      defaultDurationMinutes: 120,
    },
    {
      id: 'preset-cg-vyapam',
      code: 'CG_VYAPAM',
      titleHi: 'छत्तीसगढ़ व्यावसायिक परीक्षा मंडल (CG Vyapam)',
      titleEn: 'Chhattisgarh Vyapam State Exams',
      defaultDurationMinutes: 120,
    },
    {
      id: 'preset-sahayak-shikshak',
      code: 'SAHAYAK_SHIKSHAK',
      titleHi: 'सहायक शिक्षक / शिक्षक भर्ती अभ्यास',
      titleEn: 'Assistant Teacher / Teaching Recruitment Practice',
      defaultDurationMinutes: 150,
    },
  ];
}
