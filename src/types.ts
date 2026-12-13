export type ThemeMode = 'dark' | 'light';

export type ViewMode =
  | 'home'
  | 'browse'
  | 'category'
  | 'popular'
  | 'playlists'
  | 'watch'
  | 'watch-playlist'
  | 'contact'
  | 'admin-login'
  | 'admin-dashboard';

export type CelebrationOccasion =
  | 'national'
  | 'independence'
  | 'eid_fitr'
  | 'eid_adha'
  | 'ramadan'
  | 'custom';

export interface SiteSettings {
  siteName: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutText: string;
  copyrightText: string;
  privacyPolicy: string;
  termsOfUse: string;
  tickerEnabled: boolean;
  tickerText: string;
  celebrationEnabled: boolean;
  celebrationOccasion: CelebrationOccasion;
  celebrationTitle: string;
  celebrationSubtitle: string;
  heroSliderMode: 'auto' | 'manual';
  heroSliderIds: string[];
  flagCornerEnabled: boolean;
}

export interface Category {
  id: string;
  name: string;
  order: number;
}

export interface VideoItem {
  id: string;
  youtubeId: string;
  youtubeUrl: string;
  title: string;
  description: string;
  categoryId: string;
  keywords: string;
  featured: boolean;
  visible: boolean;
  order: number;
  views: number;
  publishedAt: string;
  customThumbnail: string;
}

export interface PlaylistItem {
  id: string;
  playlistId: string;
  playlistUrl: string;
  coverVideoId: string;
  title: string;
  description: string;
  categoryId: string;
  keywords: string;
  featured: boolean;
  visible: boolean;
  order: number;
  views: number;
  publishedAt: string;
  customThumbnail: string;
}

export interface MessageReply {
  by: string;
  text: string;
  at: string;
}

export interface ContactMessage {
  id: string;
  senderName: string;
  contactInfo: string;
  subject: string;
  body: string;
  read: boolean;
  archived: boolean;
  replies: MessageReply[];
  createdAt: string;
}

export interface GuestbookEntry {
  id: string;
  visitorName: string;
  comment: string;
  createdAt: string;
  expiresAt: string;
}

export interface AdminProfile {
  id: string;
  email?: string;
  username: string;
  role: string;
  createdAt?: string;
}

export interface ToastState {
  message: string;
  type: 'success' | 'error';
}

export interface BackupPayload {
  exportedAt?: string;
  settings?: Partial<SiteSettings>;
  categories?: Category[];
  videos?: VideoItem[];
  playlists?: PlaylistItem[];
  messages?: ContactMessage[];
}
