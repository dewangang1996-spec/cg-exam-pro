// एक साथ पेस्ट किए गए प्रश्नों को पढ़ने वाला पार्सर (हिंदी/अंग्रेज़ी दोनों)
export interface ParsedQ {
  q_kind: 'mcq' | 'subjective';
  section: string;
  question_text: string;
  options: string[];
  correct_index: number | null;
  explanation: string;
  marks: number | null;
}

const OPT = /^\(?\s*([A-Fa-f]|[कखगघङच])\s*[).:\-]\s*(.*)$/;
const ANS = /^(उत्तर|सही\s*उत्तर|ans(?:wer)?|correct)\s*[:：\-]?\s*\(?\s*([A-Fa-f]|[कखगघङच]|[1-6])\b/i;
const EXP = /^(व्याख्या|हल|exp(?:lanation)?|solution)\s*[:：\-]\s*(.*)$/i;
const SEC = /^(खंड|भाग|section|विषय)\s*[:：]\s*(.*)$/i;
const MARKS = /^(अंक|marks)\s*[:：]\s*([\d.]+)/i;
const NUM = /^(?:Q(?:ue(?:stion)?)?\s*\.?\s*|प्रश्न\s*)?\d+\s*[.)।:\-]\s*/i;
const HI = 'कखगघङच';

const letterIdx = (s: string) => {
  if (/^[1-6]$/.test(s)) return +s - 1;
  const h = HI.indexOf(s);
  return h >= 0 ? h : s.toUpperCase().charCodeAt(0) - 65;
};

export function parseQuestions(raw: string): ParsedQ[] {
  const text = raw.trim();
  if (text.startsWith('[')) {
    // JSON: [{question, options:[], answer:"B"|1, explanation, section, type:"subjective"}]
    return (JSON.parse(text) as any[]).map((o) => {
      const opts: string[] = o.options || [o.a, o.b, o.c, o.d].filter(Boolean) || [];
      const ans = o.answer ?? o.correct ?? o.correct_index;
      return {
        q_kind: o.type === 'subjective' || opts.length === 0 ? 'subjective' : 'mcq',
        section: o.section || o.subject || '',
        question_text: String(o.question || o.question_text || '').trim(),
        options: opts.map(String),
        correct_index: ans === undefined || ans === null ? null : typeof ans === 'number' ? (ans >= 1 && o.correct_index === undefined ? ans - 1 : ans) : letterIdx(String(ans).trim()),
        explanation: o.explanation || o.exp || '',
        marks: o.marks ?? null,
      } as ParsedQ;
    }).filter((q) => q.question_text);
  }

  const out: ParsedQ[] = [];
  let section = '';
  for (const block of text.split(/\n\s*\n/)) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const q: ParsedQ = { q_kind: 'mcq', section, question_text: '', options: [], correct_index: null, explanation: '', marks: null };
    let mode: 'q' | 'opt' | 'exp' = 'q';
    for (const l of lines) {
      let m;
      if ((m = l.match(SEC))) { section = m[2].trim(); q.section = section; continue; }
      if ((m = l.match(MARKS))) { q.marks = +m[2]; continue; }
      if ((m = l.match(ANS))) { q.correct_index = letterIdx(m[2]); mode = 'q'; continue; }
      if ((m = l.match(EXP))) { q.explanation = m[2]; mode = 'exp'; continue; }
      if (mode === 'exp') { q.explanation += '\n' + l; continue; }
      if ((m = l.match(OPT)) && (q.question_text || q.options.length)) { q.options.push(m[2].trim()); mode = 'opt'; continue; }
      if (mode === 'opt' && q.options.length) { q.options[q.options.length - 1] += ' ' + l; continue; }
      q.question_text += (q.question_text ? '\n' : '') + (q.question_text ? l : l.replace(NUM, ''));
    }
    if (!q.question_text) continue;
    if (q.options.length === 0) q.q_kind = 'subjective';
    out.push(q);
  }
  return out;
}

export const SAMPLE = `खंड: इतिहास

1. छत्तीसगढ़ राज्य का गठन कब हुआ?
A) 1 नवंबर 2000
B) 15 नवंबर 2000
C) 1 नवंबर 2001
D) 26 जनवरी 2000
उत्तर: A
व्याख्या: छत्तीसगढ़ 1 नवंबर 2000 को मध्यप्रदेश से अलग होकर बना।

2. छत्तीसगढ़ की राजधानी कौन-सी है?
(a) बिलासपुर
(b) रायपुर
(c) दुर्ग
(d) बस्तर
Ans: b

खंड: मुख्य परीक्षा (लिखित)

3. छत्तीसगढ़ की लोक-संस्कृति पर 150 शब्दों में टिप्पणी लिखिए।
अंक: 10`;
