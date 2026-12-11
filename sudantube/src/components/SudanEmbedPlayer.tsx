import React, { useState } from 'react';
import { AlertCircle, Info, RotateCcw } from 'lucide-react';
import { extractYouTubeId } from '../utils/youtube.ts';

interface SudanEmbedPlayerProps {
  youtubeId: string;
  title?: string;
}

export function SudanEmbedPlayer({ youtubeId, title }: SudanEmbedPlayerProps) {
  const [reloadKey, setReloadKey] = useState(0);
  const cleanId = extractYouTubeId(youtubeId);

  const embedUrl = cleanId
    ? `https://www.youtube.com/embed/${cleanId}?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&hl=ar`
    : '';

  if (!cleanId) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-[#C8102E]/40 bg-white p-6 text-center dark:bg-[#131a24]">
        <AlertCircle className="mb-2 h-10 w-10 text-[#C8102E]" />
        <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
          تعذر تحميل الفيديو: معرّف YouTube غير صالح.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-300 bg-black shadow-2xl dark:border-[#007A3D]/50">
        {/* مشغل يوتيوب المدمج الرسمي */}
        <iframe
          key={`${cleanId}-${reloadKey}`}
          src={embedUrl}
          title={title || 'مشغل فيديو سودان تيوب'}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />

        {/* 1. الطبقة الشفافة العلوية (top-0 inset-x-0 h-20): تمنع النقر على عنوان الفيديو وصورة واسم القناة */}
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 z-10 h-20 cursor-default select-none bg-transparent"
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
        />

        {/* 2. الطبقة الشفافة السفلية اليسارية (bottom-0 left-0): تغطي شعار YouTube الأبيض وزر المزيد من الفيديوهات أسفل الشريط دون اعتراض شريط التقدم أو أزرار التحكم */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 z-10 h-10 w-56 cursor-default select-none bg-transparent sm:w-64"
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
        />

        {/* 3. شارة هوية المنصة (حرة، الزاوية اليسرى العلوية) */}
        <div className="pointer-events-none absolute top-3 left-3 z-20 flex items-center gap-1.5 rounded-full border border-[#007A3D]/35 bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#007A3D] backdrop-blur-md sm:px-3 sm:text-[11px] dark:border-[#d4a843]/35 dark:bg-[#0b0f14]/90 dark:text-[#d4a843]">
          <img
            src="/assets/aistudio/______________________________681f4770.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="h-4 w-auto shrink-0 select-none object-contain"
          />
          <span>تشاهد الآن على منصة سودان تيوب</span>
        </div>
      </div>

      {/* شريط التحكم والمساعدة أسفل المشغل */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800/80 dark:bg-[#131a24] dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <Info className="h-4 w-4 shrink-0 text-[#007A3D] dark:text-[#d4a843]" />
          <span>
            يتم عرض الفيديو عبر المشغل الرسمي المدمج لإبقاء تجربتك داخل المنصة.
          </span>
        </span>
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-700 dark:bg-[#0b0f14] dark:text-[#d4a843] dark:hover:border-[#d4a843]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          إعادة تحميل المشغل
        </button>
      </div>
    </div>
  );
}
