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

// ─── Sticker tokens (نفس CurriculumTimeline) ─────────────────────────────────
const PALETTE = ['#FFB9A0', '#FEAF00', '#FF6700', '#8FD1C9'];
const INK = '#00303A';

const LINE = 'border-secondary dark:border-[#3b4551]';
const LINE_INK = 'border-secondary dark:border-[#05080d]';

const STICKER = `rounded-2xl border-2 ${LINE} shadow-sticker dark:shadow-[5px_5px_0_0_#0d5f6e]`;
const BOX = `rounded-xl border-2 ${LINE} bg-white dark:bg-darklight`;
const TAG_BASE = 'inline-block rounded-full border-2 px-3 text-[13px] font-extrabold';

const StageModal = memo(({ stage, onClose, onEnroll, t, locale }: StageModalProps) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const modalRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const isAr = locale === 'ar';

  useGSAP(
    () => {
      if (modalRef.current && contentRef.current) {
        gsap.fromTo(modalRef.current, { opacity: 0 }, { opacity: 1, duration: 0.2 });
        gsap.fromTo(
          contentRef.current,
          { opacity: 0, scale: 0.97, y: 14 },
          { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: 'power3.out' },
        );
      }
    },
    { scope: modalRef },
  );

  const handleClose = useCallback(() => {
    if (contentRef.current) {
      gsap.to(contentRef.current, {
        opacity: 0,
        scale: 0.97,
        y: 12,
        duration: 0.18,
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
    { key: 'curriculum', label: isAr ? 'المنهج' : 'Curriculum', icon: BookOpen },
    { key: 'skills', label: isAr ? 'المهارات' : 'Skills', icon: Target },
    { key: 'timeline', label: isAr ? 'خطة التعلم' : 'Learning Plan', icon: Calendar },
  ];

  const curriculumMetrics = [
    { title: isAr ? 'الدروس التفاعلية' : 'Interactive Lessons', count: stage.lessons_count },
    { title: isAr ? 'المشاريع العملية' : 'Hands-on Projects', count: stage.projects_count },
    { title: isAr ? 'التحديات البرمجية' : 'Coding Challenges', count: Math.floor(stage.lessons_count * 1.5) },
    { title: isAr ? 'الاختبارات التقييمية' : 'Assessments', count: Math.max(1, Math.floor(stage.lessons_count / 2)) },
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
              <h4 className="mb-2 text-base font-black text-secondary dark:text-white">
                {isAr ? 'عن المرحلة دي' : 'About this stage'}
              </h4>
              <p className="text-sm leading-relaxed text-secondary/80 dark:text-darkmuted">
                {isAr ? stage.description_ar : stage.description_en}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(isAr
                ? [
                    'تطبيق عملي مباشر في كل حصة',
                    'متابعة فردية من مدرب متخصص',
                    'مشاريع حقيقية تضاف للبورتفوليو',
                    'شهادة إتمام ومشروع تخرج',
                  ]
                : [
                    'Live hands-on practice every session',
                    'Dedicated guidance from an instructor',
                    'Real projects added to the portfolio',
                    'Completion certificate & final showcase',
                  ]
              ).map((point, idx) => (
                <div
                  key={idx}
                  className={`${BOX} flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-semibold text-secondary dark:text-white`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </div>
        );

      case 'curriculum':
        return (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {curriculumMetrics.map((item, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl border-2 p-4 text-center ${LINE_INK}`}
                  style={{ backgroundColor: PALETTE[idx % PALETTE.length], color: INK }}
                >
                  <div className="text-3xl font-black tabular-nums">{item.count}</div>
                  <div className="mt-1 text-xs font-extrabold">{item.title}</div>
                </div>
              ))}
            </div>

            <div className={`${BOX} space-y-2 p-4`}>
              <h4 className="text-base font-black text-secondary dark:text-white">
                {isAr ? 'المحتوى' : 'What is included'}
              </h4>
              <div className="grid grid-cols-1 gap-2 text-sm font-semibold text-secondary/80 dark:text-darkmuted sm:grid-cols-2">
                {(isAr
                  ? ['شرح تفاعلي مباشر', 'تمارين عملية وتحديات', 'مشاريع تطبيقية متدرجة', 'تقييمات متابعة دورية']
                  : ['Live interactive instruction', 'Practical exercises & challenges', 'Progressive real projects', 'Periodic progress assessments']
                ).map((line, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className={`h-2 w-2 shrink-0 rounded-sm border-2 bg-[#FEAF00] ${LINE_INK}`} />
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
              <div key={idx} className={`${BOX} p-3.5`}>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-extrabold text-secondary dark:text-white">{item.skill}</span>
                  <span className="font-black tabular-nums text-secondary dark:text-white">
                    {item.progress}%
                  </span>
                </div>
                <div
                  className={`h-3 w-full overflow-hidden rounded-full border-2 bg-[#FFF4E3] dark:bg-darkmode ${LINE}`}
                >
                  <div
                    className="h-full bg-primary transition-all duration-700"
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        );

      case 'timeline':
        return (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {timelineWeeks.map((week, i) => (
              <div key={week.week} className={`${BOX} space-y-2.5 p-4`}>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 text-sm font-black ${LINE_INK}`}
                    style={{ backgroundColor: PALETTE[i % PALETTE.length], color: INK }}
                  >
                    {week.week}
                  </span>
                  <h4 className="text-sm font-black text-secondary dark:text-white">{week.title}</h4>
                </div>
                <ul className="space-y-1.5 text-xs font-semibold text-secondary/80 dark:text-darkmuted">
                  {week.topics.map((topic, k) => (
                    <li key={k} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-secondary dark:bg-darkmuted" />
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

  const detailRows = [
    {
      icon: Cpu,
      label: isAr ? 'المستوى' : 'Level',
      value: stage.difficulty_level || (isAr ? 'مبتدئ' : 'Beginner'),
    },
    { icon: Clock, label: isAr ? 'المدة' : 'Duration', value: stage.duration },
    { icon: Code2, label: isAr ? 'نوع البرمجة' : 'Track', value: getLanguageType() },
    { icon: BookOpen, label: t('curriculum.lessons') || (isAr ? 'الدروس' : 'Lessons'), value: stage.lessons_count },
    { icon: Layers, label: t('curriculum.projects') || (isAr ? 'المشاريع' : 'Projects'), value: stage.projects_count },
  ];

  return (
    <div
      ref={modalRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-secondary/75 p-3 dark:bg-black/70 sm:p-5"
      onClick={handleClose}
    >
      <div
        ref={contentRef}
        role="dialog"
        aria-modal="true"
        className={`relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden bg-[#FFF4E3] dark:bg-darkmode ${STICKER}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between gap-4 border-b-2 bg-[#FEAF00] px-5 py-4 text-secondary sm:px-7 ${LINE_INK}`}
        >
          <div className="min-w-0">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className={`${TAG_BASE} bg-white border-secondary dark:border-[#05080d]`}>
                {stage.platform}
              </span>
              <span className="text-xs font-extrabold">{getLanguageType()}</span>
            </div>
            <h3 className="truncate text-xl font-black sm:text-2xl">
              {isAr ? stage.title_ar : stage.title_en}
            </h3>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 bg-white text-secondary transition hover:bg-secondary hover:text-white dark:border-[#05080d] dark:hover:bg-[#05080d] ${'border-secondary'}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              {stage.media_url && (
                <div className={`overflow-hidden rounded-xl border-2 bg-white dark:bg-darklight ${LINE}`}>
                  {stage.media_url.includes('youtube') || stage.media_url.includes('vimeo') ? (
                    <div className="aspect-video">
                      <iframe src={stage.media_url} className="h-full w-full" allowFullScreen loading="lazy" />
                    </div>
                  ) : (
                    <div className="relative h-52 sm:h-64">
                      <img
                        src={stage.media_url}
                        alt={isAr ? stage.title_ar : stage.title_en}
                        className={`h-full w-full object-cover transition-opacity duration-300 ${
                          imageLoaded ? 'opacity-100' : 'opacity-0'
                        }`}
                        onLoad={() => setImageLoaded(true)}
                      />
                      {!imageLoaded && <div className="absolute inset-0 animate-pulse bg-slate-200 dark:bg-dark_input" />}
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2" role="tablist">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveTab(tab.key)}
                        className={`${TAG_BASE} inline-flex items-center gap-2 whitespace-nowrap py-1.5 text-sm transition ${
                          active
                            ? 'border-secondary bg-secondary text-white dark:border-[#FEAF00] dark:bg-[#FEAF00] dark:text-secondary'
                            : 'border-secondary bg-white text-secondary hover:bg-[#FEAF00] dark:border-[#3b4551] dark:bg-darklight dark:text-white dark:hover:bg-darkmode'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-5">{renderTabContent()}</div>
              </div>
            </div>

            {/* Sidebar */}
            <aside className="lg:col-span-4">
              <div className={`space-y-4 bg-white p-5 dark:bg-darklight ${STICKER}`}>
                <h4 className="text-base font-black text-secondary dark:text-white">
                  {t('curriculum.stageOverview') || (isAr ? 'تفاصيل المرحلة' : 'Stage details')}
                </h4>

                <dl className="divide-y-2 divide-dashed divide-slate-300 text-sm dark:divide-[#2b333d]">
                  {detailRows.map((row) => {
                    const Icon = row.icon;
                    return (
                      <div key={row.label} className="flex items-center justify-between gap-2 py-2.5">
                        <dt className="flex items-center gap-2 font-semibold text-secondary/80 dark:text-darkmuted">
                          <Icon className="h-4 w-4 text-primary" />
                          <span>{row.label}</span>
                        </dt>
                        <dd className="font-black tabular-nums text-secondary dark:text-white">{row.value}</dd>
                      </div>
                    );
                  })}
                </dl>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onEnroll(stage)}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl border-2 bg-primary px-4 py-3 text-base font-black text-[#00303A] shadow-sticker-sm transition-all duration-150 hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none dark:shadow-[3px_3px_0_0_#0d5f6e] ${LINE_INK}`}
                  >
                    <span>{t('curriculum.enrollNow') || (isAr ? 'اشترك الآن' : 'Enroll now')}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                  <p className="text-center text-xs font-bold text-secondary/80 dark:text-darkmuted">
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