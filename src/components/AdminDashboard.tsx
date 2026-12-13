import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  BarChart3,
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Flag,
  FolderPlus,
  Image as ImageIcon,
  Key,
  ListVideo,
  LogOut,
  Megaphone,
  MessageSquare,
  PartyPopper,
  Plus,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Star,
  Trash2,
  Upload,
  UserPlus,
  Wand2,
} from 'lucide-react';
import {
  api,
  getPlaylistThumbnail,
  getVideoThumbnail,
} from '../services/api.ts';
import type {
  AdminProfile,
  BackupPayload,
  Category,
  ContactMessage,
  PlaylistItem,
  SiteSettings,
  VideoItem,
} from '../types.ts';
import {
  compressImageToDataUrl,
  extractYouTubeId,
  extractYouTubePlaylistId,
  FIRESTORE_THUMB_MARKER,
  formatDateArabic,
  formatViews,
} from '../utils/youtube.ts';
import { SmartThumbnail } from './SmartThumbnail.tsx';
import {
  type PlaylistPlaybackState,
  SudanEmbedPlayer,
} from './SudanEmbedPlayer.tsx';

type AdminTab =
  | 'overview'
  | 'videos'
  | 'playlists'
  | 'categories'
  | 'messages'
  | 'settings'
  | 'security';

interface AdminDashboardProps {
  admin: AdminProfile;
  videos: VideoItem[];
  playlists: PlaylistItem[];
  categories: Category[];
  messages: ContactMessage[];
  settings: SiteSettings;
  admins: AdminProfile[];
  unreadCount: number;
  onVideosChange: (next: VideoItem[]) => void;
  onPlaylistsChange: (next: PlaylistItem[]) => void;
  onCategoriesChange: (next: Category[]) => void;
  onMessagesChange: (next: ContactMessage[]) => void;
  onSettingsChange: (next: SiteSettings) => void;
  onAdminsChange: (next: AdminProfile[]) => void;
  onLogout: () => void;
  onBackToSite: () => void;
  onPreviewVideo: (video: VideoItem) => void;
  onPreviewPlaylist: (playlist: PlaylistItem) => void;
  showToast: (message: string, type?: 'success' | 'error') => void;
}

export function AdminDashboard({
  admin,
  videos,
  playlists,
  categories,
  messages,
  settings,
  admins,
  unreadCount,
  onVideosChange,
  onPlaylistsChange,
  onCategoriesChange,
  onMessagesChange,
  onSettingsChange,
  onAdminsChange,
  onLogout,
  onBackToSite,
  onPreviewVideo,
  onPreviewPlaylist,
  showToast,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('overview');

  // Video form state
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [ytUrl, setYtUrl] = useState('');
  const [vidTitle, setVidTitle] = useState('');
  const [vidDesc, setVidDesc] = useState('');
  const [vidCat, setVidCat] = useState(categories[0]?.id || 'cat-edu');
  const [vidKeywords, setVidKeywords] = useState('');
  const [vidFeatured, setVidFeatured] = useState(false);
  const [vidVisible, setVidVisible] = useState(true);
  const [vidOrder, setVidOrder] = useState<number>(videos.length + 1);
  const [vidCustomThumb, setVidCustomThumb] = useState('');
  const [previewTab, setPreviewTab] = useState<'thumb' | 'player'>('thumb');
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [savingVideo, setSavingVideo] = useState(false);

  // Playlist form state
  const [editingPlaylistId, setEditingPlaylistId] = useState<string | null>(
    null
  );
  const [plUrl, setPlUrl] = useState('');
  const [plCoverVideoId, setPlCoverVideoId] = useState('');
  const [plTitle, setPlTitle] = useState('');
  const [plDesc, setPlDesc] = useState('');
  const [plCat, setPlCat] = useState(categories[0]?.id || 'cat-edu');
  const [plKeywords, setPlKeywords] = useState('');
  const [plFeatured, setPlFeatured] = useState(false);
  const [plVisible, setPlVisible] = useState(true);
  const [plOrder, setPlOrder] = useState<number>(playlists.length + 1);
  const [plCustomThumb, setPlCustomThumb] = useState('');
  const [plPreviewTab, setPlPreviewTab] = useState<'thumb' | 'player'>(
    'player'
  );
  const [fetchingPlMeta, setFetchingPlMeta] = useState(false);
  const [savingPlaylist, setSavingPlaylist] = useState(false);
  const [detectedPlaylistCount, setDetectedPlaylistCount] = useState(0);

  // Admin playlist list filters
  const [adminPlSearch, setAdminPlSearch] = useState('');
  const [adminPlCat, setAdminPlCat] = useState('all');
  const [adminPlStatus, setAdminPlStatus] = useState<
    'all' | 'visible' | 'hidden' | 'featured'
  >('all');
  const [confirmDeletePlId, setConfirmDeletePlId] = useState<string | null>(
    null
  );

  // Admin video list filters
  const [adminVideoSearch, setAdminVideoSearch] = useState('');
  const [adminVideoCat, setAdminVideoCat] = useState('all');
  const [adminVideoStatus, setAdminVideoStatus] = useState<
    'all' | 'visible' | 'hidden' | 'featured'
  >('all');
  const [confirmDeleteVideoId, setConfirmDeleteVideoId] = useState<
    string | null
  >(null);

  // Categories state
  const [newCatName, setNewCatName] = useState('');
  const [newCatOrder, setNewCatOrder] = useState<number>(categories.length + 1);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');
  const [editingCatOrder, setEditingCatOrder] = useState<number>(1);

  // Messages state
  const [replyTexts, setReplyTexts] = useState<Record<string, string>>({});
  const [msgFilter, setMsgFilter] = useState<'active' | 'unread' | 'archived'>(
    'active'
  );

  // Settings state
  const [siteForm, setSiteForm] = useState<SiteSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Security & admins state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminUser, setNewAdminUser] = useState('');
  const [newAdminRole, setNewAdminRole] = useState('مشرف محتوى');
  const [confirmReset, setConfirmReset] = useState(false);

  const thumbLoadSeqRef = useRef(0);
  const plThumbLoadSeqRef = useRef(0);

  useEffect(() => {
    setSiteForm(settings);
  }, [settings]);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === vidCat)) {
      setVidCat(categories[0].id);
    }
    if (categories.length > 0 && !categories.some((c) => c.id === plCat)) {
      setPlCat(categories[0].id);
    }
  }, [categories, vidCat, plCat]);

  const extractedId = useMemo(() => extractYouTubeId(ytUrl), [ytUrl]);
  const detectedListInVideoUrl = useMemo(
    () => extractYouTubePlaylistId(ytUrl),
    [ytUrl]
  );

  const extractedPlaylistId = useMemo(
    () => extractYouTubePlaylistId(plUrl),
    [plUrl]
  );
  const inferredCoverFromPlUrl = useMemo(() => {
    if (plUrl.includes('v=') || plUrl.includes('youtu.be/')) {
      return extractYouTubeId(plUrl) || '';
    }
    return '';
  }, [plUrl]);
  const effectivePlCoverVideoId =
    extractYouTubeId(plCoverVideoId) || inferredCoverFromPlUrl || '';

  const totalViews = useMemo(
    () =>
      videos.reduce((acc, v) => acc + (Number(v.views) || 0), 0) +
      playlists.reduce((acc, p) => acc + (Number(p.views) || 0), 0),
    [videos, playlists]
  );

  const visibleCount = useMemo(
    () => videos.filter((v) => v.visible !== false).length,
    [videos]
  );

  const visiblePlaylistsCount = useMemo(
    () => playlists.filter((p) => p.visible !== false).length,
    [playlists]
  );

  const topVideos = useMemo(
    () => [...videos].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5),
    [videos]
  );

  const filteredAdminVideos = useMemo(() => {
    const q = adminVideoSearch.trim().toLowerCase();
    return [...videos]
      .filter((v) => {
        if (adminVideoCat !== 'all' && v.categoryId !== adminVideoCat) {
          return false;
        }
        if (adminVideoStatus === 'visible' && v.visible === false) return false;
        if (adminVideoStatus === 'hidden' && v.visible !== false) return false;
        if (adminVideoStatus === 'featured' && !v.featured) return false;
        if (!q) return true;
        return (
          v.title.toLowerCase().includes(q) ||
          v.keywords.toLowerCase().includes(q) ||
          v.youtubeId.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.order || 999) - (b.order || 999));
  }, [videos, adminVideoSearch, adminVideoCat, adminVideoStatus]);

  const filteredAdminPlaylists = useMemo(() => {
    const q = adminPlSearch.trim().toLowerCase();
    return [...playlists]
      .filter((p) => {
        if (adminPlCat !== 'all' && p.categoryId !== adminPlCat) {
          return false;
        }
        if (adminPlStatus === 'visible' && p.visible === false) return false;
        if (adminPlStatus === 'hidden' && p.visible !== false) return false;
        if (adminPlStatus === 'featured' && !p.featured) return false;
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.keywords.toLowerCase().includes(q) ||
          p.playlistId.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.order || 999) - (b.order || 999));
  }, [playlists, adminPlSearch, adminPlCat, adminPlStatus]);

  const displayedMessages = useMemo(
    () =>
      messages.filter((m) => {
        if (msgFilter === 'archived') return Boolean(m.archived);
        if (msgFilter === 'unread') return !m.archived && !m.read;
        return !m.archived;
      }),
    [messages, msgFilter]
  );

  const handleAutoFetchMeta = async () => {
    if (!extractedId) {
      showToast('أدخل رابط YouTube صالحاً أولاً', 'error');
      return;
    }
    setFetchingMeta(true);
    try {
      const meta = await api.fetchYouTubeMeta(extractedId);
      if (meta.title) {
        setVidTitle(meta.title);
      }
      if (meta.authorName && !vidKeywords.trim()) {
        setVidKeywords(meta.authorName);
      }
      showToast('تم جلب عنوان الفيديو من YouTube بنجاح');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'تعذر جلب العنوان تلقائياً',
        'error'
      );
    } finally {
      setFetchingMeta(false);
    }
  };

  const handleCustomThumbUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setVidCustomThumb(compressed);
      showToast('تم ضغط الصورة المصغرة وتجهيزها للحفظ الدائم في قاعدة البيانات');
    } catch (err) {
      e.target.value = '';
      showToast(
        err instanceof Error ? err.message : 'تعذر معالجة الصورة المختارة.',
        'error'
      );
    }
  };

  const resetVideoForm = () => {
    thumbLoadSeqRef.current += 1;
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

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extractedId) {
      showToast('رابط YouTube غير صالح. يرجى التأكد من الرابط.', 'error');
      return;
    }
    if (!vidTitle.trim()) {
      showToast('يرجى إدخال عنوان الفيديو.', 'error');
      return;
    }

    setSavingVideo(true);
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

    try {
      if (editingVideoId) {
        const existingVid = videos.find((v) => v.id === editingVideoId);
        const { video } = await api.updateVideo(
          editingVideoId,
          payload,
          existingVid
        );
        onVideosChange(videos.map((v) => (v.id === editingVideoId ? video : v)));
        showToast('تم تحديث بيانات الفيديو بنجاح في قاعدة البيانات');
      } else {
        const { video } = await api.createVideo(payload);
        onVideosChange([...videos, video]);
        showToast('تم نشر الفيديو وحفظه في قاعدة البيانات بنجاح!');
      }
      resetVideoForm();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'تعذر حفظ الفيديو.',
        'error'
      );
    } finally {
      setSavingVideo(false);
    }
  };

  const startEditVideo = (v: VideoItem) => {
    const reqId = ++thumbLoadSeqRef.current;
    setTab('videos');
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
    if (v.customThumbnail === FIRESTORE_THUMB_MARKER) {
      getVideoThumbnail(v.id)
        .then((dataUrl) => {
          if (reqId === thumbLoadSeqRef.current && dataUrl) {
            setVidCustomThumb(dataUrl);
          }
        })
        .catch(() => {});
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickPatchVideo = async (
    id: string,
    patch: Partial<VideoItem>,
    msg: string
  ) => {
    try {
      const existingVid = videos.find((v) => v.id === id);
      const { video } = await api.updateVideo(id, patch, existingVid);
      onVideosChange(videos.map((v) => (v.id === id ? video : v)));
      showToast(msg);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'تعذر تحديث الفيديو.',
        'error'
      );
    }
  };

  const handleDeleteVideo = async (id: string) => {
    try {
      await api.deleteVideo(id);
      onVideosChange(videos.filter((v) => v.id !== id));
      setConfirmDeleteVideoId(null);
      showToast('تم حذف الفيديو نهائياً');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'تعذر حذف الفيديو.',
        'error'
      );
    }
  };

  const handlePlaylistPreviewState = (state: PlaylistPlaybackState) => {
    if (state.videoIds.length > 0) {
      setDetectedPlaylistCount(state.videoIds.length);
    }
    const candidateCover = state.currentVideoId || state.videoIds[0] || '';
    if (candidateCover && !plCoverVideoId.trim()) {
      setPlCoverVideoId(candidateCover);
    }
  };

  const handleAutoFetchPlaylistMeta = async () => {
    if (!effectivePlCoverVideoId) {
      showToast(
        'اضغط تشغيل في نافذة المعاينة أو أدخل معرّف أول فيديو لجلب العنوان وصورة الغلاف تلقائياً.',
        'error'
      );
      return;
    }
    setFetchingPlMeta(true);
    try {
      const meta = await api.fetchYouTubeMeta(effectivePlCoverVideoId);
      if (meta.title && !plTitle.trim()) {
        setPlTitle(meta.title);
      }
      if (meta.authorName && !plKeywords.trim()) {
        setPlKeywords(meta.authorName);
      }
      if (!plCoverVideoId.trim()) {
        setPlCoverVideoId(effectivePlCoverVideoId);
      }
      showToast('تم جلب البيانات والغلاف بنجاح');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'تعذر جلب البيانات تلقائياً',
        'error'
      );
    } finally {
      setFetchingPlMeta(false);
    }
  };

  const handlePlaylistThumbUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setPlCustomThumb(compressed);
      showToast('تم ضغط صورة غلاف القائمة وتجهيزها للحفظ الدائم في قاعدة البيانات');
    } catch (err) {
      e.target.value = '';
      showToast(
        err instanceof Error ? err.message : 'تعذر معالجة الصورة المختارة.',
        'error'
      );
    }
  };

  const resetPlaylistForm = () => {
    plThumbLoadSeqRef.current += 1;
    setEditingPlaylistId(null);
    setPlUrl('');
    setPlCoverVideoId('');
    setPlTitle('');
    setPlDesc('');
    setPlCat(categories[0]?.id || 'cat-edu');
    setPlKeywords('');
    setPlFeatured(false);
    setPlVisible(true);
    setPlOrder(playlists.length + 1);
    setPlCustomThumb('');
    setPlPreviewTab('player');
    setDetectedPlaylistCount(0);
  };

  const handleSavePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extractedPlaylistId) {
      showToast(
        'رابط قائمة التشغيل غير صالح. الصق رابط YouTube يحتوي على list=...',
        'error'
      );
      return;
    }
    if (!plTitle.trim()) {
      showToast('يرجى إدخال عنوان قائمة التشغيل.', 'error');
      return;
    }

    setSavingPlaylist(true);
    const payload: Partial<PlaylistItem> = {
      playlistId: extractedPlaylistId,
      playlistUrl: `https://www.youtube.com/playlist?list=${extractedPlaylistId}`,
      coverVideoId: effectivePlCoverVideoId,
      title: plTitle.trim(),
      description: plDesc.trim(),
      categoryId: plCat,
      keywords: plKeywords.trim(),
      featured: plFeatured,
      visible: plVisible,
      order: Number(plOrder) || 99,
      customThumbnail: plCustomThumb.trim(),
    };

    try {
      if (editingPlaylistId) {
        const existingPl = playlists.find((p) => p.id === editingPlaylistId);
        const { playlist } = await api.updatePlaylist(
          editingPlaylistId,
          payload,
          existingPl
        );
        onPlaylistsChange(
          playlists.map((p) => (p.id === editingPlaylistId ? playlist : p))
        );
        showToast('تم تحديث بيانات قائمة التشغيل بنجاح في قاعدة البيانات');
      } else {
        const { playlist } = await api.createPlaylist(payload);
        onPlaylistsChange([...playlists, playlist]);
        showToast('تم نشر قائمة التشغيل الكاملة داخل المنصة بنجاح!');
      }
      resetPlaylistForm();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'تعذر حفظ قائمة التشغيل.',
        'error'
      );
    } finally {
      setSavingPlaylist(false);
    }
  };

  const startEditPlaylist = (pl: PlaylistItem) => {
    const reqId = ++plThumbLoadSeqRef.current;
    setTab('playlists');
    setEditingPlaylistId(pl.id);
    setPlUrl(pl.playlistUrl || pl.playlistId);
    setPlCoverVideoId(pl.coverVideoId || '');
    setPlTitle(pl.title);
    setPlDesc(pl.description || '');
    setPlCat(pl.categoryId);
    setPlKeywords(pl.keywords || '');
    setPlFeatured(!!pl.featured);
    setPlVisible(pl.visible !== false);
    setPlOrder(pl.order || 1);
    setPlCustomThumb(pl.customThumbnail || '');
    setDetectedPlaylistCount(0);
    if (pl.customThumbnail === FIRESTORE_THUMB_MARKER) {
      getPlaylistThumbnail(pl.id)
        .then((dataUrl) => {
          if (reqId === plThumbLoadSeqRef.current && dataUrl) {
            setPlCustomThumb(dataUrl);
          }
        })
        .catch(() => {});
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickPatchPlaylist = async (
    id: string,
    patch: Partial<PlaylistItem>,
    msg: string
  ) => {
    try {
      const existingPl = playlists.find((p) => p.id === id);
      const { playlist } = await api.updatePlaylist(id, patch, existingPl);
      onPlaylistsChange(playlists.map((p) => (p.id === id ? playlist : p)));
      showToast(msg);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'تعذر تحديث قائمة التشغيل.',
        'error'
      );
    }
  };

  const handleDeletePlaylist = async (id: string) => {
    try {
      await api.deletePlaylist(id);
      onPlaylistsChange(playlists.filter((p) => p.id !== id));
      setConfirmDeletePlId(null);
      showToast('تم حذف قائمة التشغيل نهائياً');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'تعذر حذف قائمة التشغيل.',
        'error'
      );
    }
  };

  const handleExportBackup = async () => {
    try {
      const [videosWithThumbs, playlistsWithThumbs] = await Promise.all([
        api.prepareBackupVideos(videos),
        api.prepareBackupPlaylists(playlists),
      ]);
      const backup: BackupPayload = {
        exportedAt: new Date().toISOString(),
        settings,
        categories,
        videos: videosWithThumbs,
        playlists: playlistsWithThumbs,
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
      showToast('تم تحميل النسخة الاحتياطية الكاملة مع الصور والقوائم بنجاح');
    } catch {
      showToast('تعذر تجهيز ملف النسخة الاحتياطية حالياً.', 'error');
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as BackupPayload;
        const restored = await api.restoreBackup(parsed, {
          settings,
          categories,
          videos,
          playlists,
          messages,
        });
        onSettingsChange(restored.settings);
        onCategoriesChange(restored.categories);
        onVideosChange(restored.videos);
        onPlaylistsChange(restored.playlists);
        onMessagesChange(restored.messages);
        showToast('تم استيراد النسخة الاحتياطية وحفظها سحابياً بنجاح!');
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : 'ملف النسخة الاحتياطية غير صالح أو تعذر استيراده',
          'error'
        );
      }
    };
    reader.readAsText(file);
  };

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'نظرة عامة', icon: BarChart3 },
    { id: 'videos', label: 'الفيديوهات', icon: Film, badge: videos.length },
    {
      id: 'playlists',
      label: 'قوائم التشغيل',
      icon: ListVideo,
      badge: playlists.length,
    },
    {
      id: 'categories',
      label: 'الأقسام',
      icon: FolderPlus,
      badge: categories.length,
    },
    { id: 'messages', label: 'الرسائل', icon: MessageSquare, badge: unreadCount },
    { id: 'settings', label: 'إعدادات الموقع', icon: Sliders },
    { id: 'security', label: 'الأمان والنسخ', icon: Key },
  ];

  return (
    <div className="space-y-6">
      {/* رأس لوحة التحكم */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#007A3D]/35 dark:bg-[#131a24]">
        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/______________________________681f4770.png"
            alt={settings.siteName}
            draggable={false}
            className="h-12 w-auto shrink-0 select-none object-contain dark:drop-shadow-[0_0_8px_rgba(255,255,255,0.22)]"
          />
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
              لوحة تحكم الإدارة — {settings.siteName}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              المشرف النشط:{' '}
              <span className="font-bold text-[#007A3D] dark:text-[#d4a843]">
                {admin.username}
              </span>{' '}
              · {admin.role}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:border-[#007A3D] dark:border-slate-700 dark:bg-[#0b0f14] dark:text-slate-200 dark:hover:border-[#d4a843]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            معاينة الموقع
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#C8102E]/15 px-4 py-2 text-xs font-bold text-[#C8102E] transition-colors hover:bg-[#C8102E]/25 dark:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            تسجيل الخروج
          </button>
        </div>
      </div>

      {/* شريط التنقل داخل لوحة الإدارة */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-slate-200 pb-3 dark:border-slate-800">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-bold transition-colors ${
                active
                  ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                  : 'bg-slate-100 text-slate-600 hover:text-[#007A3D] dark:bg-[#131a24] dark:text-slate-300 dark:hover:text-[#d4a843]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={`tabular-nums rounded px-1.5 py-0.5 text-[11px] font-bold ${
                    item.id === 'messages'
                      ? 'bg-[#C8102E] text-white'
                      : active
                      ? 'bg-white/20 text-white dark:bg-[#0b0f14]/15 dark:text-[#0b0f14]'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ========================================== */}
      {/* تبويب 0: نظرة عامة والتحليلات */}
      {/* ========================================== */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131a24]">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                إجمالي الفيديوهات
              </span>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-[#007A3D] dark:text-[#d4a843]">
                {videos.length}
              </p>
              <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
                {visibleCount} منشور · {videos.length - visibleCount} مخفي
              </span>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131a24]">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                قوائم التشغيل الكاملة
              </span>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-[#007A3D] dark:text-[#d4a843]">
                {playlists.length}
              </p>
              <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
                {visiblePlaylistsCount} منشورة ·{' '}
                {playlists.length - visiblePlaylistsCount} مخفية
              </span>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131a24]">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                إجمالي المشاهدات
              </span>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-[#007A3D] dark:text-[#1e7a52]">
                {totalViews.toLocaleString('ar-EG')}
              </p>
              <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
                عبر {categories.length} أقسام نشطة
              </span>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131a24]">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                الرسائل غير المقروءة
              </span>
              <p className="mt-2 text-3xl font-extrabold tabular-nums text-[#C8102E]">
                {unreadCount}
              </p>
              <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
                من أصل {messages.length} رسالة واردة
              </span>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* أعلى الفيديوهات مشاهدة */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  أكثر الفيديوهات تفاعلاً ومشاهدة
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('videos')}
                  className="text-xs font-bold text-[#007A3D] hover:underline dark:text-[#d4a843]"
                >
                  إدارة الفيديوهات
                </button>
              </div>
              <div className="space-y-3">
                {topVideos.map((v, index) => {
                  const maxViews = topVideos[0]?.views || 1;
                  const pct = Math.max(
                    8,
                    Math.round(((v.views || 0) / maxViews) * 100)
                  );
                  return (
                    <div key={v.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="line-clamp-1 font-bold text-slate-800 dark:text-slate-200">
                          {index + 1}. {v.title}
                        </span>
                        <span className="shrink-0 font-bold tabular-nums text-[#007A3D] dark:text-[#d4a843]">
                          {(v.views || 0).toLocaleString('ar-EG')}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#0b0f14]">
                        <div
                          className="h-full rounded-full bg-[#007A3D] dark:bg-[#d4a843]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* توزيع المحتوى حسب الأقسام + إجراءات سريعة */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                توزيع المحتوى حسب الأقسام
              </h2>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {categories.map((cat) => {
                  const count = videos.filter((v) => v.categoryId === cat.id).length;
                  const plCount = playlists.filter(
                    (p) => p.categoryId === cat.id
                  ).length;
                  const views = videos
                    .filter((v) => v.categoryId === cat.id)
                    .reduce((sum, v) => sum + (Number(v.views) || 0), 0);
                  return (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between py-2.5 text-sm"
                    >
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {cat.name}
                      </span>
                      <div className="flex items-center gap-3 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        <span>{count} فيديو</span>
                        {plCount > 0 && <span>· {plCount} قائمة</span>}
                        <span className="font-bold text-[#007A3D] dark:text-[#d4a843]">
                          {views.toLocaleString('ar-EG')} مشاهدة
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTab('videos')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#007A3D] px-4 py-2 text-xs font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  نشر فيديو جديد
                </button>
                <button
                  type="button"
                  onClick={() => setTab('playlists')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#007A3D]/40 bg-[#007A3D]/10 px-4 py-2 text-xs font-extrabold text-[#007A3D] dark:border-[#d4a843]/40 dark:bg-[#d4a843]/10 dark:text-[#d4a843]"
                >
                  <ListVideo className="h-3.5 w-3.5" />
                  إدراج قائمة تشغيل
                </button>
                <button
                  type="button"
                  onClick={() => setTab('messages')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-[#0b0f14] dark:text-slate-200"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  مراجعة الرسائل ({unreadCount})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* تبويب 1: إدارة الفيديوهات */}
      {/* ========================================== */}
      {tab === 'videos' && (
        <div className="space-y-8">
          <form
            onSubmit={handleSaveVideo}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]"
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
                  className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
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
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={ytUrl}
                      onChange={(e) => setYtUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=... أو https://youtu.be/..."
                      className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                    />
                    <button
                      type="button"
                      disabled={!extractedId || fetchingMeta}
                      onClick={handleAutoFetchMeta}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#007A3D]/35 bg-[#007A3D]/10 px-3.5 py-2 text-xs font-bold text-[#007A3D] transition-colors hover:bg-[#007A3D]/20 disabled:opacity-50 dark:border-[#d4a843]/35 dark:bg-[#d4a843]/10 dark:text-[#d4a843]"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      {fetchingMeta ? 'جاري الجلب...' : 'جلب العنوان'}
                    </button>
                  </div>
                  {extractedId && (
                    <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#007A3D] dark:text-[#1e7a52]">
                      <CheckCircle2 className="h-3 w-3" />
                      تم استخراج معرف الفيديو تلقائياً: {extractedId}
                    </span>
                  )}
                  {detectedListInVideoUrl && (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#007A3D]/30 bg-[#007A3D]/10 px-3 py-2 text-[11px] text-[#007A3D] dark:border-[#d4a843]/30 dark:bg-[#d4a843]/10 dark:text-[#d4a843]">
                      <span className="font-bold">
                        هذا الرابط يتضمن قائمة تشغيل كاملة ({detectedListInVideoUrl})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPlUrl(ytUrl);
                          if (extractedId && !plCoverVideoId) {
                            setPlCoverVideoId(extractedId);
                          }
                          setTab('playlists');
                        }}
                        className="rounded-lg bg-[#007A3D] px-2.5 py-1 text-[11px] font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
                      >
                        إدراجها في تبويب قوائم التشغيل
                      </button>
                    </div>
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
                      onChange={(e) => setVidOrder(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm tabular-nums text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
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
                          accept="image/png,image/jpeg,image/webp,image/gif"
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
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0b0f14]">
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
                          اختبر تشغيل الفيديو هنا للتأكد من أن مالك الفيديو يسمح
                          بالتضمين العام.
                        </p>
                      </div>
                    ) : (
                      <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-300 bg-slate-100 dark:border-slate-800 dark:bg-[#131a24]">
                        <SmartThumbnail
                          video={{
                            id: editingVideoId || undefined,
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
                  disabled={savingVideo}
                  className="mt-4 w-full rounded-xl bg-[#007A3D] py-3 text-sm font-extrabold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60 dark:bg-[#d4a843] dark:text-[#0b0f14]"
                >
                  {savingVideo
                    ? 'جاري الحفظ...'
                    : editingVideoId
                    ? 'حفظ التعديلات'
                    : 'نشر الفيديو الآن'}
                </button>
              </div>
            </div>
          </form>

          {/* شريط البحث والفلترة في قائمة الفيديوهات */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                قائمة الفيديوهات ({filteredAdminVideos.length})
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={adminVideoSearch}
                    onChange={(e) => setAdminVideoSearch(e.target.value)}
                    placeholder="بحث بالعنوان أو المعرف..."
                    className="rounded-lg border border-slate-300 bg-white py-2 pr-8 pl-3 text-xs text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#131a24] dark:text-white dark:focus:border-[#d4a843]"
                  />
                </div>
                <select
                  value={adminVideoCat}
                  onChange={(e) => setAdminVideoCat(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-200"
                >
                  <option value="all">كل الأقسام</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={adminVideoStatus}
                  onChange={(e) =>
                    setAdminVideoStatus(
                      e.target.value as 'all' | 'visible' | 'hidden' | 'featured'
                    )
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-200"
                >
                  <option value="all">كل الحالات</option>
                  <option value="visible">المنشورة فقط</option>
                  <option value="hidden">المخفية فقط</option>
                  <option value="featured">المميزة فقط</option>
                </select>
              </div>
            </div>

            {filteredAdminVideos.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-400">
                لا توجد فيديوهات مطابقة لخيارات التصفية الحالية.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAdminVideos.map((v) => (
                  <div
                    key={v.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131a24] sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-4">
                      <div className="aspect-video w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-[#0b0f14]">
                        <SmartThumbnail video={v} />
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                          <span className="text-[#007A3D] dark:text-[#d4a843]">
                            {categories.find((c) => c.id === v.categoryId)?.name ||
                              'عام'}
                          </span>
                          {v.featured && (
                            <>
                              <span className="text-slate-400">·</span>
                              <span className="text-[#C8102E] dark:text-red-300">
                                مميز
                              </span>
                            </>
                          )}
                          {v.visible === false && (
                            <>
                              <span className="text-slate-400">·</span>
                              <span className="text-slate-500 dark:text-slate-400">
                                مخفي عن الزوار
                              </span>
                            </>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {v.title}
                        </h4>
                        <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {formatViews(v.views)} · الترتيب: {v.order || 99} ·
                          المعرف: {v.youtubeId}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onPreviewVideo(v)}
                        title="فتح في صفحة المشاهدة"
                        className="rounded-lg bg-slate-100 p-2 text-slate-600 hover:text-[#007A3D] dark:bg-[#0b0f14] dark:text-slate-300 dark:hover:text-[#d4a843]"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleQuickPatchVideo(
                            v.id,
                            { featured: !v.featured },
                            v.featured
                              ? 'تم إلغاء تمييز الفيديو'
                              : 'تم تمييز الفيديو في الرئيسية'
                          )
                        }
                        title="تمييز في الصفحة الرئيسية"
                        className={`rounded-lg p-2 text-xs ${
                          v.featured
                            ? 'bg-[#007A3D]/15 text-[#007A3D] dark:bg-[#d4a843]/20 dark:text-[#d4a843]'
                            : 'bg-slate-100 text-slate-400 hover:text-slate-900 dark:bg-[#0b0f14] dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <Star className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleQuickPatchVideo(
                            v.id,
                            { visible: v.visible === false },
                            v.visible === false
                              ? 'تم إظهار الفيديو للزوار'
                              : 'تم إخفاء الفيديو عن الزوار'
                          )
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

                      {confirmDeleteVideoId === v.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteVideo(v.id)}
                            className="rounded-lg bg-[#C8102E] px-2.5 py-1.5 text-[11px] font-bold text-white"
                          >
                            تأكيد الحذف
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteVideoId(null)}
                            className="rounded-lg bg-slate-200 px-2 py-1.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteVideoId(v.id)}
                          title="حذف"
                          className="rounded-lg bg-[#C8102E]/15 p-2 text-[#C8102E] hover:bg-[#C8102E]/25 dark:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* تبويب 1.5: إدارة قوائم التشغيل الكاملة */}
      {/* ========================================== */}
      {tab === 'playlists' && (
        <div className="space-y-8">
          <form
            onSubmit={handleSavePlaylist}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#007A3D] dark:text-[#d4a843]">
                <ListVideo className="h-5 w-5" />
                {editingPlaylistId
                  ? 'تعديل بيانات قائمة التشغيل'
                  : 'إدراج قائمة تشغيل YouTube كاملة داخل المنصة'}
              </h2>
              {editingPlaylistId && (
                <button
                  type="button"
                  onClick={resetPlaylistForm}
                  className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  إلغاء التعديل
                </button>
              )}
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    رابط قائمة التشغيل (YouTube Playlist URL) أو المعرّف *
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={plUrl}
                      onChange={(e) => setPlUrl(e.target.value)}
                      placeholder="https://www.youtube.com/playlist?list=PL... أو watch?v=...&list=PL..."
                      className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                    />
                    <button
                      type="button"
                      disabled={!effectivePlCoverVideoId || fetchingPlMeta}
                      onClick={handleAutoFetchPlaylistMeta}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#007A3D]/35 bg-[#007A3D]/10 px-3.5 py-2 text-xs font-bold text-[#007A3D] transition-colors hover:bg-[#007A3D]/20 disabled:opacity-50 dark:border-[#d4a843]/35 dark:bg-[#d4a843]/10 dark:text-[#d4a843]"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      {fetchingPlMeta ? 'جاري الجلب...' : 'جلب الغلاف'}
                    </button>
                  </div>
                  {extractedPlaylistId && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#007A3D] dark:text-[#1e7a52]">
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        تم استخراج معرف القائمة: {extractedPlaylistId}
                      </span>
                      {detectedPlaylistCount > 0 && (
                        <span className="rounded bg-[#007A3D]/15 px-2 py-0.5 text-[#007A3D] dark:bg-[#d4a843]/15 dark:text-[#d4a843]">
                          {detectedPlaylistCount} حلقة/فيديو داخل القائمة
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    عنوان قائمة التشغيل *
                  </label>
                  <input
                    type="text"
                    required
                    value={plTitle}
                    onChange={(e) => setPlTitle(e.target.value)}
                    placeholder="مثال: سلسلة تاريخ السودان الكاملة"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      القسم المناسب
                    </label>
                    <select
                      value={plCat}
                      onChange={(e) => setPlCat(e.target.value)}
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
                      ترتيب الظهور (الأصغر أولاً)
                    </label>
                    <input
                      type="number"
                      value={plOrder}
                      onChange={(e) => setPlOrder(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm tabular-nums text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    وصف قائمة التشغيل
                  </label>
                  <textarea
                    rows={3}
                    value={plDesc}
                    onChange={(e) => setPlDesc(e.target.value)}
                    placeholder="اكتب نبذة تعريفية عن السلسلة أو قائمة التشغيل..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      معرّف أو رابط أول فيديو للغلاف (اختياري)
                    </label>
                    <input
                      type="text"
                      value={plCoverVideoId}
                      onChange={(e) => setPlCoverVideoId(e.target.value)}
                      placeholder="يُستخرج تلقائياً عند تشغيل المعاينة"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      صورة غلاف مخصصة (رابط أو رفع ملف)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={plCustomThumb}
                        onChange={(e) => setPlCustomThumb(e.target.value)}
                        placeholder="تلقائي من أول فيديو أو رفع صورة"
                        className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                      />
                      <label className="flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-[#007A3D] hover:border-[#007A3D] dark:border-slate-700 dark:bg-[#0b0f14] dark:text-[#d4a843] dark:hover:border-[#d4a843]">
                        <Upload className="h-3.5 w-3.5" />
                        <span>رفع</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={handlePlaylistThumbUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    الكلمات المفتاحية (افصل بينها بفاصلة)
                  </label>
                  <input
                    type="text"
                    value={plKeywords}
                    onChange={(e) => setPlKeywords(e.target.value)}
                    placeholder="سودان تيوب, سلسلة وثائقية, حلقات كاملة"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-1">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={plFeatured}
                      onChange={(e) => setPlFeatured(e.target.checked)}
                      className="h-4 w-4 accent-[#007A3D] dark:accent-[#d4a843]"
                    />
                    تمييز قائمة التشغيل
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={plVisible}
                      onChange={(e) => setPlVisible(e.target.checked)}
                      className="h-4 w-4 accent-[#007A3D] dark:accent-[#d4a843]"
                    />
                    إظهار القائمة للزوار (منشورة)
                  </label>
                </div>
              </div>

              {/* معاينة الغلاف ومشغل القائمة المحمي */}
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0b0f14]">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                      <ListVideo className="h-4 w-4 text-[#007A3D] dark:text-[#d4a843]" />
                      معاينة القائمة الكاملة
                    </span>
                    {extractedPlaylistId && (
                      <div className="flex rounded-lg border border-slate-300 bg-white p-0.5 text-[11px] dark:border-slate-800 dark:bg-[#131a24]">
                        <button
                          type="button"
                          onClick={() => setPlPreviewTab('player')}
                          className={`rounded-md px-2.5 py-1 font-bold transition-colors ${
                            plPreviewTab === 'player'
                              ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          مشغل القائمة
                        </button>
                        <button
                          type="button"
                          onClick={() => setPlPreviewTab('thumb')}
                          className={`rounded-md px-2.5 py-1 font-bold transition-colors ${
                            plPreviewTab === 'thumb'
                              ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          صورة الغلاف
                        </button>
                      </div>
                    )}
                  </div>

                  {extractedPlaylistId ? (
                    plPreviewTab === 'player' ? (
                      <div className="space-y-2">
                        <SudanEmbedPlayer
                          playlistId={extractedPlaylistId}
                          title={plTitle || 'معاينة قائمة التشغيل'}
                          showPlaylistControls={false}
                          onPlaylistStateChange={handlePlaylistPreviewState}
                        />
                        <p className="text-[11px] leading-relaxed text-[#007A3D] dark:text-[#d4a843]">
                          يشاهد الزائر جميع حلقات القائمة داخل المنصة مع تفعيل
                          طبقات منع المغادرة وحجب روابط YouTube الخارجية.
                        </p>
                      </div>
                    ) : (
                      <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-300 bg-slate-100 dark:border-slate-800 dark:bg-[#131a24]">
                        <SmartThumbnail
                          thumbCollection="playlistThumbnails"
                          video={{
                            id: editingPlaylistId || undefined,
                            coverVideoId: effectivePlCoverVideoId,
                            customThumbnail: plCustomThumb,
                            title: plTitle,
                          }}
                        />
                      </div>
                    )
                  ) : (
                    <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-slate-300 bg-slate-100 p-4 text-center text-xs text-slate-400 dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-500">
                      ألصق رابط قائمة تشغيل YouTube لمعاينة تشغيلها الكامل وتوليد
                      الغلاف
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={savingPlaylist}
                  className="mt-4 w-full rounded-xl bg-[#007A3D] py-3 text-sm font-extrabold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60 dark:bg-[#d4a843] dark:text-[#0b0f14]"
                >
                  {savingPlaylist
                    ? 'جاري الحفظ...'
                    : editingPlaylistId
                    ? 'حفظ تعديلات القائمة'
                    : 'نشر قائمة التشغيل الآن'}
                </button>
              </div>
            </div>
          </form>

          {/* شريط البحث والفلترة لقوائم التشغيل */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                قوائم التشغيل المسجلة ({filteredAdminPlaylists.length})
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={adminPlSearch}
                    onChange={(e) => setAdminPlSearch(e.target.value)}
                    placeholder="بحث بعنوان القائمة..."
                    className="rounded-lg border border-slate-300 bg-white py-2 pr-8 pl-3 text-xs text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#131a24] dark:text-white dark:focus:border-[#d4a843]"
                  />
                </div>
                <select
                  value={adminPlCat}
                  onChange={(e) => setAdminPlCat(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-200"
                >
                  <option value="all">كل الأقسام</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={adminPlStatus}
                  onChange={(e) =>
                    setAdminPlStatus(
                      e.target.value as 'all' | 'visible' | 'hidden' | 'featured'
                    )
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-200"
                >
                  <option value="all">كل الحالات</option>
                  <option value="visible">المنشورة فقط</option>
                  <option value="hidden">المخفية فقط</option>
                  <option value="featured">المميزة فقط</option>
                </select>
              </div>
            </div>

            {filteredAdminPlaylists.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-400">
                لا توجد قوائم تشغيل مضافة بعد أو مطابقة للبحث.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAdminPlaylists.map((pl) => (
                  <div
                    key={pl.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131a24] sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-4">
                      <div className="aspect-video w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-[#0b0f14]">
                        <SmartThumbnail
                          thumbCollection="playlistThumbnails"
                          video={{
                            id: pl.id,
                            coverVideoId: pl.coverVideoId,
                            customThumbnail: pl.customThumbnail,
                            title: pl.title,
                          }}
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                          <span className="text-[#007A3D] dark:text-[#d4a843]">
                            {categories.find((c) => c.id === pl.categoryId)?.name ||
                              'عام'}
                          </span>
                          {pl.featured && (
                            <>
                              <span className="text-slate-400">·</span>
                              <span className="text-[#C8102E] dark:text-red-300">
                                مميزة
                              </span>
                            </>
                          )}
                          {pl.visible === false && (
                            <>
                              <span className="text-slate-400">·</span>
                              <span className="text-slate-500 dark:text-slate-400">
                                مخفية عن الزوار
                              </span>
                            </>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {pl.title}
                        </h4>
                        <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {formatViews(pl.views)} · الترتيب: {pl.order || 99} ·
                          المعرف: {pl.playlistId}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onPreviewPlaylist(pl)}
                        title="فتح قائمة التشغيل في المنصة"
                        className="rounded-lg bg-slate-100 p-2 text-slate-600 hover:text-[#007A3D] dark:bg-[#0b0f14] dark:text-slate-300 dark:hover:text-[#d4a843]"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleQuickPatchPlaylist(
                            pl.id,
                            { featured: !pl.featured },
                            pl.featured
                              ? 'تم إلغاء تمييز القائمة'
                              : 'تم تمييز قائمة التشغيل'
                          )
                        }
                        title="تمييز قائمة التشغيل"
                        className={`rounded-lg p-2 text-xs ${
                          pl.featured
                            ? 'bg-[#007A3D]/15 text-[#007A3D] dark:bg-[#d4a843]/20 dark:text-[#d4a843]'
                            : 'bg-slate-100 text-slate-400 hover:text-slate-900 dark:bg-[#0b0f14] dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <Star className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleQuickPatchPlaylist(
                            pl.id,
                            { visible: pl.visible === false },
                            pl.visible === false
                              ? 'تم إظهار قائمة التشغيل للزوار'
                              : 'تم إخفاء قائمة التشغيل عن الزوار'
                          )
                        }
                        title={
                          pl.visible === false
                            ? 'إظهار القائمة'
                            : 'إخفاء القائمة'
                        }
                        className="rounded-lg bg-slate-100 p-2 text-slate-500 hover:text-slate-900 dark:bg-[#0b0f14] dark:text-slate-300 dark:hover:text-white"
                      >
                        {pl.visible === false ? (
                          <EyeOff className="h-4 w-4 text-[#C8102E]" />
                        ) : (
                          <Eye className="h-4 w-4 text-[#007A3D] dark:text-[#1e7a52]" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => startEditPlaylist(pl)}
                        title="تعديل"
                        className="rounded-lg bg-slate-100 p-2 text-[#007A3D] hover:bg-slate-200 dark:bg-[#0b0f14] dark:text-[#d4a843] dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>

                      {confirmDeletePlId === pl.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeletePlaylist(pl.id)}
                            className="rounded-lg bg-[#C8102E] px-2.5 py-1.5 text-[11px] font-bold text-white"
                          >
                            تأكيد الحذف
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePlId(null)}
                            className="rounded-lg bg-slate-200 px-2 py-1.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePlId(pl.id)}
                          title="حذف"
                          className="rounded-lg bg-[#C8102E]/15 p-2 text-[#C8102E] hover:bg-[#C8102E]/25 dark:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* تبويب 2: إدارة الأقسام */}
      {/* ========================================== */}
      {tab === 'categories' && (
        <div className="grid gap-6 md:grid-cols-2">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newCatName.trim()) return;
              try {
                const { category } = await api.createCategory({
                  name: newCatName.trim(),
                  order: Number(newCatOrder) || 99,
                });
                onCategoriesChange([...categories, category]);
                setNewCatName('');
                setNewCatOrder(categories.length + 2);
                showToast('تمت إضافة القسم الجديد بنجاح');
              } catch (err) {
                showToast(
                  err instanceof Error ? err.message : 'تعذر إضافة القسم.',
                  'error'
                );
              }
            }}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]"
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
                onChange={(e) => setNewCatOrder(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm tabular-nums text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-[#007A3D] py-3 text-sm font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
            >
              إضافة القسم
            </button>
          </form>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              الأقسام الحالية ({categories.length})
            </h2>
            {categories.map((cat) => {
              const count = videos.filter((v) => v.categoryId === cat.id).length;
              return (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-[#0b0f14]"
                >
                  {editingCatId === cat.id ? (
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={editingCatName}
                        onChange={(e) => setEditingCatName(e.target.value)}
                        className="min-w-0 flex-1 rounded-lg border border-[#007A3D] bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-[#d4a843] dark:bg-[#131a24] dark:text-white"
                      />
                      <input
                        type="number"
                        value={editingCatOrder}
                        onChange={(e) => setEditingCatOrder(Number(e.target.value))}
                        className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-[#131a24] dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (!editingCatName.trim()) return;
                          try {
                            const { category } = await api.updateCategory(cat.id, {
                              name: editingCatName.trim(),
                              order: editingCatOrder,
                            });
                            onCategoriesChange(
                              categories.map((c) =>
                                c.id === cat.id ? category : c
                              )
                            );
                            showToast('تم تعديل القسم بنجاح');
                          } catch (err) {
                            showToast(
                              err instanceof Error
                                ? err.message
                                : 'تعذر تعديل القسم.',
                              'error'
                            );
                          }
                          setEditingCatId(null);
                        }}
                        className="rounded-lg bg-[#007A3D] px-3 py-1.5 text-xs font-bold text-white dark:bg-[#1e7a52]"
                      >
                        حفظ
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCatId(null)}
                        className="rounded-lg px-2 py-1.5 text-xs text-slate-500"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <>
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-100">
                          {cat.name}
                        </span>
                        <span className="mr-2 text-xs tabular-nums text-slate-400 dark:text-slate-500">
                          (ترتيب: {cat.order} · {count} فيديو)
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(cat.id);
                            setEditingCatName(cat.name);
                            setEditingCatOrder(cat.order);
                          }}
                          className="rounded-lg p-1.5 text-[#007A3D] hover:bg-slate-200 dark:text-[#d4a843] dark:hover:bg-slate-800"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await api.deleteCategory(
                                cat.id,
                                categories,
                                videos,
                                playlists
                              );
                              onCategoriesChange(
                                categories.filter((c) => c.id !== cat.id)
                              );
                              onVideosChange(res.videos);
                              onPlaylistsChange(res.playlists);
                              showToast('تم حذف القسم');
                            } catch (err) {
                              showToast(
                                err instanceof Error
                                  ? err.message
                                  : 'تعذر حذف القسم.',
                                'error'
                              );
                            }
                          }}
                          className="rounded-lg p-1.5 text-[#C8102E] hover:bg-[#C8102E]/20 dark:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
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
                className={`rounded-lg px-4 py-1.5 text-xs font-bold tabular-nums ${
                  msgFilter === 'active'
                    ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                    : 'bg-slate-100 text-slate-600 dark:bg-[#131a24] dark:text-slate-300'
                }`}
              >
                الواردة ({messages.filter((m) => !m.archived).length})
              </button>
              <button
                type="button"
                onClick={() => setMsgFilter('unread')}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold tabular-nums ${
                  msgFilter === 'unread'
                    ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                    : 'bg-slate-100 text-slate-600 dark:bg-[#131a24] dark:text-slate-300'
                }`}
              >
                غير مقروءة ({unreadCount})
              </button>
              <button
                type="button"
                onClick={() => setMsgFilter('archived')}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold tabular-nums ${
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
            <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#131a24] dark:text-slate-400">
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
                        <span className="rounded bg-[#C8102E] px-2 py-0.5 text-[10px] font-bold text-white">
                          جديدة
                        </span>
                      )}
                      <h3 className="font-bold text-slate-900 dark:text-white">
                        {msg.subject}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-[#007A3D] dark:text-[#d4a843]">
                      المرسل: {msg.senderName}
                      {msg.contactInfo ? ` (${msg.contactInfo})` : ''} ·{' '}
                      {formatDateArabic(msg.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const { message } = await api.updateMessage(
                            msg.id,
                            { read: !msg.read },
                            msg
                          );
                          onMessagesChange(
                            messages.map((m) => (m.id === msg.id ? message : m))
                          );
                        } catch {
                          showToast('تعذر تحديث حالة الرسالة', 'error');
                        }
                      }}
                      className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#007A3D] hover:bg-slate-200 dark:bg-[#0b0f14] dark:text-[#1e7a52] dark:hover:bg-slate-800"
                    >
                      {msg.read ? 'تحديد كغير مقروءة' : 'تحديد كمقروءة'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const { message } = await api.updateMessage(
                            msg.id,
                            { archived: !msg.archived },
                            msg
                          );
                          onMessagesChange(
                            messages.map((m) => (m.id === msg.id ? message : m))
                          );
                          showToast(
                            msg.archived
                              ? 'تمت إعادة الرسالة للوارد'
                              : 'تمت أرشفة الرسالة'
                          );
                        } catch {
                          showToast('تعذر تحديث الأرشفة', 'error');
                        }
                      }}
                      title={msg.archived ? 'إلغاء الأرشفة' : 'أرشفة'}
                      className="rounded-lg bg-slate-100 p-2 text-slate-500 hover:text-slate-900 dark:bg-[#0b0f14] dark:text-slate-300 dark:hover:text-white"
                    >
                      <Archive className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await api.deleteMessage(msg.id);
                          onMessagesChange(
                            messages.filter((m) => m.id !== msg.id)
                          );
                          showToast('تم حذف الرسالة');
                        } catch {
                          showToast('تعذر حذف الرسالة', 'error');
                        }
                      }}
                      className="rounded-lg bg-[#C8102E]/15 p-2 text-[#C8102E] hover:bg-[#C8102E]/25 dark:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="rounded-xl bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700 dark:bg-[#0b0f14] dark:text-slate-300">
                  {msg.body}
                </p>

                {msg.replies && msg.replies.length > 0 && (
                  <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {msg.replies.map((r, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-[#007A3D]/25 bg-[#007A3D]/10 p-3 text-xs text-slate-800 dark:border-[#d4a843]/25 dark:bg-[#d4a843]/10 dark:text-slate-200"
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
                    onClick={async () => {
                      const txt = (replyTexts[msg.id] || '').trim();
                      if (!txt) return;
                      try {
                        const { message } = await api.replyMessage(
                          msg.id,
                          txt,
                          admin.username,
                          msg
                        );
                        onMessagesChange(
                          messages.map((m) => (m.id === msg.id ? message : m))
                        );
                        setReplyTexts({ ...replyTexts, [msg.id]: '' });
                        showToast('تم حفظ الرد في سجل المحادثة');
                      } catch (err) {
                        showToast(
                          err instanceof Error
                            ? err.message
                            : 'تعذر حفظ الرد.',
                          'error'
                        );
                      }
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
      {/* تبويب 4: إعدادات الهوية والواجهة والصفحات القانونية */}
      {/* ========================================== */}
      {tab === 'settings' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingSettings(true);
            try {
              const { settings: saved } = await api.saveSettings(siteForm);
              onSettingsChange(saved);
              showToast('تم حفظ إعدادات المنصة بنجاح');
            } catch (err) {
              showToast(
                err instanceof Error ? err.message : 'تعذر حفظ الإعدادات.',
                'error'
              );
            } finally {
              setSavingSettings(false);
            }
          }}
          className="space-y-6"
        >
          {/* شريط الإعلانات المتحرك + الاحتفاليات + علم السودان */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* 1. إعلانات الإدارة المتحركة */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]">
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-[#C8102E]">
                  <Megaphone className="h-5 w-5" />
                  شريط إعلانات الإدارة المتحرك
                </h2>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={Boolean(siteForm.tickerEnabled)}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        tickerEnabled: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#007A3D]"
                  />
                  <span>{siteForm.tickerEnabled ? 'مفعّل' : 'مخفي'}</span>
                </label>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  نص الإعلان المتحرك أسفل الشريط العلوي
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={siteForm.tickerText || ''}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, tickerText: e.target.value })
                  }
                  placeholder="اكتب هنا آخر أخبار المنصة أو إعلانات الإدارة التي تظهر في الشريط المتحرك..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-[#007A3D] focus:outline-none dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white dark:focus:border-[#d4a843]"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-700 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={siteForm.flagCornerEnabled !== false}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      flagCornerEnabled: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-[#007A3D]"
                />
                <Flag className="h-4 w-4 text-[#007A3D] dark:text-[#d4a843]" />
                <span>إظهار علم وشعار السودان في زاوية الموقع</span>
              </label>
            </div>

            {/* 2. الاحتفاليات والمناسبات أعلى الموقع */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]">
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-[#007A3D] dark:text-[#d4a843]">
                  <PartyPopper className="h-5 w-5" />
                  احتفاليات المنصة أعلى الموقع
                </h2>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={Boolean(siteForm.celebrationEnabled)}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        celebrationEnabled: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-[#007A3D]"
                  />
                  <span>
                    {siteForm.celebrationEnabled ? 'ظاهرة أعلى الموقع' : 'مخفية'}
                  </span>
                </label>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  نوع المناسبة والاحتفالية
                </label>
                <select
                  value={siteForm.celebrationOccasion || 'national'}
                  onChange={(e) => {
                    const occasion = e.target
                      .value as SiteSettings['celebrationOccasion'];
                    const presets: Record<
                      SiteSettings['celebrationOccasion'],
                      { title: string; subtitle: string }
                    > = {
                      national: {
                        title: 'كل عام والسودان وأهله بخير وأمان',
                        subtitle:
                          'تغطيات وبرامج خاصة بالمناسبات الوطنية على منصة سودان تيوب.',
                      },
                      independence: {
                        title: 'تهنئة بذكرى استقلال السودان المجيد',
                        subtitle:
                          'وثائقيات وبرامج وطنية تحتفي بتاريخ السودان ونهضته.',
                      },
                      eid_fitr: {
                        title: 'عيد فطر مبارك — كل عام وأنتم بخير',
                        subtitle:
                          'تقبل الله منا ومنكم صالح الأعمال، وأعاده الله على السودان بالخير والبركات.',
                      },
                      eid_adha: {
                        title: 'عيد أضحى مبارك — أضحى سعيد للجميع',
                        subtitle:
                          'أجمل التهاني من أسرة منصة سودان تيوب بمناسبة عيد الأضحى المبارك.',
                      },
                      ramadan: {
                        title: 'رمضان كريم — مبارك عليكم الشهر الفضيل',
                        subtitle:
                          'تشكيلة مختارة من البرامج الدينية والثقافية الرمضانية داخل المنصة.',
                      },
                      custom: {
                        title: siteForm.celebrationTitle || 'احتفالية خاصة',
                        subtitle: siteForm.celebrationSubtitle || '',
                      },
                    };
                    const preset = presets[occasion];
                    setSiteForm({
                      ...siteForm,
                      celebrationOccasion: occasion,
                      celebrationTitle:
                        occasion === 'custom'
                          ? siteForm.celebrationTitle
                          : preset.title,
                      celebrationSubtitle:
                        occasion === 'custom'
                          ? siteForm.celebrationSubtitle
                          : preset.subtitle,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
                >
                  <option value="national">مناسبة وطنية سودانية</option>
                  <option value="independence">عيد الاستقلال</option>
                  <option value="eid_fitr">عيد الفطر المبارك</option>
                  <option value="eid_adha">عيد الأضحى المبارك</option>
                  <option value="ramadan">شهر رمضان المبارك</option>
                  <option value="custom">مناسبة مخصصة</option>
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    عنوان الاحتفالية
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={siteForm.celebrationTitle || ''}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        celebrationTitle: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    النص الفرعي للاحتفالية
                  </label>
                  <input
                    type="text"
                    maxLength={400}
                    value={siteForm.celebrationSubtitle || ''}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        celebrationSubtitle: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. إعدادات سلايدر الواجهة الرئيسية (تلقائي أو تعيين يدوي من الإدارة) */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-[#007A3D] dark:text-[#d4a843]">
                  <Star className="h-5 w-5" />
                  سلايدر الفيديوهات والمواضيع البارزة في الواجهة الرئيسية
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  اختر بين عرض المواضيع البارزة تلقائياً أو تحديد وترتيب شرائح
                  السلايدر يدوياً من الفيديوهات وقوائم التشغيل (حتى 10 شرائح).
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSiteForm({ ...siteForm, heroSliderMode: 'auto' })
                  }
                  className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition-colors ${
                    siteForm.heroSliderMode !== 'manual'
                      ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                      : 'border border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-[#0b0f14] dark:text-slate-300'
                  }`}
                >
                  تلقائي
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSiteForm({ ...siteForm, heroSliderMode: 'manual' })
                  }
                  className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition-colors ${
                    siteForm.heroSliderMode === 'manual'
                      ? 'bg-[#007A3D] text-white dark:bg-[#d4a843] dark:text-[#0b0f14]'
                      : 'border border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-[#0b0f14] dark:text-slate-300'
                  }`}
                >
                  تعيين يدوي من الإدارة
                </button>
              </div>
            </div>

            {siteForm.heroSliderMode === 'manual' && (
              <div className="grid gap-5 lg:grid-cols-2">
                {/* العناصر المختارة في السلايدر مع إعادة الترتيب */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                    الشرائح المختارة حالياً (
                    {(siteForm.heroSliderIds || []).length} / 10)
                  </h3>
                  {(siteForm.heroSliderIds || []).length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      لم تختر أي شريحة يدوياً بعد — اختر من القائمة المجاورة. في
                      حال تركها فارغة سيعرض السلايدر تلقائياً الفيديوهات المميزة.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {(siteForm.heroSliderIds || []).map((itemId, idx) => {
                        const vid = videos.find((v) => v.id === itemId);
                        const pl = playlists.find((p) => p.id === itemId);
                        const title = vid?.title || pl?.title || itemId;
                        const kindLabel = pl ? 'قائمة تشغيل' : 'فيديو';
                        return (
                          <div
                            key={itemId}
                            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-[#0b0f14]"
                          >
                            <div className="min-w-0 flex-1">
                              <span className="ml-2 inline-block rounded bg-[#007A3D]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#007A3D] dark:bg-[#d4a843]/15 dark:text-[#d4a843]">
                                #{idx + 1} · {kindLabel}
                              </span>
                              <span className="truncate font-bold text-slate-800 dark:text-slate-100">
                                {title}
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  const next = [
                                    ...(siteForm.heroSliderIds || []),
                                  ];
                                  [next[idx - 1], next[idx]] = [
                                    next[idx],
                                    next[idx - 1],
                                  ];
                                  setSiteForm({
                                    ...siteForm,
                                    heroSliderIds: next,
                                  });
                                }}
                                className="rounded border border-slate-300 p-1 text-slate-600 disabled:opacity-35 dark:border-slate-700 dark:text-slate-300"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={
                                  idx ===
                                  (siteForm.heroSliderIds || []).length - 1
                                }
                                onClick={() => {
                                  const next = [
                                    ...(siteForm.heroSliderIds || []),
                                  ];
                                  [next[idx], next[idx + 1]] = [
                                    next[idx + 1],
                                    next[idx],
                                  ];
                                  setSiteForm({
                                    ...siteForm,
                                    heroSliderIds: next,
                                  });
                                }}
                                className="rounded border border-slate-300 p-1 text-slate-600 disabled:opacity-35 dark:border-slate-700 dark:text-slate-300"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setSiteForm({
                                    ...siteForm,
                                    heroSliderIds: (
                                      siteForm.heroSliderIds || []
                                    ).filter((x) => x !== itemId),
                                  })
                                }
                                className="rounded bg-[#C8102E]/15 p-1 text-[#C8102E]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* قائمة الفيديوهات وقوائم التشغيل المتاحة للإضافة */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                    إضافة من الفيديوهات وقوائم التشغيل المنشورة
                  </h3>
                  <div className="max-h-60 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-2.5 dark:border-slate-800">
                    {[
                      ...videos
                        .filter((v) => v.visible !== false)
                        .map((v) => ({
                          id: v.id,
                          title: v.title,
                          kind: 'فيديو' as const,
                        })),
                      ...playlists
                        .filter((p) => p.visible !== false)
                        .map((p) => ({
                          id: p.id,
                          title: p.title,
                          kind: 'قائمة تشغيل' as const,
                        })),
                    ].map((entry) => {
                      const alreadyAdded = (
                        siteForm.heroSliderIds || []
                      ).includes(entry.id);
                      return (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-[#0b0f14]"
                        >
                          <div className="min-w-0 flex-1">
                            <span className="ml-2 text-[10px] font-bold text-[#007A3D] dark:text-[#d4a843]">
                              [{entry.kind}]
                            </span>
                            <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                              {entry.title}
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={
                              alreadyAdded ||
                              (siteForm.heroSliderIds || []).length >= 10
                            }
                            onClick={() =>
                              setSiteForm({
                                ...siteForm,
                                heroSliderIds: [
                                  ...(siteForm.heroSliderIds || []),
                                  entry.id,
                                ],
                              })
                            }
                            className="shrink-0 rounded-lg bg-[#007A3D] px-2.5 py-1 text-[11px] font-bold text-white disabled:opacity-40 dark:bg-[#d4a843] dark:text-[#0b0f14]"
                          >
                            {alreadyAdded ? 'مضاف' : 'إضافة'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 4. الهوية والنصوص القانونية */}
          <div className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24] lg:grid-cols-2">
            <div className="space-y-4">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#007A3D] dark:text-[#d4a843]">
                <Sparkles className="h-5 w-5" />
                هوية المنصة ومحتوى الواجهة
              </h2>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  اسم المنصة
                </label>
                <input
                  type="text"
                  required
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
                  النص الترحيبي أسفل العنوان الرئيسي
                </label>
                <textarea
                  rows={3}
                  value={siteForm.heroSubtitle}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, heroSubtitle: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  نص حقوق الملكية (Footer)
                </label>
                <input
                  type="text"
                  value={siteForm.copyrightText}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, copyrightText: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
                />
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  النصوص التعريفية والقانونية
                </h2>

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

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    سياسة الخصوصية
                  </label>
                  <textarea
                    rows={3}
                    value={siteForm.privacyPolicy}
                    onChange={(e) =>
                      setSiteForm({
                        ...siteForm,
                        privacyPolicy: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    شروط الاستخدام
                  </label>
                  <textarea
                    rows={3}
                    value={siteForm.termsOfUse}
                    onChange={(e) =>
                      setSiteForm({ ...siteForm, termsOfUse: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="w-full rounded-xl bg-[#007A3D] py-3.5 text-sm font-extrabold text-white shadow-sm disabled:opacity-60 dark:bg-[#d4a843] dark:text-[#0b0f14]"
              >
                {savingSettings ? 'جاري الحفظ...' : 'حفظ جميع إعدادات الموقع'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ========================================== */}
      {/* تبويب 5: الأمان والمشرفون والنسخ الاحتياطي */}
      {/* ========================================== */}
      {tab === 'security' && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* تغيير كلمة المرور */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
              <Key className="h-4 w-4 text-[#007A3D] dark:text-[#d4a843]" />
              حماية حسابك وكلمة المرور ({admin.username})
            </h3>
            {api.isPasswordAuthUser() ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (newPassword.length < 8) {
                    showToast(
                      'يجب أن تكون كلمة المرور الجديدة 8 أحرف على الأقل.',
                      'error'
                    );
                    return;
                  }
                  try {
                    await api.changePassword(currentPassword, newPassword);
                    setCurrentPassword('');
                    setNewPassword('');
                    showToast('تم تحديث كلمة المرور بنجاح');
                  } catch (err) {
                    showToast(
                      err instanceof Error
                        ? err.message
                        : 'تعذر تحديث كلمة المرور.',
                      'error'
                    );
                  }
                }}
                className="space-y-3"
              >
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="كلمة المرور الحالية"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="كلمة المرور الجديدة (8 أحرف على الأقل)"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#007A3D] px-5 py-2.5 text-xs font-extrabold text-white dark:bg-[#d4a843] dark:text-[#0b0f14]"
                >
                  تحديث كلمة المرور
                </button>
              </form>
            ) : (
              <p className="rounded-xl border border-[#007A3D]/25 bg-[#007A3D]/5 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-[#d4a843]/25 dark:bg-[#d4a843]/5 dark:text-slate-300">
                حسابك ({admin.email}) محمي عبر نظام المصادقة السحابي دون تخزين
                أي كلمات مرور نصية داخل قاعدة البيانات.
              </p>
            )}
          </div>

          {/* إدارة حسابات المشرفين */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24]">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newAdminEmail.trim() || newAdminUser.trim().length < 2) {
                  showToast(
                    'يرجى إدخال البريد الإلكتروني واسم المشرف.',
                    'error'
                  );
                  return;
                }
                try {
                  const { admin: created } = await api.createAdmin({
                    email: newAdminEmail.trim(),
                    username: newAdminUser.trim(),
                    role: newAdminRole,
                  });
                  onAdminsChange([
                    ...admins.filter((x) => x.id !== created.id),
                    created,
                  ]);
                  setNewAdminEmail('');
                  setNewAdminUser('');
                  showToast(
                    'تمت إضافة بريد المشرف بنجاح. تأكد من إنشاء حسابه بالبريد وكلمة المرور في إعدادات المصادقة.'
                  );
                } catch (err) {
                  showToast(
                    err instanceof Error
                      ? err.message
                      : 'تعذر إضافة المشرف.',
                    'error'
                  );
                }
              }}
              className="space-y-3"
            >
              <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                <UserPlus className="h-4 w-4 text-[#007A3D] dark:text-[#d4a843]" />
                إدارة حسابات المشرفين ({admins.length})
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                أضف البريد الإلكتروني للمشرف ليتمكن من تسجيل الدخول بأمان إلى
                لوحة التحكم.
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="editor@gmail.com"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-left text-xs text-slate-900 dark:border-slate-800 dark:bg-[#0b0f14] dark:text-white"
                />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={newAdminUser}
                  onChange={(e) => setNewAdminUser(e.target.value)}
                  placeholder="اسم المشرف"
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

            <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2 dark:divide-slate-800 dark:border-slate-800">
              {admins.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between py-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {a.username}
                    </span>
                    <span className="mr-2 text-slate-500 dark:text-slate-400">
                      ({a.role})
                    </span>
                    {a.email && (
                      <span
                        dir="ltr"
                        className="block truncate text-[11px] text-slate-500 dark:text-slate-400"
                      >
                        {a.email}
                      </span>
                    )}
                  </div>
                  {a.id !== admin.id && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await api.deleteAdmin(a.id);
                          onAdminsChange(admins.filter((x) => x.id !== a.id));
                          showToast('تم حذف حساب المشرف');
                        } catch (err) {
                          showToast(
                            err instanceof Error
                              ? err.message
                              : 'تعذر حذف المشرف.',
                            'error'
                          );
                        }
                      }}
                      className="rounded p-1 text-[#C8102E] hover:bg-[#C8102E]/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* النسخ الاحتياطي واستعادة البيانات */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131a24] lg:col-span-2">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              النسخ الاحتياطي وإدارة البيانات السحابية
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              جميع الفيديوهات والصور المصغرة المرفوعة والأقسام والرسائل
              والإعدادات محفوظة تلقائياً بشكل دائم في Firebase Firestore. يمكنك
              أيضاً تصدير نسخة احتياطية كاملة بصيغة JSON أو استيرادها في أي وقت.
            </p>
            <div className="flex flex-wrap items-center gap-2">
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

              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await api.resetDefaults({
                          categories,
                          videos,
                          playlists,
                        });
                        onSettingsChange(res.settings);
                        onCategoriesChange(res.categories);
                        onVideosChange(res.videos);
                        onPlaylistsChange(res.playlists);
                        setConfirmReset(false);
                        showToast('تمت استعادة البيانات الافتراضية بنجاح');
                      } catch (err) {
                        showToast(
                          err instanceof Error
                            ? err.message
                            : 'تعذر استعادة البيانات الافتراضية',
                          'error'
                        );
                      }
                    }}
                    className="rounded-xl bg-[#C8102E] px-4 py-2.5 text-xs font-bold text-white"
                  >
                    تأكيد استعادة الافتراضي
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-xl bg-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C8102E]/15 px-4 py-2.5 text-xs font-bold text-[#C8102E] hover:bg-[#C8102E]/25 dark:text-red-300"
                >
                  <RotateCcw className="h-4 w-4" />
                  استعادة البيانات الافتراضية
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
