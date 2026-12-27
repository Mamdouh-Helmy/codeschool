'use client';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Check, ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { AgeNum, STAGE_GLYPHS, parseAge } from './curriculumShared';

export { AgeNum, STAGE_GLYPHS, TILE_COLORS } from './curriculumShared';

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

/** نفس ترتيب ألوان الكروت في CurriculumTimeline */
const PANELS = [
  'bg-primary text-white',
  'bg-PaleCyan text-secondary',
  'bg-secondary text-white',
  'bg-LightYellow text-[#00303A]',
];

/** بيحسّن صور Cloudinary، وأي رابط تاني بيرجع زي ما هو */
export function cldUrl(url: string | undefined | null, width = 800): string {
  if (!url) return '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width},c_limit/`);
}

// ─── Modal ────────────────────────────────────────────────────────────────────

const StageModal = memo(
  ({ stage, index, ageLabel, onClose, onEnroll, t, locale }: StageModalProps) => {
    const modalRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const isAr = locale === 'ar';
    const tr = (ar: string, en: string) => (isAr ? ar : en);
    const [imgFailed, setImgFailed] = useState(false);
    const hasImg = !!stage.media_url && !imgFailed;
    const title = isAr ? stage.title_ar : stage.title_en;

    useGSAP(
      () => {
        if (modalRef.current && contentRef.current) {
          gsap.fromTo(modalRef.current, { opacity: 0 }, { opacity: 1, duration: 0.2 });
          gsap.fromTo(
            contentRef.current,
            { opacity: 0, scale: 0.96, y: 16 },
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
          scale: 0.96,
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

    const plat = stage.platform || tr('البرمجة', 'coding');
    const fallbackOutcomes = isAr
      ? [`تعلّم ${plat}`, `${stage.projects_count} مشاريع عملية`, `${stage.lessons_count} درس تفاعلي`, 'شهادة إتمام']
      : [`Learn ${plat}`, `${stage.projects_count} hands-on projects`, `${stage.lessons_count} interactive lessons`, 'Completion certificate'];
    const customOutcomes = isAr ? stage.outcomes_ar : stage.outcomes_en;
    const outcomes = customOutcomes?.length ? customOutcomes : fallbackOutcomes;

    const stats = [
      { value: stage.duration, label: tr('المدة', 'Duration') },
      { value: String(stage.lessons_count), label: tr('درس', 'lessons') },
      { value: String(stage.projects_count), label: tr('مشاريع', 'projects') },
    ];

    const { num: ageNum, unit: ageUnit } = parseAge(ageLabel, isAr);

    return (
      <div
        ref={modalRef}
        dir={isAr ? 'rtl' : 'ltr'}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5"
        onClick={handleClose}
      >
        <div
          ref={contentRef}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="relative flex max-h-[92vh] w-full max-w-[1040px] flex-col overflow-y-auto rounded-[28px] bg-white shadow-2xl dark:bg-darklight md:min-h-[520px] md:flex-row md:overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={handleClose}
            aria-label={tr('إغلاق', 'Close')}
            className="absolute end-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white transition hover:bg-black/60"
          >
            <X className="h-4 w-4" />
          </button>

          {/* ═════════ الصورة ═════════ */}
          <div
            className={`relative flex shrink-0 flex-col justify-between gap-5 overflow-hidden p-5 md:p-7 ${
              hasImg ? 'md:w-[46%]' : 'min-h-[16rem] md:w-[36.7%]'
            } ${PANELS[index % PANELS.length]}`}
          >
            <span
              aria-hidden
              className="pointer-events-none absolute -left-[90px] -top-[70px] h-[300px] w-[300px] rounded-full bg-white/20"
            />
            <div className="relative flex flex-1 items-center justify-center">
              {hasImg ? (
                /* الصورة كاملة من غير قص */
                <img
                  src={cldUrl(stage.media_url, 1200)}
                  alt={title}
                  decoding="async"
                  onError={() => setImgFailed(true)}
                  className="block h-auto max-h-[55vh] w-full rounded-2xl object-contain shadow-lg"
                />
              ) : (
                <span aria-hidden dir="ltr" className="select-none text-7xl font-black md:text-[88px]">
                  {STAGE_GLYPHS[index % STAGE_GLYPHS.length]}
                </span>
              )}
            </div>

            <div className="relative">
              <span className="inline-flex rounded-full bg-[#00303A] px-3 py-1 text-xs font-black text-white">
                <AgeNum value={ageNum} />
                {ageUnit && <span className="ms-1">{ageUnit}</span>}
              </span>
              <h3 style={{ color: 'inherit' }} className="mt-3 text-3xl font-black leading-tight">
                {title}
              </h3>
            </div>
          </div>

          {/* ═════════ التفاصيل ═════════ */}
          <div className="relative flex flex-1 flex-col p-6 text-secondary dark:text-white sm:px-9 sm:pb-9 sm:pt-14 md:min-h-0 md:overflow-y-auto">
            <p className="text-[15px] leading-7 text-secondary/80 dark:text-darkmuted">
              {isAr ? stage.description_ar : stage.description_en}
            </p>

            <h4 className="mb-3 mt-6 text-xl font-black">{tr('هيتعلم إيه؟', 'What will they learn?')}</h4>
            <ul className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              {outcomes.map((o, i) => (
                <li key={i} className="flex items-center gap-2 text-sm font-extrabold">
                  <Check className="h-4 w-4 shrink-0 text-primary" strokeWidth={3} />
                  <span>{o}</span>
                </li>
              ))}
            </ul>

            <dl className="mt-5 grid grid-cols-3 gap-3">
              {stats.map((s, i) => (
                <div key={i} className="rounded-2xl bg-IcyBreeze px-2 py-4 text-center dark:bg-white/10">
                  <dd className="text-xl font-black tabular-nums sm:text-[22px]">
                    {/* bdi عشان "30 Weeks" ما تتقلبش */}
                    <bdi>{s.value}</bdi>
                  </dd>
                  <dt className="mt-0.5 text-xs font-extrabold text-secondary/70 dark:text-darkmuted">{s.label}</dt>
                </div>
              ))}
            </dl>

            <div className="mt-auto pt-8">
              <button
                type="button"
                onClick={() => onEnroll(stage)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-[18px] text-lg font-black text-white transition hover:bg-[#e65c00] active:scale-[0.99]"
              >
                {t('curriculum.enrollNow') || tr('اشترك الآن', 'Enroll now')}
                <ForwardArrow className="h-5 w-5" strokeWidth={3} />
              </button>
              <p className="mt-2.5 text-center text-xs font-extrabold text-secondary/70 dark:text-darkmuted">
                {t('curriculum.freeTrial') || tr('متاح حصة تجريبية مجانية', 'Free trial session available')}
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