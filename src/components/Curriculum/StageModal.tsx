'use client';
import { memo, useCallback, useEffect, useRef } from 'react';
import { X, Check, ArrowLeft, ArrowRight } from 'lucide-react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';

// ─── Types ────────────────────────────────────────────────────────────────────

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
  /** اختياري: لو ضفتهم في الموديل هيظهروا في "ما سيتعلمه الطالب" */
  outcomes_en?: string[];
  outcomes_ar?: string[];
}

interface StageModalProps {
  stage: CurriculumStage;
  /** ترتيب المرحلة (يبدأ من 0) */
  index: number;
  trackName: string;
  ageLabel: string;
  onClose: () => void;
  onEnroll: (stage: CurriculumStage) => void;
  t: (key: string) => string;
  locale: string;
}

// ─── Shared design pieces (بيستخدمها CurriculumTimeline كمان) ─────────────────

export const STAGE_GLYPHS = ['</>', '{ }', '▶', 'Aa', '★', '01'];

export const STAGE_TINTS = [
  'bg-[#E3EEF0] dark:bg-[#12303A]',
  'bg-[#FCE9DC] dark:bg-[#3A2418]',
  'bg-[#E8EEE3] dark:bg-[#1C2E22]',
];

/** "9–12 سنة" → { num: "9–12", unit: "سنة" } */
export function splitAge(s: string): { num: string; unit: string } {
  const m = (s || '').match(/^\s*([\d٠-٩][\d٠-٩\s–—\-+]*)\s*(.*)$/);
  return m ? { num: m[1].trim(), unit: m[2].trim() } : { num: s || '', unit: '' };
}

/** الأرقام دايماً LTR عشان "9–12" ما تتعكسش جوه سياق عربي */
export function AgeNum({ value }: { value: string }) {
  return (
    <bdi dir="ltr" className="inline-block">
      {value}
    </bdi>
  );
}

export function AgeTag({ label, className = '' }: { label: string; className?: string }) {
  const { num, unit } = splitAge(label);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-xs font-bold text-[#0F2A30] shadow-sm dark:bg-[#0b1116] dark:text-white ${className}`}
    >
      <AgeNum value={num} />
      {unit && <span>{unit}</span>}
    </span>
  );
}

/** المساحة الملونة (دوائر + رمز) اللي فوق الكارت وجنب المودال */
export function StageVisual({
  index,
  className = '',
  glyphClass = 'text-6xl',
  children,
}: {
  index: number;
  className?: string;
  glyphClass?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      dir="ltr"
      className={`relative flex items-center justify-center overflow-hidden ${
        STAGE_TINTS[index % STAGE_TINTS.length]
      } ${className}`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-[180px] -left-[180px] h-[360px] w-[360px] rounded-full border border-[#4A7C85]/25 dark:border-white/10"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-[120px] -left-[120px] h-[240px] w-[240px] rounded-full border border-[#4A7C85]/25 dark:border-white/10"
      />
      <span
        aria-hidden
        className={`relative select-none font-serif font-light text-[#4A7C85] dark:text-[#7FB6C0] ${glyphClass}`}
      >
        {STAGE_GLYPHS[index % STAGE_GLYPHS.length]}
      </span>
      {children}
    </div>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────

const StageModal = memo(
  ({ stage, index, trackName, ageLabel, onClose, onEnroll, t, locale }: StageModalProps) => {
    const modalRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const isAr = locale === 'ar';
    const tr = (ar: string, en: string) => (isAr ? ar : en);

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

    const ForwardArrow = isAr ? ArrowLeft : ArrowRight;

    const fallbackOutcomes = isAr
      ? ['بناء لعبة متكاملة', 'التفكير المنطقي', 'حل المشكلات', 'مشروع تخرج وشهادة إتمام']
      : ['Build a complete game', 'Logical thinking', 'Problem solving', 'Graduation project & certificate'];
    const customOutcomes = isAr ? stage.outcomes_ar : stage.outcomes_en;
    const outcomes = customOutcomes && customOutcomes.length > 0 ? customOutcomes : fallbackOutcomes;

    const dur = splitAge(stage.duration);
    const stats = [
      { value: dur.num || stage.duration, label: dur.unit || tr('أسابيع', 'weeks') },
      { value: String(stage.lessons_count), label: tr('درسًا', 'lessons') },
      { value: String(stage.projects_count), label: tr('مشاريع', 'projects') },
    ];

    const stageNo = String(index + 1).padStart(2, '0');

    return (
      <div
        ref={modalRef}
        dir={isAr ? 'rtl' : 'ltr'}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2A30]/60 p-3 backdrop-blur-[2px] dark:bg-black/70 sm:p-5"
        onClick={handleClose}
      >
        <div
          ref={contentRef}
          role="dialog"
          aria-modal="true"
          className="relative flex max-h-[92vh] w-full max-w-[1020px] flex-col overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-darklight md:min-h-[520px] md:flex-row md:overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Visual side */}
          <StageVisual
            index={index}
            glyphClass="text-7xl md:text-8xl"
            className="h-40 shrink-0 md:h-auto md:w-[36%]"
          >
            <AgeTag label={ageLabel} className="absolute start-5 top-5" />
          </StageVisual>

          {/* Content side */}
          <div className="relative flex flex-1 flex-col p-6 sm:p-10">
            <button
              type="button"
              onClick={handleClose}
              aria-label={tr('إغلاق', 'Close')}
              className="absolute end-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border border-[#E7E4DC] bg-white text-[#5F6B6F] transition hover:bg-[#F0F5F5] dark:border-[#2b333d] dark:bg-darkmode dark:text-darkmuted dark:hover:bg-[#0f2a31] sm:end-8 sm:top-8"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="pe-12">
              <p className="text-xs font-bold text-[#C2410C] dark:text-[#FB923C]">
                {tr('المرحلة', 'Stage')} {stageNo} · {trackName}
              </p>
              <h3 className="mt-2 text-2xl font-bold leading-snug text-[#0F2A30] dark:text-white sm:text-3xl">
                {isAr ? stage.title_ar : stage.title_en}
              </h3>
            </div>

            <p className="mt-4 text-[15px] leading-loose text-[#5F6B6F] dark:text-darkmuted">
              {isAr ? stage.description_ar : stage.description_en}
            </p>

            <h4 className="mb-3 mt-7 text-base font-bold text-[#0F2A30] dark:text-white">
              {tr('ما سيتعلمه الطالب', 'What the student will learn')}
            </h4>
            <ul className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              {outcomes.map((o, i) => (
                <li
                  key={i}
                  className="flex items-center gap-2.5 text-sm text-[#0F2A30] dark:text-white"
                >
                  <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border border-[#004E5B] text-[#004E5B] dark:border-[#7FB6C0] dark:text-[#7FB6C0]">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  <span>{o}</span>
                </li>
              ))}
            </ul>

            {/* Stats */}
            <dl className="mt-7 grid grid-cols-3 divide-x divide-[#E7E4DC] overflow-hidden rounded-lg border border-[#E7E4DC] rtl:divide-x-reverse dark:divide-[#2b333d] dark:border-[#2b333d]">
              {stats.map((s, i) => (
                <div key={i} className="px-3 py-4 text-center">
                  <dd className="font-serif text-3xl font-medium tabular-nums text-[#0F2A30] dark:text-white">
                    <AgeNum value={s.value} />
                  </dd>
                  <dt className="mt-0.5 text-xs text-[#5F6B6F] dark:text-darkmuted">{s.label}</dt>
                </div>
              ))}
            </dl>

            {/* Footer */}
            <div className="mt-auto flex flex-col gap-3 pt-8 sm:flex-row sm:items-center sm:gap-5">
              <button
                type="button"
                onClick={() => onEnroll(stage)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#004E5B] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#003b45] dark:bg-[#0E7C8F] dark:hover:bg-[#0b6677]"
              >
                {t('curriculum.enrollNow') || tr('اشترك الآن', 'Enroll now')}
                <ForwardArrow className="h-4 w-4" />
              </button>
              <p className="text-center text-xs text-[#5F6B6F] dark:text-darkmuted sm:text-start">
                {t('curriculum.freeTrial') || tr('حصة تجريبية مجانية متاحة', 'Free trial session available')}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  },
);

StageModal.displayName = 'StageModal';

export default StageModal;