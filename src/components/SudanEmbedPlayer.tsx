import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Info,
  ListVideo,
  Play,
  RotateCcw,
} from 'lucide-react';
import { fetchYouTubeEpisodeTitle } from '../services/api.ts';
import {
  extractYouTubeId,
  extractYouTubePlaylistId,
  getYouTubeThumbnails,
} from '../utils/youtube.ts';

export interface PlaylistPlaybackState {
  videoIds: string[];
  currentIndex: number;
  currentVideoId: string;
  currentTitle: string;
}

interface SudanEmbedPlayerProps {
  youtubeId?: string;
  playlistId?: string;
  title?: string;
  showPlaylistControls?: boolean;
  onPlaylistStateChange?: (state: PlaylistPlaybackState) => void;
}

export function SudanEmbedPlayer({
  youtubeId,
  playlistId,
  title,
  showPlaylistControls = true,
  onPlaylistStateChange,
}: SudanEmbedPlayerProps) {
  const [reloadKey, setReloadKey] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const handshakeTimerRef = useRef<number | null>(null);
  const onPlaylistStateChangeRef = useRef(onPlaylistStateChange);
  onPlaylistStateChangeRef.current = onPlaylistStateChange;

  const [episodeIds, setEpisodeIds] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [currentVideoId, setCurrentVideoId] = useState<string>('');
  const [currentEpisodeTitle, setCurrentEpisodeTitle] = useState<string>('');
  const [episodeTitles, setEpisodeTitles] = useState<Record<string, string>>(
    {}
  );

  const cleanPlaylistId = playlistId
    ? extractYouTubePlaylistId(playlistId)
    : null;
  const cleanVideoId =
    !cleanPlaylistId && youtubeId ? extractYouTubeId(youtubeId) : null;

  const browserOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';

  const embedUrl = cleanPlaylistId
    ? `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(
        cleanPlaylistId
      )}&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&hl=ar&enablejsapi=1${
        browserOrigin ? `&origin=${encodeURIComponent(browserOrigin)}` : ''
      }`
    : cleanVideoId
    ? `https://www.youtube.com/embed/${cleanVideoId}?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&hl=ar`
    : '';

  const clearHandshake = useCallback(() => {
    if (handshakeTimerRef.current !== null) {
      window.clearInterval(handshakeTimerRef.current);
      handshakeTimerRef.current = null;
    }
  }, []);

  const sendListeningHandshake = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }),
      'https://www.youtube.com'
    );
  }, []);

  const sendCommand = useCallback(
    (func: string, args: unknown[] = []) => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      win.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        'https://www.youtube.com'
      );
    },
    []
  );

  // Reset playlist runtime state when switching playlist or reloading
  useEffect(() => {
    setEpisodeIds([]);
    setCurrentIndex(0);
    setCurrentVideoId('');
    setCurrentEpisodeTitle('');
    clearHandshake();
    return () => clearHandshake();
  }, [cleanPlaylistId, reloadKey, clearHandshake]);

  // Listen to official YouTube postMessage events for playlist queue & active video
  useEffect(() => {
    if (!cleanPlaylistId) return;

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://www.youtube.com') return;
      if (typeof event.data !== 'string') return;
      let parsed: {
        event?: string;
        info?: {
          playlist?: unknown;
          playlistIndex?: unknown;
          videoData?: { video_id?: unknown; title?: unknown };
        };
      };
      try {
        parsed = JSON.parse(event.data);
      } catch {
        return;
      }

      if (
        !parsed ||
        (parsed.event !== 'infoDelivery' && parsed.event !== 'initialDelivery')
      ) {
        return;
      }

      clearHandshake();
      const info = parsed.info;
      if (!info || typeof info !== 'object') return;

      let nextVid = '';
      let nextTitle = '';
      if (Array.isArray(info.playlist)) {
        const filtered = info.playlist.filter(
          (id): id is string =>
            typeof id === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(id)
        );
        if (filtered.length > 0) {
          setEpisodeIds(filtered);
        }
      }

      if (
        typeof info.playlistIndex === 'number' &&
        Number.isFinite(info.playlistIndex) &&
        info.playlistIndex >= 0
      ) {
        setCurrentIndex(info.playlistIndex);
      }

      if (info.videoData && typeof info.videoData === 'object') {
        if (
          typeof info.videoData.video_id === 'string' &&
          /^[a-zA-Z0-9_-]{11}$/.test(info.videoData.video_id)
        ) {
          nextVid = info.videoData.video_id;
          setCurrentVideoId(nextVid);
        }
        if (
          typeof info.videoData.title === 'string' &&
          info.videoData.title.trim()
        ) {
          nextTitle = info.videoData.title.trim().slice(0, 200);
          setCurrentEpisodeTitle(nextTitle);
        }
      }

      if (nextVid && nextTitle) {
        setEpisodeTitles((prev) =>
          prev[nextVid] === nextTitle ? prev : { ...prev, [nextVid]: nextTitle }
        );
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [cleanPlaylistId, clearHandshake]);

  useEffect(() => {
    if (!cleanPlaylistId) return;
    if (episodeIds.length === 0 && !currentVideoId) return;
    onPlaylistStateChangeRef.current?.({
      videoIds: episodeIds,
      currentIndex,
      currentVideoId: currentVideoId || episodeIds[currentIndex] || '',
      currentTitle: currentEpisodeTitle,
    });
  }, [
    cleanPlaylistId,
    episodeIds,
    currentIndex,
    currentVideoId,
    currentEpisodeTitle,
  ]);

  // Fetch readable episode titles for playlist entries so visitors can choose any episode
  useEffect(() => {
    if (!cleanPlaylistId || episodeIds.length === 0) return;
    let cancelled = false;
    const toFetch = episodeIds.slice(0, 40).filter((id) => !episodeTitles[id]);
    if (toFetch.length === 0) return;

    (async () => {
      for (const vidId of toFetch) {
        if (cancelled) return;
        const fetched = await fetchYouTubeEpisodeTitle(vidId);
        if (cancelled) return;
        if (fetched) {
          setEpisodeTitles((prev) =>
            prev[vidId] ? prev : { ...prev, [vidId]: fetched }
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [cleanPlaylistId, episodeIds, episodeTitles]);

  const handleIframeLoad = () => {
    if (!cleanPlaylistId) return;
    sendListeningHandshake();
    clearHandshake();
    let attempts = 0;
    handshakeTimerRef.current = window.setInterval(() => {
      attempts += 1;
      sendListeningHandshake();
      if (attempts >= 12) {
        clearHandshake();
      }
    }, 500);
  };

  if (!embedUrl) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-[#C8102E]/40 bg-white p-6 text-center dark:bg-[#131a24]">
        <AlertCircle className="mb-2 h-10 w-10 text-[#C8102E]" />
        <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
          تعذر تحميل المشغل: رابط أو معرّف YouTube غير صالح.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-300 bg-black shadow-2xl dark:border-[#007A3D]/50">
        {/* مشغل يوتيوب المدمج الرسمي (يدعم الفيديو المفرد وقائمة التشغيل الكاملة دون مغادرة المنصة) */}
        <iframe
          ref={iframeRef}
          key={`${cleanPlaylistId || cleanVideoId}-${reloadKey}`}
          src={embedUrl}
          onLoad={handleIframeLoad}
          title={title || 'مشغل فيديو سودان تيوب'}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          sandbox="allow-scripts allow-same-origin allow-presentation allow-forms"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />

        {/* 1. الطبقة الشفافة العلوية (top-0 inset-x-0 h-20): تمنع النقر على عنوان الفيديو وصورة واسم القناة وأيقونة القائمة العلوية */}
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 z-10 h-20 cursor-default select-none bg-transparent"
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
        />

        {/* 2. الطبقة الشفافة السفلية اليسارية (bottom-0 left-0): تغطي شعار YouTube الأبيض وزر المزيد من الفيديوهات دون اعتراض شريط التقدم أو أزرار التحكم */}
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
            {cleanPlaylistId
              ? 'يتم عرض قائمة التشغيل الكاملة داخل المنصة حصرياً دون مغادرة الموقع.'
              : 'يتم عرض الفيديو عبر المشغل الرسمي المدمج لإبقاء تجربتك داخل المنصة.'}
          </span>
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {cleanPlaylistId && showPlaylistControls && (
            <>
              <button
                type="button"
                onClick={() => sendCommand('previousVideo')}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-700 dark:bg-[#0b0f14] dark:text-slate-200 dark:hover:border-[#d4a843] dark:hover:text-[#d4a843]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
                الفيديو السابق
              </button>
              <button
                type="button"
                onClick={() => sendCommand('nextVideo')}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#007A3D]/40 bg-[#007A3D]/10 px-3 py-1.5 text-[11px] font-bold text-[#007A3D] transition-colors hover:bg-[#007A3D]/20 dark:border-[#d4a843]/40 dark:bg-[#d4a843]/15 dark:text-[#d4a843]"
              >
                الفيديو التالي
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
            </>
          )}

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

      {/* قائمة فيديوهات وحلقات قائمة التشغيل الكاملة داخل الموقع */}
      {cleanPlaylistId && showPlaylistControls && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#131a24] sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
              <ListVideo className="h-4 w-4 text-[#007A3D] dark:text-[#d4a843]" />
              <span>حلقات ومحتويات قائمة التشغيل</span>
              {episodeIds.length > 0 && (
                <span className="rounded bg-[#007A3D]/15 px-2 py-0.5 text-xs font-bold tabular-nums text-[#007A3D] dark:bg-[#d4a843]/15 dark:text-[#d4a843]">
                  {episodeIds.length} فيديو
                </span>
              )}
            </h2>
            {currentEpisodeTitle && (
              <span className="line-clamp-1 text-xs font-bold text-[#007A3D] dark:text-[#d4a843]">
                يُعرض الآن: {currentEpisodeTitle}
              </span>
            )}
          </div>

          {episodeIds.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
              اضغط تشغيل على الفيديو بالأعلى لتحميل فهرس جميع حلقات القائمة والتنقل
              بينها مباشرة داخل المنصة.
            </p>
          ) : (
            <div className="grid max-h-96 gap-2.5 overflow-y-auto pl-1 sm:grid-cols-2 lg:grid-cols-3">
              {episodeIds.map((vidId, idx) => {
                const isActive =
                  idx === currentIndex ||
                  (currentVideoId && vidId === currentVideoId);
                const thumbUrl = getYouTubeThumbnails(vidId).mq;
                const label = episodeTitles[vidId] || `الحلقة رقم ${idx + 1}`;
                return (
                  <button
                    key={`${vidId}-${idx}`}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setCurrentVideoId(vidId);
                      sendCommand('playVideoAt', [idx]);
                    }}
                    className={`group flex items-center gap-3 rounded-xl border p-2 text-right transition-all ${
                      isActive
                        ? 'border-[#007A3D] bg-[#007A3D]/10 dark:border-[#d4a843] dark:bg-[#d4a843]/15'
                        : 'border-slate-200 bg-slate-50 hover:border-[#007A3D]/60 dark:border-slate-800 dark:bg-[#0b0f14] dark:hover:border-[#d4a843]/50'
                    }`}
                  >
                    <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg bg-slate-200 dark:bg-[#131a24]">
                      {thumbUrl && (
                        <img
                          src={thumbUrl}
                          alt={label}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="h-full w-full select-none object-cover"
                        />
                      )}
                      <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
                        {idx + 1}
                      </span>
                      {isActive && (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white">
                          <Play className="h-4 w-4 fill-current" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p
                        className={`line-clamp-2 text-xs font-bold leading-snug ${
                          isActive
                            ? 'text-[#007A3D] dark:text-[#d4a843]'
                            : 'text-slate-800 group-hover:text-[#007A3D] dark:text-slate-200 dark:group-hover:text-[#d4a843]'
                        }`}
                      >
                        {label}
                      </p>
                      <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        {isActive ? 'قيد التشغيل الآن' : 'اضغط للمشاهدة هنا'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
