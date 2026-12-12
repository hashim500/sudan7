import React from 'react';
import { Eye, ListVideo, Play, Star } from 'lucide-react';
import type { PlaylistItem } from '../types.ts';
import { formatDateArabic, formatViews } from '../utils/youtube.ts';
import { SmartThumbnail } from './SmartThumbnail.tsx';

interface PlaylistCardProps {
  playlist: PlaylistItem;
  categoryName: string;
  onSelect: (playlist: PlaylistItem) => void;
}

export function PlaylistCard({
  playlist,
  categoryName,
  onSelect,
}: PlaylistCardProps) {
  return (
    <article
      onClick={() => onSelect(playlist)}
      className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:border-[#007A3D] hover:shadow-xl dark:border-slate-800/90 dark:bg-[#131a24] dark:hover:border-[#d4a843]/50 dark:hover:shadow-black/50"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-slate-100 dark:bg-[#0b0f14]">
        <SmartThumbnail
          thumbCollection="playlistThumbnails"
          video={{
            id: playlist.id,
            coverVideoId: playlist.coverVideoId,
            customThumbnail: playlist.customThumbnail,
            title: playlist.title,
          }}
          className="transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-75 transition-opacity group-hover:opacity-90 dark:from-[#0b0f14]/85" />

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

        {playlist.featured && (
          <span className="absolute top-3 left-3 flex items-center gap-1 rounded-md bg-[#C8102E] px-2 py-1 text-[10px] font-bold text-white">
            <Star className="h-3 w-3 fill-current" />
            مميزة
          </span>
        )}

        {/* شارة قائمة التشغيل الكاملة */}
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-md bg-[#007A3D]/90 px-2.5 py-1 text-[11px] font-extrabold text-white backdrop-blur-sm dark:bg-[#d4a843]/95 dark:text-[#0b0f14]">
          <ListVideo className="h-3.5 w-3.5" />
          قائمة تشغيل كاملة
        </span>
      </div>

      <div className="space-y-2.5 p-4">
        <h3 className="line-clamp-2 text-base font-bold leading-snug text-slate-900 transition-colors group-hover:text-[#007A3D] dark:text-slate-100 dark:group-hover:text-[#d4a843]">
          {playlist.title}
        </h3>
        {playlist.description && (
          <p className="line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {playlist.description}
          </p>
        )}
        <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-xs text-slate-500 tabular-nums dark:border-slate-800/80 dark:text-slate-400">
          <span className="flex items-center gap-1 font-semibold text-[#007A3D] dark:text-[#d4a843]">
            <Eye className="h-3.5 w-3.5 shrink-0" />
            {formatViews(playlist.views)}
          </span>
          <span>{formatDateArabic(playlist.publishedAt)}</span>
        </div>
      </div>
    </article>
  );
}
