import React from 'react';
import { Eye, Play, Star } from 'lucide-react';
import type { VideoItem } from '../types.ts';
import { formatDateArabic, formatViews } from '../utils/youtube.ts';
import { SmartThumbnail } from './SmartThumbnail.tsx';

interface VideoCardProps {
  video: VideoItem;
  categoryName: string;
  onSelect: (video: VideoItem) => void;
}

export function VideoCard({ video, categoryName, onSelect }: VideoCardProps) {
  return (
    <article
      onClick={() => onSelect(video)}
      className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:border-[#007A3D] hover:shadow-xl dark:border-slate-800/90 dark:bg-[#131a24] dark:hover:border-[#d4a843]/50 dark:hover:shadow-black/50"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-slate-100 dark:bg-[#0b0f14]">
        <SmartThumbnail
          video={video}
          className="transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent opacity-70 transition-opacity group-hover:opacity-90 dark:from-[#0b0f14]/85" />

        {/* زر تشغيل عائم */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#007A3D] text-white shadow-lg dark:bg-[#d4a843] dark:text-[#0b0f14]">
            <Play className="mr-0.5 h-5 w-5 fill-current" />
          </div>
        </div>

        {/* مؤشر القسم على الصورة */}
        <span className="absolute top-3 right-3 rounded-md bg-black/70 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm dark:bg-[#0b0f14]/85 dark:text-[#d4a843]">
          {categoryName}
        </span>

        {video.featured && (
          <span className="absolute top-3 left-3 flex items-center gap-1 rounded-md bg-[#C8102E] px-2 py-1 text-[10px] font-bold text-white">
            <Star className="h-3 w-3 fill-current" />
            مميز
          </span>
        )}
      </div>

      <div className="space-y-2.5 p-4">
        <h3 className="line-clamp-2 text-base font-bold leading-snug text-slate-900 transition-colors group-hover:text-[#007A3D] dark:text-slate-100 dark:group-hover:text-[#d4a843]">
          {video.title}
        </h3>
        {video.description && (
          <p className="line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {video.description}
          </p>
        )}
        <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-xs text-slate-500 tabular-nums dark:border-slate-800/80 dark:text-slate-400">
          <span className="flex items-center gap-1 font-semibold text-[#007A3D] dark:text-[#d4a843]">
            <Eye className="h-3.5 w-3.5 shrink-0" />
            {formatViews(video.views)}
          </span>
          <span>{formatDateArabic(video.publishedAt)}</span>
        </div>
      </div>
    </article>
  );
}
