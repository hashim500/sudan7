export function extractYouTubeId(input: string): string | null {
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

export function extractYouTubePlaylistId(input: string): string | null {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (
    /^(PL|UU|FL|LL|OLAK5uy_|RD|EL)[a-zA-Z0-9_-]{8,62}$/.test(trimmed) ||
    (/^[a-zA-Z0-9_-]{12,64}$/.test(trimmed) && !extractYouTubeId(trimmed))
  ) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const listParam = parsed.searchParams.get('list')?.trim();
    if (listParam && /^[a-zA-Z0-9_-]{10,64}$/.test(listParam)) {
      return listParam;
    }
  } catch {
    // fallback to regex
  }

  const match = trimmed.match(/[?&]list=([a-zA-Z0-9_-]{10,64})/);
  if (match && match[1]) return match[1];
  return null;
}

export const FIRESTORE_THUMB_MARKER = 'firestore-thumb';

export function isSafeImageSrc(src?: string | null): boolean {
  if (!src || typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (!trimmed || trimmed === FIRESTORE_THUMB_MARKER) return false;
  if (
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(
      trimmed
    )
  ) {
    return true;
  }
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  const allowedTypes = [
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/gif',
  ];
  if (!allowedTypes.includes(file.type.toLowerCase())) {
    throw new Error('يُسمح فقط برفع صور بصيغة PNG أو JPG أو WebP أو GIF.');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('حجم ملف الصورة الأصلي كبير جداً (الحد الأقصى 8 ميغابايت).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('تعذر قراءة الصورة المختارة.'));
      el.src = objectUrl;
    });

    const maxW = 640;
    const maxH = 360;
    const scale = Math.min(1, maxW / (img.width || maxW), maxH / (img.height || maxH));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('تعذر معالجة الصورة في هذا المتصفح.');
    }
    ctx.fillStyle = '#0b0f14';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const qualities = [0.84, 0.74, 0.64, 0.52, 0.4];
    for (const quality of qualities) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= 260_000) {
        return dataUrl;
      }
    }
    throw new Error(
      'تعذر ضغط الصورة إلى الحجم المناسب للحفظ. يرجى اختيار صورة أصغر أو لصق رابط HTTPS للصورة.'
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function getYouTubeThumbnails(videoId?: string | null) {
  if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    return { hq: '', mq: '' };
  }
  return {
    hq: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    mq: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
  };
}

export function formatViews(num = 0): string {
  const n = Number(num) || 0;
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)} مليون مشاهدة`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)} ألف مشاهدة`;
  return `${n} مشاهدة`;
}

export function formatDateArabic(isoString?: string): string {
  if (!isoString) return 'حديثاً';
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return 'حديثاً';
    return new Intl.DateTimeFormat('ar-SD', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  } catch {
    return 'حديثاً';
  }
}
