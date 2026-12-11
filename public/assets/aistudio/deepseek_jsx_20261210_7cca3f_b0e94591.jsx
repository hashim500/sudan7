import React, { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Search,
  Mail,
  Shield,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Star,
  Share2,
  X,
  Menu,
  ChevronLeft,
  Sliders,
  MessageSquare,
  FolderPlus,
  Lock,
  LogOut,
  Download,
  Upload,
  Sparkles,
  TrendingUp,
  Clock,
  Tv,
  Send,
  Archive,
  AlertCircle,
  Key,
  UserPlus,
  ExternalLink,
  Image as ImageIcon,
  CheckCircle2,
  ArrowRight,
  Film,
  Info,
  RotateCcw,
  Sun,
  Moon,
} from 'lucide-react';

// ==========================================
// 1. ثوابت الهوية ومفاتيح التخزين المحلي الآمن
// ==========================================
const STORAGE_KEYS = {
  SETTINGS: 'sudantube_v3_settings',
  CATEGORIES: 'sudantube_v3_categories',
  VIDEOS: 'sudantube_v3_videos',
  MESSAGES: 'sudantube_v3_messages',
  ADMINS: 'sudantube_v3_admins',
  THEME: 'sudantube_v3_theme',
};

const INITIAL_SETTINGS = {
  siteName: 'سودان تيوب',
  tagline: 'واجهة المحتوى السوداني المفيد والترفيهي',
  heroTitle: 'اكتشف روعة التراث والإبداع السوداني',
  heroSubtitle:
    'منصة رقمية سودانية تجمع أفضل الوثائقيات الثقافية، البرامج التعليمية، والمنوعات الهادفة في تجربة مشاهدة عصرية.',
  aboutText:
    'سودان تيوب هي منصة إلكترونية سودانية متكاملة تهدف إلى إبراز المحتوى السوداني الأصيل والمفيد، ودعم المعرفة والثقافة والترفيه الهادف في بيئة رقمية آمنة وسريعة.',
  copyrightText: '© 2026 سودان تيوب — جميع الحقوق محفوظة.',
  privacyPolicy:
    'نحن في منصة سودان تيوب نحترم خصوصية زوارنا الكرام. لا نقوم بجمع أي بيانات شخصية حساسة دون موافقتك. البيانات التي ترسلها عبر نموذج التواصل تُستخدم حصرياً للرد على استفساراتك وتحسين جودة المحتوى.',
  termsOfUse:
    'جميع الفيديوهات المعروضة في المنصة تخضع للمراجعة والاختيار من قبل إدارة المنصة لضمان الجودة والفائدة. يُمنع إعادة استخدام الهوية البصرية للمنصة دون إذن مسبق.',
};

const INITIAL_CATEGORIES = [
  { id: 'cat-edu', name: 'التعليمي والثقافي', order: 1 },
  { id: 'cat-ent', name: 'الترفيه والمنوعات', order: 2 },
  { id: 'cat-fam', name: 'المجتمع والأسرة', order: 3 },
  { id: 'cat-news', name: 'الأخبار والمواضيع العامة', order: 4 },
];

const INITIAL_VIDEOS = [
  {
    id: 'vid-kush-1',
    youtubeId: 'aqz-KE-bpKQ',
    youtubeUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    title: 'حضارة كوش وأهرامات مروي — تاريخ ملوك النوبة العظماء',
    description:
      'وثائقي شيق يستعرض أسرار مملكة كوش القديمة في السودان، وأهرامات البجراوية في مروي، والإرث الحضاري والمعماري الذي تركه ملوك النوبة على ضفاف النيل.',
    categoryId: 'cat-edu',
    keywords: 'السودان, حضارة كوش, مروي, أهرامات السودان, تاريخ النوبة, وثائقي',
    featured: true,
    visible: true,
    order: 1,
    views: 48200,
    publishedAt: '2026-11-15T10:00:00Z',
    customThumbnail: '',
  },
  {
    id: 'vid-nile-2',
    youtubeId: 'LXb3EKWsInQ',
    youtubeUrl: 'https://www.youtube.com/watch?v=LXb3EKWsInQ',
    title: 'مقرن النيلين في الخرطوم — حيث يلتقي النيل الأزرق بالنيل الأبيض',
    description:
      'جولة بصرية ساحرة توثق ظاهرة التقاء النيل الأزرق القادم من الهضبة الإثيوبية بالنيل الأبيض القادم من البحيرات الاستوائية في قلب العاصمة السودانية.',
    categoryId: 'cat-edu',
    keywords: 'مقرن النيلين, الخرطوم, نهر النيل, جغرافيا السودان, طبيعة',
    featured: true,
    visible: true,
    order: 2,
    views: 35900,
    publishedAt: '2026-11-20T14:30:00Z',
    customThumbnail: '',
  },
  {
    id: 'vid-music-3',
    youtubeId: 'ScMzIvxBSi4',
    youtubeUrl: 'https://www.youtube.com/watch?v=ScMzIvxBSi4',
    title: 'روائع الإيقاعات والمقامات الخماسية في التراث السوداني',
    description:
      'استكشاف جماليات السلم الخماسي السوداني وتنوع الإيقاعات الموسيقية من شرق السودان وغربه إلى الشمال والوسط، وكيف شكلت هوية فنية فريدة.',
    categoryId: 'cat-ent',
    keywords: 'موسيقى سودانية, السلم الخماسي, تراث سوداني, فنون, منوعات',
    featured: true,
    visible: true,
    order: 3,
    views: 29400,
    publishedAt: '2026-11-25T18:00:00Z',
    customThumbnail: '',
  },
  {
    id: 'vid-coffee-4',
    youtubeId: 'M7lc1UVf-VE',
    youtubeUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
    title: 'الجبنة السودانية — طقوس الضيافة والكرم في البيت السوداني',
    description:
      'تقرير ثقافي واجتماعي يسلط الضوء على تقاليد إعداد وتقديم القهوة السودانية (الجبنة) ودورها في تعزيز الروابط الأسرية والاجتماعية.',
    categoryId: 'cat-fam',
    keywords: 'الجبنة السودانية, كرم الضيافة, المجتمع السوداني, عادات وتقاليد',
    featured: false,
    visible: true,
    order: 4,
    views: 19850,
    publishedAt: '2026-11-28T09:15:00Z',
    customThumbnail: '',
  },
  {
    id: 'vid-tech-5',
    youtubeId: 'jNQXAC9IVRw',
    youtubeUrl: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
    title: 'الشباب السوداني وريادة الأعمال الرقمية — قصص نجاح ملهمة',
    description:
      'نماذج مشرقة لمبرمجين ورواد أعمال سودانيين استطاعوا بناء مشاريع تقنية ناجحة تخدم المجتمع وتنافس إقليمياً وعالمياً.',
    categoryId: 'cat-news',
    keywords: 'ريادة الأعمال, الشباب السوداني, تقنية, قصص نجاح, أخبار',
    featured: false,
    visible: true,
    order: 5,
    views: 14600,
    publishedAt: '2026-12-02T16:45:00Z',
    customThumbnail: '',
  },
  {
    id: 'vid-redsea-6',
    youtubeId: 'dQw4w9WgXcQ',
    youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    title: 'كنوز البحر الأحمر وسواكن — جمال الشعب المرجانية والتاريخ العريق',
    description:
      'رحلة استكشافية إلى ساحل البحر الأحمر في بورتسودان وجزيرة سواكن التاريخية، مع مشاهد خلابة للحياة البحرية النادرة.',
    categoryId: 'cat-ent',
    keywords: 'بورتسودان, سواكن, البحر الأحمر, سياحة في السودان, طبيعة',
    featured: true,
    visible: true,
    order: 6,
    views: 41200,
    publishedAt: '2026-12-05T12:00:00Z',
    customThumbnail: '',
  },
];

const INITIAL_ADMINS = [
  { id: 'admin-main', username: 'admin', password: 'Sudan2026@', role: 'مدير عام' },
];

// ==========================================
// 2. دوال مساعدة آمنة للتخزين وروابط YouTube
// ==========================================
function loadFromStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed !== null && parsed !== undefined ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function saveToStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // تجاهل امتلاء الذاكرة أو وضع التصفح الخاص
  }
}

function extractYouTubeId(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /[?&]v=([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match && match[1]) return match[1];
  }
  return null;
}

function getYouTubeThumbnails(videoId) {
  if (!videoId) return { hq: '', mq: '' };
  return {
    hq: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    mq: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
  };
}

function formatViews(num = 0) {
  const n = Number(num) || 0;
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)} مليون مشاهدة`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)} ألف مشاهدة`;
  return `${n} مشاهدة`;
}

function formatDateArabic(isoString) {
  if (!isoString) return 'حديثاً';
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('ar-SD', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  } catch {
    return 'حديثاً';
  }
}

// ==========================================
// 3. مكون الصورة المصغرة الذكي مع بدائل تلقائية
// ==========================================
function SmartThumbnail({ video, className = '', priority = false }) {
  const thumbs = getYouTubeThumbnails(video?.youtubeId);
  const [imgSrc, setImgSrc] = useState(video?.customThumbnail || thumbs.hq);
  const [fallbackStep, setFallbackStep] = useState(0);

  useEffect(() => {
    setImgSrc(video?.customThumbnail || thumbs.hq);
    setFallbackStep(0);
  }, [video?.youtubeId, video?.customThumbnail, thumbs.hq]);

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
        className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-200 via-slate-100 to-white dark:from-[#131a24] dark:via-[#1f2937] dark:to-[#0b0f14] text-[#007A3D] dark:text-[#d4a843] ${className}`}
      >
        <Tv className="mb-2 h-10 w-10 opacity-80" />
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
      className={`h-full w-full object-cover ${className}`}
    />
  );
}

// ==========================================
// 4. مشغل YouTube المدمج الرسمي (مع الطبقات الشفافة المطلوبة)
// ==========================================
function SudanEmbedPlayer({ youtubeId, title }) {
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
        
        {/* مشغل يوتيوب */}
        <iframe
          key={`${cleanId}-${reloadKey}`}
          src={embedUrl}
          title={title || 'مشغل فيديو سودان تيوب'}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />

        {/* 1. الطبقة العلوية الشفافة: تمنع النقر على عنوان الفيديو واسم القناة */}
        <div 
          className="absolute top-0 inset-x-0 h-20 bg-transparent z-10 select-none cursor-default"
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
        />

        {/* 2. الطبقة السفلية اليسرى الشفافة: تغطي شعار YouTube فقط */}
        <div 
          className="absolute bottom-10 left-0 w-36 h-12 bg-transparent z-10 select-none cursor-default"
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
        />

        {/* 3. شارة هوية المنصة (حرة، أعلى اليسار) */}
        <div className="pointer-events-none absolute top-3 left-3 hidden items-center gap-1.5 rounded-full border border-[#007A3D]/35 bg-white/90 px-3 py-1 text-[11px] font-bold text-[#007A3D] backdrop-blur-md sm:flex dark:border-[#d4a843]/35 dark:bg-[#0b0f14]/85 dark:text-[#d4a843]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#C8102E] dark:bg-[#1e7a52]" />
          <span>مشاهدة حصرية داخل المنصة</span>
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
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-700 dark:bg-[#0b0f14] dark:text-[#d4a843] dark:hover:border-[#d4a843]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          إعادة تحميل المشغل
        </button>
      </div>
    </div>
  );
}

// ==========================================
// 5. التطبيق الرئيسي المتكامل (App)
// ==========================================
export default function App() {
  // الحالة المحفوظة محلياً
  const [settings, setSettings] = useState(() =>
    loadFromStorage(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS)
  );
  const [categories, setCategories] = useState(() =>
    loadFromStorage(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES)
  );
  const [videos, setVideos] = useState(() =>
    loadFromStorage(STORAGE_KEYS.VIDEOS, INITIAL_VIDEOS)
  );
  const [messages, setMessages] = useState(() =>
    loadFromStorage(STORAGE_KEYS.MESSAGES, [])
  );
  const [admins, setAdmins] = useState(() =>
    loadFromStorage(STORAGE_KEYS.ADMINS, INITIAL_ADMINS)
  );
  const [theme, setTheme] = useState(() =>
    loadFromStorage(STORAGE_KEYS.THEME, 'dark')
  );

  // المزامنة التلقائية مع localStorage
  useEffect(() => saveToStorage(STORAGE_KEYS.SETTINGS, settings), [settings]);
  useEffect(
    () => saveToStorage(STORAGE_KEYS.CATEGORIES, categories),
    [categories]
  );
  useEffect(() => saveToStorage(STORAGE_KEYS.VIDEOS, videos), [videos]);
  useEffect(() => saveToStorage(STORAGE_KEYS.MESSAGES, messages), [messages]);
  useEffect(() => saveToStorage(STORAGE_KEYS.ADMINS, admins), [admins]);
  useEffect(() => saveToStorage(STORAGE_KEYS.THEME, theme), [theme]);

  // تطبيق كلاس الوضع الليلي على عنصر body
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // حالة التنقل والواجهة
  const [activeView, setActiveView] = useState('home');
  const [selectedVideoId, setSelectedVideoId] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [loggedAdmin, setLoggedAdmin] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // تصفية وترتيب الفيديوهات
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

  const getCategoryName = (catId) =>
    categories.find((c) => c.id === catId)?.name || 'عام';

  const filteredVideos = useMemo(() => {
    return visibleVideos.filter((v) => {
      const matchesCat =
        selectedCategory === 'all' || v.categoryId === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const catName = getCategoryName(v.categoryId).toLowerCase();
      const matchesSearch =
        !q ||
        v.title?.toLowerCase().includes(q) ||
        v.description?.toLowerCase().includes(q) ||
        v.keywords?.toLowerCase().includes(q) ||
        catName.includes(q);
      return matchesCat && matchesSearch;
    });
  }, [visibleVideos, selectedCategory, searchQuery, categories]);

  const featuredVideos = useMemo(
    () => visibleVideos.filter((v) => v.featured),
    [visibleVideos]
  );

  const latestVideos = useMemo(
    () =>
      [...visibleVideos].sort(
        (a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0)
      ),
    [visibleVideos]
  );

  const popularVideos = useMemo(
    () => [...visibleVideos].sort((a, b) => (b.views || 0) - (a.views || 0)),
    [visibleVideos]
  );

  const currentVideo = useMemo(
    () => videos.find((v) => v.id === selectedVideoId) || null,
    [videos, selectedVideoId]
  );

  const unreadMessagesCount = useMemo(
    () => messages.filter((m) => !m.read && !m.archived).length,
    [messages]
  );

  // فتح فيديو وزيادة المشاهدات
  const handleOpenVideo = (video) => {
    setSelectedVideoId(video.id);
    setActiveView('watch');
    setVideos((prev) =>
      prev.map((v) =>
        v.id === video.id ? { ...v, views: (Number(v.views) || 0) + 1 } : v
      )
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ==========================================
  // بطاقة الفيديو الموحدة
  // ==========================================
  const VideoCard = ({ video }) => (
    <article
      onClick={() => handleOpenVideo(video)}
      className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#007A3D] hover:shadow-xl dark:border-slate-800/90 dark:bg-[#131a24] dark:hover:border-[#d4a843]/50 dark:hover:shadow-black/50"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-slate-100 dark:bg-[#0b0f14]">
        <SmartThumbnail
          video={video}
          className="transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60 transition-opacity group-hover:opacity-80 dark:from-[#0b0f14]/85" />

        {/* زر تشغيل عائم */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-all duration-300 group-hover:opacity-100">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#007A3D] text-white shadow-lg dark:bg-[#d4a843] dark:text-[#0b0f14]">
            <Play className="mr-0.5 h-5 w-5 fill-current" />
          </div>
        </div>

        {/* شارة القسم */}
        <span className="absolute top-2.5 right-2.5 rounded-lg border border-[#007A3D]/30 bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#007A3D] backdrop-blur-md dark:border-[#d4a843]/30 dark:bg-[#0b0f14]/90 dark:text-[#d4a843]">
          {getCategoryName(video.categoryId)}
        </span>

        {video.featured && (
          <span className="absolute top-2.5 left-2.5 flex items-center gap-1 rounded-lg bg-[#C8102E] px-2 py-0.5 text-[10px] font-bold text-white">
            <Star className="h-3 w-3 fill-current" /> مميز
          </span>
        )}
      </div>

      <div className="space-y-2 p-4">
        <h3 className="line-clamp-2 text-base font-bold leading-snug text-slate-900 transition-colors group-hover:text-[#007A3D] dark:text-slate-100 dark:group-hover:text-[#d4a843]">
          {video.title}
        </h3>
        {video.description && (
          <p className="line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {video.description}
          </p>
        )}
        <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
          <span className="flex items-center gap-1 font-semibold text-[#007A3D] dark:text-[#d4a843]">
            <Eye className="h-3.5 w-3.5" />
            {formatViews(video.views)}
          </span>
          <span>{formatDateArabic(video.publishedAt)}</span>
        </div>
      </div>
    </article>
  );

  // ==========================================
  // الواجهة الرئيسية
  // ==========================================
  return (
    <div
      dir="rtl"
      className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300 selection:bg-[#007A3D] selection:text-white dark:bg-[#0b0f14] dark:text-slate-100 dark:selection:bg-[#d4a843] dark:selection:text-[#0b0f14]"
      style={{ fontFamily: "'Tajawal', 'Cairo', system-ui, sans-serif" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&family=Tajawal:wght@400;500;700;800&display=swap');
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      {/* إشعار Toast */}
      {toast && (
        <div className="fixed bottom-5 left-5 z-50 flex items-center gap-2.5 rounded-2xl border border-[#007A3D]/40 bg-white px-4 py-3 text-sm font-bold text-slate-800 shadow-2xl dark:border-[#d4a843]/40 dark:bg-[#131a24] dark:text-slate-100">
          {toast.type === 'error' ? (
            <AlertCircle className="h-5 w-5 text-[#C8102E]" />
          ) : (
            <CheckCircle2 className="h-5 w-5 text-[#007A3D]" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* ========================================== */}
      {/* الشريط العلوي (Navbar) */}
      {/* ========================================== */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#0b0f14]/95">
        {/* شريط الهوية السودانية بألوان العلم */}
        <div className="flex h-1.5 w-full">
          <div className="w-1/4 bg-[#C8102E]" />
          <div className="w-1/4 bg-white dark:bg-slate-200" />
          <div className="w-1/4 bg-black dark:bg-slate-900" />
          <div className="w-1/4 bg-[#007A3D]" />
        </div>

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* الشعار واسم المنصة */}
          <button
            type="button"
            onClick={() => {
              setActiveView('home');
              setSelectedCategory('all');
              setSearchQuery('');
            }}
            className="flex items-center gap-3 text-right focus:outline-none"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#007A3D] to-[#005c2e] text-white shadow-lg dark:from-[#d4a843] dark:via-[#b88928] dark:to-[#C8102E] dark:text-[#0b0f14]">
              <Play className="mr-0.5 h-5 w-5 fill-current" />
            </div>
            <div>
              <span className="block text-lg font-extrabold tracking-tight text-[#007A3D] dark:text-[#d4a843] sm:text-xl">
                {settings.siteName}
              </span>
              <span className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                {settings.tagline}
              </span>
            </div>
          </button>

          {/* محرك البحث الفوري */}
          <div className="relative hidden max-w-md flex-1 md:block">
            <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeView !== 'home') setActiveView('home');
              }}
              placeholder="ابحث عن فيديو، موضوع ثقافي، أو قسم..."
              className="w-full rounded-full border border-slate-300 bg-slate-50 py-2 pr-10 pl-9 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-[#d4a843]"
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

          {/* روابط التنقل الرئيسية + زر الوضع الليلي */}
          <nav className="hidden items-center gap-2 lg:flex">
            <button
              type="button"
              onClick={() => {
                setActiveView('home');
                setSelectedCategory('all');
              }}
              className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                activeView === 'home' && selectedCategory === 'all'
                  ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#007A3D] dark:text-slate-300 dark:hover:bg-[#131a24] dark:hover:text-[#d4a843]'
              }`}
            >
              الرئيسية
            </button>
            <button
              type="button"
              onClick={() => setActiveView('contact')}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                activeView === 'contact'
                  ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#007A3D] dark:text-slate-300 dark:hover:bg-[#131a24] dark:hover:text-[#d4a843]'
              }`}
            >
              <Mail className="h-4 w-4" />
              تواصل معنا
            </button>
            {/* زر تبديل الوضع */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="تبديل الوضع"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300 dark:hover:bg-[#1f2937] dark:hover:text-[#d4a843]"
            >
              {theme === 'dark' ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>
          </nav>

          {/* زر القائمة للهواتف */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="تبديل الوضع"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-200"
            >
              {theme === 'dark' ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="القائمة"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-200"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* شريط البحث والقائمة المنسدلة للهواتف */}
        {mobileMenuOpen && (
          <div className="space-y-3 border-t border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-[#0b0f14] lg:hidden">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeView !== 'home') setActiveView('home');
                }}
                placeholder="ابحث في المحتوى السوداني..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-10 pl-4 text-sm text-slate-900 placeholder-slate-400 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-[#d4a843]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveView('home');
                  setSelectedCategory('all');
                  setMobileMenuOpen(false);
                }}
                className="rounded-xl bg-[#007A3D] px-4 py-2 text-sm font-bold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
              >
                الرئيسية
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('contact');
                  setMobileMenuOpen(false);
                }}
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-800 dark:bg-[#131a24] dark:text-slate-200"
              >
                تواصل معنا
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ========================================== */}
      {/* المحتوى الرئيسي */}
      {/* ========================================== */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
        {activeView === 'watch' && currentVideo ? (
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
            onBack={() => setActiveView('home')}
            onShare={() => {
              const shareText = `${currentVideo.title} — شاهد عبر منصة ${settings.siteName}`;
              if (navigator.clipboard) {
                navigator.clipboard.writeText(window.location.href).catch(() => {});
              }
              showToast(`تم نسخ رابط الفيديو: ${shareText}`);
            }}
          />
        ) : activeView === 'contact' ? (
          <ContactPage
            siteName={settings.siteName}
            onBack={() => setActiveView('home')}
            onSendMessage={(payload) => {
              const newMsg = {
                ...payload,
                id: `msg-${Date.now()}`,
                read: false,
                archived: false,
                replies: [],
                createdAt: new Date().toISOString(),
              };
              setMessages((prev) => [newMsg, ...prev]);
              showToast('تم إرسال رسالتك بنجاح إلى إدارة المنصة!');
            }}
          />
        ) : activeView === 'admin-login' ? (
          <AdminLoginPage
            admins={admins}
            onSuccess={(adminObj) => {
              setLoggedAdmin(adminObj);
              setActiveView('admin-dashboard');
              showToast(`مرحباً بك، ${adminObj.username}`);
            }}
            onCancel={() => setActiveView('home')}
          />
        ) : activeView === 'admin-dashboard' && loggedAdmin ? (
          <AdminDashboard
            admin={loggedAdmin}
            videos={videos}
            categories={sortedCategories}
            messages={messages}
            settings={settings}
            admins={admins}
            unreadCount={unreadMessagesCount}
            onAddVideo={(videoData) => {
              const newVid = { ...videoData, id: `vid-${Date.now()}` };
              setVideos((prev) => [...prev, newVid]);
            }}
            onUpdateVideo={(id, patch) => {
              setVideos((prev) =>
                prev.map((v) => (v.id === id ? { ...v, ...patch } : v))
              );
            }}
            onDeleteVideo={(id) => {
              setVideos((prev) => prev.filter((v) => v.id !== id));
            }}
            onAddCategory={(catData) => {
              const newCat = { ...catData, id: `cat-${Date.now()}` };
              setCategories((prev) => [...prev, newCat]);
            }}
            onUpdateCategory={(id, patch) => {
              setCategories((prev) =>
                prev.map((c) => (c.id === id ? { ...c, ...patch } : c))
              );
            }}
            onDeleteCategory={(id) => {
              setCategories((prev) => prev.filter((c) => c.id !== id));
            }}
            onUpdateMessage={(id, patch) => {
              setMessages((prev) =>
                prev.map((m) => (m.id === id ? { ...m, ...patch } : m))
              );
            }}
            onDeleteMessage={(id) => {
              setMessages((prev) => prev.filter((m) => m.id !== id));
            }}
            onSaveSettings={(nextSettings) => setSettings(nextSettings)}
            onUpdateAdmin={(id, patch) => {
              setAdmins((prev) =>
                prev.map((a) => (a.id === id ? { ...a, ...patch } : a))
              );
              if (loggedAdmin.id === id) {
                setLoggedAdmin((prev) => ({ ...prev, ...patch }));
              }
            }}
            onAddAdmin={(adminData) => {
              const newAdm = { ...adminData, id: `adm-${Date.now()}` };
              setAdmins((prev) => [...prev, newAdm]);
            }}
            onRestoreBackup={(backup) => {
              if (backup.settings) setSettings(backup.settings);
              if (Array.isArray(backup.categories))
                setCategories(backup.categories);
              if (Array.isArray(backup.videos)) setVideos(backup.videos);
              if (Array.isArray(backup.messages)) setMessages(backup.messages);
            }}
            onResetDefaults={() => {
              setSettings(INITIAL_SETTINGS);
              setCategories(INITIAL_CATEGORIES);
              setVideos(INITIAL_VIDEOS);
              showToast('تمت استعادة البيانات الافتراضية بنجاح');
            }}
            onLogout={() => {
              setLoggedAdmin(null);
              setActiveView('home');
              showToast('تم تسجيل الخروج من لوحة الإدارة');
            }}
            onBackToSite={() => setActiveView('home')}
            showToast={showToast}
          />
        ) : (
          /* ========================================== */
          /* الصفحة الرئيسية (Home) */
          /* ========================================== */
          <div className="space-y-12">
            {/* ترويسة ترحيبية */}
            <section className="space-y-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#007A3D]/30 bg-[#007A3D]/10 px-3.5 py-1 text-xs font-bold text-[#007A3D] dark:border-[#d4a843]/30 dark:bg-[#d4a843]/10 dark:text-[#d4a843]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>منصة المحتوى السوداني المختار بعناية</span>
              </div>
              <h1 className="text-2xl font-extrabold leading-tight text-slate-900 dark:text-white sm:text-4xl">
                {settings.heroTitle}
              </h1>
              <p className="max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base">
                {settings.heroSubtitle}
              </p>
            </section>

            {/* شريط تصفية الأقسام السريع */}
            <nav
              aria-label="أقسام المحتوى"
              className="no-scrollbar -mx-4 flex items-center gap-2.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
            >
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-bold transition-all ${
                  selectedCategory === 'all'
                    ? 'bg-[#007A3D] text-white shadow-lg dark:bg-[#d4a843] dark:text-[#0b0f14]'
                    : 'border border-slate-300 bg-white text-slate-600 hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300 dark:hover:border-[#d4a843]/40 dark:hover:text-[#d4a843]'
                }`}
              >
                الكل ({visibleVideos.length})
              </button>
              {sortedCategories.map((cat) => {
                const count = visibleVideos.filter(
                  (v) => v.categoryId === cat.id
                ).length;
                return (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-bold transition-all ${
                      selectedCategory === cat.id
                        ? 'bg-[#007A3D] text-white shadow-lg dark:bg-[#d4a843] dark:text-[#0b0f14]'
                        : 'border border-slate-300 bg-white text-slate-600 hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300 dark:hover:border-[#d4a843]/40 dark:hover:text-[#d4a843]'
                    }`}
                  >
                    {cat.name} ({count})
                  </button>
                );
              })}
            </nav>

            {/* نتائج البحث أو تصفية القسم */}
            {searchQuery.trim() !== '' || selectedCategory !== 'all' ? (
              <section className="space-y-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                  <h2 className="text-xl font-bold text-[#007A3D] dark:text-[#d4a843]">
                    {searchQuery.trim()
                      ? `نتائج البحث عن: "${searchQuery}"`
                      : `قسم: ${getCategoryName(selectedCategory)}`}
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {filteredVideos.length} فيديو
                  </span>
                </div>
                {filteredVideos.length === 0 ? (
                  <div className="rounded-3xl border border-slate-200 bg-white py-16 text-center dark:border-slate-800 dark:bg-[#131a24]">
                    <Film className="mx-auto mb-3 h-12 w-12 text-slate-400 dark:text-slate-600" />
                    <p className="text-base font-bold text-slate-700 dark:text-slate-300">
                      لا توجد فيديوهات مطابقة حالياً
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategory('all');
                      }}
                      className="mt-4 rounded-full bg-[#007A3D] px-5 py-2 text-xs font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
                    >
                      عرض جميع الفيديوهات
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredVideos.map((v) => (
                      <VideoCard key={v.id} video={v} />
                    ))}
                  </div>
                )}
              </section>
            ) : (
              <>
                {/* 1. قسم البطل للفيديوهات المميزة */}
                {featuredVideos.length > 0 && (
                  <section
                    aria-label="الفيديوهات المميزة"
                    className="grid gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]"
                  >
                    {/* الفيديو المميز الرئيسي */}
                    <div
                      onClick={() => handleOpenVideo(featuredVideos[0])}
                      className="group relative isolate flex min-h-[340px] cursor-pointer flex-col justify-end overflow-hidden rounded-3xl border border-slate-300 bg-white p-6 shadow-2xl dark:border-[#d4a843]/35 dark:bg-[#131a24] sm:min-h-[430px] sm:p-8"
                    >
                      <SmartThumbnail
                        video={featuredVideos[0]}
                        priority
                        className="absolute inset-0 -z-10 transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/70 to-transparent dark:from-[#0b0f14] dark:via-[#0b0f14]/70" />

                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#C8102E] px-3 py-1 text-xs font-bold text-white">
                            <Star className="h-3.5 w-3.5 fill-current" />
                            فيديو مميز
                          </span>
                          <span className="rounded-full border border-white/30 bg-black/60 px-3 py-1 text-xs font-bold text-white backdrop-blur-md dark:border-[#d4a843]/35 dark:bg-[#0b0f14]/85 dark:text-[#d4a843]">
                            {getCategoryName(featuredVideos[0].categoryId)}
                          </span>
                        </div>

                        <h2 className="line-clamp-2 max-w-2xl text-2xl font-extrabold leading-snug text-white sm:text-3xl">
                          {featuredVideos[0].title}
                        </h2>

                        <p className="line-clamp-2 max-w-xl text-sm text-slate-200">
                          {featuredVideos[0].description}
                        </p>

                        <div className="flex flex-wrap items-center gap-4 pt-2">
                          <span className="inline-flex items-center gap-2 rounded-full bg-[#007A3D] px-6 py-3 text-sm font-extrabold text-white shadow-lg transition-transform group-hover:scale-105 dark:bg-[#d4a843] dark:text-[#0b0f14]">
                            <Play className="h-4 w-4 fill-current" />
                            شاهد الآن
                          </span>
                          <span className="text-xs font-medium text-slate-200 dark:text-slate-300">
                            {formatViews(featuredVideos[0].views)} •{' '}
                            {formatDateArabic(featuredVideos[0].publishedAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* القائمة الجانبية للفيديوهات المميزة */}
                    <div className="flex flex-col justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#131a24]">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-[#007A3D] dark:text-[#d4a843]">
                          <Sparkles className="h-4 w-4" />
                          مختارات الإدارة المميزة
                        </h3>
                      </div>
                      <div className="space-y-3">
                        {featuredVideos.slice(1, 5).map((v) => (
                          <div
                            key={v.id}
                            onClick={() => handleOpenVideo(v)}
                            className="group flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2.5 transition-colors hover:border-[#007A3D] hover:bg-slate-100 dark:border-slate-800/80 dark:bg-[#0b0f14]/80 dark:hover:border-[#d4a843]/40 dark:hover:bg-[#0b0f14]"
                          >
                            <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-xl bg-slate-200 dark:bg-[#131a24] sm:w-32">
                              <SmartThumbnail video={v} />
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <span className="block text-[10px] font-bold text-[#007A3D] dark:text-[#d4a843]">
                                {getCategoryName(v.categoryId)}
                              </span>
                              <h4 className="line-clamp-2 text-xs font-bold leading-relaxed text-slate-900 group-hover:text-[#007A3D] dark:text-slate-100 dark:group-hover:text-[#d4a843] sm:text-sm">
                                {v.title}
                              </h4>
                              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                                {formatViews(v.views)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                )}

                {/* 2. أحدث الفيديوهات المنشورة */}
                <section className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2.5 text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
                      <Clock className="h-6 w-6 text-[#007A3D] dark:text-[#d4a843]" />
                      أحدث الفيديوهات المنشورة
                    </h2>
                  </div>
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {latestVideos.slice(0, 6).map((v) => (
                      <VideoCard key={v.id} video={v} />
                    ))}
                  </div>
                </section>

                {/* 3. الفيديوهات الأكثر مشاهدة */}
                <section className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2.5 text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
                      <TrendingUp className="h-6 w-6 text-[#C8102E]" />
                      الفيديوهات الأكثر مشاهدة
                    </h2>
                  </div>
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {popularVideos.slice(0, 3).map((v) => (
                      <VideoCard key={v.id} video={v} />
                    ))}
                  </div>
                </section>

                {/* 4. الأقسام المصنفة */}
                {sortedCategories.map((cat) => {
                  const catVids = visibleVideos.filter(
                    (v) => v.categoryId === cat.id
                  );
                  if (catVids.length === 0) return null;
                  return (
                    <section key={cat.id} className="space-y-5">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800/80">
                        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
                          {cat.name}
                        </h2>
                        <button
                          type="button"
                          onClick={() => setSelectedCategory(cat.id)}
                          className="inline-flex items-center gap-1 text-sm font-bold text-[#007A3D] hover:underline dark:text-[#d4a843]"
                        >
                          عرض الكل
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {catVids.slice(0, 3).map((v) => (
                          <VideoCard key={v.id} video={v} />
                        ))}
                      </div>
                    </section>
                  );
                })}
              </>
            )}
          </div>
        )}
      </main>

      {/* ========================================== */}
      {/* التذييل (Footer) ومدخل الإدارة السري */}
      {/* ========================================== */}
      <footer className="mt-16 border-t border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-800/90 dark:bg-[#080b0f] dark:text-slate-400">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 md:grid-cols-3">
            {/* نبذة عن المنصة */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]">
                  <Play className="h-4 w-4 fill-current" />
                </div>
                <span className="text-lg font-extrabold text-[#007A3D] dark:text-[#d4a843]">
                  {settings.siteName}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {settings.aboutText}
              </p>
            </div>

            {/* روابط الأقسام الرئيسية */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                أقسام المحتوى
              </h3>
              <ul className="space-y-2 text-sm">
                {sortedCategories.map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('home');
                        setSelectedCategory(cat.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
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
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="transition-colors hover:text-[#007A3D] dark:hover:text-[#d4a843]"
                  >
                    تواصل معنا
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

          {/* حقوق الملكية + رابط الإدارة السري الصغير */}
          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-900">
            <p>{settings.copyrightText}</p>
            <button
              type="button"
              onClick={() => {
                if (loggedAdmin) {
                  setActiveView('admin-dashboard');
                } else {
                  setActiveView('admin-login');
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-[11px] text-slate-400 transition-colors hover:text-slate-600 dark:text-slate-600 dark:hover:text-slate-400"
            >
              الإدارة
            </button>
          </div>
        </div>
      </footer>

      {/* نافذة سياسة الخصوصية وشروط الاستخدام */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#131a24]">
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
            <p className="text-sm leading-loose text-slate-700 dark:text-slate-300">
              {legalModal === 'privacy'
                ? settings.privacyPolicy
                : settings.termsOfUse}
            </p>
            <div className="mt-6 text-left">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="rounded-full bg-[#007A3D] px-6 py-2 text-sm font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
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

// ==========================================
// 6. صفحة مشاهدة الفيديو المستقلة
// ==========================================
function WatchPage({
  video,
  categoryName,
  relatedVideos,
  onSelectVideo,
  onBack,
  onShare,
}) {
  const keywordsList = (video.keywords || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);

  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-600 transition-colors hover:border-[#007A3D] hover:text-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300 dark:hover:border-[#d4a843]/40 dark:hover:text-[#d4a843]"
      >
        <ArrowRight className="h-4 w-4" />
        العودة إلى الرئيسية
      </button>

      <SudanEmbedPlayer youtubeId={video.youtubeId} title={video.title} />

      <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-[#131a24] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
          <div className="space-y-2.5">
            <span className="inline-block rounded-full border border-[#007A3D]/30 bg-[#007A3D]/10 px-3.5 py-1 text-xs font-bold text-[#007A3D] dark:border-[#d4a843]/30 dark:bg-[#d4a843]/10 dark:text-[#d4a843]">
              {categoryName}
            </span>
            <h1 className="text-xl font-extrabold leading-snug text-slate-900 dark:text-white sm:text-3xl">
              {video.title}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
              <span className="flex items-center gap-1.5 font-bold text-[#007A3D] dark:text-[#d4a843]">
                <Eye className="h-4 w-4" />
                {formatViews(video.views)}
              </span>
              <span>•</span>
              <span>تاريخ النشر: {formatDateArabic(video.publishedAt)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onShare}
            className="inline-flex items-center gap-2 rounded-full bg-[#007A3D] px-5 py-2.5 text-sm font-extrabold text-white shadow-lg transition-transform hover:scale-105 dark:bg-[#d4a843] dark:text-[#0b0f14]"
          >
            <Share2 className="h-4 w-4" />
            مشاركة رابط الفيديو
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            نبذة عن الفيديو:
          </h2>
          <p className="whitespace-pre-line text-sm leading-loose text-slate-600 dark:text-slate-300 sm:text-base">
            {video.description || 'لا يوجد وصف إضافي لهذا الفيديو.'}
          </p>

          {keywordsList.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-3">
              {keywordsList.map((kw, idx) => (
                <span
                  key={idx}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-slate-400"
                >
                  #{kw}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {relatedVideos.length > 0 && (
        <section className="space-y-5 pt-4">
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            فيديوهات ذات صلة قد تهمك
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedVideos.map((rel) => (
              <div
                key={rel.id}
                onClick={() => onSelectVideo(rel)}
                className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:border-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:hover:border-[#d4a843]/40"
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
                  <p className="text-xs text-slate-500 dark:text-slate-400">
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

// ==========================================
// 7. صفحة المراسلة الداخلية (تواصل معنا)
// ==========================================
function ContactPage({ siteName, onBack, onSendMessage }) {
  const [senderName, setSenderName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sentDone, setSentDone] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!senderName.trim() || !body.trim()) return;
    onSendMessage({
      senderName: senderName.trim(),
      contactInfo: contactInfo.trim(),
      subject: subject.trim() || 'رسالة عامة من زائر',
      body: body.trim(),
    });
    setSentDone(true);
    setSenderName('');
    setContactInfo('');
    setSubject('');
    setBody('');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-600 hover:text-[#007A3D] dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-300 dark:hover:text-[#d4a843]"
      >
        <ArrowRight className="h-4 w-4" />
        العودة إلى الرئيسية
      </button>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24] sm:p-8">
        <div className="mb-6 space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#007A3D]/10 px-3 py-1 text-xs font-bold text-[#007A3D] dark:bg-[#d4a843]/10 dark:text-[#d4a843]">
            <Mail className="h-4 w-4" />
            نظام المراسلة الداخلي
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            تواصل مع إدارة {siteName}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            يسعدنا استقبال مقترحاتكم، ملاحظاتكم، أو ترشيحاتكم لمحتوى سوداني هادف
            ومفيد.
          </p>
        </div>

        {sentDone ? (
          <div className="space-y-4 rounded-2xl border border-[#007A3D]/40 bg-[#007A3D]/10 p-6 text-center dark:border-[#1e7a52]/40 dark:bg-[#1e7a52]/10">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#007A3D] dark:text-[#1e7a52]" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              وصلت رسالتك إلى الإدارة بنجاح
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              شكراً لتواصلك معنا، سيقوم فريق الإشراف بمراجعة رسالتك والرد عليك في
              أقرب وقت.
            </p>
            <button
              type="button"
              onClick={() => setSentDone(false)}
              className="rounded-full bg-[#007A3D] px-6 py-2.5 text-sm font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
            >
              إرسال رسالة أخرى
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  الاسم الكامل *
                </label>
                <input
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="أدخل اسمك"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  البريد الإلكتروني أو رقم الهاتف
                </label>
                <input
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="example@mail.com أو 0912345678"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                موضوع الرسالة
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="اقتراح محتوى / استفسار / ملاحظة"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                نص الرسالة *
              </label>
              <textarea
                required
                rows={5}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="اكتب رسالتك هنا بالتفصيل..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#007A3D] py-3.5 text-sm font-extrabold text-white shadow-lg dark:bg-[#d4a843] dark:text-[#0b0f14]"
            >
              <Send className="h-4 w-4" />
              إرسال الرسالة للإدارة
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 8. صفحة تسجيل دخول الإدارة السرية
// ==========================================
function AdminLoginPage({ admins, onSuccess, onCancel }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    const found = admins.find(
      (a) =>
        a.username.toLowerCase() === username.trim().toLowerCase() &&
        a.password === password
    );
    if (found) {
      setError('');
      onSuccess(found);
    } else {
      setError('بيانات الدخول غير صحيحة. يرجى التحقق من اسم المستخدم وكلمة المرور.');
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-2xl dark:border-slate-800 dark:bg-[#131a24]">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#007A3D]/30 bg-[#007A3D]/10 text-[#007A3D] dark:border-[#d4a843]/30 dark:bg-[#d4a843]/10 dark:text-[#d4a843]">
            <Shield className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            بوابة الإدارة والمشرفين
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            منطقة محمية مخصصة لإدارة المحتوى والإعدادات فقط
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-[#C8102E]/40 bg-[#C8102E]/15 p-3 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              اسم المستخدم
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              كلمة المرور
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
            />
          </div>

          <div className="rounded-xl border border-[#007A3D]/25 bg-[#007A3D]/10 p-3 text-[11px] text-slate-700 dark:border-[#d4a843]/25 dark:bg-[#d4a843]/10 dark:text-slate-300">
            بيانات الدخول الافتراضية للمالك: اسم المستخدم{' '}
            <code className="font-bold text-[#007A3D] dark:text-[#d4a843]">admin</code> وكلمة المرور{' '}
            <code className="font-bold text-[#007A3D] dark:text-[#d4a843]">Sudan2026@</code>
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#007A3D] py-3 text-sm font-extrabold text-white shadow-lg dark:bg-[#d4a843] dark:text-[#0b0f14]"
          >
            <Lock className="h-4 w-4" />
            دخول لوحة التحكم
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="w-full py-2 text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          >
            العودة إلى واجهة المنصة
          </button>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 9. لوحة تحكم الإدارة المتكاملة (Admin Dashboard)
// ==========================================
function AdminDashboard({
  admin,
  videos,
  categories,
  messages,
  settings,
  admins,
  unreadCount,
  onAddVideo,
  onUpdateVideo,
  onDeleteVideo,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onUpdateMessage,
  onDeleteMessage,
  onSaveSettings,
  onUpdateAdmin,
  onAddAdmin,
  onRestoreBackup,
  onResetDefaults,
  onLogout,
  onBackToSite,
  showToast,
}) {
  const [tab, setTab] = useState('videos');

  const [editingVideoId, setEditingVideoId] = useState(null);
  const [ytUrl, setYtUrl] = useState('');
  const [vidTitle, setVidTitle] = useState('');
  const [vidDesc, setVidDesc] = useState('');
  const [vidCat, setVidCat] = useState(categories[0]?.id || 'cat-edu');
  const [vidKeywords, setVidKeywords] = useState('');
  const [vidFeatured, setVidFeatured] = useState(false);
  const [vidVisible, setVidVisible] = useState(true);
  const [vidOrder, setVidOrder] = useState(videos.length + 1);
  const [vidCustomThumb, setVidCustomThumb] = useState('');
  const [previewTab, setPreviewTab] = useState('thumb');

  const [newCatName, setNewCatName] = useState('');
  const [newCatOrder, setNewCatOrder] = useState(categories.length + 1);
  const [editingCatId, setEditingCatId] = useState(null);
  const [editingCatName, setEditingCatName] = useState('');

  const [replyTexts, setReplyTexts] = useState({});
  const [msgFilter, setMsgFilter] = useState('active');

  const [siteForm, setSiteForm] = useState(settings);
  const [newPassword, setNewPassword] = useState('');
  const [newAdminUser, setNewAdminUser] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');
  const [newAdminRole, setNewAdminRole] = useState('مشرف محتوى');

  useEffect(() => {
    setSiteForm(settings);
  }, [settings]);

  const extractedId = useMemo(() => extractYouTubeId(ytUrl), [ytUrl]);

  const handleCustomThumbUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setVidCustomThumb(reader.result);
        showToast('تم تحميل الصورة المصغرة المخصصة بنجاح');
      }
    };
    reader.readAsDataURL(file);
  };

  const resetVideoForm = () => {
    setEditingVideoId(null);
    setYtUrl('');
    setVidTitle('');
    setVidDesc('');
    setVidCat(categories[0]?.id || 'cat-edu');
    setVidKeywords('');
    setVidFeatured(false);
    setVidVisible(true);
    setVidOrder(videos.length + 1);
    setVidCustomThumb('');
    setPreviewTab('thumb');
  };

  const handleSaveVideo = (e) => {
    e.preventDefault();
    if (!extractedId) {
      showToast('رابط YouTube غير صالح. يرجى التأكد من الرابط.', 'error');
      return;
    }
    if (!vidTitle.trim()) {
      showToast('يرجى إدخال عنوان الفيديو.', 'error');
      return;
    }

    const payload = {
      youtubeId: extractedId,
      youtubeUrl: `https://www.youtube.com/watch?v=${extractedId}`,
      title: vidTitle.trim(),
      description: vidDesc.trim(),
      categoryId: vidCat,
      keywords: vidKeywords.trim(),
      featured: vidFeatured,
      visible: vidVisible,
      order: Number(vidOrder) || 99,
      customThumbnail: vidCustomThumb.trim(),
    };

    if (editingVideoId) {
      onUpdateVideo(editingVideoId, payload);
      showToast('تم تحديث بيانات الفيديو بنجاح');
    } else {
      onAddVideo({
        ...payload,
        views: 0,
        publishedAt: new Date().toISOString(),
      });
      showToast('تم نشر الفيديو في المنصة بنجاح!');
    }
    resetVideoForm();
  };

  const startEditVideo = (v) => {
    setEditingVideoId(v.id);
    setYtUrl(v.youtubeUrl || v.youtubeId);
    setVidTitle(v.title);
    setVidDesc(v.description || '');
    setVidCat(v.categoryId);
    setVidKeywords(v.keywords || '');
    setVidFeatured(!!v.featured);
    setVidVisible(v.visible !== false);
    setVidOrder(v.order || 1);
    setVidCustomThumb(v.customThumbnail || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const totalViews = useMemo(
    () => videos.reduce((acc, v) => acc + (Number(v.views) || 0), 0),
    [videos]
  );

  const handleExportBackup = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      settings,
      categories,
      videos,
      messages,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sudantube-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تحميل النسخة الاحتياطية بنجاح');
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        onRestoreBackup(parsed);
        showToast('تم استيراد النسخة الاحتياطية بنجاح!');
      } catch {
        showToast('ملف النسخة الاحتياطية غير صالح', 'error');
      }
    };
    reader.readAsText(file);
  };

  const displayedMessages = useMemo(
    () =>
      messages.filter((m) =>
        msgFilter === 'archived' ? Boolean(m.archived) : !m.archived
      ),
    [messages, msgFilter]
  );

  return (
    <div className="space-y-8">
      {/* رأس لوحة الإدارة */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 dark:border-[#007A3D]/35 dark:bg-[#131a24]">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
              لوحة تحكم الإدارة — {settings.siteName}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              المشرف النشط:{' '}
              <span className="font-bold text-[#007A3D] dark:text-[#d4a843]">{admin.username}</span> (
              {admin.role})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-[#007A3D] dark:border-slate-700 dark:bg-[#0b0f14] dark:text-slate-200 dark:hover:border-[#d4a843]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            معاينة الموقع
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C8102E]/20 px-4 py-2 text-xs font-bold text-[#C8102E] hover:bg-[#C8102E]/30 dark:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            تسجيل الخروج
          </button>
        </div>
      </div>

      {/* بطاقات الإحصائيات */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131a24]">
          <span className="text-xs text-slate-500 dark:text-slate-400">إجمالي الفيديوهات</span>
          <p className="mt-1 text-2xl font-extrabold text-[#007A3D] dark:text-[#d4a843]">
            {videos.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131a24]">
          <span className="text-xs text-slate-500 dark:text-slate-400">إجمالي المشاهدات</span>
          <p className="mt-1 text-2xl font-extrabold text-[#007A3D] dark:text-[#1e7a52]">
            {totalViews.toLocaleString('ar-EG')}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131a24]">
          <span className="text-xs text-slate-500 dark:text-slate-400">الأقسام النشطة</span>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
            {categories.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131a24]">
          <span className="text-xs text-slate-500 dark:text-slate-400">رسائل جديدة</span>
          <p className="mt-1 text-2xl font-extrabold text-[#C8102E]">
            {unreadCount}
          </p>
        </div>
      </div>

      {/* تبويبات الإدارة */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab('videos')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
            tab === 'videos'
              ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
              : 'bg-slate-100 text-slate-600 hover:text-[#007A3D] dark:bg-[#131a24] dark:text-slate-300 dark:hover:text-[#d4a843]'
          }`}
        >
          <Film className="h-4 w-4" />
          إدارة الفيديوهات ({videos.length})
        </button>

        <button
          type="button"
          onClick={() => setTab('categories')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
            tab === 'categories'
              ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
              : 'bg-slate-100 text-slate-600 hover:text-[#007A3D] dark:bg-[#131a24] dark:text-slate-300 dark:hover:text-[#d4a843]'
          }`}
        >
          <FolderPlus className="h-4 w-4" />
          الأقسام ({categories.length})
        </button>

        <button
          type="button"
          onClick={() => setTab('messages')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
            tab === 'messages'
              ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
              : 'bg-slate-100 text-slate-600 hover:text-[#007A3D] dark:bg-[#131a24] dark:text-slate-300 dark:hover:text-[#d4a843]'
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          الرسائل الواردة
          {unreadCount > 0 && (
            <span className="rounded-full bg-[#C8102E] px-2 py-0.5 text-[11px] text-white">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTab('settings')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
            tab === 'settings'
              ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
              : 'bg-slate-100 text-slate-600 hover:text-[#007A3D] dark:bg-[#131a24] dark:text-slate-300 dark:hover:text-[#d4a843]'
          }`}
        >
          <Sliders className="h-4 w-4" />
          إعدادات المنصة والأمان
        </button>
      </div>

      {/* ========================================== */}
      {/* تبويب 1: إدارة الفيديوهات */}
      {/* ========================================== */}
      {tab === 'videos' && (
        <div className="space-y-8">
          <form
            onSubmit={handleSaveVideo}
            className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#007A3D] dark:text-[#d4a843]">
                <Plus className="h-5 w-5" />
                {editingVideoId
                  ? 'تعديل بيانات الفيديو'
                  : 'نشر فيديو جديد عبر رابط YouTube'}
              </h2>
              {editingVideoId && (
                <button
                  type="button"
                  onClick={resetVideoForm}
                  className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  إلغاء التعديل
                </button>
              )}
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    رابط فيديو YouTube أو المعرف *
                  </label>
                  <input
                    type="text"
                    required
                    value={ytUrl}
                    onChange={(e) => setYtUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... أو https://youtu.be/..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                  />
                  {extractedId && (
                    <span className="mt-1 inline-block text-[11px] font-bold text-[#007A3D] dark:text-[#1e7a52]">
                      ✓ تم استخراج معرف الفيديو تلقائياً: {extractedId}
                    </span>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    عنوان الفيديو *
                  </label>
                  <input
                    type="text"
                    required
                    value={vidTitle}
                    onChange={(e) => setVidTitle(e.target.value)}
                    placeholder="اكتب عنوان الفيديو كما سيظهر للزوار"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      القسم المناسب
                    </label>
                    <select
                      value={vidCat}
                      onChange={(e) => setVidCat(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      ترتيب الظهور (الأصغر يظهر أولاً)
                    </label>
                    <input
                      type="number"
                      value={vidOrder}
                      onChange={(e) => setVidOrder(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    وصف الفيديو
                  </label>
                  <textarea
                    rows={3}
                    value={vidDesc}
                    onChange={(e) => setVidDesc(e.target.value)}
                    placeholder="اكتب وصفاً تعريفياً مفيداً عن محتوى الفيديو..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      الكلمات المفتاحية (افصل بينها بفاصلة)
                    </label>
                    <input
                      type="text"
                      value={vidKeywords}
                      onChange={(e) => setVidKeywords(e.target.value)}
                      placeholder="السودان, ثقافة, تعليم"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      صورة مصغرة مخصصة (رابط أو رفع ملف)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={vidCustomThumb}
                        onChange={(e) => setVidCustomThumb(e.target.value)}
                        placeholder="تلقائي من YouTube إذا تُرك فارغاً"
                        className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                      />
                      <label className="flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-[#007A3D] hover:border-[#007A3D] dark:border-slate-700 dark:bg-[#0b0f14] dark:text-[#d4a843] dark:hover:border-[#d4a843]">
                        <Upload className="h-3.5 w-3.5" />
                        <span>رفع</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCustomThumbUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-1">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={vidFeatured}
                      onChange={(e) => setVidFeatured(e.target.checked)}
                      className="h-4 w-4 accent-[#007A3D] dark:accent-[#d4a843]"
                    />
                    تمييز الفيديو في الصفحة الرئيسية
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={vidVisible}
                      onChange={(e) => setVidVisible(e.target.checked)}
                      className="h-4 w-4 accent-[#007A3D] dark:accent-[#d4a843]"
                    />
                    إظهار الفيديو للزوار (منشور)
                  </label>
                </div>
              </div>

              {/* معاينة الصورة المصغرة واختبار التشغيل */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0b0f14]">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                      <ImageIcon className="h-4 w-4 text-[#007A3D] dark:text-[#d4a843]" />
                      معاينة واختبار الفيديو
                    </span>
                    {extractedId && (
                      <div className="flex rounded-lg border border-slate-300 bg-white p-0.5 text-[11px] dark:border-slate-800 dark:bg-[#131a24]">
                        <button
                          type="button"
                          onClick={() => setPreviewTab('thumb')}
                          className={`rounded-md px-2.5 py-1 font-bold transition-colors ${
                            previewTab === 'thumb'
                              ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          الصورة المصغرة
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewTab('player')}
                          className={`rounded-md px-2.5 py-1 font-bold transition-colors ${
                            previewTab === 'player'
                              ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          اختبار التشغيل
                        </button>
                      </div>
                    )}
                  </div>

                  {extractedId ? (
                    previewTab === 'player' ? (
                      <div className="space-y-2">
                        <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-300 bg-black dark:border-slate-800">
                          <iframe
                            key={extractedId}
                            src={`https://www.youtube.com/embed/${extractedId}?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&hl=ar`}
                            title={vidTitle || 'اختبار المشغل'}
                            className="h-full w-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                            referrerPolicy="strict-origin-when-cross-origin"
                          />
                        </div>
                        <p className="text-[11px] leading-relaxed text-[#007A3D] dark:text-[#d4a843]">
                          اختبر تشغيل الفيديو هنا للتأكد من أن مالك الفيديو يسمح بالتضمين العام.
                        </p>
                      </div>
                    ) : (
                      <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-300 bg-slate-100 dark:border-slate-800 dark:bg-[#131a24]">
                        <SmartThumbnail
                          video={{
                            youtubeId: extractedId,
                            customThumbnail: vidCustomThumb,
                            title: vidTitle,
                          }}
                        />
                      </div>
                    )
                  ) : (
                    <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-slate-300 bg-slate-100 p-4 text-center text-xs text-slate-400 dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-500">
                      ألصق رابط YouTube لمعاينة الصورة المصغرة واختبار التشغيل
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="mt-4 w-full rounded-xl bg-[#007A3D] py-3 text-sm font-extrabold text-white shadow-lg transition-opacity hover:opacity-95 dark:bg-[#d4a843] dark:text-[#0b0f14]"
                >
                  {editingVideoId ? 'حفظ التعديلات' : 'نشر الفيديو الآن'}
                </button>
              </div>
            </div>
          </form>

          {/* قائمة الفيديوهات المنشورة */}
          <div className="space-y-3">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">
              قائمة الفيديوهات في المنصة ({videos.length})
            </h3>
            <div className="space-y-3">
              {[...videos]
                .sort((a, b) => (a.order || 999) - (b.order || 999))
                .map((v) => (
                  <div
                    key={v.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131a24] sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-4">
                      <div className="aspect-video w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-[#0b0f14]">
                        <SmartThumbnail video={v} />
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-[#007A3D] dark:bg-[#0b0f14] dark:text-[#d4a843]">
                            {categories.find((c) => c.id === v.categoryId)?.name ||
                              'عام'}
                          </span>
                          {v.featured && (
                            <span className="rounded bg-[#C8102E]/20 px-2 py-0.5 text-[10px] font-bold text-[#C8102E] dark:text-red-300">
                              مميز
                            </span>
                          )}
                          {v.visible === false && (
                            <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                              مخفي
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">{v.title}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatViews(v.views)} • الترتيب: {v.order || 99}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateVideo(v.id, { featured: !v.featured })
                        }
                        title="تمييز في الصفحة الرئيسية"
                        className={`rounded-lg p-2 text-xs ${
                          v.featured
                            ? 'bg-[#007A3D]/20 text-[#007A3D] dark:bg-[#d4a843]/20 dark:text-[#d4a843]'
                            : 'bg-slate-100 text-slate-400 hover:text-slate-900 dark:bg-[#0b0f14] dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <Star className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateVideo(v.id, {
                            visible: v.visible === false ? true : false,
                          })
                        }
                        title={
                          v.visible === false ? 'إظهار الفيديو' : 'إخفاء الفيديو'
                        }
                        className="rounded-lg bg-slate-100 p-2 text-slate-500 hover:text-slate-900 dark:bg-[#0b0f14] dark:text-slate-300 dark:hover:text-white"
                      >
                        {v.visible === false ? (
                          <EyeOff className="h-4 w-4 text-[#C8102E]" />
                        ) : (
                          <Eye className="h-4 w-4 text-[#007A3D] dark:text-[#1e7a52]" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => startEditVideo(v)}
                        title="تعديل"
                        className="rounded-lg bg-slate-100 p-2 text-[#007A3D] hover:bg-slate-200 dark:bg-[#0b0f14] dark:text-[#d4a843] dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onDeleteVideo(v.id);
                          showToast('تم حذف الفيديو نهائياً');
                        }}
                        title="حذف"
                        className="rounded-lg bg-[#C8102E]/20 p-2 text-[#C8102E] hover:bg-[#C8102E]/35 dark:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* تبويب 2: إدارة الأقسام */}
      {/* ========================================== */}
      {tab === 'categories' && (
        <div className="grid gap-6 md:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newCatName.trim()) return;
              onAddCategory({
                name: newCatName.trim(),
                order: Number(newCatOrder) || 99,
              });
              setNewCatName('');
              setNewCatOrder(categories.length + 2);
              showToast('تمت إضافة القسم الجديد بنجاح');
            }}
            className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]"
          >
            <h2 className="text-lg font-extrabold text-[#007A3D] dark:text-[#d4a843]">
              إضافة قسم جديد
            </h2>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                اسم القسم
              </label>
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="مثال: الوثائقيات والتاريخ"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                ترتيب القسم
              </label>
              <input
                type="number"
                value={newCatOrder}
                onChange={(e) => setNewCatOrder(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-[#007A3D] py-3 text-sm font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
            >
              إضافة القسم
            </button>
          </form>

          <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">الأقسام الحالية</h2>
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-[#0b0f14]"
              >
                {editingCatId === cat.id ? (
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="text"
                      value={editingCatName}
                      onChange={(e) => setEditingCatName(e.target.value)}
                      className="flex-1 rounded-lg border border-[#007A3D] bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-[#d4a843] dark:bg-[#131a24] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (editingCatName.trim()) {
                          onUpdateCategory(cat.id, {
                            name: editingCatName.trim(),
                          });
                          showToast('تم تعديل اسم القسم');
                        }
                        setEditingCatId(null);
                      }}
                      className="rounded-lg bg-[#007A3D] px-3 py-1.5 text-xs font-bold text-white dark:bg-[#1e7a52]"
                    >
                      حفظ
                    </button>
                  </div>
                ) : (
                  <>
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-100">{cat.name}</span>
                      <span className="mr-2 text-xs text-slate-400 dark:text-slate-500">
                        (ترتيب: {cat.order})
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setEditingCatName(cat.name);
                        }}
                        className="rounded-lg p-1.5 text-[#007A3D] hover:bg-slate-200 dark:text-[#d4a843] dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteCategory(cat.id);
                          showToast('تم حذف القسم');
                        }}
                        className="rounded-lg p-1.5 text-[#C8102E] hover:bg-[#C8102E]/20 dark:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* تبويب 3: نظام المراسلة الداخلي */}
      {/* ========================================== */}
      {tab === 'messages' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              صندوق رسائل الزوار ({displayedMessages.length})
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMsgFilter('active')}
                className={`rounded-xl px-4 py-1.5 text-xs font-bold ${
                  msgFilter === 'active'
                    ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                    : 'bg-slate-100 text-slate-600 dark:bg-[#131a24] dark:text-slate-300'
                }`}
              >
                الواردة ({messages.filter((m) => !m.archived).length})
              </button>
              <button
                type="button"
                onClick={() => setMsgFilter('archived')}
                className={`rounded-xl px-4 py-1.5 text-xs font-bold ${
                  msgFilter === 'archived'
                    ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                    : 'bg-slate-100 text-slate-600 dark:bg-[#131a24] dark:text-slate-300'
                }`}
              >
                المؤرشفة ({messages.filter((m) => m.archived).length})
              </button>
            </div>
          </div>

          {displayedMessages.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-400">
              لا توجد رسائل في هذا القسم حالياً.
            </div>
          ) : (
            displayedMessages.map((msg) => (
              <div
                key={msg.id}
                className={`space-y-3 rounded-2xl border p-5 ${
                  msg.read
                    ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131a24]/70'
                    : 'border-[#007A3D] bg-white dark:border-[#d4a843]/45 dark:bg-[#131a24]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {!msg.read && (
                        <span className="rounded-full bg-[#C8102E] px-2 py-0.5 text-[10px] font-bold text-white">
                          جديدة
                        </span>
                      )}
                      <h3 className="font-bold text-slate-900 dark:text-white">{msg.subject}</h3>
                    </div>
                    <p className="mt-1 text-xs text-[#007A3D] dark:text-[#d4a843]">
                      المرسل: {msg.senderName}{' '}
                      {msg.contactInfo && `(${msg.contactInfo})`} •{' '}
                      {formatDateArabic(msg.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {!msg.read && (
                      <button
                        type="button"
                        onClick={() => onUpdateMessage(msg.id, { read: true })}
                        className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#007A3D] hover:bg-slate-200 dark:bg-[#0b0f14] dark:text-[#1e7a52] dark:hover:bg-slate-800"
                      >
                        تحديد كمقروءة
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateMessage(msg.id, { archived: !msg.archived });
                        showToast(
                          msg.archived
                            ? 'تمت إعادة الرسالة للوارد'
                            : 'تمت أرشفة الرسالة'
                        );
                      }}
                      title={msg.archived ? 'إلغاء الأرشفة' : 'أرشفة'}
                      className="rounded-lg bg-slate-100 p-2 text-slate-500 hover:text-slate-900 dark:bg-[#0b0f14] dark:text-slate-300 dark:hover:text-white"
                    >
                      <Archive className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteMessage(msg.id);
                        showToast('تم حذف الرسالة');
                      }}
                      className="rounded-lg bg-[#C8102E]/20 p-2 text-[#C8102E] hover:bg-[#C8102E]/35 dark:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="rounded-xl bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700 dark:bg-[#0b0f14] dark:text-slate-300">
                  {msg.body}
                </p>

                {msg.replies && msg.replies.length > 0 && (
                  <div className="space-y-2 border-r-2 border-[#007A3D] pr-3 dark:border-[#d4a843]">
                    {msg.replies.map((r, i) => (
                      <div
                        key={i}
                        className="rounded-xl bg-[#007A3D]/10 p-3 text-xs text-slate-800 dark:bg-[#d4a843]/10 dark:text-slate-200"
                      >
                        <span className="font-bold text-[#007A3D] dark:text-[#d4a843]">
                          رد الإدارة ({r.by}):{' '}
                        </span>
                        {r.text}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={replyTexts[msg.id] || ''}
                    onChange={(e) =>
                      setReplyTexts({ ...replyTexts, [msg.id]: e.target.value })
                    }
                    placeholder="اكتب رداً لحفظه في سجل المحادثة..."
                    className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const txt = (replyTexts[msg.id] || '').trim();
                      if (!txt) return;
                      const updatedReplies = [
                        ...(msg.replies || []),
                        {
                          by: admin.username,
                          text: txt,
                          at: new Date().toISOString(),
                        },
                      ];
                      onUpdateMessage(msg.id, {
                        replies: updatedReplies,
                        read: true,
                      });
                      setReplyTexts({ ...replyTexts, [msg.id]: '' });
                      showToast('تم حفظ الرد في سجل المحادثة');
                    }}
                    className="rounded-xl bg-[#007A3D] px-4 py-2 text-xs font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
                  >
                    حفظ الرد
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ========================================== */}
      {/* تبويب 4: إعدادات المنصة والأمان */}
      {/* ========================================== */}
      {tab === 'settings' && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* إعدادات الهوية */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveSettings(siteForm);
              showToast('تم حفظ إعدادات المنصة بنجاح');
            }}
            className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]"
          >
            <h2 className="text-lg font-extrabold text-[#007A3D] dark:text-[#d4a843]">
              هوية المنصة ومحتوى الواجهة
            </h2>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                اسم المنصة
              </label>
              <input
                type="text"
                value={siteForm.siteName}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, siteName: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                الشعار النصي الفرعي (Tagline)
              </label>
              <input
                type="text"
                value={siteForm.tagline}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, tagline: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                العنوان الرئيسي في الصفحة الرئيسية
              </label>
              <input
                type="text"
                value={siteForm.heroTitle}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, heroTitle: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                نبذة عن المنصة (في التذييل)
              </label>
              <textarea
                rows={3}
                value={siteForm.aboutText}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, aboutText: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-[#007A3D] py-3 text-sm font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
            >
              حفظ إعدادات الهوية
            </button>
          </form>

          {/* الأمان والنسخ الاحتياطي */}
          <div className="space-y-6">
            {/* تغيير كلمة المرور */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newPassword.length < 4) return;
                onUpdateAdmin(admin.id, { password: newPassword });
                setNewPassword('');
                showToast('تم تحديث كلمة المرور بنجاح');
              }}
              className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]"
            >
              <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                <Key className="h-4 w-4 text-[#007A3D] dark:text-[#d4a843]" />
                تغيير كلمة مرور حسابك ({admin.username})
              </h3>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="كلمة المرور الجديدة"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-slate-100 px-5 py-2.5 text-xs font-bold text-[#007A3D] hover:bg-slate-200 dark:bg-[#0b0f14] dark:text-[#d4a843] dark:hover:bg-slate-800"
              >
                تحديث كلمة المرور
              </button>
            </form>

            {/* إضافة مشرف جديد */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newAdminUser.trim() || !newAdminPass.trim()) return;
                onAddAdmin({
                  username: newAdminUser.trim(),
                  password: newAdminPass.trim(),
                  role: newAdminRole,
                });
                setNewAdminUser('');
                setNewAdminPass('');
                showToast('تمت إضافة المشرف الجديد');
              }}
              className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]"
            >
              <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                <UserPlus className="h-4 w-4 text-[#007A3D] dark:text-[#d4a843]" />
                إدارة حسابات المشرفين ({admins.length})
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={newAdminUser}
                  onChange={(e) => setNewAdminUser(e.target.value)}
                  placeholder="اسم المستخدم"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
                />
                <input
                  type="password"
                  required
                  value={newAdminPass}
                  onChange={(e) => setNewAdminPass(e.target.value)}
                  placeholder="كلمة المرور"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
                />
                <select
                  value={newAdminRole}
                  onChange={(e) => setNewAdminRole(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
                >
                  <option value="مشرف محتوى">مشرف محتوى</option>
                  <option value="مدير عام">مدير عام</option>
                </select>
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#007A3D] px-4 py-2 text-xs font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
              >
                إضافة مشرف
              </button>
            </form>

            {/* النسخ الاحتياطي واستعادة البيانات */}
            <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                النسخ الاحتياطي وإدارة البيانات
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                يمكنك تصدير نسخة احتياطية كاملة بصيغة JSON أو استيرادها في أي وقت.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#007A3D]/40 bg-[#007A3D]/10 px-4 py-2.5 text-xs font-bold text-[#007A3D] hover:bg-[#007A3D]/20 dark:border-[#d4a843]/40 dark:bg-[#d4a843]/10 dark:text-[#d4a843] dark:hover:bg-[#d4a843]/20"
                >
                  <Download className="h-4 w-4" />
                  تصدير نسخة احتياطية
                </button>

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-[#007A3D] dark:border-slate-700 dark:bg-[#0b0f14] dark:text-slate-200 dark:hover:border-[#d4a843]">
                  <Upload className="h-4 w-4" />
                  <span>استيراد نسخة احتياطية</span>
                  <input
                    type="file"
                    accept="application/json"
                    onChange={handleImportBackup}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={onResetDefaults}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C8102E]/20 px-4 py-2.5 text-xs font-bold text-[#C8102E] hover:bg-[#C8102E]/30 dark:text-red-300"
                >
                  <RotateCcw className="h-4 w-4" />
                  استعادة البيانات الافتراضية
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}