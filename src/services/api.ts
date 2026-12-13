import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  INITIAL_CATEGORIES,
  INITIAL_SETTINGS,
  INITIAL_VIDEOS,
} from '../data/defaults.ts';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  emailToDocId,
  handleFirestoreError,
  OperationType,
} from '../firebase.ts';
import type {
  AdminProfile,
  BackupPayload,
  Category,
  ContactMessage,
  GuestbookEntry,
  MessageReply,
  PlaylistItem,
  SiteSettings,
  VideoItem,
} from '../types.ts';
import {
  extractYouTubeId,
  extractYouTubePlaylistId,
  FIRESTORE_THUMB_MARKER,
} from '../utils/youtube.ts';

const VIEW_DEDUPE_KEY = 'sudantube_view_dedupe_v1';
const PLAYLIST_VIEW_DEDUPE_KEY = 'sudantube_playlist_view_dedupe_v1';
const GUESTBOOK_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SAFE_DATA_URL_RE =
  /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_SHORT_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

const thumbnailCache = new Map<string, string>();
const playlistThumbnailCache = new Map<string, string>();
const episodeTitleCache = new Map<string, string>();
let isDatabaseSeeded = false;
let pendingSeedPromise: Promise<void> | null = null;

type BatchOp = (batch: ReturnType<typeof writeBatch>) => void;

async function commitBatchedOps(ops: BatchOp[], chunkSize = 400): Promise<void> {
  for (let i = 0; i < ops.length; i += chunkSize) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + chunkSize);
    for (const apply of slice) {
      apply(batch);
    }
    await batch.commit();
  }
}

function toSafeIso(value: unknown, fallback?: string): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value.trim().slice(0, 40);
  }
  return fallback || new Date().toISOString();
}

function makeShortId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now()}-${rand}`.slice(0, 64);
}

function clampOrder(val: unknown, fallback: number, max: number): number {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return Math.max(1, Math.min(max, fallback));
  return Math.max(1, Math.min(max, n));
}

const VALID_OCCASIONS = new Set<SiteSettings['celebrationOccasion']>([
  'national',
  'independence',
  'eid_fitr',
  'eid_adha',
  'ramadan',
  'custom',
]);

function sanitizeSettingsInput(
  input: Partial<SiteSettings>,
  base: SiteSettings = INITIAL_SETTINGS
): SiteSettings {
  const rawSliderIds = Array.isArray(input.heroSliderIds)
    ? input.heroSliderIds
    : base.heroSliderIds;
  const heroSliderIds: string[] = [];
  for (const rawId of rawSliderIds) {
    if (
      typeof rawId === 'string' &&
      SAFE_SHORT_ID_RE.test(rawId.trim()) &&
      !heroSliderIds.includes(rawId.trim())
    ) {
      heroSliderIds.push(rawId.trim());
    }
    if (heroSliderIds.length >= 10) break;
  }

  const rawOccasion = input.celebrationOccasion;
  const celebrationOccasion =
    typeof rawOccasion === 'string' &&
    VALID_OCCASIONS.has(rawOccasion as SiteSettings['celebrationOccasion'])
      ? (rawOccasion as SiteSettings['celebrationOccasion'])
      : base.celebrationOccasion;

  return {
    siteName:
      typeof input.siteName === 'string' && input.siteName.trim()
        ? input.siteName.trim().slice(0, 120)
        : base.siteName,
    tagline:
      typeof input.tagline === 'string'
        ? input.tagline.trim().slice(0, 200)
        : base.tagline,
    heroTitle:
      typeof input.heroTitle === 'string'
        ? input.heroTitle.trim().slice(0, 200)
        : base.heroTitle,
    heroSubtitle:
      typeof input.heroSubtitle === 'string'
        ? input.heroSubtitle.trim().slice(0, 600)
        : base.heroSubtitle,
    aboutText:
      typeof input.aboutText === 'string'
        ? input.aboutText.trim().slice(0, 1000)
        : base.aboutText,
    copyrightText:
      typeof input.copyrightText === 'string'
        ? input.copyrightText.trim().slice(0, 200)
        : base.copyrightText,
    privacyPolicy:
      typeof input.privacyPolicy === 'string'
        ? input.privacyPolicy.trim().slice(0, 4000)
        : base.privacyPolicy,
    termsOfUse:
      typeof input.termsOfUse === 'string'
        ? input.termsOfUse.trim().slice(0, 4000)
        : base.termsOfUse,
    tickerEnabled:
      typeof input.tickerEnabled === 'boolean'
        ? input.tickerEnabled
        : base.tickerEnabled,
    tickerText:
      typeof input.tickerText === 'string'
        ? input.tickerText.trim().slice(0, 1000)
        : base.tickerText,
    celebrationEnabled:
      typeof input.celebrationEnabled === 'boolean'
        ? input.celebrationEnabled
        : base.celebrationEnabled,
    celebrationOccasion,
    celebrationTitle:
      typeof input.celebrationTitle === 'string'
        ? input.celebrationTitle.trim().slice(0, 200)
        : base.celebrationTitle,
    celebrationSubtitle:
      typeof input.celebrationSubtitle === 'string'
        ? input.celebrationSubtitle.trim().slice(0, 400)
        : base.celebrationSubtitle,
    heroSliderMode:
      input.heroSliderMode === 'manual' || input.heroSliderMode === 'auto'
        ? input.heroSliderMode
        : base.heroSliderMode,
    heroSliderIds,
    flagCornerEnabled:
      typeof input.flagCornerEnabled === 'boolean'
        ? input.flagCornerEnabled
        : base.flagCornerEnabled,
  };
}

function parseCustomThumbnail(raw: unknown): {
  refValue: string;
  dataUrl: string | null;
} {
  if (typeof raw !== 'string') return { refValue: '', dataUrl: null };
  const trimmed = raw.trim();
  if (!trimmed) return { refValue: '', dataUrl: null };
  if (trimmed === FIRESTORE_THUMB_MARKER) {
    return { refValue: FIRESTORE_THUMB_MARKER, dataUrl: null };
  }
  if (SAFE_DATA_URL_RE.test(trimmed)) {
    if (trimmed.length > 300_000) {
      throw new Error(
        'حجم الصورة المصغرة يتجاوز الحد المسموح. يرجى اختيار صورة أصغر.'
      );
    }
    return { refValue: FIRESTORE_THUMB_MARKER, dataUrl: trimmed };
  }
  if (
    (trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) &&
    trimmed.length <= 1000 &&
    /^\/(src\/)?assets\/[a-zA-Z0-9_\-./]+$/.test(trimmed)
  ) {
    return { refValue: trimmed, dataUrl: null };
  }
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      parsed.toString().length <= 1000
    ) {
      return { refValue: parsed.toString(), dataUrl: null };
    }
  } catch {
    // invalid URL
  }
  throw new Error(
    'رابط الصورة المصغرة غير صالح. يُسمح فقط بروابط HTTPS أو رفع صورة PNG/JPG/WebP.'
  );
}

function docToCategory(raw: Record<string, unknown>, id: string): Category {
  return {
    id,
    name: typeof raw.name === 'string' ? raw.name : 'عام',
    order: clampOrder(raw.order, 99, 999),
  };
}

function docToVideo(raw: Record<string, unknown>, id: string): VideoItem {
  const ytId = typeof raw.youtubeId === 'string' ? raw.youtubeId : '';
  return {
    id,
    youtubeId: ytId,
    youtubeUrl:
      typeof raw.youtubeUrl === 'string'
        ? raw.youtubeUrl
        : `https://www.youtube.com/watch?v=${ytId}`,
    title: typeof raw.title === 'string' ? raw.title : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    categoryId: typeof raw.categoryId === 'string' ? raw.categoryId : 'cat-edu',
    keywords: typeof raw.keywords === 'string' ? raw.keywords : '',
    featured: Boolean(raw.featured),
    visible: raw.visible !== false,
    order: clampOrder(raw.order, 99, 9999),
    views: Math.max(0, Math.round(Number(raw.views) || 0)),
    publishedAt: toSafeIso(raw.publishedAt),
    customThumbnail:
      typeof raw.customThumbnail === 'string' ? raw.customThumbnail : '',
  };
}

function docToPlaylist(
  raw: Record<string, unknown>,
  id: string
): PlaylistItem {
  const plId = typeof raw.playlistId === 'string' ? raw.playlistId : '';
  const coverId =
    typeof raw.coverVideoId === 'string' &&
    /^[a-zA-Z0-9_-]{11}$/.test(raw.coverVideoId)
      ? raw.coverVideoId
      : '';
  return {
    id,
    playlistId: plId,
    playlistUrl:
      typeof raw.playlistUrl === 'string'
        ? raw.playlistUrl
        : `https://www.youtube.com/playlist?list=${plId}`,
    coverVideoId: coverId,
    title: typeof raw.title === 'string' ? raw.title : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    categoryId: typeof raw.categoryId === 'string' ? raw.categoryId : 'cat-edu',
    keywords: typeof raw.keywords === 'string' ? raw.keywords : '',
    featured: Boolean(raw.featured),
    visible: raw.visible !== false,
    order: clampOrder(raw.order, 99, 9999),
    views: Math.max(0, Math.round(Number(raw.views) || 0)),
    publishedAt: toSafeIso(raw.publishedAt),
    customThumbnail:
      typeof raw.customThumbnail === 'string' ? raw.customThumbnail : '',
  };
}

function docToMessage(
  raw: Record<string, unknown>,
  id: string
): ContactMessage {
  const rawReplies = Array.isArray(raw.replies) ? raw.replies : [];
  const replies: MessageReply[] = rawReplies
    .filter(
      (r): r is { by: string; text: string; at?: string } =>
        Boolean(r) &&
        typeof (r as { by?: unknown }).by === 'string' &&
        typeof (r as { text?: unknown }).text === 'string'
    )
    .slice(0, 50)
    .map((r) => ({
      by: r.by.slice(0, 64),
      text: r.text.slice(0, 2000),
      at: toSafeIso(r.at),
    }));

  return {
    id,
    senderName: typeof raw.senderName === 'string' ? raw.senderName : 'زائر',
    contactInfo: typeof raw.contactInfo === 'string' ? raw.contactInfo : '',
    subject:
      typeof raw.subject === 'string' && raw.subject
        ? raw.subject
        : 'رسالة عامة من زائر',
    body: typeof raw.body === 'string' ? raw.body : '',
    read: Boolean(raw.read),
    archived: Boolean(raw.archived),
    replies,
    createdAt: toSafeIso(raw.createdAt),
  };
}

function docToGuestbookEntry(
  raw: Record<string, unknown>,
  id: string
): { entry: GuestbookEntry; isExpired: boolean } {
  const createdAtMs =
    raw.createdAt instanceof Timestamp
      ? raw.createdAt.toMillis()
      : typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
      ? Date.parse(raw.createdAt)
      : Date.now();
  const expiresAtMs = createdAtMs + GUESTBOOK_TTL_MS;
  return {
    entry: {
      id,
      visitorName:
        typeof raw.visitorName === 'string' && raw.visitorName.trim()
          ? raw.visitorName.trim().slice(0, 80)
          : 'زائر',
      comment:
        typeof raw.comment === 'string' ? raw.comment.trim().slice(0, 1000) : '',
      createdAt: new Date(createdAtMs).toISOString(),
      expiresAt: new Date(expiresAtMs).toISOString(),
    },
    isExpired: Date.now() >= expiresAtMs,
  };
}

function docToAdmin(raw: Record<string, unknown>, id: string): AdminProfile {
  return {
    id,
    email: typeof raw.email === 'string' ? raw.email : undefined,
    username: typeof raw.username === 'string' ? raw.username : 'مشرف',
    role: typeof raw.role === 'string' ? raw.role : 'مشرف محتوى',
    createdAt: toSafeIso(raw.createdAt),
  };
}

export class AuthActionError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.code = code;
  }
}

function mapFirebaseAuthError(err: unknown): AuthActionError {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : 'auth/unknown';
  switch (code) {
    case 'auth/unauthorized-domain':
      return new AuthActionError(
        `النطاق الحالي (${window.location.hostname}) غير مضاف بعد إلى قائمة النطاقات المصرح بها في إعدادات تسجيل الدخول.`,
        code
      );
    case 'auth/operation-not-allowed':
      return new AuthActionError(
        'تسجيل الدخول بالبريد وكلمة المرور غير مفعّل بعد في المشروع. يرجى تفعيل مزوّد Email/Password من إعدادات Firebase Authentication.',
        code
      );
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return new AuthActionError(
        'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
        code
      );
    case 'auth/invalid-email':
      return new AuthActionError('يرجى إدخال بريد إلكتروني صالح.', code);
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return new AuthActionError('تم إغلاق نافذة تسجيل الدخول قبل الإكمال.', code);
    case 'auth/popup-blocked':
      return new AuthActionError(
        'قام المتصفح بحظر النافذة المنبثقة. يرجى السماح بالنوافذ المنبثقة لهذا الموقع ثم المحاولة مرة أخرى.',
        code
      );
    case 'auth/too-many-requests':
      return new AuthActionError(
        'محاولات دخول كثيرة جداً. يرجى الانتظار قليلاً ثم إعادة المحاولة.',
        code
      );
    case 'auth/requires-recent-login':
      return new AuthActionError(
        'يرجى تسجيل الخروج ثم الدخول مجدداً قبل تغيير كلمة المرور.',
        code
      );
    case 'auth/weak-password':
      return new AuthActionError(
        'كلمة المرور ضعيفة. يرجى اختيار كلمة مرور من 8 أحرف على الأقل.',
        code
      );
    default:
      return new AuthActionError(
        err instanceof Error && err.message
          ? 'تعذر إتمام تسجيل الدخول حالياً. يرجى المحاولة مرة أخرى.'
          : 'حدث خطأ أثناء تسجيل الدخول.',
        code
      );
  }
}

function toFriendlyUserError(err: unknown, fallback: string): Error {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.toLowerCase().includes('quota exceeded')) {
    return new Error(
      'تم بلوغ الحد اليومي المجاني لقاعدة البيانات. يتم التجديد تلقائياً في اليوم التالي.'
    );
  }
  if (raw.toLowerCase().includes('permission')) {
    return new Error(
      'ليس لديك صلاحية تنفيذ هذا الإجراء. تأكد من تسجيل الدخول بحساب مشرف موثّق.'
    );
  }
  if (err instanceof Error && /[\u0600-\u06FF]/.test(err.message)) {
    return err;
  }
  return new Error(fallback);
}

export async function getVideoThumbnail(videoId: string): Promise<string> {
  if (!videoId || !SAFE_SHORT_ID_RE.test(videoId)) return '';
  if (thumbnailCache.has(videoId)) {
    return thumbnailCache.get(videoId) || '';
  }
  try {
    const snap = await getDoc(doc(db, 'videoThumbnails', videoId));
    if (!snap.exists()) return '';
    const dataUrl = String(snap.data().dataUrl || '');
    if (SAFE_DATA_URL_RE.test(dataUrl)) {
      thumbnailCache.set(videoId, dataUrl);
      return dataUrl;
    }
    return '';
  } catch (err) {
    // Missing or hidden thumbnail should degrade smoothly to YouTube fallback
    const msg = err instanceof Error ? err.message : '';
    if (msg.toLowerCase().includes('permission')) {
      return '';
    }
    return '';
  }
}

export function setCachedThumbnail(videoId: string, dataUrl: string): void {
  if (dataUrl) {
    thumbnailCache.set(videoId, dataUrl);
  } else {
    thumbnailCache.delete(videoId);
  }
}

export async function getPlaylistThumbnail(
  playlistDocId: string
): Promise<string> {
  if (!playlistDocId || !SAFE_SHORT_ID_RE.test(playlistDocId)) return '';
  if (playlistThumbnailCache.has(playlistDocId)) {
    return playlistThumbnailCache.get(playlistDocId) || '';
  }
  try {
    const snap = await getDoc(doc(db, 'playlistThumbnails', playlistDocId));
    if (!snap.exists()) return '';
    const dataUrl = String(snap.data().dataUrl || '');
    if (SAFE_DATA_URL_RE.test(dataUrl)) {
      playlistThumbnailCache.set(playlistDocId, dataUrl);
      return dataUrl;
    }
    return '';
  } catch {
    return '';
  }
}

export function setCachedPlaylistThumbnail(
  playlistDocId: string,
  dataUrl: string
): void {
  if (dataUrl) {
    playlistThumbnailCache.set(playlistDocId, dataUrl);
  } else {
    playlistThumbnailCache.delete(playlistDocId);
  }
}

export async function fetchYouTubeEpisodeTitle(
  youtubeId: string
): Promise<string> {
  const cleanId = extractYouTubeId(youtubeId);
  if (!cleanId) return '';
  if (episodeTitleCache.has(cleanId)) {
    return episodeTitleCache.get(cleanId) || '';
  }
  const watchUrl = `https://www.youtube.com/watch?v=${cleanId}`;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 6000);
  try {
    const resp = await fetch(
      `https://noembed.com/embed?url=${encodeURIComponent(watchUrl)}`,
      { signal: controller.signal }
    );
    if (resp.ok) {
      const data = (await resp.json()) as { title?: string; error?: string };
      if (!data.error && typeof data.title === 'string' && data.title.trim()) {
        const cleanTitle = data.title.trim().slice(0, 200);
        episodeTitleCache.set(cleanId, cleanTitle);
        return cleanTitle;
      }
    }
  } catch {
    // ignore transient network failure
  } finally {
    window.clearTimeout(timeoutId);
  }
  return '';
}

export async function resolveAdminProfile(
  user: User | null
): Promise<AdminProfile | null> {
  if (!user || !user.email || !user.emailVerified) {
    return null;
  }
  const emailLower = user.email.trim().toLowerCase();
  const emailKey = emailToDocId(emailLower);

  if (emailLower === BOOTSTRAPPED_ADMIN_EMAIL) {
    try {
      const snap = await getDoc(doc(db, 'admins', emailKey));
      if (snap.exists()) {
        return docToAdmin(snap.data(), snap.id);
      }
    } catch {
      // Bootstrapped owner retains full admin rights even before the doc exists
    }
    return {
      id: emailKey,
      email: emailLower,
      username: user.displayName?.trim().slice(0, 64) || 'المدير العام',
      role: 'مدير عام',
    };
  }

  for (const candidateId of [user.uid, emailKey]) {
    try {
      const snap = await getDoc(doc(db, 'admins', candidateId));
      if (snap.exists()) {
        return docToAdmin(snap.data(), snap.id);
      }
    } catch {
      // Non-admin user receives permission-denied on /admins reads
    }
  }
  return null;
}

export function onAuthChange(
  callback: (state: {
    authReady: boolean;
    user: User | null;
    admin: AdminProfile | null;
  }) => void
): () => void {
  let seq = 0;
  return onAuthStateChanged(auth, async (user) => {
    const currentSeq = ++seq;
    const admin = await resolveAdminProfile(user);
    if (currentSeq !== seq) return;
    callback({ authReady: true, user, admin });
  });
}

async function runInitialSeed(currentAdmin: AdminProfile): Promise<void> {
  const settingsRef = doc(db, 'settings', 'main');
  let settingsSnap;
  try {
    settingsSnap = await getDoc(settingsRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'settings/main');
  }

  if (settingsSnap.exists()) {
    isDatabaseSeeded = true;
    return;
  }

  let adminAlreadyExists = false;
  if (currentAdmin.email) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', currentAdmin.id));
      adminAlreadyExists = adminSnap.exists();
    } catch {
      adminAlreadyExists = false;
    }
  }

  const batch = writeBatch(db);
  batch.set(settingsRef, {
    ...INITIAL_SETTINGS,
    seeded: true,
    updatedAt: serverTimestamp(),
  });

  for (const cat of INITIAL_CATEGORIES) {
    batch.set(doc(db, 'categories', cat.id), {
      id: cat.id,
      name: cat.name,
      order: cat.order,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const vid of INITIAL_VIDEOS) {
    batch.set(doc(db, 'videos', vid.id), {
      id: vid.id,
      youtubeId: vid.youtubeId,
      youtubeUrl: vid.youtubeUrl,
      title: vid.title,
      description: vid.description,
      categoryId: vid.categoryId,
      keywords: vid.keywords,
      featured: vid.featured,
      visible: vid.visible,
      order: vid.order,
      views: vid.views,
      publishedAt: vid.publishedAt,
      customThumbnail: vid.customThumbnail,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (currentAdmin.email && !adminAlreadyExists) {
    batch.set(doc(db, 'admins', currentAdmin.id), {
      id: currentAdmin.id,
      email: currentAdmin.email,
      username: currentAdmin.username.slice(0, 64),
      role: currentAdmin.role === 'مدير عام' ? 'مدير عام' : 'مشرف محتوى',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    isDatabaseSeeded = true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/main');
  }
}

async function ensureInitialSeed(currentAdmin: AdminProfile): Promise<void> {
  if (isDatabaseSeeded) return;
  if (!pendingSeedPromise) {
    pendingSeedPromise = runInitialSeed(currentAdmin).finally(() => {
      pendingSeedPromise = null;
    });
  }
  return pendingSeedPromise;
}

export interface BootstrapResponse {
  settings: SiteSettings;
  categories: Category[];
  videos: VideoItem[];
  playlists: PlaylistItem[];
}

export interface DashboardResponse {
  settings: SiteSettings;
  categories: Category[];
  videos: VideoItem[];
  playlists: PlaylistItem[];
  messages: ContactMessage[];
  admins: AdminProfile[];
}

export const api = {
  isPasswordAuthUser(): boolean {
    return Boolean(
      auth.currentUser?.providerData.some((p) => p.providerId === 'password')
    );
  },

  async signInWithEmail(
    email: string,
    password: string
  ): Promise<AdminProfile> {
    let cred;
    try {
      cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      throw mapFirebaseAuthError(err);
    }
    if (!cred.user.emailVerified) {
      throw new AuthActionError(
        'لم يتم تأكيد بريدك الإلكتروني بعد. اضغط على زر إرسال رابط التأكيد ثم فعّل الرابط في بريدك وحاول الدخول مجدداً.',
        'auth/email-not-verified'
      );
    }
    const admin = await resolveAdminProfile(cred.user);
    if (!admin) {
      const triedEmail = cred.user.email || '';
      await signOut(auth).catch(() => {});
      throw new AuthActionError(
        `الحساب (${triedEmail}) غير مسجل ضمن قائمة مشرفي المنصة.`,
        'auth/not-admin'
      );
    }
    return admin;
  },

  async resendVerificationEmail(): Promise<void> {
    if (!auth.currentUser) {
      throw new AuthActionError('يرجى إدخال بياناتك أولاً.', 'auth/no-user');
    }
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (err) {
      throw mapFirebaseAuthError(err);
    }
  },

  async sendPasswordReset(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw mapFirebaseAuthError(err);
    }
  },

  async logout(): Promise<void> {
    await signOut(auth);
  },

  async bootstrap(): Promise<BootstrapResponse> {
    let settingsSnap;
    try {
      settingsSnap = await getDoc(doc(db, 'settings', 'main'));
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'settings/main');
    }

    if (!settingsSnap.exists()) {
      isDatabaseSeeded = false;
      return {
        settings: INITIAL_SETTINGS,
        categories: INITIAL_CATEGORIES,
        videos: INITIAL_VIDEOS.filter((v) => v.visible !== false),
        playlists: [],
      };
    }

    isDatabaseSeeded = true;
    const settings = sanitizeSettingsInput(
      settingsSnap.data() as Partial<SiteSettings>
    );

    let catsSnap;
    try {
      catsSnap = await getDocs(
        query(
          collection(db, 'categories'),
          where('order', '>=', 1),
          limit(100)
        )
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'categories');
    }

    let vidsSnap;
    try {
      vidsSnap = await getDocs(
        query(
          collection(db, 'videos'),
          where('visible', '==', true),
          limit(200)
        )
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'videos');
    }

    let playlistsSnap;
    try {
      playlistsSnap = await getDocs(
        query(
          collection(db, 'playlists'),
          where('visible', '==', true),
          limit(200)
        )
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'playlists');
    }

    const categories = catsSnap.docs
      .map((d) => docToCategory(d.data(), d.id))
      .sort((a, b) => a.order - b.order);
    const videos = vidsSnap.docs
      .map((d) => docToVideo(d.data(), d.id))
      .sort((a, b) => a.order - b.order);
    const playlists = playlistsSnap.docs
      .map((d) => docToPlaylist(d.data(), d.id))
      .sort((a, b) => a.order - b.order);

    return { settings, categories, videos, playlists };
  },

  async getDashboard(currentAdmin?: AdminProfile): Promise<DashboardResponse> {
    const activeAdmin =
      currentAdmin || (await resolveAdminProfile(auth.currentUser));
    if (!activeAdmin) {
      throw new Error('غير مصرح. يرجى تسجيل الدخول بحساب مشرف موثّق.');
    }

    try {
      await ensureInitialSeed(activeAdmin);
    } catch (err) {
      throw toFriendlyUserError(
        err,
        'تعذر تهيئة البيانات الأولية في قاعدة البيانات.'
      );
    }

    const [
      settingsSnap,
      catsSnap,
      vidsSnap,
      playlistsSnap,
      msgsSnap,
      adminsSnap,
    ] = await Promise.all([
      getDoc(doc(db, 'settings', 'main')).catch((err) =>
        handleFirestoreError(err, OperationType.GET, 'settings/main')
      ),
      getDocs(query(collection(db, 'categories'), limit(100))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, 'categories')
      ),
      getDocs(query(collection(db, 'videos'), limit(300))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, 'videos')
      ),
      getDocs(query(collection(db, 'playlists'), limit(200))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, 'playlists')
      ),
      getDocs(query(collection(db, 'messages'), limit(200))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, 'messages')
      ),
      getDocs(query(collection(db, 'admins'), limit(100))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, 'admins')
      ),
    ]).catch((err) => {
      throw toFriendlyUserError(
        err,
        'تعذر تحميل بيانات لوحة التحكم من قاعدة البيانات.'
      );
    });

    const settings = settingsSnap.exists()
      ? sanitizeSettingsInput(settingsSnap.data() as Partial<SiteSettings>)
      : INITIAL_SETTINGS;

    const categories = catsSnap.docs
      .map((d) => docToCategory(d.data(), d.id))
      .sort((a, b) => a.order - b.order);
    const videos = vidsSnap.docs
      .map((d) => docToVideo(d.data(), d.id))
      .sort((a, b) => a.order - b.order);
    const playlists = playlistsSnap.docs
      .map((d) => docToPlaylist(d.data(), d.id))
      .sort((a, b) => a.order - b.order);
    const messages = msgsSnap.docs
      .map((d) => docToMessage(d.data(), d.id))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    const admins = adminsSnap.docs.map((d) => docToAdmin(d.data(), d.id));

    if (
      activeAdmin.email &&
      !admins.some(
        (a) =>
          a.id === activeAdmin.id ||
          a.email?.toLowerCase() === activeAdmin.email?.toLowerCase()
      )
    ) {
      admins.unshift(activeAdmin);
    }

    return { settings, categories, videos, playlists, messages, admins };
  },

  async recordView(videoId: string): Promise<void> {
    if (!isDatabaseSeeded || !SAFE_SHORT_ID_RE.test(videoId)) return;
    try {
      const now = Date.now();
      const raw = window.localStorage.getItem(VIEW_DEDUPE_KEY);
      const map: Record<string, number> = raw ? JSON.parse(raw) : {};
      if (map[videoId] && now - map[videoId] < 60_000) return;
      map[videoId] = now;
      window.localStorage.setItem(VIEW_DEDUPE_KEY, JSON.stringify(map));
    } catch {
      // ignore localStorage failures
    }

    try {
      await updateDoc(doc(db, 'videos', videoId), {
        views: increment(1),
      });
    } catch {
      // View counter increments fail silently without disrupting video playback
    }
  },

  async recordPlaylistView(playlistDocId: string): Promise<void> {
    if (!isDatabaseSeeded || !SAFE_SHORT_ID_RE.test(playlistDocId)) return;
    try {
      const now = Date.now();
      const raw = window.localStorage.getItem(PLAYLIST_VIEW_DEDUPE_KEY);
      const map: Record<string, number> = raw ? JSON.parse(raw) : {};
      if (map[playlistDocId] && now - map[playlistDocId] < 60_000) return;
      map[playlistDocId] = now;
      window.localStorage.setItem(PLAYLIST_VIEW_DEDUPE_KEY, JSON.stringify(map));
    } catch {
      // ignore localStorage failures
    }

    try {
      await updateDoc(doc(db, 'playlists', playlistDocId), {
        views: increment(1),
      });
    } catch {
      // View counter increments fail silently without disrupting playback
    }
  },

  async sendContactMessage(payload: {
    senderName: string;
    contactInfo: string;
    subject: string;
    body: string;
  }): Promise<{ ok: boolean; id: string }> {
    const senderName = payload.senderName.trim().slice(0, 120);
    const body = payload.body.trim().slice(0, 4000);
    if (!senderName || !body) {
      throw new Error('يرجى إدخال الاسم ونص الرسالة.');
    }
    const id = makeShortId('msg');
    const docData = {
      id,
      senderName,
      contactInfo: payload.contactInfo.trim().slice(0, 160),
      subject:
        payload.subject.trim().slice(0, 160) || 'رسالة عامة من زائر',
      body,
      read: false,
      archived: false,
      replies: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'messages', id), docData);
      return { ok: true, id };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `messages/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر إرسال الرسالة حالياً.');
      }
    }
  },

  async listGuestbook(): Promise<GuestbookEntry[]> {
    try {
      const snap = await getDocs(query(collection(db, 'guestbook'), limit(100)));
      const active: GuestbookEntry[] = [];
      const expiredIds: string[] = [];

      for (const docSnap of snap.docs) {
        const parsed = docToGuestbookEntry(docSnap.data(), docSnap.id);
        if (parsed.isExpired) {
          expiredIds.push(docSnap.id);
        } else if (parsed.entry.comment) {
          active.push(parsed.entry);
        }
      }

      if (expiredIds.length > 0) {
        void Promise.allSettled(
          expiredIds.map((id) => deleteDoc(doc(db, 'guestbook', id)))
        );
      }

      return active.sort(
        (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'guestbook');
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر تحميل سجل الزوار حالياً.');
      }
    }
  },

  async addGuestbookEntry(payload: {
    visitorName: string;
    comment: string;
  }): Promise<GuestbookEntry> {
    const visitorName = payload.visitorName.trim().slice(0, 80);
    const comment = payload.comment.trim().slice(0, 1000);
    if (!visitorName) {
      throw new Error('يرجى إدخال اسمك قبل الإرسال.');
    }
    if (comment.length < 2) {
      throw new Error('يرجى كتابة رأيك أو تعليقك (حرفين على الأقل).');
    }
    const id = makeShortId('gb');
    const nowMs = Date.now();
    try {
      await setDoc(doc(db, 'guestbook', id), {
        id,
        visitorName,
        comment,
        createdAt: serverTimestamp(),
      });
      return {
        id,
        visitorName,
        comment,
        createdAt: new Date(nowMs).toISOString(),
        expiresAt: new Date(nowMs + GUESTBOOK_TTL_MS).toISOString(),
      };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `guestbook/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر حفظ تعليقك حالياً.');
      }
    }
  },

  async deleteGuestbookEntry(id: string): Promise<{ ok: boolean }> {
    if (!SAFE_SHORT_ID_RE.test(id)) {
      throw new Error('معرف التعليق غير صالح.');
    }
    try {
      await deleteDoc(doc(db, 'guestbook', id));
      return { ok: true };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `guestbook/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر حذف التعليق.');
      }
    }
  },

  async fetchYouTubeMeta(
    youtubeIdOrUrl: string
  ): Promise<{ youtubeId: string; title: string; authorName: string }> {
    const cleanId = extractYouTubeId(youtubeIdOrUrl);
    if (!cleanId) {
      throw new Error('معرف YouTube غير صالح.');
    }
    const watchUrl = `https://www.youtube.com/watch?v=${cleanId}`;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);
    try {
      const resp = await fetch(
        `https://noembed.com/embed?url=${encodeURIComponent(watchUrl)}`,
        { signal: controller.signal }
      );
      if (resp.ok) {
        const data = (await resp.json()) as {
          title?: string;
          author_name?: string;
          error?: string;
        };
        if (!data.error && typeof data.title === 'string') {
          return {
            youtubeId: cleanId,
            title: data.title.slice(0, 240),
            authorName:
              typeof data.author_name === 'string'
                ? data.author_name.slice(0, 120)
                : '',
          };
        }
      }
    } catch {
      // fall through to clear error
    } finally {
      window.clearTimeout(timeoutId);
    }
    throw new Error('تعذر جلب عنوان الفيديو تلقائياً. يمكنك كتابته يدوياً.');
  },

  async createVideo(
    payload: Partial<VideoItem>
  ): Promise<{ video: VideoItem }> {
    const cleanId = extractYouTubeId(
      String(payload.youtubeId || payload.youtubeUrl || '')
    );
    const title = typeof payload.title === 'string' ? payload.title.trim() : '';
    if (!cleanId || !title) {
      throw new Error('يرجى توفير رابط YouTube صالح وعنوان للفيديو.');
    }

    const categoryId =
      typeof payload.categoryId === 'string' &&
      SAFE_SHORT_ID_RE.test(payload.categoryId)
        ? payload.categoryId
        : 'cat-edu';
    const thumb = parseCustomThumbnail(payload.customThumbnail || '');
    const id = makeShortId('vid');
    const publishedAt = new Date().toISOString();

    const video: VideoItem = {
      id,
      youtubeId: cleanId,
      youtubeUrl: `https://www.youtube.com/watch?v=${cleanId}`,
      title: title.slice(0, 240),
      description:
        typeof payload.description === 'string'
          ? payload.description.trim().slice(0, 4000)
          : '',
      categoryId,
      keywords:
        typeof payload.keywords === 'string'
          ? payload.keywords.trim().slice(0, 500)
          : '',
      featured: Boolean(payload.featured),
      visible: payload.visible !== false,
      order: clampOrder(payload.order, 99, 9999),
      views: Math.max(0, Math.round(Number(payload.views) || 0)),
      publishedAt,
      customThumbnail: thumb.refValue,
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'videos', id), {
      ...video,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (thumb.dataUrl) {
      batch.set(doc(db, 'videoThumbnails', id), {
        videoId: id,
        dataUrl: thumb.dataUrl,
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      isDatabaseSeeded = true;
      if (thumb.dataUrl) {
        setCachedThumbnail(id, thumb.dataUrl);
      }
      return { video };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `videos/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر حفظ الفيديو في قاعدة البيانات.');
      }
    }
  },

  async updateVideo(
    id: string,
    patch: Partial<VideoItem>,
    existingVideo?: VideoItem
  ): Promise<{ video: VideoItem }> {
    if (!SAFE_SHORT_ID_RE.test(id)) {
      throw new Error('معرف الفيديو غير صالح.');
    }
    const videoRef = doc(db, 'videos', id);
    let current = existingVideo;
    if (!current) {
      const snap = await getDoc(videoRef).catch((err) =>
        handleFirestoreError(err, OperationType.GET, `videos/${id}`)
      );
      if (!snap.exists()) {
        throw new Error('الفيديو غير موجود.');
      }
      current = docToVideo(snap.data(), snap.id);
    }

    let cleanId = current.youtubeId;
    if (patch.youtubeId || patch.youtubeUrl) {
      const parsed = extractYouTubeId(
        String(patch.youtubeId || patch.youtubeUrl)
      );
      if (!parsed) throw new Error('معرف YouTube غير صالح.');
      cleanId = parsed;
    }

    let thumbRef = current.customThumbnail;
    let newThumbDataUrl: string | null = null;
    let removeOldThumbDoc = false;
    if (patch.customThumbnail !== undefined) {
      const parsedThumb = parseCustomThumbnail(patch.customThumbnail);
      thumbRef = parsedThumb.refValue;
      newThumbDataUrl = parsedThumb.dataUrl;
      if (
        current.customThumbnail === FIRESTORE_THUMB_MARKER &&
        thumbRef !== FIRESTORE_THUMB_MARKER
      ) {
        removeOldThumbDoc = true;
      }
    }

    const updated: VideoItem = {
      ...current,
      youtubeId: cleanId,
      youtubeUrl: `https://www.youtube.com/watch?v=${cleanId}`,
      title:
        typeof patch.title === 'string' && patch.title.trim()
          ? patch.title.trim().slice(0, 240)
          : current.title,
      description:
        typeof patch.description === 'string'
          ? patch.description.trim().slice(0, 4000)
          : current.description,
      categoryId:
        typeof patch.categoryId === 'string' &&
        SAFE_SHORT_ID_RE.test(patch.categoryId)
          ? patch.categoryId
          : current.categoryId,
      keywords:
        typeof patch.keywords === 'string'
          ? patch.keywords.trim().slice(0, 500)
          : current.keywords,
      featured:
        typeof patch.featured === 'boolean' ? patch.featured : current.featured,
      visible:
        typeof patch.visible === 'boolean' ? patch.visible : current.visible,
      order:
        patch.order !== undefined
          ? clampOrder(patch.order, current.order, 9999)
          : current.order,
      customThumbnail: thumbRef,
    };

    const batch = writeBatch(db);
    batch.update(videoRef, {
      youtubeId: updated.youtubeId,
      youtubeUrl: updated.youtubeUrl,
      title: updated.title,
      description: updated.description,
      categoryId: updated.categoryId,
      keywords: updated.keywords,
      featured: updated.featured,
      visible: updated.visible,
      order: updated.order,
      views: updated.views,
      publishedAt: updated.publishedAt,
      customThumbnail: updated.customThumbnail,
      updatedAt: serverTimestamp(),
    });

    if (newThumbDataUrl) {
      batch.set(doc(db, 'videoThumbnails', id), {
        videoId: id,
        dataUrl: newThumbDataUrl,
        updatedAt: serverTimestamp(),
      });
    } else if (removeOldThumbDoc) {
      batch.delete(doc(db, 'videoThumbnails', id));
    }

    try {
      await batch.commit();
      if (newThumbDataUrl) {
        setCachedThumbnail(id, newThumbDataUrl);
      } else if (removeOldThumbDoc) {
        setCachedThumbnail(id, '');
      }
      return { video: updated };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `videos/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر تحديث بيانات الفيديو.');
      }
    }
  },

  async deleteVideo(id: string): Promise<{ ok: boolean }> {
    if (!SAFE_SHORT_ID_RE.test(id)) {
      throw new Error('معرف الفيديو غير صالح.');
    }
    const batch = writeBatch(db);
    batch.delete(doc(db, 'videos', id));
    batch.delete(doc(db, 'videoThumbnails', id));
    try {
      await batch.commit();
      setCachedThumbnail(id, '');
      return { ok: true };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `videos/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر حذف الفيديو.');
      }
    }
  },

  async createPlaylist(
    payload: Partial<PlaylistItem>
  ): Promise<{ playlist: PlaylistItem }> {
    const cleanPlaylistId = extractYouTubePlaylistId(
      String(payload.playlistId || payload.playlistUrl || '')
    );
    const title = typeof payload.title === 'string' ? payload.title.trim() : '';
    if (!cleanPlaylistId || !title) {
      throw new Error('يرجى توفير رابط قائمة تشغيل YouTube صالح وعنوان للقائمة.');
    }

    const rawCoverCandidate =
      payload.coverVideoId ||
      (payload.playlistUrl &&
      (payload.playlistUrl.includes('v=') ||
        payload.playlistUrl.includes('youtu.be/'))
        ? payload.playlistUrl
        : '');
    const coverVideoId = extractYouTubeId(String(rawCoverCandidate || '')) || '';

    const categoryId =
      typeof payload.categoryId === 'string' &&
      SAFE_SHORT_ID_RE.test(payload.categoryId)
        ? payload.categoryId
        : 'cat-edu';
    const thumb = parseCustomThumbnail(payload.customThumbnail || '');
    const id = makeShortId('pl');
    const publishedAt = new Date().toISOString();

    const playlist: PlaylistItem = {
      id,
      playlistId: cleanPlaylistId,
      playlistUrl: `https://www.youtube.com/playlist?list=${cleanPlaylistId}`,
      coverVideoId,
      title: title.slice(0, 240),
      description:
        typeof payload.description === 'string'
          ? payload.description.trim().slice(0, 4000)
          : '',
      categoryId,
      keywords:
        typeof payload.keywords === 'string'
          ? payload.keywords.trim().slice(0, 500)
          : '',
      featured: Boolean(payload.featured),
      visible: payload.visible !== false,
      order: clampOrder(payload.order, 99, 9999),
      views: Math.max(0, Math.round(Number(payload.views) || 0)),
      publishedAt,
      customThumbnail: thumb.refValue,
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'playlists', id), {
      ...playlist,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (thumb.dataUrl) {
      batch.set(doc(db, 'playlistThumbnails', id), {
        playlistDocId: id,
        dataUrl: thumb.dataUrl,
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      isDatabaseSeeded = true;
      if (thumb.dataUrl) {
        setCachedPlaylistThumbnail(id, thumb.dataUrl);
      }
      return { playlist };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `playlists/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(
          wrapped,
          'تعذر حفظ قائمة التشغيل في قاعدة البيانات.'
        );
      }
    }
  },

  async updatePlaylist(
    id: string,
    patch: Partial<PlaylistItem>,
    existingPlaylist?: PlaylistItem
  ): Promise<{ playlist: PlaylistItem }> {
    if (!SAFE_SHORT_ID_RE.test(id)) {
      throw new Error('معرف قائمة التشغيل غير صالح.');
    }
    const plRef = doc(db, 'playlists', id);
    let current = existingPlaylist;
    if (!current) {
      const snap = await getDoc(plRef).catch((err) =>
        handleFirestoreError(err, OperationType.GET, `playlists/${id}`)
      );
      if (!snap.exists()) {
        throw new Error('قائمة التشغيل غير موجودة.');
      }
      current = docToPlaylist(snap.data(), snap.id);
    }

    let cleanPlaylistId = current.playlistId;
    if (patch.playlistId || patch.playlistUrl) {
      const parsed = extractYouTubePlaylistId(
        String(patch.playlistId || patch.playlistUrl)
      );
      if (!parsed) throw new Error('معرف قائمة تشغيل YouTube غير صالح.');
      cleanPlaylistId = parsed;
    }

    let coverVideoId = current.coverVideoId;
    if (patch.coverVideoId !== undefined) {
      const trimmedCover = String(patch.coverVideoId || '').trim();
      if (!trimmedCover) {
        coverVideoId = '';
      } else {
        const extracted = extractYouTubeId(trimmedCover);
        if (!extracted) throw new Error('معرف فيديو الغلاف غير صالح.');
        coverVideoId = extracted;
      }
    }

    let thumbRef = current.customThumbnail;
    let newThumbDataUrl: string | null = null;
    let removeOldThumbDoc = false;
    if (patch.customThumbnail !== undefined) {
      const parsedThumb = parseCustomThumbnail(patch.customThumbnail);
      thumbRef = parsedThumb.refValue;
      newThumbDataUrl = parsedThumb.dataUrl;
      if (
        current.customThumbnail === FIRESTORE_THUMB_MARKER &&
        thumbRef !== FIRESTORE_THUMB_MARKER
      ) {
        removeOldThumbDoc = true;
      }
    }

    const updated: PlaylistItem = {
      ...current,
      playlistId: cleanPlaylistId,
      playlistUrl: `https://www.youtube.com/playlist?list=${cleanPlaylistId}`,
      coverVideoId,
      title:
        typeof patch.title === 'string' && patch.title.trim()
          ? patch.title.trim().slice(0, 240)
          : current.title,
      description:
        typeof patch.description === 'string'
          ? patch.description.trim().slice(0, 4000)
          : current.description,
      categoryId:
        typeof patch.categoryId === 'string' &&
        SAFE_SHORT_ID_RE.test(patch.categoryId)
          ? patch.categoryId
          : current.categoryId,
      keywords:
        typeof patch.keywords === 'string'
          ? patch.keywords.trim().slice(0, 500)
          : current.keywords,
      featured:
        typeof patch.featured === 'boolean' ? patch.featured : current.featured,
      visible:
        typeof patch.visible === 'boolean' ? patch.visible : current.visible,
      order:
        patch.order !== undefined
          ? clampOrder(patch.order, current.order, 9999)
          : current.order,
      customThumbnail: thumbRef,
    };

    const batch = writeBatch(db);
    batch.update(plRef, {
      playlistId: updated.playlistId,
      playlistUrl: updated.playlistUrl,
      coverVideoId: updated.coverVideoId,
      title: updated.title,
      description: updated.description,
      categoryId: updated.categoryId,
      keywords: updated.keywords,
      featured: updated.featured,
      visible: updated.visible,
      order: updated.order,
      views: updated.views,
      publishedAt: updated.publishedAt,
      customThumbnail: updated.customThumbnail,
      updatedAt: serverTimestamp(),
    });

    if (newThumbDataUrl) {
      batch.set(doc(db, 'playlistThumbnails', id), {
        playlistDocId: id,
        dataUrl: newThumbDataUrl,
        updatedAt: serverTimestamp(),
      });
    } else if (removeOldThumbDoc) {
      batch.delete(doc(db, 'playlistThumbnails', id));
    }

    try {
      await batch.commit();
      if (newThumbDataUrl) {
        setCachedPlaylistThumbnail(id, newThumbDataUrl);
      } else if (removeOldThumbDoc) {
        setCachedPlaylistThumbnail(id, '');
      }
      return { playlist: updated };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `playlists/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر تحديث قائمة التشغيل.');
      }
    }
  },

  async deletePlaylist(id: string): Promise<{ ok: boolean }> {
    if (!SAFE_SHORT_ID_RE.test(id)) {
      throw new Error('معرف قائمة التشغيل غير صالح.');
    }
    const batch = writeBatch(db);
    batch.delete(doc(db, 'playlists', id));
    batch.delete(doc(db, 'playlistThumbnails', id));
    try {
      await batch.commit();
      setCachedPlaylistThumbnail(id, '');
      return { ok: true };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `playlists/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر حذف قائمة التشغيل.');
      }
    }
  },

  async createCategory(payload: {
    name: string;
    order: number;
  }): Promise<{ category: Category }> {
    const name = payload.name.trim().slice(0, 80);
    if (!name) throw new Error('يرجى إدخال اسم القسم.');
    const id = makeShortId('cat');
    const category: Category = {
      id,
      name,
      order: clampOrder(payload.order, 1, 999),
    };
    try {
      await setDoc(doc(db, 'categories', id), {
        ...category,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { category };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `categories/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر إنشاء القسم.');
      }
    }
  },

  async updateCategory(
    id: string,
    patch: Partial<Category>
  ): Promise<{ category: Category }> {
    if (!SAFE_SHORT_ID_RE.test(id)) throw new Error('معرف القسم غير صالح.');
    const ref = doc(db, 'categories', id);
    const snap = await getDoc(ref).catch((err) =>
      handleFirestoreError(err, OperationType.GET, `categories/${id}`)
    );
    if (!snap.exists()) throw new Error('القسم غير موجود.');
    const current = docToCategory(snap.data(), snap.id);
    const updated: Category = {
      id,
      name:
        typeof patch.name === 'string' && patch.name.trim()
          ? patch.name.trim().slice(0, 80)
          : current.name,
      order:
        patch.order !== undefined
          ? clampOrder(patch.order, current.order, 999)
          : current.order,
    };
    try {
      await updateDoc(ref, {
        name: updated.name,
        order: updated.order,
        updatedAt: serverTimestamp(),
      });
      return { category: updated };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `categories/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر تحديث القسم.');
      }
    }
  },

  async deleteCategory(
    id: string,
    allCategories: Category[],
    allVideos: VideoItem[],
    allPlaylists: PlaylistItem[] = []
  ): Promise<{ ok: boolean; videos: VideoItem[]; playlists: PlaylistItem[] }> {
    const remaining = allCategories.filter((c) => c.id !== id);
    if (remaining.length < 1) {
      throw new Error('يجب الإبقاء على قسم واحد على الأقل في المنصة.');
    }
    const fallbackCatId = remaining[0].id;
    const ops: BatchOp[] = [];
    const updatedVideos = allVideos.map((v) => {
      if (v.categoryId === id) {
        ops.push((batch) =>
          batch.update(doc(db, 'videos', v.id), {
            categoryId: fallbackCatId,
            updatedAt: serverTimestamp(),
          })
        );
        return { ...v, categoryId: fallbackCatId };
      }
      return v;
    });
    const updatedPlaylists = allPlaylists.map((pl) => {
      if (pl.categoryId === id) {
        ops.push((batch) =>
          batch.update(doc(db, 'playlists', pl.id), {
            categoryId: fallbackCatId,
            updatedAt: serverTimestamp(),
          })
        );
        return { ...pl, categoryId: fallbackCatId };
      }
      return pl;
    });
    ops.push((batch) => batch.delete(doc(db, 'categories', id)));
    try {
      await commitBatchedOps(ops);
      return { ok: true, videos: updatedVideos, playlists: updatedPlaylists };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `categories/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر حذف القسم.');
      }
    }
  },

  async updateMessage(
    id: string,
    patch: Partial<ContactMessage>,
    existingMsg?: ContactMessage
  ): Promise<{ message: ContactMessage }> {
    if (!SAFE_SHORT_ID_RE.test(id)) throw new Error('معرف الرسالة غير صالح.');
    const ref = doc(db, 'messages', id);
    let current = existingMsg;
    if (!current) {
      const snap = await getDoc(ref).catch((err) =>
        handleFirestoreError(err, OperationType.GET, `messages/${id}`)
      );
      if (!snap.exists()) throw new Error('الرسالة غير موجودة.');
      current = docToMessage(snap.data(), snap.id);
    }
    const updated: ContactMessage = {
      ...current,
      read: typeof patch.read === 'boolean' ? patch.read : current.read,
      archived:
        typeof patch.archived === 'boolean' ? patch.archived : current.archived,
    };
    try {
      await updateDoc(ref, {
        read: updated.read,
        archived: updated.archived,
        updatedAt: serverTimestamp(),
      });
      return { message: updated };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `messages/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر تحديث حالة الرسالة.');
      }
    }
  },

  async replyMessage(
    id: string,
    text: string,
    adminName: string,
    existingMsg?: ContactMessage
  ): Promise<{ message: ContactMessage }> {
    const cleanText = text.trim().slice(0, 2000);
    if (!cleanText) throw new Error('يرجى كتابة نص الرد.');
    const ref = doc(db, 'messages', id);
    let current = existingMsg;
    if (!current) {
      const snap = await getDoc(ref).catch((err) =>
        handleFirestoreError(err, OperationType.GET, `messages/${id}`)
      );
      if (!snap.exists()) throw new Error('الرسالة غير موجودة.');
      current = docToMessage(snap.data(), snap.id);
    }
    if (current.replies.length >= 50) {
      throw new Error('تم بلوغ الحد الأقصى للردود على هذه الرسالة (50 رداً).');
    }
    const reply: MessageReply = {
      by: adminName.trim().slice(0, 64) || 'الإدارة',
      text: cleanText,
      at: new Date().toISOString(),
    };
    const nextReplies = [...current.replies, reply];
    try {
      await updateDoc(ref, {
        replies: nextReplies,
        read: true,
        updatedAt: serverTimestamp(),
      });
      return { message: { ...current, replies: nextReplies, read: true } };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `messages/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر حفظ الرد.');
      }
    }
  },

  async deleteMessage(id: string): Promise<{ ok: boolean }> {
    if (!SAFE_SHORT_ID_RE.test(id)) throw new Error('معرف الرسالة غير صالح.');
    try {
      await deleteDoc(doc(db, 'messages', id));
      return { ok: true };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `messages/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر حذف الرسالة.');
      }
    }
  },

  async saveSettings(
    settings: SiteSettings
  ): Promise<{ settings: SiteSettings }> {
    const clean = sanitizeSettingsInput(settings);
    try {
      await setDoc(doc(db, 'settings', 'main'), {
        ...clean,
        seeded: true,
        updatedAt: serverTimestamp(),
      });
      isDatabaseSeeded = true;
      return { settings: clean };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'settings/main');
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر حفظ إعدادات الموقع.');
      }
    }
  },

  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean }> {
    const user = auth.currentUser;
    if (!user || !user.email) {
      throw new Error('يرجى تسجيل الدخول أولاً.');
    }
    if (!api.isPasswordAuthUser()) {
      throw new Error(
        'لا يمكن تغيير كلمة المرور مباشرة لهذا النوع من الحسابات.'
      );
    }
    if (newPassword.length < 8) {
      throw new Error('يجب أن تكون كلمة المرور الجديدة 8 أحرف على الأقل.');
    }
    try {
      const cred = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, cred);
      await updatePassword(user, newPassword);
      return { ok: true };
    } catch (err) {
      throw mapFirebaseAuthError(err);
    }
  },

  async createAdmin(payload: {
    email: string;
    username: string;
    role: string;
  }): Promise<{ admin: AdminProfile }> {
    const email = payload.email.trim().toLowerCase();
    const username = payload.username.trim().slice(0, 64);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      throw new Error('يرجى إدخال بريد إلكتروني صحيح للمشرف.');
    }
    if (username.length < 2) {
      throw new Error('يرجى إدخال اسم المشرف (حرفان على الأقل).');
    }
    const id = emailToDocId(email).slice(0, 128);
    const role = payload.role === 'مدير عام' ? 'مدير عام' : 'مشرف محتوى';
    const docData = {
      id,
      email,
      username,
      role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const adminRef = doc(db, 'admins', id);
    try {
      const existingSnap = await getDoc(adminRef);
      if (existingSnap.exists()) {
        await updateDoc(adminRef, {
          username,
          role,
          updatedAt: serverTimestamp(),
        });
        const prev = existingSnap.data();
        return {
          admin: {
            id,
            email: typeof prev.email === 'string' ? prev.email : email,
            username,
            role,
            createdAt: toSafeIso(prev.createdAt),
          },
        };
      }
      await setDoc(adminRef, docData);
      return {
        admin: {
          id,
          email,
          username,
          role,
          createdAt: new Date().toISOString(),
        },
      };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `admins/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر إضافة المشرف.');
      }
    }
  },

  async deleteAdmin(id: string): Promise<{ ok: boolean }> {
    if (!id || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      throw new Error('معرف المشرف غير صالح.');
    }
    try {
      await deleteDoc(doc(db, 'admins', id));
      return { ok: true };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `admins/${id}`);
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر حذف المشرف.');
      }
    }
  },

  async prepareBackupVideos(videos: VideoItem[]): Promise<VideoItem[]> {
    return Promise.all(
      videos.map(async (v) => {
        if (v.customThumbnail === FIRESTORE_THUMB_MARKER) {
          const dataUrl = await getVideoThumbnail(v.id);
          return { ...v, customThumbnail: dataUrl || '' };
        }
        return v;
      })
    );
  },

  async prepareBackupPlaylists(
    playlists: PlaylistItem[]
  ): Promise<PlaylistItem[]> {
    return Promise.all(
      playlists.map(async (pl) => {
        if (pl.customThumbnail === FIRESTORE_THUMB_MARKER) {
          const dataUrl = await getPlaylistThumbnail(pl.id);
          return { ...pl, customThumbnail: dataUrl || '' };
        }
        return pl;
      })
    );
  },

  async restoreBackup(
    backup: BackupPayload,
    currentState: {
      settings: SiteSettings;
      categories: Category[];
      videos: VideoItem[];
      playlists?: PlaylistItem[];
      messages: ContactMessage[];
    }
  ): Promise<{
    settings: SiteSettings;
    categories: Category[];
    videos: VideoItem[];
    playlists: PlaylistItem[];
    messages: ContactMessage[];
  }> {
    if (!backup || typeof backup !== 'object') {
      throw new Error('ملف النسخة الاحتياطية غير صالح.');
    }
    const nextSettings = backup.settings
      ? sanitizeSettingsInput(backup.settings, currentState.settings)
      : currentState.settings;

    const nextCategories: Category[] = [];
    const seenCatIds = new Set<string>();
    if (Array.isArray(backup.categories) && backup.categories.length > 0) {
      for (const rawCat of backup.categories.slice(0, 50)) {
        if (
          rawCat &&
          typeof rawCat.name === 'string' &&
          rawCat.name.trim()
        ) {
          const safeId =
            typeof rawCat.id === 'string' && SAFE_SHORT_ID_RE.test(rawCat.id)
              ? rawCat.id
              : makeShortId('cat');
          if (seenCatIds.has(safeId)) continue;
          seenCatIds.add(safeId);
          nextCategories.push({
            id: safeId,
            name: rawCat.name.trim().slice(0, 80),
            order: clampOrder(rawCat.order, nextCategories.length + 1, 999),
          });
        }
      }
    }
    const finalCategories =
      nextCategories.length > 0 ? nextCategories : currentState.categories;

    const nextVideos: VideoItem[] = [];
    const seenVidIds = new Set<string>();
    const thumbWrites: { videoId: string; dataUrl: string }[] = [];
    if (Array.isArray(backup.videos)) {
      for (const rawVid of backup.videos.slice(0, 150)) {
        const cleanId = extractYouTubeId(
          String(rawVid?.youtubeId || rawVid?.youtubeUrl || '')
        );
        if (
          !cleanId ||
          typeof rawVid?.title !== 'string' ||
          !rawVid.title.trim()
        ) {
          continue;
        }
        const safeId =
          typeof rawVid.id === 'string' && SAFE_SHORT_ID_RE.test(rawVid.id)
            ? rawVid.id
            : makeShortId('vid');
        if (seenVidIds.has(safeId)) continue;
        seenVidIds.add(safeId);
        let refValue = '';
        try {
          const parsedThumb = parseCustomThumbnail(
            rawVid.customThumbnail || ''
          );
          if (parsedThumb.dataUrl) {
            refValue = FIRESTORE_THUMB_MARKER;
            thumbWrites.push({ videoId: safeId, dataUrl: parsedThumb.dataUrl });
          } else if (parsedThumb.refValue !== FIRESTORE_THUMB_MARKER) {
            refValue = parsedThumb.refValue;
          }
        } catch {
          refValue = '';
        }
        nextVideos.push({
          id: safeId,
          youtubeId: cleanId,
          youtubeUrl: `https://www.youtube.com/watch?v=${cleanId}`,
          title: rawVid.title.trim().slice(0, 240),
          description:
            typeof rawVid.description === 'string'
              ? rawVid.description.trim().slice(0, 4000)
              : '',
          categoryId:
            typeof rawVid.categoryId === 'string' &&
            finalCategories.some((c) => c.id === rawVid.categoryId)
              ? rawVid.categoryId
              : finalCategories[0].id,
          keywords:
            typeof rawVid.keywords === 'string'
              ? rawVid.keywords.trim().slice(0, 500)
              : '',
          featured: Boolean(rawVid.featured),
          visible: rawVid.visible !== false,
          order: clampOrder(rawVid.order, nextVideos.length + 1, 9999),
          views: Math.max(0, Math.round(Number(rawVid.views) || 0)),
          publishedAt: toSafeIso(rawVid.publishedAt),
          customThumbnail: refValue,
        });
      }
    }
    const finalVideos = Array.isArray(backup.videos)
      ? nextVideos
      : currentState.videos.map((v) =>
          finalCategories.some((c) => c.id === v.categoryId)
            ? v
            : { ...v, categoryId: finalCategories[0].id }
        );

    const existingPlaylists = currentState.playlists || [];
    const nextPlaylists: PlaylistItem[] = [];
    const seenPlIds = new Set<string>();
    const plThumbWrites: { playlistDocId: string; dataUrl: string }[] = [];
    if (Array.isArray(backup.playlists)) {
      for (const rawPl of backup.playlists.slice(0, 150)) {
        const cleanPlaylistId = extractYouTubePlaylistId(
          String(rawPl?.playlistId || rawPl?.playlistUrl || '')
        );
        if (
          !cleanPlaylistId ||
          typeof rawPl?.title !== 'string' ||
          !rawPl.title.trim()
        ) {
          continue;
        }
        const safeId =
          typeof rawPl.id === 'string' && SAFE_SHORT_ID_RE.test(rawPl.id)
            ? rawPl.id
            : makeShortId('pl');
        if (seenPlIds.has(safeId)) continue;
        seenPlIds.add(safeId);
        const coverVideoId =
          typeof rawPl.coverVideoId === 'string'
            ? extractYouTubeId(rawPl.coverVideoId) || ''
            : '';
        let refValue = '';
        try {
          const parsedThumb = parseCustomThumbnail(
            rawPl.customThumbnail || ''
          );
          if (parsedThumb.dataUrl) {
            refValue = FIRESTORE_THUMB_MARKER;
            plThumbWrites.push({
              playlistDocId: safeId,
              dataUrl: parsedThumb.dataUrl,
            });
          } else if (parsedThumb.refValue !== FIRESTORE_THUMB_MARKER) {
            refValue = parsedThumb.refValue;
          }
        } catch {
          refValue = '';
        }
        nextPlaylists.push({
          id: safeId,
          playlistId: cleanPlaylistId,
          playlistUrl: `https://www.youtube.com/playlist?list=${cleanPlaylistId}`,
          coverVideoId,
          title: rawPl.title.trim().slice(0, 240),
          description:
            typeof rawPl.description === 'string'
              ? rawPl.description.trim().slice(0, 4000)
              : '',
          categoryId:
            typeof rawPl.categoryId === 'string' &&
            finalCategories.some((c) => c.id === rawPl.categoryId)
              ? rawPl.categoryId
              : finalCategories[0].id,
          keywords:
            typeof rawPl.keywords === 'string'
              ? rawPl.keywords.trim().slice(0, 500)
              : '',
          featured: Boolean(rawPl.featured),
          visible: rawPl.visible !== false,
          order: clampOrder(rawPl.order, nextPlaylists.length + 1, 9999),
          views: Math.max(0, Math.round(Number(rawPl.views) || 0)),
          publishedAt: toSafeIso(rawPl.publishedAt),
          customThumbnail: refValue,
        });
      }
    }
    const finalPlaylists = Array.isArray(backup.playlists)
      ? nextPlaylists
      : existingPlaylists.map((pl) =>
          finalCategories.some((c) => c.id === pl.categoryId)
            ? pl
            : { ...pl, categoryId: finalCategories[0].id }
        );

    const ops: BatchOp[] = [];
    ops.push((batch) =>
      batch.set(doc(db, 'settings', 'main'), {
        ...nextSettings,
        seeded: true,
        updatedAt: serverTimestamp(),
      })
    );
    const existingCatIds = new Set(currentState.categories.map((c) => c.id));
    for (const cat of finalCategories) {
      const catRef = doc(db, 'categories', cat.id);
      if (existingCatIds.has(cat.id)) {
        ops.push((batch) =>
          batch.update(catRef, {
            name: cat.name,
            order: cat.order,
            updatedAt: serverTimestamp(),
          })
        );
      } else {
        ops.push((batch) =>
          batch.set(catRef, {
            ...cat,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
    }
    const existingVidMap = new Map(currentState.videos.map((v) => [v.id, v]));
    const removedThumbIds: string[] = [];
    for (const vid of finalVideos) {
      const vidRef = doc(db, 'videos', vid.id);
      const prevVid = existingVidMap.get(vid.id);
      if (prevVid) {
        ops.push((batch) =>
          batch.update(vidRef, {
            youtubeId: vid.youtubeId,
            youtubeUrl: vid.youtubeUrl,
            title: vid.title,
            description: vid.description,
            categoryId: vid.categoryId,
            keywords: vid.keywords,
            featured: vid.featured,
            visible: vid.visible,
            order: vid.order,
            views: vid.views,
            publishedAt: vid.publishedAt,
            customThumbnail: vid.customThumbnail,
            updatedAt: serverTimestamp(),
          })
        );
        if (
          prevVid.customThumbnail === FIRESTORE_THUMB_MARKER &&
          vid.customThumbnail !== FIRESTORE_THUMB_MARKER
        ) {
          ops.push((batch) => batch.delete(doc(db, 'videoThumbnails', vid.id)));
          removedThumbIds.push(vid.id);
        }
      } else {
        ops.push((batch) =>
          batch.set(vidRef, {
            ...vid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
    }
    for (const tw of thumbWrites) {
      ops.push((batch) =>
        batch.set(doc(db, 'videoThumbnails', tw.videoId), {
          videoId: tw.videoId,
          dataUrl: tw.dataUrl,
          updatedAt: serverTimestamp(),
        })
      );
    }
    for (const oldVid of currentState.videos) {
      if (!finalVideos.some((v) => v.id === oldVid.id)) {
        ops.push((batch) => batch.delete(doc(db, 'videos', oldVid.id)));
        ops.push((batch) => batch.delete(doc(db, 'videoThumbnails', oldVid.id)));
        removedThumbIds.push(oldVid.id);
      }
    }

    const existingPlMap = new Map(existingPlaylists.map((p) => [p.id, p]));
    const removedPlThumbIds: string[] = [];
    for (const pl of finalPlaylists) {
      const plRef = doc(db, 'playlists', pl.id);
      const prevPl = existingPlMap.get(pl.id);
      if (prevPl) {
        ops.push((batch) =>
          batch.update(plRef, {
            playlistId: pl.playlistId,
            playlistUrl: pl.playlistUrl,
            coverVideoId: pl.coverVideoId,
            title: pl.title,
            description: pl.description,
            categoryId: pl.categoryId,
            keywords: pl.keywords,
            featured: pl.featured,
            visible: pl.visible,
            order: pl.order,
            views: pl.views,
            publishedAt: pl.publishedAt,
            customThumbnail: pl.customThumbnail,
            updatedAt: serverTimestamp(),
          })
        );
        if (
          prevPl.customThumbnail === FIRESTORE_THUMB_MARKER &&
          pl.customThumbnail !== FIRESTORE_THUMB_MARKER
        ) {
          ops.push((batch) =>
            batch.delete(doc(db, 'playlistThumbnails', pl.id))
          );
          removedPlThumbIds.push(pl.id);
        }
      } else {
        ops.push((batch) =>
          batch.set(plRef, {
            ...pl,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
    }
    for (const tw of plThumbWrites) {
      ops.push((batch) =>
        batch.set(doc(db, 'playlistThumbnails', tw.playlistDocId), {
          playlistDocId: tw.playlistDocId,
          dataUrl: tw.dataUrl,
          updatedAt: serverTimestamp(),
        })
      );
    }
    for (const oldPl of existingPlaylists) {
      if (!finalPlaylists.some((p) => p.id === oldPl.id)) {
        ops.push((batch) => batch.delete(doc(db, 'playlists', oldPl.id)));
        ops.push((batch) =>
          batch.delete(doc(db, 'playlistThumbnails', oldPl.id))
        );
        removedPlThumbIds.push(oldPl.id);
      }
    }

    for (const oldCat of currentState.categories) {
      if (!finalCategories.some((c) => c.id === oldCat.id)) {
        ops.push((batch) => batch.delete(doc(db, 'categories', oldCat.id)));
      }
    }

    try {
      await commitBatchedOps(ops);
      isDatabaseSeeded = true;
      for (const removedId of removedThumbIds) {
        setCachedThumbnail(removedId, '');
      }
      for (const tw of thumbWrites) {
        setCachedThumbnail(tw.videoId, tw.dataUrl);
      }
      for (const removedPlId of removedPlThumbIds) {
        setCachedPlaylistThumbnail(removedPlId, '');
      }
      for (const tw of plThumbWrites) {
        setCachedPlaylistThumbnail(tw.playlistDocId, tw.dataUrl);
      }
      return {
        settings: nextSettings,
        categories: finalCategories,
        videos: finalVideos,
        playlists: finalPlaylists,
        messages: currentState.messages,
      };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'settings/main');
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر استيراد النسخة الاحتياطية.');
      }
    }
  },

  async resetDefaults(currentState: {
    categories: Category[];
    videos: VideoItem[];
    playlists?: PlaylistItem[];
  }): Promise<{
    settings: SiteSettings;
    categories: Category[];
    videos: VideoItem[];
    playlists: PlaylistItem[];
  }> {
    const ops: BatchOp[] = [];
    ops.push((batch) =>
      batch.set(doc(db, 'settings', 'main'), {
        ...INITIAL_SETTINGS,
        seeded: true,
        updatedAt: serverTimestamp(),
      })
    );
    const initialCatIds = new Set(INITIAL_CATEGORIES.map((c) => c.id));
    const existingCatIds = new Set(currentState.categories.map((c) => c.id));
    for (const cat of INITIAL_CATEGORIES) {
      const catRef = doc(db, 'categories', cat.id);
      if (existingCatIds.has(cat.id)) {
        ops.push((batch) =>
          batch.update(catRef, {
            name: cat.name,
            order: cat.order,
            updatedAt: serverTimestamp(),
          })
        );
      } else {
        ops.push((batch) =>
          batch.set(catRef, {
            ...cat,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
    }
    const initialVidIds = new Set(INITIAL_VIDEOS.map((v) => v.id));
    const existingVidIds = new Set(currentState.videos.map((v) => v.id));
    for (const vid of INITIAL_VIDEOS) {
      const vidRef = doc(db, 'videos', vid.id);
      if (existingVidIds.has(vid.id)) {
        ops.push((batch) =>
          batch.update(vidRef, {
            youtubeId: vid.youtubeId,
            youtubeUrl: vid.youtubeUrl,
            title: vid.title,
            description: vid.description,
            categoryId: vid.categoryId,
            keywords: vid.keywords,
            featured: vid.featured,
            visible: vid.visible,
            order: vid.order,
            views: vid.views,
            publishedAt: vid.publishedAt,
            customThumbnail: vid.customThumbnail,
            updatedAt: serverTimestamp(),
          })
        );
      } else {
        ops.push((batch) =>
          batch.set(vidRef, {
            ...vid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }
    }
    for (const oldVid of currentState.videos) {
      if (!initialVidIds.has(oldVid.id)) {
        ops.push((batch) => batch.delete(doc(db, 'videos', oldVid.id)));
      }
      if (oldVid.customThumbnail === FIRESTORE_THUMB_MARKER) {
        ops.push((batch) => batch.delete(doc(db, 'videoThumbnails', oldVid.id)));
      }
    }
    for (const oldPl of currentState.playlists || []) {
      ops.push((batch) => batch.delete(doc(db, 'playlists', oldPl.id)));
      if (oldPl.customThumbnail === FIRESTORE_THUMB_MARKER) {
        ops.push((batch) =>
          batch.delete(doc(db, 'playlistThumbnails', oldPl.id))
        );
      }
    }
    for (const oldCat of currentState.categories) {
      if (!initialCatIds.has(oldCat.id)) {
        ops.push((batch) => batch.delete(doc(db, 'categories', oldCat.id)));
      }
    }
    try {
      await commitBatchedOps(ops);
      isDatabaseSeeded = true;
      thumbnailCache.clear();
      playlistThumbnailCache.clear();
      return {
        settings: INITIAL_SETTINGS,
        categories: INITIAL_CATEGORIES,
        videos: INITIAL_VIDEOS,
        playlists: [],
      };
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'settings/main');
      } catch (wrapped) {
        throw toFriendlyUserError(wrapped, 'تعذر استعادة البيانات الافتراضية.');
      }
    }
  },
};
