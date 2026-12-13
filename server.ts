import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  INITIAL_CATEGORIES,
  INITIAL_SETTINGS,
  INITIAL_VIDEOS,
} from './src/data/defaults.ts';
import type {
  AdminProfile,
  Category,
  ContactMessage,
  SiteSettings,
  VideoItem,
} from './src/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_PATH = path.resolve(DATA_DIR, 'sudantube-db.json');

// Session signing key stays strictly in server memory (never written to disk)
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface StoredAdmin extends AdminProfile {
  passwordHash: string;
  salt: string;
}

interface DatabaseSchema {
  settings: SiteSettings;
  categories: Category[];
  videos: VideoItem[];
  messages: ContactMessage[];
  admins: StoredAdmin[];
}

function getEnvPasscode(): string {
  return process.env.ADMIN_PASSCODE?.trim() || '';
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPassword(password: string, salt?: string) {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash };
}

function verifyPassword(password: string, salt: string, expectedHash: string) {
  const { hash } = hashPassword(password, salt);
  const hashBuf = Buffer.from(hash, 'hex');
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (hashBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(hashBuf, expectedBuf);
}

function createInitialDb(): DatabaseSchema {
  return {
    settings: { ...INITIAL_SETTINGS },
    categories: INITIAL_CATEGORIES.map((c) => ({ ...c })),
    videos: INITIAL_VIDEOS.map((v) => ({ ...v })),
    messages: [],
    admins: [],
  };
}

function loadDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    const initial = createInitialDb();
    return {
      settings: { ...initial.settings, ...(parsed.settings || {}) },
      categories: Array.isArray(parsed.categories)
        ? parsed.categories
        : initial.categories,
      videos: Array.isArray(parsed.videos) ? parsed.videos : initial.videos,
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      admins: Array.isArray(parsed.admins) ? parsed.admins : [],
    };
  } catch {
    const initial = createInitialDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

let db: DatabaseSchema = loadDb();

function saveDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

// Revoked token registry (jti -> exp timestamp)
const revokedTokens = new Map<string, number>();

function cleanupRevokedTokens() {
  const now = Date.now();
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp <= now) revokedTokens.delete(jti);
  }
}

interface TokenPayload {
  jti: string;
  adminId: string;
  username: string;
  role: string;
  exp: number;
}

function signToken(admin: AdminProfile): string {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12 hours
  const payloadObj: TokenPayload = {
    jti: crypto.randomBytes(16).toString('hex'),
    adminId: admin.id,
    username: admin.username,
    role: admin.role,
    exp,
  };
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token?: string | null): AdminProfile | null {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    if (!decoded.jti || revokedTokens.has(decoded.jti)) return null;

    if (decoded.adminId === 'env-admin' && getEnvPasscode()) {
      return {
        id: 'env-admin',
        username: decoded.username || 'admin',
        role: 'مدير عام',
      };
    }

    const found = db.admins.find((a) => a.id === decoded.adminId);
    return found ? sanitizeAdmin(found) : null;
  } catch {
    return null;
  }
}

function revokeToken(token?: string | null) {
  if (!token || !token.includes('.')) return;
  const [payload] = token.split('.');
  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as Partial<TokenPayload>;
    if (decoded.jti && decoded.exp) {
      cleanupRevokedTokens();
      revokedTokens.set(decoded.jti, decoded.exp);
    }
  } catch {
    // ignore malformed token
  }
}

function sanitizeAdmin(admin: StoredAdmin): AdminProfile {
  return {
    id: admin.id,
    username: admin.username,
    role: admin.role,
    createdAt: admin.createdAt,
  };
}

function extractTokenFromReq(req: express.Request): string | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const token = extractTokenFromReq(req);
  const admin = verifyToken(token);
  if (!admin) {
    res.status(401).json({ error: 'غير مصرح. يرجى تسجيل الدخول.' });
    return;
  }
  (req as express.Request & { admin: AdminProfile }).admin = admin;
  next();
}

function extractYouTubeIdServer(input: string): string | null {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /[?&]v=([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = trimmed.match(p);
    if (m && m[1]) return m[1];
  }
  return null;
}

function sanitizeThumbnailUrl(input: unknown): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (trimmed.length > 2_500_000) {
    throw new Error('حجم الصورة المصغرة يتجاوز الحد المسموح.');
  }
  // Allow only safe raster data URLs (never SVG)
  if (
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(
      trimmed
    )
  ) {
    return trimmed;
  }
  // Allow local relative asset paths
  if (
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/src/assets/')
  ) {
    return trimmed;
  }
  // Allow http(s) URLs only (blocks javascript:, vbscript:, data:text/html, etc.)
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // invalid URL
  }
  throw new Error(
    'رابط الصورة المصغرة غير صالح. يُسمح فقط بروابط HTTPS أو صور PNG/JPG/WebP.'
  );
}

function stripUnsafeKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripUnsafeKeys);
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') {
        continue;
      }
      out[k] = stripUnsafeKeys(v);
    }
    return out;
  }
  return value;
}

// Sliding window rate limiter
interface RateBucket {
  timestamps: number[];
}

function createRateLimiter(maxRequests: number, windowMs: number) {
  const store = new Map<string, RateBucket>();
  return (key: string): boolean => {
    const now = Date.now();
    const bucket = store.get(key) || { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);
    if (bucket.timestamps.length >= maxRequests) {
      store.set(key, bucket);
      return false;
    }
    bucket.timestamps.push(now);
    store.set(key, bucket);
    if (store.size > 5000) {
      for (const [k, b] of store.entries()) {
        if (b.timestamps.every((t) => now - t >= windowMs)) {
          store.delete(k);
        }
      }
    }
    return true;
  };
}

const authLimiter = createRateLimiter(8, 15 * 60 * 1000);
const messageLimiter = createRateLimiter(5, 10 * 60 * 1000);
const viewLimiter = createRateLimiter(30, 60 * 1000);
const viewDedupe = new Map<string, number>();

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  // Sanitize incoming JSON bodies against prototype pollution
  app.use((req, _res, next) => {
    if (req.body && typeof req.body === 'object') {
      req.body = stripUnsafeKeys(req.body);
    }
    next();
  });

  // Security headers across all responses
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=()'
    );
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' https://i.ytimg.com https://*.ytimg.com https: data: blob:",
        "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://kempt-inscriber-4f6jr.firebaseapp.com https://accounts.google.com",
        "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://noembed.com https://www.youtube.com",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ')
    );
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });

  // Same-origin enforcement on state-changing API requests
  app.use('/api', (req, res, next) => {
    if (
      req.method === 'POST' ||
      req.method === 'PUT' ||
      req.method === 'PATCH' ||
      req.method === 'DELETE'
    ) {
      const origin = req.headers.origin;
      if (origin) {
        try {
          const originHost = new URL(origin).host.toLowerCase();
          const forwardedHost = String(
            req.headers['x-forwarded-host'] || req.headers.host || ''
          )
            .split(',')[0]
            .trim()
            .toLowerCase();
          const appUrlHost = process.env.APP_URL
            ? new URL(process.env.APP_URL).host.toLowerCase()
            : '';

          if (
            originHost !== forwardedHost &&
            (!appUrlHost || originHost !== appUrlHost)
          ) {
            res.status(403).json({ error: 'تم حظر الطلب من مصدر غير موثوق.' });
            return;
          }
        } catch {
          res.status(403).json({ error: 'تم حظر الطلب من مصدر غير صالح.' });
          return;
        }
      }
    }
    next();
  });

  // Public bootstrap endpoint
  app.get('/api/bootstrap', (req, res) => {
    const token = extractTokenFromReq(req);
    const admin = verifyToken(token);
    const needsAdminSetup = db.admins.length === 0 && !getEnvPasscode();
    res.json({
      settings: db.settings,
      categories: db.categories,
      videos: db.videos.filter((v) => v.visible !== false),
      admin,
      needsAdminSetup,
    });
  });

  // Increment video views with rate limit & deduplication
  app.post('/api/videos/:id/view', (req, res) => {
    const ip = getClientIp(req);
    if (!viewLimiter(ip)) {
      res.status(429).json({ error: 'تم تجاوز حد الطلبات.' });
      return;
    }
    const vid = db.videos.find((v) => v.id === req.params.id);
    if (!vid) {
      res.status(404).json({ error: 'الفيديو غير موجود.' });
      return;
    }
    const dedupeKey = `${ip}:${vid.id}`;
    const now = Date.now();
    const lastView = viewDedupe.get(dedupeKey) || 0;
    if (now - lastView >= 60_000) {
      vid.views = (Number(vid.views) || 0) + 1;
      viewDedupe.set(dedupeKey, now);
      if (viewDedupe.size > 10_000) {
        for (const [k, t] of viewDedupe.entries()) {
          if (now - t >= 60_000) viewDedupe.delete(k);
        }
      }
      saveDb();
    }
    res.json({ views: vid.views });
  });

  // Public contact message submission with rate limiting
  app.post('/api/messages', (req, res) => {
    const ip = getClientIp(req);
    if (!messageLimiter(ip)) {
      res.status(429).json({
        error: 'تم إرسال عدة رسائل مؤخراً. يرجى الانتظار قليلاً ثم المحاولة.',
      });
      return;
    }
    const { senderName, contactInfo, subject, body } = req.body || {};
    if (
      typeof senderName !== 'string' ||
      !senderName.trim() ||
      typeof body !== 'string' ||
      !body.trim()
    ) {
      res.status(400).json({ error: 'يرجى إدخال الاسم ونص الرسالة.' });
      return;
    }
    const newMsg: ContactMessage = {
      id: `msg-${Date.now()}`,
      senderName: senderName.trim().slice(0, 120),
      contactInfo:
        typeof contactInfo === 'string' ? contactInfo.trim().slice(0, 160) : '',
      subject:
        typeof subject === 'string' && subject.trim()
          ? subject.trim().slice(0, 160)
          : 'رسالة عامة من زائر',
      body: body.trim().slice(0, 4000),
      read: false,
      archived: false,
      replies: [],
      createdAt: new Date().toISOString(),
    };
    db.messages.unshift(newMsg);
    saveDb();
    res.status(201).json({ ok: true, id: newMsg.id });
  });

  // One-time first-run admin setup (atomically locked after first admin exists)
  app.post('/api/auth/setup-admin', (req, res) => {
    const ip = getClientIp(req);
    if (!authLimiter(ip)) {
      res.status(429).json({
        error: 'محاولات كثيرة جداً. يرجى الانتظار 15 دقيقة ثم إعادة المحاولة.',
      });
      return;
    }
    if (db.admins.length > 0 || getEnvPasscode()) {
      res.status(403).json({ error: 'تم إعداد حساب الإدارة مسبقاً.' });
      return;
    }
    const { username, password } = req.body || {};
    if (
      typeof username !== 'string' ||
      !/^[a-zA-Z0-9._-]{3,32}$/.test(username.trim())
    ) {
      res.status(400).json({
        error:
          'اسم المستخدم يجب أن يكون بين 3 و32 حرفاً (أحرف إنجليزية وأرقام فقط).',
      });
      return;
    }
    if (typeof password !== 'string' || password.length < 8) {
      res.status(400).json({
        error: 'يجب أن تكون كلمة المرور 8 أحرف على الأقل.',
      });
      return;
    }
    const creds = hashPassword(password);
    const created: StoredAdmin = {
      id: `adm-${Date.now()}`,
      username: username.trim(),
      role: 'مدير عام',
      salt: creds.salt,
      passwordHash: creds.hash,
      createdAt: new Date().toISOString(),
    };
    db.admins.push(created);
    saveDb();
    const profile = sanitizeAdmin(created);
    const token = signToken(profile);
    res.status(201).json({ token, admin: profile });
  });

  // Auth login with rate limiting
  app.post('/api/auth/login', (req, res) => {
    const ip = getClientIp(req);
    if (!authLimiter(ip)) {
      res.status(429).json({
        error: 'محاولات دخول كثيرة جداً. يرجى الانتظار 15 دقيقة ثم المحاولة.',
      });
      return;
    }
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'يرجى إدخال اسم المستخدم وكلمة المرور.' });
      return;
    }

    const cleanUser = username.trim();
    const envPasscode = getEnvPasscode();

    // If ADMIN_PASSCODE secret is configured in server environment, verify against it first
    if (
      envPasscode &&
      cleanUser.toLowerCase() === 'admin' &&
      constantTimeStringMatch(password, envPasscode)
    ) {
      const profile: AdminProfile = {
        id: 'env-admin',
        username: 'admin',
        role: 'مدير عام',
      };
      const token = signToken(profile);
      res.json({ token, admin: profile });
      return;
    }

    const found = db.admins.find(
      (a) => a.username.toLowerCase() === cleanUser.toLowerCase()
    );
    if (!found || !verifyPassword(password, found.salt, found.passwordHash)) {
      res.status(401).json({
        error:
          'بيانات الدخول غير صحيحة. يرجى التحقق من اسم المستخدم وكلمة المرور.',
      });
      return;
    }
    const profile = sanitizeAdmin(found);
    const token = signToken(profile);
    res.json({ token, admin: profile });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractTokenFromReq(req);
    revokeToken(token);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAdmin, (req, res) => {
    const admin = (req as express.Request & { admin: AdminProfile }).admin;
    res.json({ admin });
  });

  // Admin full dashboard state
  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    res.json({
      settings: db.settings,
      categories: db.categories,
      videos: db.videos,
      messages: db.messages,
      admins: db.admins.map(sanitizeAdmin),
    });
  });

  // Fetch YouTube oEmbed metadata for admin video form (strictly validated 11-char ID -> fixed host)
  app.get('/api/youtube/meta', requireAdmin, async (req, res) => {
    const rawId = String(req.query.id || '');
    const cleanId = extractYouTubeIdServer(rawId);
    if (!cleanId) {
      res.status(400).json({ error: 'معرف YouTube غير صالح.' });
      return;
    }
    try {
      const target = `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${cleanId}`
      )}&format=json`;
      const resp = await fetch(target);
      if (!resp.ok) {
        res.status(404).json({ error: 'تعذر جلب بيانات الفيديو من YouTube.' });
        return;
      }
      const data = (await resp.json()) as {
        title?: string;
        author_name?: string;
      };
      res.json({
        youtubeId: cleanId,
        title: typeof data.title === 'string' ? data.title.slice(0, 240) : '',
        authorName:
          typeof data.author_name === 'string'
            ? data.author_name.slice(0, 120)
            : '',
      });
    } catch {
      res.status(502).json({ error: 'تعذر الاتصال بخدمة YouTube حالياً.' });
    }
  });

  // Admin Video CRUD
  app.post('/api/admin/videos', requireAdmin, (req, res) => {
    const body = req.body || {};
    const cleanId = extractYouTubeIdServer(
      String(body.youtubeId || body.youtubeUrl || '')
    );
    if (!cleanId || typeof body.title !== 'string' || !body.title.trim()) {
      res
        .status(400)
        .json({ error: 'يرجى توفير رابط YouTube صالح وعنوان للفيديو.' });
      return;
    }

    let safeThumb = '';
    try {
      safeThumb = sanitizeThumbnailUrl(body.customThumbnail || '');
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'صورة مصغرة غير صالحة.',
      });
      return;
    }

    const newVideo: VideoItem = {
      id: `vid-${Date.now()}`,
      youtubeId: cleanId,
      youtubeUrl: `https://www.youtube.com/watch?v=${cleanId}`,
      title: body.title.trim().slice(0, 240),
      description:
        typeof body.description === 'string'
          ? body.description.trim().slice(0, 4000)
          : '',
      categoryId:
        typeof body.categoryId === 'string' &&
        db.categories.some((c) => c.id === body.categoryId)
          ? body.categoryId
          : db.categories[0]?.id || 'cat-edu',
      keywords:
        typeof body.keywords === 'string'
          ? body.keywords.trim().slice(0, 500)
          : '',
      featured: Boolean(body.featured),
      visible: body.visible !== false,
      order: Math.max(1, Math.min(9999, Number(body.order) || db.videos.length + 1)),
      views: Math.max(0, Number(body.views) || 0),
      publishedAt: new Date().toISOString(),
      customThumbnail: safeThumb,
    };
    db.videos.push(newVideo);
    saveDb();
    res.status(201).json({ video: newVideo });
  });

  app.patch('/api/admin/videos/:id', requireAdmin, (req, res) => {
    const idx = db.videos.findIndex((v) => v.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'الفيديو غير موجود.' });
      return;
    }
    const current = db.videos[idx];
    const patch = req.body || {};
    let cleanId = current.youtubeId;
    if (patch.youtubeId || patch.youtubeUrl) {
      const parsed = extractYouTubeIdServer(
        String(patch.youtubeId || patch.youtubeUrl)
      );
      if (!parsed) {
        res.status(400).json({ error: 'معرف YouTube غير صالح.' });
        return;
      }
      cleanId = parsed;
    }

    let safeThumb = current.customThumbnail;
    if (patch.customThumbnail !== undefined) {
      try {
        safeThumb = sanitizeThumbnailUrl(patch.customThumbnail);
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'صورة مصغرة غير صالحة.',
        });
        return;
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
        db.categories.some((c) => c.id === patch.categoryId)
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
          ? Math.max(1, Math.min(9999, Number(patch.order) || current.order))
          : current.order,
      customThumbnail: safeThumb,
    };
    db.videos[idx] = updated;
    saveDb();
    res.json({ video: updated });
  });

  app.delete('/api/admin/videos/:id', requireAdmin, (req, res) => {
    const before = db.videos.length;
    db.videos = db.videos.filter((v) => v.id !== req.params.id);
    if (db.videos.length === before) {
      res.status(404).json({ error: 'الفيديو غير موجود.' });
      return;
    }
    saveDb();
    res.json({ ok: true });
  });

  // Admin Category CRUD
  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const { name, order } = req.body || {};
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'يرجى إدخال اسم القسم.' });
      return;
    }
    const newCat: Category = {
      id: `cat-${Date.now()}`,
      name: name.trim().slice(0, 80),
      order: Math.max(1, Math.min(999, Number(order) || db.categories.length + 1)),
    };
    db.categories.push(newCat);
    saveDb();
    res.status(201).json({ category: newCat });
  });

  app.patch('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const idx = db.categories.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'القسم غير موجود.' });
      return;
    }
    const { name, order } = req.body || {};
    db.categories[idx] = {
      ...db.categories[idx],
      name:
        typeof name === 'string' && name.trim()
          ? name.trim().slice(0, 80)
          : db.categories[idx].name,
      order:
        order !== undefined
          ? Math.max(1, Math.min(999, Number(order) || db.categories[idx].order))
          : db.categories[idx].order,
    };
    saveDb();
    res.json({ category: db.categories[idx] });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    if (db.categories.length <= 1) {
      res
        .status(400)
        .json({ error: 'يجب الإبقاء على قسم واحد على الأقل في المنصة.' });
      return;
    }
    const exists = db.categories.some((c) => c.id === req.params.id);
    if (!exists) {
      res.status(404).json({ error: 'القسم غير موجود.' });
      return;
    }
    db.categories = db.categories.filter((c) => c.id !== req.params.id);
    const fallbackCatId = db.categories[0].id;
    db.videos = db.videos.map((v) =>
      v.categoryId === req.params.id ? { ...v, categoryId: fallbackCatId } : v
    );
    saveDb();
    res.json({ ok: true, videos: db.videos });
  });

  // Admin Messages management
  app.patch('/api/admin/messages/:id', requireAdmin, (req, res) => {
    const idx = db.messages.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'الرسالة غير موجودة.' });
      return;
    }
    const patch = req.body || {};
    db.messages[idx] = {
      ...db.messages[idx],
      read:
        typeof patch.read === 'boolean' ? patch.read : db.messages[idx].read,
      archived:
        typeof patch.archived === 'boolean'
          ? patch.archived
          : db.messages[idx].archived,
    };
    saveDb();
    res.json({ message: db.messages[idx] });
  });

  app.post('/api/admin/messages/:id/reply', requireAdmin, (req, res) => {
    const idx = db.messages.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'الرسالة غير موجودة.' });
      return;
    }
    const { text } = req.body || {};
    if (typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'يرجى كتابة نص الرد.' });
      return;
    }
    const admin = (req as express.Request & { admin: AdminProfile }).admin;
    const reply = {
      by: admin.username,
      text: text.trim().slice(0, 2000),
      at: new Date().toISOString(),
    };
    db.messages[idx].replies = [...(db.messages[idx].replies || []), reply];
    db.messages[idx].read = true;
    saveDb();
    res.json({ message: db.messages[idx] });
  });

  app.delete('/api/admin/messages/:id', requireAdmin, (req, res) => {
    db.messages = db.messages.filter((m) => m.id !== req.params.id);
    saveDb();
    res.json({ ok: true });
  });

  // Admin Site Settings
  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const patch = (req.body || {}) as Partial<SiteSettings>;
    db.settings = {
      ...db.settings,
      siteName:
        typeof patch.siteName === 'string' && patch.siteName.trim()
          ? patch.siteName.trim().slice(0, 120)
          : db.settings.siteName,
      tagline:
        typeof patch.tagline === 'string'
          ? patch.tagline.trim().slice(0, 200)
          : db.settings.tagline,
      heroTitle:
        typeof patch.heroTitle === 'string'
          ? patch.heroTitle.trim().slice(0, 200)
          : db.settings.heroTitle,
      heroSubtitle:
        typeof patch.heroSubtitle === 'string'
          ? patch.heroSubtitle.trim().slice(0, 600)
          : db.settings.heroSubtitle,
      aboutText:
        typeof patch.aboutText === 'string'
          ? patch.aboutText.trim().slice(0, 1000)
          : db.settings.aboutText,
      copyrightText:
        typeof patch.copyrightText === 'string'
          ? patch.copyrightText.trim().slice(0, 200)
          : db.settings.copyrightText,
      privacyPolicy:
        typeof patch.privacyPolicy === 'string'
          ? patch.privacyPolicy.trim().slice(0, 4000)
          : db.settings.privacyPolicy,
      termsOfUse:
        typeof patch.termsOfUse === 'string'
          ? patch.termsOfUse.trim().slice(0, 4000)
          : db.settings.termsOfUse,
      tickerEnabled:
        typeof patch.tickerEnabled === 'boolean'
          ? patch.tickerEnabled
          : db.settings.tickerEnabled,
      tickerText:
        typeof patch.tickerText === 'string'
          ? patch.tickerText.trim().slice(0, 1000)
          : db.settings.tickerText,
      celebrationEnabled:
        typeof patch.celebrationEnabled === 'boolean'
          ? patch.celebrationEnabled
          : db.settings.celebrationEnabled,
      celebrationOccasion:
        typeof patch.celebrationOccasion === 'string'
          ? patch.celebrationOccasion
          : db.settings.celebrationOccasion,
      celebrationTitle:
        typeof patch.celebrationTitle === 'string'
          ? patch.celebrationTitle.trim().slice(0, 200)
          : db.settings.celebrationTitle,
      celebrationSubtitle:
        typeof patch.celebrationSubtitle === 'string'
          ? patch.celebrationSubtitle.trim().slice(0, 400)
          : db.settings.celebrationSubtitle,
      heroSliderMode:
        patch.heroSliderMode === 'manual' || patch.heroSliderMode === 'auto'
          ? patch.heroSliderMode
          : db.settings.heroSliderMode,
      heroSliderIds: Array.isArray(patch.heroSliderIds)
        ? patch.heroSliderIds
            .filter((x): x is string => typeof x === 'string')
            .slice(0, 10)
        : db.settings.heroSliderIds,
      flagCornerEnabled:
        typeof patch.flagCornerEnabled === 'boolean'
          ? patch.flagCornerEnabled
          : db.settings.flagCornerEnabled,
    };
    saveDb();
    res.json({ settings: db.settings });
  });

  // Admin Accounts & Security
  app.post('/api/admin/change-password', requireAdmin, (req, res) => {
    const adminProfile = (req as express.Request & { admin: AdminProfile })
      .admin;
    if (adminProfile.id === 'env-admin') {
      res.status(400).json({
        error:
          'يتم التحكم في كلمة مرور حساب ADMIN_PASSCODE من إعدادات البيئة (Secrets).',
      });
      return;
    }
    const admin = db.admins.find((a) => a.id === adminProfile.id);
    if (!admin) {
      res.status(404).json({ error: 'الحساب غير موجود.' });
      return;
    }
    const { currentPassword, newPassword } = req.body || {};
    if (
      typeof currentPassword !== 'string' ||
      !verifyPassword(currentPassword, admin.salt, admin.passwordHash)
    ) {
      res.status(400).json({ error: 'كلمة المرور الحالية غير صحيحة.' });
      return;
    }
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      res
        .status(400)
        .json({ error: 'يجب أن تكون كلمة المرور الجديدة 8 أحرف على الأقل.' });
      return;
    }
    const nextCreds = hashPassword(newPassword);
    admin.salt = nextCreds.salt;
    admin.passwordHash = nextCreds.hash;
    saveDb();
    res.json({ ok: true });
  });

  app.post('/api/admin/admins', requireAdmin, (req, res) => {
    const { username, password, role } = req.body || {};
    if (
      typeof username !== 'string' ||
      !/^[a-zA-Z0-9._-]{3,32}$/.test(username.trim()) ||
      typeof password !== 'string' ||
      password.length < 8
    ) {
      res.status(400).json({
        error:
          'يرجى إدخال اسم مستخدم إنجليزي (3-32 حرفاً) وكلمة مرور لا تقل عن 8 أحرف.',
      });
      return;
    }
    const exists = db.admins.some(
      (a) => a.username.toLowerCase() === username.trim().toLowerCase()
    );
    if (exists) {
      res.status(409).json({ error: 'اسم المستخدم موجود مسبقاً.' });
      return;
    }
    const allowedRole = role === 'مدير عام' ? 'مدير عام' : 'مشرف محتوى';
    const creds = hashPassword(password);
    const created: StoredAdmin = {
      id: `adm-${Date.now()}`,
      username: username.trim(),
      role: allowedRole,
      salt: creds.salt,
      passwordHash: creds.hash,
      createdAt: new Date().toISOString(),
    };
    db.admins.push(created);
    saveDb();
    res.status(201).json({ admin: sanitizeAdmin(created) });
  });

  app.delete('/api/admin/admins/:id', requireAdmin, (req, res) => {
    const currentAdmin = (req as express.Request & { admin: AdminProfile })
      .admin;
    if (req.params.id === currentAdmin.id) {
      res.status(400).json({ error: 'لا يمكنك حذف حسابك النشط حالياً.' });
      return;
    }
    if (db.admins.length <= 1 && !getEnvPasscode()) {
      res.status(400).json({ error: 'يجب بقاء مشرف واحد على الأقل.' });
      return;
    }
    db.admins = db.admins.filter((a) => a.id !== req.params.id);
    saveDb();
    res.json({ ok: true });
  });

  // Strict schema-validated Backup Restore
  app.post('/api/admin/backup/restore', requireAdmin, (req, res) => {
    const backup = req.body || {};
    if (!backup || typeof backup !== 'object') {
      res.status(400).json({ error: 'ملف النسخة الاحتياطية غير صالح.' });
      return;
    }

    if (backup.settings && typeof backup.settings === 'object') {
      const s = backup.settings as Partial<SiteSettings>;
      db.settings = {
        ...db.settings,
        siteName:
          typeof s.siteName === 'string' && s.siteName.trim()
            ? s.siteName.trim().slice(0, 120)
            : db.settings.siteName,
        tagline:
          typeof s.tagline === 'string'
            ? s.tagline.trim().slice(0, 200)
            : db.settings.tagline,
        heroTitle:
          typeof s.heroTitle === 'string'
            ? s.heroTitle.trim().slice(0, 200)
            : db.settings.heroTitle,
        heroSubtitle:
          typeof s.heroSubtitle === 'string'
            ? s.heroSubtitle.trim().slice(0, 600)
            : db.settings.heroSubtitle,
        aboutText:
          typeof s.aboutText === 'string'
            ? s.aboutText.trim().slice(0, 1000)
            : db.settings.aboutText,
        copyrightText:
          typeof s.copyrightText === 'string'
            ? s.copyrightText.trim().slice(0, 200)
            : db.settings.copyrightText,
        privacyPolicy:
          typeof s.privacyPolicy === 'string'
            ? s.privacyPolicy.trim().slice(0, 4000)
            : db.settings.privacyPolicy,
        termsOfUse:
          typeof s.termsOfUse === 'string'
            ? s.termsOfUse.trim().slice(0, 4000)
            : db.settings.termsOfUse,
        tickerEnabled:
          typeof s.tickerEnabled === 'boolean'
            ? s.tickerEnabled
            : db.settings.tickerEnabled,
        tickerText:
          typeof s.tickerText === 'string'
            ? s.tickerText.trim().slice(0, 1000)
            : db.settings.tickerText,
        celebrationEnabled:
          typeof s.celebrationEnabled === 'boolean'
            ? s.celebrationEnabled
            : db.settings.celebrationEnabled,
        celebrationOccasion:
          typeof s.celebrationOccasion === 'string'
            ? s.celebrationOccasion
            : db.settings.celebrationOccasion,
        celebrationTitle:
          typeof s.celebrationTitle === 'string'
            ? s.celebrationTitle.trim().slice(0, 200)
            : db.settings.celebrationTitle,
        celebrationSubtitle:
          typeof s.celebrationSubtitle === 'string'
            ? s.celebrationSubtitle.trim().slice(0, 400)
            : db.settings.celebrationSubtitle,
        heroSliderMode:
          s.heroSliderMode === 'manual' || s.heroSliderMode === 'auto'
            ? s.heroSliderMode
            : db.settings.heroSliderMode,
        heroSliderIds: Array.isArray(s.heroSliderIds)
          ? s.heroSliderIds
              .filter((x): x is string => typeof x === 'string')
              .slice(0, 10)
          : db.settings.heroSliderIds,
        flagCornerEnabled:
          typeof s.flagCornerEnabled === 'boolean'
            ? s.flagCornerEnabled
            : db.settings.flagCornerEnabled,
      };
    }

    if (Array.isArray(backup.categories) && backup.categories.length > 0) {
      const sanitizedCats: Category[] = [];
      for (const rawCat of backup.categories.slice(0, 50)) {
        if (
          rawCat &&
          typeof rawCat.id === 'string' &&
          rawCat.id.trim() &&
          typeof rawCat.name === 'string' &&
          rawCat.name.trim()
        ) {
          sanitizedCats.push({
            id: rawCat.id.trim().slice(0, 64),
            name: rawCat.name.trim().slice(0, 80),
            order: Math.max(1, Math.min(999, Number(rawCat.order) || 1)),
          });
        }
      }
      if (sanitizedCats.length > 0) {
        db.categories = sanitizedCats;
      }
    }

    if (Array.isArray(backup.videos)) {
      const sanitizedVideos: VideoItem[] = [];
      for (const rawVid of backup.videos.slice(0, 500)) {
        const cleanId = extractYouTubeIdServer(
          String(rawVid?.youtubeId || rawVid?.youtubeUrl || '')
        );
        if (!cleanId || typeof rawVid?.title !== 'string' || !rawVid.title.trim()) {
          continue;
        }
        let safeThumb = '';
        try {
          safeThumb = sanitizeThumbnailUrl(rawVid.customThumbnail || '');
        } catch {
          safeThumb = '';
        }
        sanitizedVideos.push({
          id:
            typeof rawVid.id === 'string' && rawVid.id.trim()
              ? rawVid.id.trim().slice(0, 64)
              : `vid-${Date.now()}-${sanitizedVideos.length}`,
          youtubeId: cleanId,
          youtubeUrl: `https://www.youtube.com/watch?v=${cleanId}`,
          title: rawVid.title.trim().slice(0, 240),
          description:
            typeof rawVid.description === 'string'
              ? rawVid.description.trim().slice(0, 4000)
              : '',
          categoryId:
            typeof rawVid.categoryId === 'string' &&
            db.categories.some((c) => c.id === rawVid.categoryId)
              ? rawVid.categoryId
              : db.categories[0].id,
          keywords:
            typeof rawVid.keywords === 'string'
              ? rawVid.keywords.trim().slice(0, 500)
              : '',
          featured: Boolean(rawVid.featured),
          visible: rawVid.visible !== false,
          order: Math.max(1, Math.min(9999, Number(rawVid.order) || 99)),
          views: Math.max(0, Number(rawVid.views) || 0),
          publishedAt:
            typeof rawVid.publishedAt === 'string'
              ? rawVid.publishedAt.slice(0, 40)
              : new Date().toISOString(),
          customThumbnail: safeThumb,
        });
      }
      db.videos = sanitizedVideos;
    }

    if (Array.isArray(backup.messages)) {
      const sanitizedMsgs: ContactMessage[] = [];
      for (const rawMsg of backup.messages.slice(0, 500)) {
        if (
          rawMsg &&
          typeof rawMsg.senderName === 'string' &&
          typeof rawMsg.body === 'string'
        ) {
          sanitizedMsgs.push({
            id:
              typeof rawMsg.id === 'string' && rawMsg.id.trim()
                ? rawMsg.id.trim().slice(0, 64)
                : `msg-${Date.now()}-${sanitizedMsgs.length}`,
            senderName: rawMsg.senderName.trim().slice(0, 120),
            contactInfo:
              typeof rawMsg.contactInfo === 'string'
                ? rawMsg.contactInfo.trim().slice(0, 160)
                : '',
            subject:
              typeof rawMsg.subject === 'string'
                ? rawMsg.subject.trim().slice(0, 160)
                : 'رسالة مستوردة',
            body: rawMsg.body.trim().slice(0, 4000),
            read: Boolean(rawMsg.read),
            archived: Boolean(rawMsg.archived),
            replies: Array.isArray(rawMsg.replies)
              ? rawMsg.replies
                  .filter(
                    (r: unknown) =>
                      r &&
                      typeof (r as { text?: unknown }).text === 'string' &&
                      typeof (r as { by?: unknown }).by === 'string'
                  )
                  .map((r: { by: string; text: string; at?: string }) => ({
                    by: r.by.slice(0, 64),
                    text: r.text.slice(0, 2000),
                    at:
                      typeof r.at === 'string'
                        ? r.at.slice(0, 40)
                        : new Date().toISOString(),
                  }))
              : [],
            createdAt:
              typeof rawMsg.createdAt === 'string'
                ? rawMsg.createdAt.slice(0, 40)
                : new Date().toISOString(),
          });
        }
      }
      db.messages = sanitizedMsgs;
    }

    saveDb();
    res.json({
      settings: db.settings,
      categories: db.categories,
      videos: db.videos,
      messages: db.messages,
    });
  });

  app.post('/api/admin/reset', requireAdmin, (_req, res) => {
    db.settings = { ...INITIAL_SETTINGS };
    db.categories = INITIAL_CATEGORIES.map((c) => ({ ...c }));
    db.videos = INITIAL_VIDEOS.map((v) => ({ ...v }));
    saveDb();
    res.json({
      settings: db.settings,
      categories: db.categories,
      videos: db.videos,
    });
  });

  // Vite dev middleware or static dist serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    const cachedIndexHtml = fs.existsSync(indexHtmlPath)
      ? fs.readFileSync(indexHtmlPath, 'utf8')
      : '';
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      if (!cachedIndexHtml) {
        res.sendFile(indexHtmlPath);
        return;
      }
      let origin = '';
      if (process.env.APP_URL) {
        try {
          const parsed = new URL(process.env.APP_URL.trim());
          if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            origin = parsed.origin;
          }
        } catch {
          origin = '';
        }
      }
      if (!origin) {
        const rawHost = String(
          req.headers['x-forwarded-host'] || req.headers.host || ''
        )
          .split(',')[0]
          .trim();
        if (/^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost)) {
          const proto =
            String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
              .split(',')[0]
              .trim() === 'http'
              ? 'http'
              : 'https';
          origin = `${proto}://${rawHost}`;
        }
      }
      let html = cachedIndexHtml;
      if (origin) {
        html = html
          .replace(
            /content="[^"]*\/og-image\.jpg"/g,
            `content="${origin}/og-image.jpg"`
          )
          .replace(
            /href="[^"]*\/og-image\.jpg"/g,
            `href="${origin}/og-image.jpg"`
          )
          .replace(
            /"[^"]*\/assets\/aistudio\/______________________________681f4770\.png"/g,
            `"${origin}/assets/aistudio/______________________________681f4770.png"`
          );
        if (html.includes('rel="canonical"')) {
          html = html.replace(
            /<link rel="canonical" href="[^"]*" \/>/,
            `<link rel="canonical" href="${origin}/" />`
          );
        } else {
          html = html.replace(
            '<meta property="og:type" content="website" />',
            `<link rel="canonical" href="${origin}/" />\n    <meta property="og:type" content="website" />`
          );
        }
        if (html.includes('property="og:url"')) {
          html = html.replace(
            /<meta property="og:url" content="[^"]*" \/>/,
            `<meta property="og:url" content="${origin}/" />`
          );
        } else {
          html = html.replace(
            '<meta property="og:type" content="website" />',
            `<meta property="og:url" content="${origin}/" />\n    <meta property="og:type" content="website" />`
          );
        }
      }
      res.type('html').send(html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SudanTube server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
