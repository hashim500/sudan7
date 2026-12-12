import React, { useEffect, useState } from 'react';
import { getPlaylistThumbnail, getVideoThumbnail } from '../services/api.ts';
import {
  FIRESTORE_THUMB_MARKER,
  getYouTubeThumbnails,
  isSafeImageSrc,
} from '../utils/youtube.ts';

interface SmartThumbnailProps {
  video?: {
    id?: string;
    youtubeId?: string;
    coverVideoId?: string;
    customThumbnail?: string;
    title?: string;
  };
  thumbCollection?: 'videoThumbnails' | 'playlistThumbnails';
  className?: string;
  priority?: boolean;
}

export function SmartThumbnail({
  video,
  thumbCollection = 'videoThumbnails',
  className = '',
  priority = false,
}: SmartThumbnailProps) {
  const effectiveYoutubeId = video?.youtubeId || video?.coverVideoId;
  const thumbs = getYouTubeThumbnails(effectiveYoutubeId);
  const rawCustom = video?.customThumbnail?.trim() || '';
  const isStoredInDb = rawCustom === FIRESTORE_THUMB_MARKER && Boolean(video?.id);
  const safeInlineCustom = isSafeImageSrc(rawCustom) ? rawCustom : '';

  const [imgSrc, setImgSrc] = useState(safeInlineCustom || thumbs.hq);
  const [fallbackStep, setFallbackStep] = useState(0);

  useEffect(() => {
    let active = true;
    setFallbackStep(0);

    if (isStoredInDb && video?.id) {
      const loader =
        thumbCollection === 'playlistThumbnails'
          ? getPlaylistThumbnail
          : getVideoThumbnail;
      loader(video.id).then((dataUrl) => {
        if (!active) return;
        if (dataUrl && isSafeImageSrc(dataUrl)) {
          setImgSrc(dataUrl);
        } else {
          setImgSrc(thumbs.hq);
        }
      });
    } else {
      setImgSrc(safeInlineCustom || thumbs.hq);
    }

    return () => {
      active = false;
    };
  }, [
    video?.id,
    effectiveYoutubeId,
    thumbCollection,
    isStoredInDb,
    safeInlineCustom,
    thumbs.hq,
  ]);

  const handleError = () => {
    if (fallbackStep === 0 && thumbs.mq) {
      setFallbackStep(1);
      setImgSrc(thumbs.mq);
    } else {
      setFallbackStep(2);
    }
  };

  if (fallbackStep === 2 || !imgSrc) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-200 via-slate-100 to-white text-[#007A3D] dark:from-[#131a24] dark:via-[#1f2937] dark:to-[#0b0f14] dark:text-[#d4a843] ${className}`}
      >
        <img
          src="/assets/aistudio/______________________________681f4770.png"
          alt="سودان تيوب"
          draggable={false}
          className="mb-2 h-14 w-auto select-none object-contain dark:drop-shadow-[0_0_8px_rgba(255,255,255,0.2)]"
        />
        <span className="line-clamp-1 px-3 text-center text-xs font-bold">
          {video?.title || 'سودان تيوب'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={imgSrc}
      alt={video?.title || 'صورة مصغرة'}
      onError={handleError}
      loading={priority ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
      className={`h-full w-full select-none object-cover ${className}`}
    />
  );
}
