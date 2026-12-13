import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Eye,
  Film,
  FolderOpen,
  ListVideo,
  Mail,
  Menu,
  Moon,
  Play,
  Search,
  Share2,
  Shield,
  Star,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AdminLoginPage } from './components/AdminLoginPage.tsx';
import { AnnouncementTicker } from './components/AnnouncementTicker.tsx';
import { CategoryCardsStrip } from './components/CategoryCardsStrip.tsx';
import { CelebrationBanner } from './components/CelebrationBanner.tsx';
import { ContactPage } from './components/ContactPage.tsx';
import { GuestbookSection } from './components/GuestbookSection.tsx';
import { HeroShowcase } from './components/HeroShowcase.tsx';
import { PlaylistCard } from './components/PlaylistCard.tsx';
import { SmartThumbnail } from './components/SmartThumbnail.tsx';
import { VideoCard } from './components/VideoCard.tsx';
import { WatchPage } from './components/WatchPage.tsx';
import {
  INITIAL_CATEGORIES,
  INITIAL_SETTINGS,
  INITIAL_VIDEOS,
} from './data/defaults.ts';
import { api, onAuthChange } from './services/api.ts';
import type {
  AdminProfile,
  Category,
  ContactMessage,
  PlaylistItem,
  SiteSettings,
  ThemeMode,
  ToastState,
  VideoItem,
  ViewMode,
} from './types.ts';
import { formatDateArabic, formatViews } from './utils/youtube.ts';

const THEME_STORAGE_KEY = 'sudantube_v3_theme';

function loadInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export default function App() {
  const [settings, setSettings] = useState<SiteSettings>(INITIAL_SETTINGS);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [videos, setVideos] = useState<VideoItem[]>(INITIAL_VIDEOS);
  const [playlists, setPlaylists] = useState<PlaylistItem[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [admins, setAdmins] = useState<AdminProfile[]>([]);
  const [loggedAdmin, setLoggedAdmin] = useState<AdminProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);

  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);

  const [activeView, setActiveView] = useState<ViewMode>('home');
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(
    null
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortMode, setSortMode] = useState<'default' | 'latest' | 'popular'>(
    'default'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(
    null
  );
  const [guestbookCount, setGuestbookCount] = useState(0);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (
    message: string,
    type: 'success' | 'error' = 'success'
  ) => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Sync canonical and og:url to the current browser origin
  useEffect(() => {
    const pageUrl = window.location.origin + window.location.pathname;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = pageUrl;

    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = pageUrl;
  }, []);

  // Apply theme class cleanly to <html>
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Global anti-copy, anti-drag, context-menu & inspection shortcut guards
  useEffect(() => {
    const isEditableTarget = (el: EventTarget | null): boolean => {
      const node = el as HTMLElement | null;
      if (!node || typeof node.tagName !== 'string') return false;
      const tag = node.tagName.toUpperCase();
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(node.isContentEditable)
      );
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (!isEditableTarget(e.target)) {
        e.preventDefault();
      }
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      if (
        !isEditableTarget(e.target) &&
        !isEditableTarget(document.activeElement)
      ) {
        e.preventDefault();
      }
    };

    const handleDragStart = (e: DragEvent) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (e.key === 'F12') {
        e.preventDefault();
        return;
      }
      if (e.ctrlKey || e.metaKey) {
        if (key === 'u' || key === 's') {
          e.preventDefault();
          return;
        }
        if (e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) {
          e.preventDefault();
          return;
        }
        if (
          !e.shiftKey &&
          key === 'c' &&
          !isEditableTarget(e.target) &&
          !isEditableTarget(document.activeElement)
        ) {
          e.preventDefault();
        }
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      document.removeEventListener('dragstart', handleDragStart);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Subscribe to Firebase Auth readiness and admin resolution
  useEffect(() => {
    const unsubscribe = onAuthChange(({ authReady: ready, admin }) => {
      setLoggedAdmin(admin);
      setAuthReady(ready);
    });
    return unsubscribe;
  }, []);

  // Load initial public catalog from Firestore
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api.bootstrap();
        if (!active) return;
        setSettings(data.settings);
        setCategories(data.categories);
        setVideos(data.videos);
        setPlaylists(data.playlists);
      } catch {
        // Fallback smoothly to bundled defaults if offline
      } finally {
        if (active) setLoadingInitial(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Load full admin dashboard once Firebase Auth confirms a verified admin
  const loggedAdminId = loggedAdmin?.id || '';
  useEffect(() => {
    if (!authReady || !loggedAdminId) return;
    let active = true;
    (async () => {
      try {
        const dash = await api.getDashboard(loggedAdmin || undefined);
        if (!active) return;
        setVideos(dash.videos);
        setPlaylists(dash.playlists);
        setCategories(dash.categories);
        setMessages(dash.messages);
        setSettings(dash.settings);
        setAdmins(dash.admins);
      } catch (err) {
        if (!active) return;
        const rawMsg = err instanceof Error ? err.message : '';
        showToast(
          /[\u0600-\u06FF]/.test(rawMsg)
            ? rawMsg
            : 'تعذر تحميل بيانات لوحة التحكم من قاعدة البيانات.',
          'error'
        );
      }
    })();
    return () => {
      active = false;
    };
  }, [authReady, loggedAdminId]);

  // Support deep link hashes (#watch=, #playlist=, #playlists, #category=, #popular, #browse, #contact, #admin)
  useEffect(() => {
    const syncHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#watch=')) {
        const id = hash.slice('#watch='.length).trim();
        if (id) {
          setSelectedVideoId(id);
          setActiveView('watch');
        }
      } else if (hash.startsWith('#playlist=')) {
        const id = hash.slice('#playlist='.length).trim();
        if (id) {
          setSelectedPlaylistId(id);
          setActiveView('watch-playlist');
        }
      } else if (hash === '#playlists') {
        setSelectedCategory('all');
        setActiveView('playlists');
      } else if (hash.startsWith('#category=')) {
        let catId = '';
        try {
          catId = decodeURIComponent(hash.slice('#category='.length).trim());
        } catch {
          catId = '';
        }
        if (catId) {
          setSelectedCategory(catId);
          setActiveView('category');
        }
      } else if (hash === '#popular') {
        setSelectedCategory('all');
        setSortMode('popular');
        setActiveView('popular');
      } else if (hash === '#browse') {
        setSelectedCategory('all');
        setActiveView('browse');
      } else if (hash === '#contact') {
        setActiveView('contact');
      } else if (hash === '#admin') {
        setActiveView(loggedAdmin ? 'admin-dashboard' : 'admin-login');
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, [loggedAdmin]);

  const loadAdminDashboardData = async () => {
    const dash = await api.getDashboard();
    setVideos(dash.videos);
    setPlaylists(dash.playlists);
    setCategories(dash.categories);
    setMessages(dash.messages);
    setSettings(dash.settings);
    setAdmins(dash.admins);
  };

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => (a.order || 99) - (b.order || 99)),
    [categories]
  );

  const visibleVideos = useMemo(
    () =>
      videos
        .filter((v) => v.visible !== false)
        .sort((a, b) => (a.order || 999) - (b.order || 999)),
    [videos]
  );

  const getCategoryName = (catId: string) =>
    categories.find((c) => c.id === catId)?.name || 'عام';

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = visibleVideos.filter((v) => {
      const matchesCat =
        selectedCategory === 'all' || v.categoryId === selectedCategory;
      const catName = getCategoryName(v.categoryId).toLowerCase();
      const matchesSearch =
        !q ||
        v.title?.toLowerCase().includes(q) ||
        v.description?.toLowerCase().includes(q) ||
        v.keywords?.toLowerCase().includes(q) ||
        catName.includes(q);
      return matchesCat && matchesSearch;
    });

    if (activeView === 'popular' || sortMode === 'popular') {
      return [...list].sort((a, b) => (b.views || 0) - (a.views || 0));
    }
    if (sortMode === 'latest') {
      return [...list].sort(
        (a, b) =>
          new Date(b.publishedAt || 0).getTime() -
          new Date(a.publishedAt || 0).getTime()
      );
    }
    return list;
  }, [
    visibleVideos,
    selectedCategory,
    searchQuery,
    sortMode,
    activeView,
    categories,
  ]);

  const visiblePlaylists = useMemo(
    () =>
      playlists
        .filter((p) => p.visible !== false)
        .sort((a, b) => (a.order || 999) - (b.order || 999)),
    [playlists]
  );

  const filteredPlaylists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = visiblePlaylists.filter((p) => {
      const matchesCat =
        selectedCategory === 'all' || p.categoryId === selectedCategory;
      const catName = getCategoryName(p.categoryId).toLowerCase();
      const matchesSearch =
        !q ||
        p.title?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.keywords?.toLowerCase().includes(q) ||
        catName.includes(q);
      return matchesCat && matchesSearch;
    });

    if (sortMode === 'popular') {
      return [...list].sort((a, b) => (b.views || 0) - (a.views || 0));
    }
    if (sortMode === 'latest') {
      return [...list].sort(
        (a, b) =>
          new Date(b.publishedAt || 0).getTime() -
          new Date(a.publishedAt || 0).getTime()
      );
    }
    return list;
  }, [visiblePlaylists, selectedCategory, searchQuery, sortMode, categories]);

  const popularVideos = useMemo(
    () =>
      [...visibleVideos].sort((a, b) => (b.views || 0) - (a.views || 0)),
    [visibleVideos]
  );

  const latestVideos = useMemo(
    () =>
      [...visibleVideos].sort(
        (a, b) =>
          new Date(b.publishedAt || 0).getTime() -
          new Date(a.publishedAt || 0).getTime()
      ),
    [visibleVideos]
  );

  const currentVideo = useMemo(
    () => videos.find((v) => v.id === selectedVideoId) || null,
    [videos, selectedVideoId]
  );

  const currentPlaylist = useMemo(
    () => playlists.find((p) => p.id === selectedPlaylistId) || null,
    [playlists, selectedPlaylistId]
  );

  const unreadMessagesCount = useMemo(
    () => messages.filter((m) => !m.read && !m.archived).length,
    [messages]
  );

  const handleOpenVideo = (video: VideoItem) => {
    setSelectedVideoId(video.id);
    setActiveView('watch');
    window.location.hash = `watch=${video.id}`;
    setVideos((prev) =>
      prev.map((v) =>
        v.id === video.id ? { ...v, views: (Number(v.views) || 0) + 1 } : v
      )
    );
    api.recordView(video.id).catch(() => {});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPlaylist = (playlist: PlaylistItem) => {
    setSelectedPlaylistId(playlist.id);
    setActiveView('watch-playlist');
    window.location.hash = `playlist=${playlist.id}`;
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === playlist.id
          ? { ...p, views: (Number(p.views) || 0) + 1 }
          : p
      )
    );
    api.recordPlaylistView(playlist.id).catch(() => {});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPlaylistsPage = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setSortMode('default');
    setActiveView('playlists');
    window.location.hash = 'playlists';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCategoryPage = (catId: string) => {
    setSelectedCategory(catId);
    setSearchQuery('');
    setSortMode('default');
    setActiveView('category');
    window.location.hash = `category=${encodeURIComponent(catId)}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPopularPage = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setSortMode('popular');
    setActiveView('popular');
    window.location.hash = 'popular';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openBrowsePage = () => {
    setSelectedCategory('all');
    setSortMode('default');
    setActiveView('browse');
    window.location.hash = 'browse';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goHome = () => {
    setActiveView('home');
    setSelectedCategory('all');
    setSearchQuery('');
    setSortMode('default');
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSharePage = async (customTitle?: string) => {
    const shareUrl = window.location.href;
    const shareTitle = customTitle
      ? `${customTitle} — ${settings.siteName}`
      : settings.siteName;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: settings.tagline,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    showToast('تم نسخ رابط الصفحة للمشاركة');
  };

  const scrollToGuestbook = () => {
    const el = document.getElementById('guestbook-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const input = document.getElementById(
        'guestbook-name'
      ) as HTMLInputElement | null;
      window.setTimeout(() => input?.focus(), 450);
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen select-none bg-slate-50 text-slate-900 transition-colors duration-200 selection:bg-[#007A3D] selection:text-white dark:bg-[#0b0f14] dark:text-slate-100 dark:selection:bg-[#d4a843] dark:selection:text-[#0b0f14]"
    >
      {/* إشعار Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-5 z-50 flex items-center gap-2.5 rounded-xl border border-[#007A3D]/40 bg-white px-4 py-3 text-sm font-bold text-slate-800 shadow-2xl dark:border-[#d4a843]/40 dark:bg-[#131a24] dark:text-slate-100"
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-5 w-5 shrink-0 text-[#C8102E]" />
          ) : (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#007A3D]" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* شريط الاحتفاليات والمناسبات أعلى الموقع (قابل للإخفاء من الإدارة) */}
      {activeView !== 'admin-dashboard' && activeView !== 'admin-login' && (
        <CelebrationBanner settings={settings} />
      )}

      {/* ========================================== */}
      {/* الشريط العلوي (Navbar) */}
      {/* ========================================== */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#0b0f14]/95">
        {/* شريط الهوية السودانية بألوان العلم */}
        <div className="flex h-1 w-full">
          <div className="w-1/4 bg-[#C8102E]" />
          <div className="w-1/4 bg-white dark:bg-slate-200" />
          <div className="w-1/4 bg-black dark:bg-slate-900" />
          <div className="w-1/4 bg-[#007A3D]" />
        </div>

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3 sm:px-6">
          {/* المنطقة 1: شعار المنصة فقط */}
          <button
            type="button"
            onClick={goHome}
            aria-label={settings.siteName}
            className="flex shrink-0 items-center whitespace-nowrap focus:outline-none"
          >
            <img
              src="/assets/aistudio/______________________________681f4770.png"
              alt={settings.siteName}
              draggable={false}
              className="h-11 w-auto shrink-0 select-none object-contain sm:h-12 dark:drop-shadow-[0_0_8px_rgba(255,255,255,0.22)]"
            />
          </button>

          {/* المنطقة 2: محرك البحث + روابط التنقل */}
          <div className="hidden flex-1 items-center justify-center gap-5 lg:flex">
            <div className="relative w-full max-w-xs xl:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (
                    val.trim() &&
                    activeView !== 'browse' &&
                    activeView !== 'category' &&
                    activeView !== 'popular' &&
                    activeView !== 'playlists'
                  ) {
                    setSelectedCategory('all');
                    setActiveView('browse');
                  }
                }}
                placeholder="ابحث عن فيديو أو موضوع..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pr-10 pl-9 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-[#d4a843]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <nav className="flex items-center gap-5 text-sm font-bold">
              <button
                type="button"
                onClick={goHome}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#007A3D] dark:hover:text-[#d4a843] ${
                  activeView === 'home'
                    ? 'text-[#007A3D] underline underline-offset-8 dark:text-[#d4a843]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                الرئيسية
              </button>
              <button
                type="button"
                onClick={openPlaylistsPage}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#007A3D] dark:hover:text-[#d4a843] ${
                  activeView === 'playlists' || activeView === 'watch-playlist'
                    ? 'text-[#007A3D] underline underline-offset-8 dark:text-[#d4a843]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                كل الفيديوهات
              </button>
              <button
                type="button"
                onClick={openPopularPage}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#007A3D] dark:hover:text-[#d4a843] ${
                  activeView === 'popular'
                    ? 'text-[#007A3D] underline underline-offset-8 dark:text-[#d4a843]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                الأكثر مشاهدة
              </button>
              <button
                type="button"
                onClick={openBrowsePage}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#007A3D] dark:hover:text-[#d4a843] ${
                  activeView === 'browse' || activeView === 'category'
                    ? 'text-[#007A3D] underline underline-offset-8 dark:text-[#d4a843]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                الأقسام والمكتبة
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('contact');
                  window.location.hash = 'contact';
                }}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#007A3D] dark:hover:text-[#d4a843] ${
                  activeView === 'contact'
                    ? 'text-[#007A3D] underline underline-offset-8 dark:text-[#d4a843]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                تواصل معنا
              </button>
              {loggedAdmin && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await loadAdminDashboardData();
                    } catch {
                      // ignore
                    }
                    setActiveView('admin-dashboard');
                  }}
                  className={`flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#007A3D] dark:hover:text-[#d4a843] ${
                    activeView === 'admin-dashboard'
                      ? 'text-[#007A3D] underline underline-offset-8 dark:text-[#d4a843]'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Shield className="h-3.5 w-3.5" />
                  لوحة التحكم
                </button>
              )}
            </nav>
          </div>

          {/* المنطقة 3: زر مشاركة الصفحة (أيقونة فقط) + تبديل الوضع الليلي + زر القائمة للجوال */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => handleSharePage()}
              aria-label="مشاركة الصفحة"
              title="مشاركة الصفحة"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-slate-600 transition-colors hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300 dark:hover:border-[#d4a843] dark:hover:text-[#d4a843]"
            >
              <Share2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="تبديل الوضع"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-slate-600 transition-colors hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300 dark:hover:border-[#d4a843] dark:hover:text-[#d4a843]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="القائمة"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-200 lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* قائمة الهواتف المنسدلة */}
        {mobileMenuOpen && (
          <div className="space-y-3 border-t border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-[#0b0f14] lg:hidden">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (
                    val.trim() &&
                    activeView !== 'browse' &&
                    activeView !== 'category' &&
                    activeView !== 'popular' &&
                    activeView !== 'playlists'
                  ) {
                    setSelectedCategory('all');
                    setActiveView('browse');
                  }
                }}
                placeholder="ابحث في المحتوى السوداني..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pr-10 pl-4 text-sm text-slate-900 placeholder-slate-400 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-[#d4a843]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  goHome();
                  setMobileMenuOpen(false);
                }}
                className="rounded-lg bg-[#007A3D] px-4 py-2 text-xs font-bold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
              >
                الرئيسية
              </button>
              <button
                type="button"
                onClick={() => {
                  openPlaylistsPage();
                  setMobileMenuOpen(false);
                }}
                className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-bold text-slate-800 dark:bg-[#131a24] dark:text-slate-200"
              >
                كل الفيديوهات
              </button>
              <button
                type="button"
                onClick={() => {
                  openPopularPage();
                  setMobileMenuOpen(false);
                }}
                className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-bold text-slate-800 dark:bg-[#131a24] dark:text-slate-200"
              >
                الأكثر مشاهدة
              </button>
              <button
                type="button"
                onClick={() => {
                  openBrowsePage();
                  setMobileMenuOpen(false);
                }}
                className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-bold text-slate-800 dark:bg-[#131a24] dark:text-slate-200"
              >
                الأقسام والمكتبة
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('contact');
                  window.location.hash = 'contact';
                  setMobileMenuOpen(false);
                }}
                className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-bold text-slate-800 dark:bg-[#131a24] dark:text-slate-200"
              >
                تواصل معنا
              </button>
              {loggedAdmin && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await loadAdminDashboardData();
                    } catch {
                      // ignore
                    }
                    setActiveView('admin-dashboard');
                    window.location.hash = 'admin';
                    setMobileMenuOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#007A3D]/15 px-4 py-2 text-xs font-bold text-[#007A3D] dark:bg-[#d4a843]/15 dark:text-[#d4a843]"
                >
                  <Shield className="h-3.5 w-3.5" />
                  لوحة التحكم
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* شريط إعلانات الإدارة المتحرك */}
      {activeView !== 'admin-dashboard' && activeView !== 'admin-login' && (
        <AnnouncementTicker
          enabled={settings.tickerEnabled}
          text={settings.tickerText}
        />
      )}

      {/* ========================================== */}
      {/* المحتوى الرئيسي */}
      {/* ========================================== */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {loadingInitial ? (
          <div className="space-y-6 py-8">
            <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="aspect-video animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
                />
              ))}
            </div>
          </div>
        ) : activeView === 'watch-playlist' && currentPlaylist ? (
          <WatchPage
            playlist={currentPlaylist}
            categoryName={getCategoryName(currentPlaylist.categoryId)}
            relatedPlaylists={visiblePlaylists
              .filter(
                (p) =>
                  p.id !== currentPlaylist.id &&
                  p.categoryId === currentPlaylist.categoryId
              )
              .concat(
                visiblePlaylists.filter(
                  (p) =>
                    p.id !== currentPlaylist.id &&
                    p.categoryId !== currentPlaylist.categoryId
                )
              )
              .slice(0, 3)}
            relatedVideos={visibleVideos
              .filter((v) => v.categoryId === currentPlaylist.categoryId)
              .slice(0, 3)}
            onSelectPlaylist={handleOpenPlaylist}
            onSelectVideo={handleOpenVideo}
            onSharePage={(title) => handleSharePage(title)}
            onBack={goHome}
          />
        ) : activeView === 'watch' && currentVideo ? (
          <WatchPage
            video={currentVideo}
            categoryName={getCategoryName(currentVideo.categoryId)}
            relatedVideos={visibleVideos
              .filter(
                (v) =>
                  v.id !== currentVideo.id &&
                  v.categoryId === currentVideo.categoryId
              )
              .concat(
                visibleVideos.filter(
                  (v) =>
                    v.id !== currentVideo.id &&
                    v.categoryId !== currentVideo.categoryId
                )
              )
              .slice(0, 6)}
            onSelectVideo={handleOpenVideo}
            onSharePage={(title) => handleSharePage(title)}
            onBack={goHome}
          />
        ) : activeView === 'contact' ? (
          <ContactPage
            siteName={settings.siteName}
            onBack={goHome}
            onNotify={showToast}
          />
        ) : activeView === 'admin-login' ? (
          <AdminLoginPage
            onSuccess={async (adminObj) => {
              setLoggedAdmin(adminObj);
              try {
                const dash = await api.getDashboard(adminObj);
                setVideos(dash.videos);
                setPlaylists(dash.playlists);
                setCategories(dash.categories);
                setMessages(dash.messages);
                setSettings(dash.settings);
                setAdmins(dash.admins);
              } catch (err) {
                const rawMsg = err instanceof Error ? err.message : '';
                showToast(
                  /[\u0600-\u06FF]/.test(rawMsg)
                    ? rawMsg
                    : 'تم الدخول لكن تعذر مزامنة بعض البيانات.',
                  'error'
                );
              }
              setActiveView('admin-dashboard');
              showToast(`مرحباً بك، ${adminObj.username}`);
            }}
            onCancel={goHome}
          />
        ) : activeView === 'admin-dashboard' && loggedAdmin ? (
          <AdminDashboard
            admin={loggedAdmin}
            videos={videos}
            playlists={playlists}
            categories={sortedCategories}
            messages={messages}
            settings={settings}
            admins={admins}
            unreadCount={unreadMessagesCount}
            onVideosChange={setVideos}
            onPlaylistsChange={setPlaylists}
            onCategoriesChange={setCategories}
            onMessagesChange={setMessages}
            onSettingsChange={setSettings}
            onAdminsChange={setAdmins}
            onLogout={async () => {
              await api.logout().catch(() => {});
              setLoggedAdmin(null);
              setVideos((prev) => prev.filter((v) => v.visible !== false));
              setPlaylists((prev) => prev.filter((p) => p.visible !== false));
              goHome();
              showToast('تم تسجيل الخروج من لوحة الإدارة');
            }}
            onBackToSite={goHome}
            onPreviewVideo={handleOpenVideo}
            onPreviewPlaylist={handleOpenPlaylist}
            showToast={showToast}
          />
        ) : activeView === 'playlists' ? (
          /* ========================================== */
          /* صفحة قوائم التشغيل الكاملة */
          /* ========================================== */
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={goHome}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300 dark:hover:border-[#d4a843]/40 dark:hover:text-[#d4a843]"
              >
                <ArrowRight className="h-4 w-4" />
                العودة إلى الرئيسية
              </button>

              <select
                value={sortMode}
                onChange={(e) =>
                  setSortMode(
                    e.target.value as 'default' | 'latest' | 'popular'
                  )
                }
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-200"
              >
                <option value="default">الترتيب المختار</option>
                <option value="latest">الأحدث نشراً</option>
                <option value="popular">الأكثر مشاهدة</option>
              </select>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#007A3D] dark:text-[#d4a843]">
                  <ListVideo className="h-4 w-4" />
                  <span>مشاهدة متواصلة داخل المنصة</span>
                </span>
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                  كل الفيديوهات
                </h1>
              </div>

              <span className="text-sm font-bold tabular-nums text-slate-500 dark:text-slate-400">
                {filteredPlaylists.length} مجموعة فيديو
              </span>
            </div>

            <nav
              aria-label="تصفية كل الفيديوهات حسب القسم"
              className="no-scrollbar flex items-center gap-2 overflow-x-auto py-1"
            >
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
                  selectedCategory === 'all'
                    ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                    : 'border border-slate-300 bg-white text-slate-600 hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300 dark:hover:border-[#d4a843]/40 dark:hover:text-[#d4a843]'
                }`}
              >
                الكل ({visiblePlaylists.length})
              </button>
              {sortedCategories.map((cat) => {
                const count = visiblePlaylists.filter(
                  (p) => p.categoryId === cat.id
                ).length;
                if (count === 0) return null;
                return (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
                      selectedCategory === cat.id
                        ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                        : 'border border-slate-300 bg-white text-slate-600 hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300 dark:hover:border-[#d4a843]/40 dark:hover:text-[#d4a843]'
                    }`}
                  >
                    {cat.name} ({count})
                  </button>
                );
              })}
            </nav>

            {filteredPlaylists.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center dark:border-slate-800 dark:bg-[#131a24]">
                <ListVideo className="mx-auto mb-3 h-12 w-12 text-slate-400 dark:text-slate-600" />
                <p className="text-base font-bold text-slate-700 dark:text-slate-300">
                  لا توجد محتويات منشورة في كل الفيديوهات حالياً.
                </p>
                <button
                  type="button"
                  onClick={goHome}
                  className="mt-4 rounded-lg bg-[#007A3D] px-5 py-2 text-xs font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
                >
                  العودة إلى الرئيسية
                </button>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPlaylists.map((pl) => (
                  <PlaylistCard
                    key={pl.id}
                    playlist={pl}
                    categoryName={getCategoryName(pl.categoryId)}
                    onSelect={handleOpenPlaylist}
                  />
                ))}
              </div>
            )}
          </div>
        ) : activeView === 'category' ||
          activeView === 'popular' ||
          activeView === 'browse' ? (
          /* ========================================== */
          /* الصفحات الخاصة للأقسام والأكثر مشاهدة والمكتبة */
          /* ========================================== */
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={goHome}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300 dark:hover:border-[#d4a843]/40 dark:hover:text-[#d4a843]"
              >
                <ArrowRight className="h-4 w-4" />
                العودة إلى الرئيسية
              </button>

              {activeView !== 'popular' && (
                <select
                  value={sortMode}
                  onChange={(e) =>
                    setSortMode(
                      e.target.value as 'default' | 'latest' | 'popular'
                    )
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-200"
                >
                  <option value="default">الترتيب المختار</option>
                  <option value="latest">الأحدث نشراً</option>
                  <option value="popular">الأكثر مشاهدة</option>
                </select>
              )}
            </div>

            {/* ترويسة الصفحة الخاصة */}
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#007A3D] dark:text-[#d4a843]">
                  {activeView === 'popular' ? (
                    <>
                      <TrendingUp className="h-4 w-4 text-[#C8102E]" />
                      <span>تصنيف المشاهدات</span>
                    </>
                  ) : (
                    <>
                      <FolderOpen className="h-4 w-4" />
                      <span>تصفح الأقسام</span>
                    </>
                  )}
                </span>
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                  {searchQuery.trim()
                    ? `نتائج البحث عن: "${searchQuery}"`
                    : activeView === 'popular'
                    ? 'الفيديوهات الأكثر مشاهدة'
                    : selectedCategory !== 'all'
                    ? getCategoryName(selectedCategory)
                    : 'جميع فيديوهات المنصة'}
                </h1>
              </div>

              <span className="text-sm font-bold tabular-nums text-slate-500 dark:text-slate-400">
                {filteredVideos.length} فيديو
              </span>
            </div>

            {/* شريط التنقل بين صفحات الأقسام */}
            <nav
              aria-label="التنقل بين الأقسام"
              className="no-scrollbar flex items-center gap-2 overflow-x-auto py-1"
            >
              <button
                type="button"
                onClick={openBrowsePage}
                className={`shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
                  activeView === 'browse' && selectedCategory === 'all'
                    ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                    : 'border border-slate-300 bg-white text-slate-600 hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300 dark:hover:border-[#d4a843]/40 dark:hover:text-[#d4a843]'
                }`}
              >
                الكل ({visibleVideos.length})
              </button>
              <button
                type="button"
                onClick={openPopularPage}
                className={`shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
                  activeView === 'popular'
                    ? 'bg-[#C8102E] text-white'
                    : 'border border-slate-300 bg-white text-slate-600 hover:border-[#C8102E] hover:text-[#C8102E] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300'
                }`}
              >
                الأكثر مشاهدة
              </button>
              {sortedCategories.map((cat) => {
                const count = visibleVideos.filter(
                  (v) => v.categoryId === cat.id
                ).length;
                const isSelected =
                  activeView === 'category' && selectedCategory === cat.id;
                return (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => openCategoryPage(cat.id)}
                    className={`shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
                      isSelected
                        ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                        : 'border border-slate-300 bg-white text-slate-600 hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300 dark:hover:border-[#d4a843]/40 dark:hover:text-[#d4a843]'
                    }`}
                  >
                    {cat.name} ({count})
                  </button>
                );
              })}
            </nav>

            {filteredPlaylists.length > 0 && activeView !== 'popular' && (
              <section className="space-y-4">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900 dark:text-white">
                  <ListVideo className="h-5 w-5 text-[#007A3D] dark:text-[#d4a843]" />
                  كل الفيديوهات ({filteredPlaylists.length})
                </h2>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredPlaylists.map((pl) => (
                    <PlaylistCard
                      key={pl.id}
                      playlist={pl}
                      categoryName={getCategoryName(pl.categoryId)}
                      onSelect={handleOpenPlaylist}
                    />
                  ))}
                </div>
              </section>
            )}

            {filteredVideos.length === 0 &&
            (filteredPlaylists.length === 0 || activeView === 'popular') ? (
              <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center dark:border-slate-800 dark:bg-[#131a24]">
                <Film className="mx-auto mb-3 h-12 w-12 text-slate-400 dark:text-slate-600" />
                <p className="text-base font-bold text-slate-700 dark:text-slate-300">
                  لا توجد فيديوهات في هذا القسم حالياً
                </p>
                <button
                  type="button"
                  onClick={openBrowsePage}
                  className="mt-4 rounded-lg bg-[#007A3D] px-5 py-2 text-xs font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
                >
                  عرض جميع الفيديوهات
                </button>
              </div>
            ) : filteredVideos.length > 0 ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredVideos.map((v) => (
                  <VideoCard
                    key={v.id}
                    video={v}
                    categoryName={getCategoryName(v.categoryId)}
                    onSelect={handleOpenVideo}
                  />
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          /* ========================================== */
          /* الصفحة الرئيسية (Home) — تصميم البوابة مع السلايدر ومختاراتنا والأقسام الملونة وأشهر الفيديوهات */
          /* ========================================== */
          <div className="space-y-10">
            {/* 1. السلايدر الرئيسي للفيديوهات والمواضيع البارزة + بطاقة مختاراتنا على اليسار */}
            <HeroShowcase
              sliderMode={settings.heroSliderMode || 'auto'}
              sliderIds={settings.heroSliderIds || []}
              videos={visibleVideos}
              playlists={visiblePlaylists}
              getCategoryName={getCategoryName}
              onSelectVideo={handleOpenVideo}
              onSelectPlaylist={handleOpenPlaylist}
              onBrowseMore={openBrowsePage}
            />

            {/* 2. الأقسام على شكل بطاقات صغيرة ملونة (تفتح الصفحات الخاصة بكل قسم) */}
            <CategoryCardsStrip
              categories={sortedCategories}
              getCategoryCount={(catId) =>
                visibleVideos.filter((v) => v.categoryId === catId).length
              }
              onSelectCategory={openCategoryPage}
            />

            {/* 3. أشهر الفيديوهات */}
            {popularVideos.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                  <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
                    <Star className="h-5 w-5 fill-[#007A3D] text-[#007A3D] dark:fill-[#d4a843] dark:text-[#d4a843]" />
                    أشهر الفيديوهات
                  </h2>
                  <button
                    type="button"
                    onClick={openPopularPage}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#007A3D] hover:underline dark:text-[#d4a843] sm:text-sm"
                  >
                    عرض الكل
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
                  {popularVideos.slice(0, 5).map((v) => (
                    <article
                      key={v.id}
                      onClick={() => handleOpenVideo(v)}
                      className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:border-[#007A3D] hover:shadow-lg dark:border-slate-800/90 dark:bg-[#131a24] dark:hover:border-[#d4a843]/50"
                    >
                      <div className="relative aspect-video w-full overflow-hidden bg-slate-100 dark:bg-[#0b0f14]">
                        <SmartThumbnail
                          video={v}
                          className="transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition-opacity group-hover:opacity-100">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#007A3D] text-white shadow-md dark:bg-[#d4a843] dark:text-[#0b0f14]">
                            <Play className="mr-0.5 h-4 w-4 fill-current" />
                          </div>
                        </div>
                        <span className="absolute bottom-2 left-2 rounded bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                          {getCategoryName(v.categoryId)}
                        </span>
                      </div>

                      <div className="space-y-1.5 p-3">
                        <h3 className="line-clamp-2 text-sm font-extrabold leading-snug text-slate-900 transition-colors group-hover:text-[#007A3D] dark:text-slate-100 dark:group-hover:text-[#d4a843]">
                          {v.title}
                        </h3>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                          <Eye className="h-3.5 w-3.5 text-[#007A3D] dark:text-[#d4a843]" />
                          {formatViews(v.views)}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* 4. كل الفيديوهات */}
            {visiblePlaylists.length > 0 && (
              <section className="space-y-5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                  <h2 className="flex items-center gap-2.5 text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
                    <ListVideo className="h-5 w-5 text-[#007A3D] dark:text-[#d4a843]" />
                    كل الفيديوهات
                  </h2>
                  <button
                    type="button"
                    onClick={openPlaylistsPage}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#007A3D] hover:underline dark:text-[#d4a843] sm:text-sm"
                  >
                    عرض كل الفيديوهات
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {visiblePlaylists.slice(0, 6).map((pl) => (
                    <PlaylistCard
                      key={pl.id}
                      playlist={pl}
                      categoryName={getCategoryName(pl.categoryId)}
                      onSelect={handleOpenPlaylist}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* 5. أحدث الفيديوهات المنشورة */}
            {latestVideos.length > 0 && (
              <section className="space-y-5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                  <h2 className="flex items-center gap-2.5 text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
                    <Clock className="h-5 w-5 text-[#007A3D] dark:text-[#d4a843]" />
                    أحدث الفيديوهات المنشورة
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setSortMode('latest');
                      setSelectedCategory('all');
                      setActiveView('browse');
                      window.location.hash = 'browse';
                    }}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#007A3D] hover:underline dark:text-[#d4a843] sm:text-sm"
                  >
                    عرض الكل
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {latestVideos.slice(0, 6).map((v) => (
                    <VideoCard
                      key={v.id}
                      video={v}
                      categoryName={getCategoryName(v.categoryId)}
                      onSelect={handleOpenVideo}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* سجل الزوار أسفل الموقع */}
      {!loadingInitial &&
        activeView !== 'admin-dashboard' &&
        activeView !== 'admin-login' && (
          <GuestbookSection
            isAdmin={Boolean(loggedAdmin)}
            onNotify={showToast}
            onCountChange={setGuestbookCount}
          />
        )}

      {/* ========================================== */}
      {/* التذييل (Footer) ومدخل الإدارة */}
      {/* ========================================== */}
      <footer className="mt-16 border-t border-slate-200 bg-white text-slate-600 dark:border-slate-800/90 dark:bg-black dark:text-slate-400">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 md:grid-cols-3">
            {/* نبذة عن المنصة */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/aistudio/______________________________681f4770.png"
                  alt={settings.siteName}
                  draggable={false}
                  className="h-12 w-auto shrink-0 select-none object-contain dark:drop-shadow-[0_0_8px_rgba(255,255,255,0.22)]"
                />
                <span className="text-lg font-extrabold text-[#007A3D] dark:text-[#d4a843]">
                  {settings.siteName}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {settings.aboutText}
              </p>
            </div>

            {/* روابط الأقسام (تفتح صفحات خاصة) */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                أقسام المحتوى
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={openPlaylistsPage}
                    className="transition-colors hover:text-[#007A3D] dark:hover:text-[#d4a843]"
                  >
                    كل الفيديوهات
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={openPopularPage}
                    className="transition-colors hover:text-[#007A3D] dark:hover:text-[#d4a843]"
                  >
                    الفيديوهات الأكثر مشاهدة
                  </button>
                </li>
                {sortedCategories.map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => openCategoryPage(cat.id)}
                      className="transition-colors hover:text-[#007A3D] dark:hover:text-[#d4a843]"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* روابط قانونية والتواصل */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                روابط هامة
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveView('contact');
                      window.location.hash = 'contact';
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-[#007A3D] dark:hover:text-[#d4a843]"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    تواصل معنا
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={scrollToGuestbook}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-[#007A3D] dark:hover:text-[#d4a843]"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    سجل الزوار
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('privacy')}
                    className="transition-colors hover:text-[#007A3D] dark:hover:text-[#d4a843]"
                  >
                    سياسة الخصوصية
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModal('terms')}
                    className="transition-colors hover:text-[#007A3D] dark:hover:text-[#d4a843]"
                  >
                    شروط الاستخدام
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* حقوق الملكية + رابط الإدارة */}
          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row dark:border-slate-900">
            <p>{settings.copyrightText}</p>
            <button
              type="button"
              onClick={async () => {
                if (loggedAdmin) {
                  try {
                    await loadAdminDashboardData();
                  } catch {
                    // ignore
                  }
                  setActiveView('admin-dashboard');
                  window.location.hash = 'admin';
                } else {
                  setActiveView('admin-login');
                  window.location.hash = 'admin';
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-label="لوحة الإدارة"
              className="inline-flex cursor-default items-center gap-1 bg-transparent text-xs font-semibold text-white transition-none hover:text-white focus:outline-none dark:text-black dark:hover:text-black"
            >
              <Shield className="h-3.5 w-3.5" />
              لوحة الإدارة
            </button>
          </div>
        </div>
      </footer>

      {/* أيقونة سجل الزوار الظاهرة أسفل الموقع للانتقال السريع وكتابة الآراء */}
      {!loadingInitial &&
        activeView !== 'admin-dashboard' &&
        activeView !== 'admin-login' && (
          <button
            type="button"
            onClick={scrollToGuestbook}
            aria-label="سجل الزوار"
            title="سجل الزوار — اكتب رأيك في المنصة"
            className="fixed bottom-4 left-4 z-30 inline-flex items-center gap-2 rounded-full border border-[#007A3D]/30 bg-[#007A3D] px-3.5 py-2.5 text-xs font-extrabold text-white shadow-xl transition-transform hover:-translate-y-0.5 hover:bg-[#006332] dark:border-[#d4a843]/40 dark:bg-[#d4a843] dark:text-[#0b0f14] dark:hover:bg-[#c59a36]"
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>سجل الزوار</span>
            {guestbookCount > 0 && (
              <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums dark:bg-black/15">
                {guestbookCount}
              </span>
            )}
          </button>
        )}

      {/* صورة علم السودان في زاوية الموقع (غير تفاعلية ولا تحجب أي أزرار) */}
      {settings.flagCornerEnabled !== false &&
        activeView !== 'admin-dashboard' &&
        activeView !== 'admin-login' && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed bottom-3 right-3 z-20 hidden select-none overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 shadow-xl backdrop-blur-sm sm:block dark:border-white/20 dark:bg-white/95"
          >
            <img
              src="/assets/aistudio/81148d1ef1db5dedbabbc093d21ea25e_6b0b23ff.jpg"
              alt=""
              draggable={false}
              className="h-20 w-32 -scale-x-100 select-none object-cover lg:h-24 lg:w-36"
            />
          </div>
        )}

      {/* نافذة سياسة الخصوصية وشروط الاستخدام */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#131a24]">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h3 className="text-lg font-bold text-[#007A3D] dark:text-[#d4a843]">
                {legalModal === 'privacy' ? 'سياسة الخصوصية' : 'شروط الاستخدام'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="whitespace-pre-line text-sm leading-loose text-slate-700 dark:text-slate-300">
              {legalModal === 'privacy'
                ? settings.privacyPolicy
                : settings.termsOfUse}
            </p>
            <div className="mt-6 text-left">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="rounded-lg bg-[#007A3D] px-6 py-2 text-sm font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
