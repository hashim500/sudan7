import React from 'react';
import { Megaphone } from 'lucide-react';

interface AnnouncementTickerProps {
  enabled: boolean;
  text: string;
}

export function AnnouncementTicker({
  enabled,
  text,
}: AnnouncementTickerProps) {
  const cleanText = text.trim();
  if (!enabled || !cleanText) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="إعلانات الإدارة"
      className="border-b border-slate-200 bg-white/95 text-slate-800 dark:border-slate-800 dark:bg-[#10161f] dark:text-slate-100"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 sm:px-6">
        <div className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#C8102E] px-3 py-1 text-xs font-extrabold text-white shadow-sm">
          <Megaphone className="h-3.5 w-3.5 shrink-0" />
          <span>إعلانات الإدارة</span>
        </div>

        <div className="ticker-marquee-wrapper relative min-w-0 flex-1 overflow-hidden">
          <div className="ticker-marquee-track text-xs font-bold text-slate-700 dark:text-slate-200 sm:text-sm">
            <span>{cleanText}</span>
            <span className="mx-10 text-[#007A3D] dark:text-[#d4a843]">◆</span>
            <span>{cleanText}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
