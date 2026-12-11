import React from 'react';
import { ArrowRight, Eye, Share2 } from 'lucide-react';
import type { VideoItem } from '../types.ts';
import { formatDateArabic, formatViews } from '../utils/youtube.ts';
import { SmartThumbnail } from './SmartThumbnail.tsx';
import { SudanEmbedPlayer } from './SudanEmbedPlayer.tsx';

interface WatchPageProps {
  video: VideoItem;
  categoryName: string;
  relatedVideos: VideoItem[];
  onSelectVideo: (video: VideoItem) => void;
  onBack: () => void;
  onShare: () => void;
}

export function WatchPage({
  video,
  categoryName,
  relatedVideos,
  onSelectVideo,
  onBack,
  onShare,
}: WatchPageProps) {
  const keywordsList = (video.keywords || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);

  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300 dark:hover:border-[#d4a843]/40 dark:hover:text-[#d4a843]"
      >
        <ArrowRight className="h-4 w-4" />
        العودة إلى الرئيسية
      </button>

      <SudanEmbedPlayer youtubeId={video.youtubeId} title={video.title} />

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-[#131a24] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#007A3D] dark:text-[#d4a843]">
              <span>{categoryName}</span>
              <span aria-hidden="true" className="text-slate-400">
                ·
              </span>
              <span className="flex items-center gap-1 tabular-nums text-slate-600 dark:text-slate-300">
                <Eye className="h-3.5 w-3.5" />
                {formatViews(video.views)}
              </span>
              <span aria-hidden="true" className="text-slate-400">
                ·
              </span>
              <span className="font-medium text-slate-500 dark:text-slate-400">
                {formatDateArabic(video.publishedAt)}
              </span>
            </div>

            <h1 className="text-xl font-extrabold leading-snug text-slate-900 dark:text-white sm:text-3xl">
              {video.title}
            </h1>
          </div>

          <button
            type="button"
            onClick={onShare}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#007A3D] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#006331] dark:bg-[#d4a843] dark:text-[#0b0f14] dark:hover:bg-[#e1b754]"
          >
            <Share2 className="h-4 w-4" />
            مشاركة رابط الفيديو
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            نبذة عن الفيديو
          </h2>
          <p className="whitespace-pre-line text-sm leading-loose text-slate-600 dark:text-slate-300 sm:text-base">
            {video.description || 'لا يوجد وصف إضافي لهذا الفيديو.'}
          </p>

          {keywordsList.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
              {keywordsList.map((kw, idx) => (
                <span key={idx}>#{kw}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {relatedVideos.length > 0 && (
        <section className="space-y-5 pt-2">
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            فيديوهات ذات صلة قد تهمك
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedVideos.map((rel) => (
              <div
                key={rel.id}
                onClick={() => onSelectVideo(rel)}
                className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:border-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:hover:border-[#d4a843]/40"
              >
                <div className="relative aspect-video overflow-hidden bg-slate-100 dark:bg-[#0b0f14]">
                  <SmartThumbnail
                    video={rel}
                    className="transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="space-y-1.5 p-4">
                  <h3 className="line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-[#007A3D] dark:text-slate-100 dark:group-hover:text-[#d4a843]">
                    {rel.title}
                  </h3>
                  <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {formatViews(rel.views)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
