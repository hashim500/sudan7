import React, { useState } from 'react';
import { Flag, Moon, PartyPopper, Sparkles, Star, X } from 'lucide-react';
import type { CelebrationOccasion, SiteSettings } from '../types.ts';

interface CelebrationBannerProps {
  settings: SiteSettings;
}

const OCCASION_STYLES: Record<
  CelebrationOccasion,
  {
    label: string;
    gradient: string;
    accentBadge: string;
  }
> = {
  national: {
    label: 'مناسبة وطنية',
    gradient:
      'from-[#007A3D] via-[#065f30] to-[#111827] border-b-2 border-[#d4a843]/50',
    accentBadge: 'bg-[#C8102E] text-white',
  },
  independence: {
    label: 'ذكرى الاستقلال',
    gradient:
      'from-[#007A3D] via-[#04522a] to-[#8a0d21] border-b-2 border-white/25',
    accentBadge: 'bg-white text-[#007A3D]',
  },
  eid_fitr: {
    label: 'عيد الفطر المبارك',
    gradient:
      'from-[#065f46] via-[#047857] to-[#b45309] border-b-2 border-[#fde68a]/50',
    accentBadge: 'bg-[#fde68a] text-[#78350f]',
  },
  eid_adha: {
    label: 'عيد الأضحى المبارك',
    gradient:
      'from-[#1e3a8a] via-[#007A3D] to-[#92400e] border-b-2 border-[#fde68a]/50',
    accentBadge: 'bg-[#fde68a] text-[#78350f]',
  },
  ramadan: {
    label: 'شهر رمضان المبارك',
    gradient:
      'from-[#0f172a] via-[#1e1b4b] to-[#312e81] border-b-2 border-[#d4a843]/60',
    accentBadge: 'bg-[#d4a843] text-[#0b0f14]',
  },
  custom: {
    label: 'احتفالية خاصة',
    gradient:
      'from-[#9a3412] via-[#b91c1c] to-[#007A3D] border-b-2 border-white/25',
    accentBadge: 'bg-white text-[#9a3412]',
  },
};

function OccasionIcon({ occasion }: { occasion: CelebrationOccasion }) {
  switch (occasion) {
    case 'ramadan':
      return <Moon className="h-4 w-4 shrink-0" />;
    case 'eid_fitr':
    case 'eid_adha':
      return <Star className="h-4 w-4 shrink-0 fill-current" />;
    case 'independence':
    case 'national':
      return <Flag className="h-4 w-4 shrink-0" />;
    default:
      return <PartyPopper className="h-4 w-4 shrink-0" />;
  }
}

export function CelebrationBanner({ settings }: CelebrationBannerProps) {
  const [dismissedForView, setDismissedForView] = useState(false);

  if (!settings.celebrationEnabled || dismissedForView) {
    return null;
  }

  const occasion = settings.celebrationOccasion || 'national';
  const style = OCCASION_STYLES[occasion] || OCCASION_STYLES.national;
  const title = settings.celebrationTitle.trim() || 'احتفالية منصة سودان تيوب';
  const subtitle = settings.celebrationSubtitle.trim();

  return (
    <div
      role="region"
      aria-label="احتفالية المنصة"
      className={`relative overflow-hidden bg-gradient-to-l ${style.gradient} text-white`}
    >
      {/* لمسة زخرفية خفيفة غير تفاعلية */}
      <div className="pointer-events-none absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_18%_50%,rgba(255,255,255,0.45),transparent_36%),radial-gradient(circle_at_85%_40%,rgba(212,168,67,0.45),transparent_40%)]" />

      <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="hidden h-9 w-14 shrink-0 overflow-hidden rounded-lg border border-white/30 bg-white shadow-sm sm:block">
            <img
              src="/assets/aistudio/81148d1ef1db5dedbabbc093d21ea25e_6b0b23ff.jpg"
              alt="علم السودان"
              draggable={false}
              className="h-full w-full select-none object-cover"
            />
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-extrabold shadow-sm ${style.accentBadge}`}
          >
            <OccasionIcon occasion={occasion} />
            <span>{style.label}</span>
          </span>

          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 truncate text-xs font-extrabold sm:text-sm">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#fde68a]" />
              <span className="truncate">{title}</span>
            </p>
            {subtitle && (
              <p className="hidden truncate text-[11px] text-white/90 md:block">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDismissedForView(true)}
          aria-label="إخفاء شريط الاحتفالية"
          title="إخفاء مؤقتاً"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-black/25 text-white/90 transition-colors hover:bg-black/45 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
