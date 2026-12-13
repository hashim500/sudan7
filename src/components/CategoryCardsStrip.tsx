import React from 'react';
import {
  BookOpen,
  Drama,
  GraduationCap,
  Mic2,
  Newspaper,
  Play,
} from 'lucide-react';
import type { Category } from '../types.ts';

interface CategoryCardsStripProps {
  categories: Category[];
  getCategoryCount: (catId: string) => number;
  onSelectCategory: (catId: string) => void;
}

const CARD_PALETTES = [
  {
    bg: 'from-[#ea580c] via-[#f59e0b] to-[#d97706]',
    arrowColor: 'text-[#ea580c]',
  },
  {
    bg: 'from-[#0369a1] via-[#0284c7] to-[#1d4ed8]',
    arrowColor: 'text-[#0284c7]',
  },
  {
    bg: 'from-[#6b21a8] via-[#7e22ce] to-[#9333ea]',
    arrowColor: 'text-[#7e22ce]',
  },
  {
    bg: 'from-[#047857] via-[#007A3D] to-[#15803d]',
    arrowColor: 'text-[#007A3D]',
  },
  {
    bg: 'from-[#9f1239] via-[#C8102E] to-[#be123c]',
    arrowColor: 'text-[#C8102E]',
  },
];

function CategoryMotif({ name, index }: { name: string; index: number }) {
  const lower = name.toLowerCase();
  if (lower.includes('تعليم') || lower.includes('ثقاف') || lower.includes('أدب')) {
    return index % 2 === 0 ? (
      <BookOpen className="h-12 w-12 text-white/30 transition-transform duration-300 group-hover:scale-110" />
    ) : (
      <GraduationCap className="h-12 w-12 text-white/30 transition-transform duration-300 group-hover:scale-110" />
    );
  }
  if (lower.includes('ترفيه') || lower.includes('منوع')) {
    return (
      <Drama className="h-12 w-12 text-white/30 transition-transform duration-300 group-hover:scale-110" />
    );
  }
  if (lower.includes('شعر') || lower.includes('فن') || lower.includes('موسيق')) {
    return (
      <Mic2 className="h-12 w-12 text-white/30 transition-transform duration-300 group-hover:scale-110" />
    );
  }
  if (lower.includes('أخبار') || lower.includes('عام')) {
    return (
      <Newspaper className="h-12 w-12 text-white/30 transition-transform duration-300 group-hover:scale-110" />
    );
  }
  const icons = [BookOpen, GraduationCap, Mic2, Drama, Newspaper];
  const Icon = icons[index % icons.length];
  return (
    <Icon className="h-12 w-12 text-white/30 transition-transform duration-300 group-hover:scale-110" />
  );
}

export function CategoryCardsStrip({
  categories,
  getCategoryCount,
  onSelectCategory,
}: CategoryCardsStripProps) {
  if (categories.length === 0) return null;

  return (
    <section aria-label="أقسام المنصة">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map((cat, idx) => {
          const palette = CARD_PALETTES[idx % CARD_PALETTES.length];
          const count = getCategoryCount(cat.id);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`group relative flex h-24 items-center justify-between overflow-hidden rounded-2xl bg-gradient-to-l ${palette.bg} px-5 py-4 text-right text-white shadow-md transition-all duration-200 hover:-translate-y-1 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#007A3D] dark:focus:ring-[#d4a843]`}
            >
              {/* إضاءة خلفية لطيفة */}
              <div className="pointer-events-none absolute -top-6 -left-6 h-24 w-24 rounded-full bg-white/15 blur-xl" />

              {/* أيقونة تشغيل دائرية + اسم القسم */}
              <div className="relative z-10 flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-md transition-transform duration-200 group-hover:scale-110">
                  <Play
                    className={`mr-0.5 h-4 w-4 fill-current ${palette.arrowColor}`}
                  />
                </span>
                <div className="min-w-0">
                  <h3 className="line-clamp-1 text-base font-extrabold leading-snug text-white drop-shadow-sm sm:text-lg">
                    {cat.name}
                  </h3>
                  <span className="block text-[11px] font-bold tabular-nums text-white/85">
                    {count} فيديو · صفحة القسم
                  </span>
                </div>
              </div>

              {/* رمز بصري معبر على الطرف الآخر من البطاقة */}
              <div className="relative z-10 shrink-0 pr-2">
                <CategoryMotif name={cat.name} index={idx} />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
