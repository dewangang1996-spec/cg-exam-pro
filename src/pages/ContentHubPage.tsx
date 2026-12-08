import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Newspaper,
  FileText,
  Search,
  ExternalLink,
  Download,
  Calendar,
  PlayCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { CurrentAffairItem, StudyMaterialItem, VacancyItem } from '../types/database';

interface ContentHubPageProps {
  mode: 'vacancies' | 'current-affairs' | 'materials';
}

export const ContentHubPage: React.FC<ContentHubPageProps> = ({ mode }) => {
  const [vacancies, setVacancies] = useState<VacancyItem[]>([]);
  const [caList, setCaList] = useState<CurrentAffairItem[]>([]);
  const [materials, setMaterials] = useState<StudyMaterialItem[]>([]);
  const [expandedCaId, setExpandedCaId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      if (mode === 'vacancies') {
        const { data } = await supabase
          .from('vacancies')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false });
        if (data) setVacancies(data as VacancyItem[]);
      } else if (mode === 'current-affairs') {
        const { data } = await supabase
          .from('current_affairs')
          .select('*')
          .eq('is_published', true)
          .order('post_date', { ascending: false });
        if (data) setCaList(data as CurrentAffairItem[]);
      } else if (mode === 'materials') {
        const { data } = await supabase
          .from('study_materials')
          .select('*')
          .eq('is_published', true)
          .order('created_at', { ascending: false });
        if (data) setMaterials(data as StudyMaterialItem[]);
      }
      setLoading(false);
    };

    fetchData();
  }, [mode]);

  const titleMap = {
    vacancies: {
      title: 'नवीनतम सरकारी भर्ती एवं वेकेंसी अपडेट',
      subtitle: 'CG Vyapam, CGPSC, शिक्षक भर्ती, पुलिस एवं केंद्रीय भर्तियों की संपूर्ण जानकारी',
      icon: <Briefcase className="w-5 h-5 text-blue-700" />,
    },
    'current-affairs': {
      title: 'डेली करेंट अफेयर्स (छत्तीसगढ़ एवं राष्ट्रीय)',
      subtitle: 'परीक्षा उपयोगी महत्वपूर्ण समसामयिक घटनाक्रम और विश्लेषण',
      icon: <Newspaper className="w-5 h-5 text-emerald-600" />,
    },
    materials: {
      title: 'फ्री PDF नोट्स एवं स्टडी मटेरियल लाइब्रेरी',
      subtitle: 'सिलेबस, पिछले वर्षों के प्रश्न पत्र और विषयवार हस्तलिखित/डिजिटल नोट्स',
      icon: <FileText className="w-5 h-5 text-purple-600" />,
    },
  };

  const info = titleMap[mode];

  return (
    <div className="space-y-5 pb-20">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold flex items-center gap-2">
            {info.icon}
            <span>{info.title}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">{info.subtitle}</p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="खोजें..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-10 text-sm text-slate-500">जानकारी लोड हो रही है...</div>
      ) : mode === 'vacancies' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {vacancies
            .filter(
              (v) =>
                v.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                v.department.toLowerCase().includes(searchTerm.toLowerCase())
            )
            .map((v) => (
              <div
                key={v.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    {v.recruitment_board}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-red-100 text-red-700">
                    {v.status}
                  </span>
                </div>

                <div>
                  <h3 className="font-extrabold text-base">{v.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{v.department}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                  <div>
                    <span className="text-slate-500">कुल पद:</span>{' '}
                    <strong>{v.total_posts}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">अंतिम तिथि:</span>{' '}
                    <strong className="text-red-600">{v.last_date || 'शीघ्र'}</strong>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500">योग्यता:</span>{' '}
                    <strong>{v.qualification}</strong>
                  </div>
                  {v.exam_date && (
                    <div className="col-span-2">
                      <span className="text-slate-500">परीक्षा तिथि:</span>{' '}
                      <strong>{v.exam_date}</strong>
                    </div>
                  )}
                </div>

                {v.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line">
                    {v.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {v.apply_link && (
                    <a
                      href={v.apply_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2 px-3 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                    >
                      <span>ऑनलाइन आवेदन</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {v.notification_pdf_url && (
                    <a
                      href={v.notification_pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>विज्ञापन PDF</span>
                    </a>
                  )}
                </div>
              </div>
            ))}
          {vacancies.length === 0 && (
            <div className="col-span-full p-8 rounded-2xl bg-white dark:bg-slate-900 text-center text-sm text-slate-500">
              अभी कोई नई वेकेंसी पोस्ट नहीं की गई है।
            </div>
          )}
        </div>
      ) : mode === 'current-affairs' ? (
        <div className="space-y-4">
          {caList
            .filter(
              (c) =>
                c.headline.toLowerCase().includes(searchTerm.toLowerCase()) ||
                c.summary.toLowerCase().includes(searchTerm.toLowerCase())
            )
            .map((ca) => {
              const isOpen = expandedCaId === ca.id;
              return (
                <div
                  key={ca.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="px-2.5 py-0.5 rounded-md font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      {ca.category}
                    </span>
                    <span className="text-slate-500 flex items-center gap-1 font-bold">
                      <Calendar className="w-3.5 h-3.5" />
                      {ca.post_date}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-base sm:text-lg">{ca.headline}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    {ca.summary}
                  </p>

                  {isOpen && (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs sm:text-sm leading-relaxed whitespace-pre-line border border-slate-200 dark:border-slate-700">
                      {ca.detailed_content}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      onClick={() => setExpandedCaId(isOpen ? null : ca.id)}
                      className="px-3.5 py-2 rounded-xl bg-blue-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <span>{isOpen ? 'संक्षिप्त करें' : 'पूरा विवरण पढ़ें'}</span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {ca.pdf_url && (
                      <a
                        href={ca.pdf_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PDF डाउनलोड</span>
                      </a>
                    )}

                    {ca.video_link && (
                      <a
                        href={ca.video_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-bold flex items-center gap-1"
                      >
                        <PlayCircle className="w-3.5 h-3.5" />
                        <span>वीडियो क्लास</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          {caList.length === 0 && (
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 text-center text-sm text-slate-500">
              अभी कोई करेंट अफेयर्स पोस्ट नहीं है।
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {materials
            .filter(
              (m) =>
                m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                m.subject.toLowerCase().includes(searchTerm.toLowerCase())
            )
            .map((m) => (
              <div
                key={m.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                      {m.exam_category}
                    </span>
                    <span className="text-xs font-bold text-slate-500">{m.material_type}</span>
                  </div>
                  <h3 className="font-extrabold text-base">{m.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">विषय: {m.subject}</p>
                </div>

                <div className="flex gap-2">
                  <a
                    href={m.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 px-3 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF खोलें / डाउनलोड</span>
                  </a>
                  {m.video_link && (
                    <a
                      href={m.video_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-red-600 text-white text-xs font-bold flex items-center justify-center"
                      title="Video Lecture"
                    >
                      <PlayCircle className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          {materials.length === 0 && (
            <div className="col-span-full p-8 rounded-2xl bg-white dark:bg-slate-900 text-center text-sm text-slate-500">
              अभी कोई स्टडी मटेरियल अपलोड नहीं किया गया है।
            </div>
          )}
        </div>
      )}
    </div>
  );
};
