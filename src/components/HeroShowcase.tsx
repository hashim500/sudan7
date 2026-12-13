import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  ListVideo,
  Play,
  Star,
} from 'lucide-react';
import type { PlaylistItem, VideoItem } from '../types.ts';
import { formatViews } from '../utils/youtube.ts';
import { SmartThumbnail } from './SmartThumbnail.tsx';

export type SliderEntry =
  | { kind: 'video'; item: VideoItem }
  | { kind: 'playlist'; item: PlaylistItem };

interface HeroShowcaseProps {
  sliderMode: 'auto' | 'manual';
  sliderIds: string[];
  videos: VideoItem[];
  playlists: PlaylistItem[];
  getCategoryName: (catId: string) => string;
  onSelectVideo: (video: VideoItem) => void;
  onSelectPlaylist: (playlist: PlaylistItem) => void;
  onBrowseMore: () => void;
}

export function HeroShowcase({
  sliderMode,
  sliderIds,
  videos,
  playlists,
  getCategoryName,
  onSelectVideo,
  onSelectPlaylist,
  onBrowseMore,
}: HeroShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const autoSlides = useMemo<SliderEntry[]>(() => {
    const featuredVids = videos.filter((v) => v.featured);
    const featuredPls = playlists.filter((p) => p.featured);
    const baseVids =
      featuredVids.length > 0
        ? featuredVids
        : [...videos].sort((a, b) => (b.views || 0) - (a.views || 0));

    const combined: SliderEntry[] = [
      ...baseVids.slice(0, 5).map((item) => ({ kind: 'video' as const, item })),
      ...featuredPls
        .slice(0, 2)
        .map((item) => ({ kind: 'playlist' as const, item })),
    ];

    if (combined.length === 0 && playlists.length > 0) {
      return playlists
        .slice(0, 4)
        .map((item) => ({ kind: 'playlist' as const, item }));
    }
    return combined.slice(0, 6);
  }, [videos, playlists]);

  const slides = useMemo<SliderEntry[]>(() => {
    if (sliderMode === 'manual' && sliderIds.length > 0) {
      const videoMap = new Map(videos.map((v) => [v.id, v]));
      const playlistMap = new Map(playlists.map((p) => [p.id, p]));
      const manual: SliderEntry[] = [];
      for (const id of sliderIds) {
        const vid = videoMap.get(id);
        if (vid) {
          manual.push({ kind: 'video', item: vid });
          continue;
        }
        const pl = playlistMap.get(id);
        if (pl) {
          manual.push({ kind: 'playlist', item: pl });
        }
      }
      if (manual.length > 0) return manual;
    }
    return autoSlides;
  }, [sliderMode, sliderIds, videos, playlists, autoSlides]);

  const picks = useMemo(() => {
    const sliderKeys = new Set(slides.map((s) => s.item.id));
    const candidates = videos.filter((v) => !sliderKeys.has(v.id));
    const ordered =
      candidates.length >= 3
        ? candidates
        : [...videos].sort((a, b) => (b.views || 0) - (a.views || 0));
    return ordered.slice(0, 3);
  }, [videos, slides]);

  useEffect(() => {
    if (activeIndex >= slides.length) {
      setActiveIndex(0);
    }
  }, [slides.length, activeIndex]);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  if (slides.length === 0 && picks.length === 0) {
    return null;
  }

  const currentSlide = slides[activeIndex] || slides[0];

  const handleOpenSlide = (entry: SliderEntry) => {
    if (entry.kind === 'playlist') {
      onSelectPlaylist(entry.item);
    } else {
      onSelectVideo(entry.item);
    }
  };

  const goPrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      aria-label="سلايدر المواضيع البارزة ومختاراتنا"
      className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.9fr)_minmax(290px,0.9fr)]"
    >
      {/* يمين الشاشة (RTL): السلايدر الرئيسي للفيديوهات والمواضيع البارزة */}
      {currentSlide && (
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          onClick={() => handleOpenSlide(currentSlide)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleOpenSlide(currentSlide);
            }
          }}
          className="group relative isolate flex min-h-[290px] cursor-pointer flex-col justify-end overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-lg focus:outline-none focus:ring-2 focus:ring-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:focus:ring-[#d4a843] sm:min-h-[380px] lg:h-[415px]"
        >
          <SmartThumbnail
            key={currentSlide.item.id}
            video={currentSlide.item}
            thumbCollection={
              currentSlide.kind === 'playlist'
                ? 'playlistThumbnails'
                : 'videoThumbnails'
            }
            priority
            className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />

          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/30 to-black/15" />

          {/* لمسة علم السودان في الزاوية العلوية للعرض */}
          <div className="pointer-events-none absolute top-4 right-4 flex items-center gap-2 rounded-lg bg-black/55 px-2.5 py-1.5 text-[11px] font-bold text-white backdrop-blur-sm">
            <span className="inline-flex h-3 w-5 overflow-hidden rounded-[2px] border border-white/30">
              <span className="w-1.5 bg-[#007A3D]" />
              <span className="flex flex-1 flex-col">
                <span className="h-1/3 bg-[#C8102E]" />
                <span className="h-1/3 bg-white" />
                <span className="h-1/3 bg-black" />
              </span>
            </span>
            {currentSlide.kind === 'playlist' ? (
              <span className="inline-flex items-center gap-1">
                <ListVideo className="h-3.5 w-3.5 text-[#d4a843]" />
                قائمة تشغيل بارزة
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <Star className="h-3 w-3 fill-current text-[#d4a843]" />
                موضوع بارز
              </span>
            )}
          </div>

          {/* زر التشغيل المركزي المطابق للتصميم */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/85 bg-black/45 text-white shadow-2xl backdrop-blur-sm transition-transform duration-300 group-hover:scale-110 group-hover:bg-[#007A3D] sm:h-20 sm:w-20">
              <Play className="mr-1 h-7 w-7 fill-current sm:h-8 sm:w-8" />
            </div>
          </div>

          {/* أسهم التنقل يمين ويسار */}
          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="الشريحة السابقة"
                className="absolute top-1/2 right-3 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/50 bg-black/45 text-white backdrop-blur-sm transition-all hover:bg-[#007A3D] hover:border-white sm:right-4"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="الشريحة التالية"
                className="absolute top-1/2 left-3 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/50 bg-black/45 text-white backdrop-blur-sm transition-all hover:bg-[#007A3D] hover:border-white sm:left-4"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            </>
          )}

          {/* معلومات الشريحة ونقاط التنقل السفلية */}
          <div className="relative z-10 flex flex-col gap-3 p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-200">
              <span className="rounded bg-[#007A3D] px-2.5 py-0.5 text-white">
                {getCategoryName(currentSlide.item.categoryId)}
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums text-slate-200">
                <Eye className="h-3.5 w-3.5" />
                {formatViews(currentSlide.item.views)}
              </span>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="line-clamp-2 max-w-2xl text-lg font-extrabold leading-snug text-white drop-shadow sm:text-2xl">
                {currentSlide.item.title}
              </h2>

              {slides.length > 1 && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex shrink-0 items-center justify-center gap-2 self-center sm:self-end"
                >
                  {slides.map((s, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={s.item.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`الانتقال إلى الشريحة ${idx + 1}`}
                        className={`h-3 rounded-full border border-white/80 transition-all ${
                          isActive
                            ? 'w-7 bg-[#007A3D] shadow-md'
                            : 'w-3 bg-white/75 hover:bg-white'
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* يسار الشاشة (RTL): بطاقة مختاراتنا */}
      <aside
        aria-label="مختاراتنا"
        className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#131a24]"
      >
        <div className="bg-[#007A3D] px-5 py-3 text-center text-white">
          <h3 className="text-lg font-extrabold tracking-tight">مختاراتنا</h3>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-3 p-4">
          <div className="space-y-3">
            {picks.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => onSelectVideo(v)}
                className="group flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-2 text-right transition-all hover:border-[#007A3D]/50 hover:bg-slate-100/80 dark:border-slate-800/80 dark:bg-[#0b0f14]/80 dark:hover:border-[#d4a843]/40"
              >
                <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-slate-200 dark:bg-[#1a222d]">
                  <SmartThumbnail video={v} />
                  <span className="absolute bottom-1 left-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white">
                    <Play className="mr-0.5 h-2.5 w-2.5 fill-current" />
                  </span>
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <h4 className="line-clamp-2 text-xs font-extrabold leading-snug text-slate-900 transition-colors group-hover:text-[#007A3D] dark:text-slate-100 dark:group-hover:text-[#d4a843] sm:text-sm">
                    {v.title}
                  </h4>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                    <Eye className="h-3.5 w-3.5 text-[#007A3D] dark:text-[#d4a843]" />
                    {formatViews(v.views)}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onBrowseMore}
            className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-800 transition-colors hover:border-[#007A3D] hover:bg-[#007A3D] hover:text-white dark:border-slate-700 dark:bg-[#0b0f14] dark:text-slate-200 dark:hover:border-[#d4a843] dark:hover:bg-[#d4a843] dark:hover:text-[#0b0f14]"
          >
            <span>المزيد من الفيديوهات</span>
            <ChevronLeft className="h-4 w-4 rounded-full bg-[#007A3D] p-0.5 text-white dark:bg-[#d4a843] dark:text-[#0b0f14]" />
          </button>
        </div>
      </aside>
    </section>
  );
}
