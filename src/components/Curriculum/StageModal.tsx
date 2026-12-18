'use client';
import { memo, useState, useCallback, useRef, useEffect } from 'react';
import {
  X,
  BookOpen,
  Code2,
  Clock,
  Layers,
  FileText,
  Target,
  Calendar,
  CheckCircle2,
  ArrowUpRight,
  Cpu,
} from 'lucide-react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';

export interface LanguageType {
  value?: string;
  en: string;
  ar: string;
}

export interface CurriculumStage {
  _id?: string;
  age_range: any;
  title_en: string;
  title_ar: string;
  platform: string;
  language_type: LanguageType | string;
  duration: string;
  lessons_count: number;
  projects_count: number;
  description_en: string;
  description_ar: string;
  order_index: number;
  age_category_id?: { _id?: string } | string;
  category_id?: { _id?: string } | string | null;
  media_url?: string;
  difficulty_level?: string;
}

interface StageModalProps {
  stage: CurriculumStage;
  onClose: () => void;
  onEnroll: (stage: CurriculumStage) => void;
  t: (key: string) => string;
  locale: string;
}

type TabKey = 'overview' | 'curriculum' | 'skills' | 'timeline';

const StageModal = memo(({ stage, onClose, onEnroll, t, locale }: StageModalProps) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const modalRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const isAr = locale === 'ar';

  useGSAP(
    () => {
      if (modalRef.current && contentRef.current) {
        gsap.fromTo(modalRef.current, { opacity: 0 }, { opacity: 1, duration: 0.25 });
        gsap.fromTo(
          contentRef.current,
          { opacity: 0, scale: 0.96, y: 18 },
          { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: 'power3.out' },
        );
      }
    },
    { scope: modalRef },
  );

  const handleClose = useCallback(() => {
    if (contentRef.current) {
      gsap.to(contentRef.current, {
        opacity: 0,
        scale: 0.96,
        y: 16,
        duration: 0.2,
        onComplete: onClose,
      });
    } else {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [handleClose]);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  const getLanguageType = () =>
    typeof stage.language_type === 'object'
      ? isAr
        ? (stage.language_type as LanguageType).ar
        : (stage.language_type as LanguageType).en
      : stage.language_type;

  const tabs: Array<{ key: TabKey; label: string; icon: typeof FileText }> = [
    { key: 'overview', label: isAr ? 'نظرة عامة' : 'Overview', icon: FileText },
    { key: 'curriculum', label: isAr ? 'المنهج الدراسي' : 'Curriculum', icon: BookOpen },
    { key: 'skills', label: isAr ? 'المهارات المكتسبة' : 'Skills', icon: Target },
    { key: 'timeline', label: isAr ? 'خطة التعلم' : 'Learning Plan', icon: Calendar },
  ];

  const curriculumMetrics = [
    {
      title: isAr ? 'الدروس التفاعلية' : 'Interactive Lessons',
      count: stage.lessons_count,
    },
    {
      title: isAr ? 'المشاريع العملية' : 'Hands-on Projects',
      count: stage.projects_count,
    },
    {
      title: isAr ? 'التحديات البرمجية' : 'Coding Challenges',
      count: Math.floor(stage.lessons_count * 1.5),
    },
    {
      title: isAr ? 'الاختبارات التقييمية' : 'Assessments',
      count: Math.max(1, Math.floor(stage.lessons_count / 2)),
    },
  ];

  const skillsList = [
    { skill: isAr ? 'التفكير المنطقي' : 'Logical Thinking', progress: 95 },
    { skill: isAr ? 'حل المشكلات' : 'Problem Solving', progress: 90 },
    { skill: isAr ? 'الإبداع والتصميم' : 'Creativity & Design', progress: 85 },
    { skill: isAr ? 'التفكير الحسابي' : 'Computational Thinking', progress: 92 },
    { skill: isAr ? 'العمل الجماعي' : 'Team Collaboration', progress: 78 },
  ];

  const timelineWeeks = [
    {
      week: 1,
      title: isAr ? 'المقدمة والأساسيات' : 'Introduction & Basics',
      topics: isAr
        ? ['مقدمة في البرمجة', 'التعرف على الواجهة', 'بناء أول مشروع']
        : ['Programming Introduction', 'Workspace Tour', 'First Project'],
    },
    {
      week: 2,
      title: isAr ? 'المفاهيم الأساسية' : 'Core Concepts',
      topics: isAr
        ? ['المتغيرات والبيانات', 'الحلقات التكرارية', 'الجمل الشرطية']
        : ['Variables & Data', 'Loops', 'Conditionals'],
    },
    {
      week: 3,
      title: isAr ? 'التطبيق وبناء الألعاب' : 'Practical Building',
      topics: isAr
        ? ['تطوير لعبة تفاعلية', 'التحكم في الأحداث والحركة']
        : ['Interactive Game Logic', 'Events & Motion'],
    },
    {
      week: 4,
      title: isAr ? 'المشروع النهائي والعرض' : 'Final Project & Showcase',
      topics: isAr
        ? ['تحسين التجربة والمؤثرات', 'اختبار الأخطاء', 'عرض مشروع التخرج']
        : ['Polish & Effects', 'Debugging', 'Graduation Showcase'],
    },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <div className="space-y-5">
            <div>
              <h4 className="text-sm font-bold text-MidnightNavyText dark:text-white mb-2">
                {isAr ? 'وصف المرحلة' : 'About This Stage'}
              </h4>
              <p className="text-sm text-SlateBlueText dark:text-darktext leading-relaxed">
                {isAr ? stage.description_ar : stage.description_en}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {(isAr
                ? [
                    'تطبيق عملي مباشر في كل حصة',
                    'متابعة فردية من مدرب متخصص',
                    'بناء مشاريع حقيقية تضاف للبورتفوليو',
                    'شهادة إتمام ومشروع تخرج',
                  ]
                : [
                    'Live hands-on practice every session',
                    'Dedicated guidance from an instructor',
                    'Real projects added to student portfolio',
                    'Completion certificate & final showcase',
                  ]
              ).map((point, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2.5 rounded-xl bg-IcyBreeze/60 dark:bg-dark_input/60 border border-PowderBlueBorder dark:border-dark_border px-3.5 py-2.5 text-xs sm:text-sm text-MidnightNavyText dark:text-white"
                >
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </div>
        );

      case 'curriculum':
        return (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {curriculumMetrics.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-IcyBreeze/60 dark:bg-dark_input/60 border border-PowderBlueBorder dark:border-dark_border p-4 text-center"
                >
                  <div className="text-2xl font-bold text-primary tabular-nums">
                    {item.count}
                  </div>
                  <div className="mt-1 text-xs font-medium text-SlateBlueText dark:text-darktext">
                    {item.title}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-PowderBlueBorder dark:border-dark_border p-4 space-y-2">
              <h4 className="text-sm font-bold text-MidnightNavyText dark:text-white">
                {isAr ? 'محتوى التعلم' : 'What is Included'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm text-SlateBlueText dark:text-darktext">
                {(isAr
                  ? ['شرح تفاعلي مباشر', 'تمارين عملية وتحديات', 'مشاريع تطبيقية متدرجة', 'تقييمات متابعة دورية']
                  : ['Live interactive instruction', 'Practical exercises & challenges', 'Progressive real projects', 'Periodic progress assessments']
                ).map((line, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'skills':
        return (
          <div className="space-y-3">
            {skillsList.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-PowderBlueBorder dark:border-dark_border p-3.5 bg-IcyBreeze/30 dark:bg-dark_input/30"
              >
                <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
                  <span className="font-semibold text-MidnightNavyText dark:text-white">
                    {item.skill}
                  </span>
                  <span className="font-bold text-primary tabular-nums">{item.progress}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-IcyBreeze dark:bg-dark_input overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-700"
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        );

      case 'timeline':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {timelineWeeks.map((week) => (
              <div
                key={week.week}
                className="rounded-xl border border-PowderBlueBorder dark:border-dark_border p-4 bg-IcyBreeze/30 dark:bg-dark_input/30 space-y-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-primary/15 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                    {week.week}
                  </span>
                  <h4 className="font-bold text-sm text-MidnightNavyText dark:text-white">
                    {week.title}
                  </h4>
                </div>
                <ul className="space-y-1.5 text-xs text-SlateBlueText dark:text-darktext">
                  {week.topics.map((topic, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className="w-1 h-1 rounded-full bg-SlateBlueText/60 shrink-0" />
                      <span>{topic}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        );
    }
  };

  return (
    <div
      ref={modalRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        ref={contentRef}
        className="relative w-full max-w-5xl rounded-2xl bg-white dark:bg-darkmode border border-PowderBlueBorder dark:border-dark_border shadow-2xl max-h-[92vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Minimalist Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-7 py-4 border-b border-PowderBlueBorder dark:border-dark_border bg-white dark:bg-darkmode">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-primary/10 text-primary">
                {stage.platform}
              </span>
              <span className="text-[11px] text-SlateBlueText dark:text-darktext">
                {getLanguageType()}
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-MidnightNavyText dark:text-white truncate">
              {isAr ? stage.title_ar : stage.title_en}
            </h3>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="w-9 h-9 rounded-xl border border-PowderBlueBorder dark:border-dark_border flex items-center justify-center text-SlateBlueText hover:text-MidnightNavyText dark:hover:text-white hover:bg-IcyBreeze dark:hover:bg-dark_input transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Main Column */}
            <div className="lg:col-span-8 space-y-6">
              {stage.media_url && (
                <div className="rounded-xl overflow-hidden border border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze dark:bg-dark_input">
                  {stage.media_url.includes('youtube') || stage.media_url.includes('vimeo') ? (
                    <div className="aspect-video">
                      <iframe
                        src={stage.media_url}
                        className="w-full h-full"
                        allowFullScreen
                        loading="lazy"
                      />
                    </div>
                  ) : (
                    <div className="relative h-52 sm:h-64">
                      <img
                        src={stage.media_url}
                        alt={isAr ? stage.title_ar : stage.title_en}
                        className={`w-full h-full object-cover transition-opacity duration-300 ${
                          imageLoaded ? 'opacity-100' : 'opacity-0'
                        }`}
                        onLoad={() => setImageLoaded(true)}
                      />
                      {!imageLoaded && (
                        <div className="absolute inset-0 bg-IcyBreeze dark:bg-dark_input animate-pulse" />
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Clean Underline Tabs */}
              <div>
                <div className="flex items-center gap-1 overflow-x-auto border-b border-PowderBlueBorder dark:border-dark_border">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setActiveTab(tab.key)}
                        className={`inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
                          active
                            ? 'border-primary text-primary'
                            : 'border-transparent text-SlateBlueText dark:text-darktext hover:text-MidnightNavyText dark:hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-5">{renderTabContent()}</div>
              </div>
            </div>

            {/* Clean Summary Sidebar */}
            <aside className="lg:col-span-4 space-y-4">
              <div className="rounded-2xl border border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze/40 dark:bg-darklight p-5 space-y-4">
                <h4 className="text-sm font-bold text-MidnightNavyText dark:text-white">
                  {t('curriculum.stageOverview') || (isAr ? 'تفاصيل المرحلة' : 'Stage Details')}
                </h4>

                <dl className="divide-y divide-PowderBlueBorder dark:divide-dark_border text-xs sm:text-sm">
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-2 text-SlateBlueText dark:text-darktext">
                      <Cpu className="w-4 h-4 text-primary" />
                      <span>{isAr ? 'المستوى' : 'Level'}</span>
                    </dt>
                    <dd className="font-semibold text-MidnightNavyText dark:text-white">
                      {stage.difficulty_level || 'Beginner'}
                    </dd>
                  </div>

                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-2 text-SlateBlueText dark:text-darktext">
                      <Clock className="w-4 h-4 text-primary" />
                      <span>{isAr ? 'المدة' : 'Duration'}</span>
                    </dt>
                    <dd className="font-semibold text-MidnightNavyText dark:text-white">
                      {stage.duration}
                    </dd>
                  </div>

                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-2 text-SlateBlueText dark:text-darktext">
                      <Code2 className="w-4 h-4 text-primary" />
                      <span>{isAr ? 'نوع البرمجة' : 'Track'}</span>
                    </dt>
                    <dd className="font-semibold text-MidnightNavyText dark:text-white">
                      {getLanguageType()}
                    </dd>
                  </div>

                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-2 text-SlateBlueText dark:text-darktext">
                      <BookOpen className="w-4 h-4 text-primary" />
                      <span>{t('curriculum.lessons') || (isAr ? 'الدروس' : 'Lessons')}</span>
                    </dt>
                    <dd className="font-bold text-MidnightNavyText dark:text-white tabular-nums">
                      {stage.lessons_count}
                    </dd>
                  </div>

                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-2 text-SlateBlueText dark:text-darktext">
                      <Layers className="w-4 h-4 text-primary" />
                      <span>{t('curriculum.projects') || (isAr ? 'المشاريع' : 'Projects')}</span>
                    </dt>
                    <dd className="font-bold text-MidnightNavyText dark:text-white tabular-nums">
                      {stage.projects_count}
                    </dd>
                  </div>
                </dl>

                <div className="pt-2 space-y-2">
                  <button
                    type="button"
                    onClick={() => onEnroll(stage)}
                    className="w-full rounded-xl bg-primary hover:bg-primary/90 text-white py-3 px-4 font-semibold text-sm transition flex items-center justify-center gap-2 shadow-sm"
                  >
                    <span>{t('curriculum.enrollNow') || (isAr ? 'اشترك الآن' : 'Enroll Now')}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                  <p className="text-center text-[11px] text-SlateBlueText dark:text-darktext">
                    {t('curriculum.freeTrial') || (isAr ? 'متاح حصة تجريبية مجانية' : 'Free trial session available')}
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
});

StageModal.displayName = 'StageModal';

export default StageModal;
